"""Extract Artificial Analysis charts for the model selector."""
import argparse
import json
from pathlib import Path
import re
import sys

# AA field name -> short label. AA renames fields when a test gets a new version
# (e.g. terminalBench40 -> terminalBench41). Check the "unknown keys" list and update this.
TESTS = [
    ("intelligenceIndex", "II", 1),
    ("terminalBench41", "TB", 100),          # agent work in a terminal
    ("frontierCode20", "FC", 100),           # hard code
    ("automationBenchPartialScore", "Auto", 100),  # many steps across apps and tools
    ("lcr", "LCR", 100),                     # long-context reading
    ("omniscienceAccuracy", "Know", 100),    # fact questions correct
    ("omniscienceHallucinationRate", "Halluc", 100),  # wrong answer instead of "not sure" (lower is better)
    ("gdpval", "Docs", 1),                   # GDPval-AA Elo, office work
    ("briefcaseElo", "Brief", 1),            # AA-Briefcase Elo, office work
    ("hle", "HLE", 100),                     # hard reasoning
    ("scicode", "SciCode", 100),
    ("mmmuPro", "Vision", 100),              # image understanding
    ("aa3dElo", "3D", 1),                    # building interactive 3D
]
LOWER_IS_BETTER = {"Halluc"}
EVAL_COST = {
    "TB": "terminalbench-4-1",
    "FC": "frontiercode-2-0",
    "Auto": "automationbench-aa",
    "Know": "omniscience",
    "Halluc": "omniscience",
    "Brief": "aa-briefcase",
    "HLE": "hle-diamond",
}
WCOST_RE = re.compile(r'"intelligenceIndexCostPerTask":\{"cost":\{"total":[0-9.eE-]+.*?"evaluations":\[(.*?)\]')
NAME_RE = re.compile(r'"shortName":"Claude (Fable|Opus|Sonnet|Haiku) ([0-9.]+) \(([a-z]+)\)"')


def ver(v):
    return tuple(int(x) for x in v.split("."))


def num(block, key):
    m = re.search(r'"%s":(null|-?[0-9.eE+-]+)[,}]' % key, block)
    if not m or m.group(1) == "null":
        return None
    return float(m.group(1))


def eval_costs(paths):
    out = {}
    for p in paths:
        s = Path(p).read_text(encoding="utf-8").replace('\\"', '"')
        for m in WCOST_RE.finditer(s):
            names = NAME_RE.findall(s[max(0, m.start() - 6000):m.start()])
            if not names:
                continue
            ev = {k: float(v) for k, v in re.findall(r'"slug":"([^"]+)","weightedCostPerTask":([0-9.eE-]+)', m.group(1))}
            out.setdefault(names[-1], ev)
    return out


def read_block(b, known, unknown):
    # AA changed the capitalization of these chart keys in December 2026.
    b = b.replace('"frontiercode20":', '"frontierCode20":').replace(
        '"automationbenchPartialScore":', '"automationBenchPartialScore":')
    r = {"ev": {}}
    for key, lab, mul in TESTS:
        x = num(b, key)
        r[lab] = None if x is None else x * mul
    c = re.search(r'"intelligenceIndexCostPerTask":\{"total":([0-9.eE-]+)', b)
    t = re.search(r'"intelligenceIndexTimePerTask":([0-9.eE-]+)', b)
    r["cost"] = float(c.group(1)) if c else None
    r["min"] = float(t.group(1)) / 60 if t else None
    model_part = b.split('"creator"')[0]
    for k in re.findall(r'"([a-zA-Z0-9]+)":-?[0-9.]', model_part):
        if k not in known and not k.lower().endswith(("lower", "upper")):
            unknown.add(k)
    return r


def named_rows(s, config):
    names, efforts = config["models"], config["efforts"]
    starts = [m.start() for m in re.finditer(r'"shortName":"', s)]
    name_re = re.compile(r'"shortName":"(%s) \(([a-z]+)\)"' % "|".join(re.escape(n) for n in names))
    rows, known, unknown = {}, {t[0] for t in TESTS}, set()
    for m in name_re.finditer(s):
        fam, eff = names[m.group(1)], m.group(2)
        if eff not in efforts or (fam, eff) in rows:
            continue
        later = [p for p in starts if p > m.start()]
        end = later[0] if later else m.end() + 8000
        r = read_block(s[m.end():end], known, unknown)
        r.update({"fam": fam, "eff": eff})
        rows[(fam, eff)] = r
    if not rows:
        sys.exit("No named models found. AA may have changed the page format, or the names in the config are wrong.")
    order = list(names.values())
    keys = sorted(rows, key=lambda k: (order.index(k[0]), efforts.index(k[1])))
    head = "Models: " + ", ".join(f"{v} ({k})" for k, v in names.items())
    return {k: rows[k] for k in keys}, unknown, head



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("page", type=Path)
    parser.add_argument("model_pages", nargs="*")
    parser.add_argument("--config", type=Path, help="Codex provider model map")
    parser.add_argument("--exclude")
    args = parser.parse_args()
    s = args.page.read_text(encoding="utf8").replace(chr(92) + '"', '"')
    if args.config:
        if args.model_pages:
            parser.error("Per-model pages only apply to Claude")
        rows, unknown, head = named_rows(s, json.loads(args.config.read_text(encoding="utf8")))
        report(rows, unknown, head, args.exclude, False)
        return
    ecost = eval_costs(args.model_pages)
    hits = list(NAME_RE.finditer(s))
    if not hits:
        sys.exit("No Claude models found. AA may have changed the page format.")
    latest = {}
    for m in hits:
        fam, v = m.group(1), m.group(2)
        if fam not in latest or ver(v) > ver(latest[fam]):
            latest[fam] = v

    rows, known = {}, {t[0] for t in TESTS}
    unknown = set()
    for i, m in enumerate(hits):
        fam, v, eff = m.groups()
        if v != latest[fam] or (fam, eff) in rows:
            continue

        end = s.find('"shortName":"', m.end())
        r = read_block(s[m.end():end if end != -1 else m.end() + 8000], known, unknown)
        r.update(fam=fam, eff=eff, ev=ecost.get((fam, v, eff), {}))
        rows[(fam, eff)] = r
    head = "Latest versions: " + ", ".join(f"{f} {v}" for f, v in sorted(latest.items()))
    report(rows, unknown, head, args.exclude and args.exclude.capitalize(), bool(args.model_pages))


def money(v, form):
    return "no data" if v is None else form % v


def report(rows, unknown, head, exclude, per_model):
    order = sorted(rows.values(), key=lambda r: (r["cost"] is None, r["cost"] or 0))
    labs = [t[1] for t in TESTS]
    print(head)
    print("\n## All tests (cost = USD per Intelligence Index task, min = minutes per task)\n")
    print("|model|" + "|".join(labs) + "|cost|min|")
    print("|---" * (len(labs) + 3) + "|")
    for r in order:
        cells = ["-" if r[l] is None else f"{r[l]:.1f}" for l in labs]
        print(f"|{r['fam']} {r['eff']}|" + "|".join(cells) + f"|{money(r['cost'], '%.2f')}|{money(r['min'], '%.1f')}|")

    def tcost(r, lab):
        slug = EVAL_COST.get(lab)
        if slug and per_model:
            return r["ev"].get(slug)
        return r["cost"]

    per_test = [l for l in labs if l in EVAL_COST]
    missing = [f"{r['fam']} {r['eff']}" for r in order if not r["ev"]]
    if any(r["ev"] for r in rows.values()):
        print("\n## Cost per test (weightedCostPerTask: this test's share of the Intelligence Index cost per task)\n")
        print("|model|" + "|".join(per_test) + "|")
        print("|---" * (len(per_test) + 1) + "|")
        for r in order:
            cells = ["-" if tcost(r, l) is None else f"{tcost(r, l):.3f}" for l in per_test]
            print(f"|{r['fam']} {r['eff']}|" + "|".join(cells) + "|")

    def frontier(lab, skip=None):
        pts = [r for r in order if r[lab] is not None and tcost(r, lab) is not None and r["fam"] != skip]
        out, best = [], None
        for r in sorted(pts, key=lambda r: tcost(r, lab)):
            sc = -r[lab] if lab in LOWER_IS_BETTER else r[lab]
            if best is None or sc > best:
                out.append(r)
                best = sc
        return out

    for title, skip in [("Cost frontier per test", None),
                        (f"Cost frontier without {exclude} (fallback picks)", exclude)]:
        if title.endswith("picks)") and not exclude:
            continue
        print(f"\n## {title}\n")
        print("Each line: cheapest first. A pick not in the line is beaten by a cheaper one.")
        print("Tests marked [test $] use that test's own cost. The others use the whole Intelligence Index cost.\n")
        for lab in labs:
            f = frontier(lab, skip)
            if f:
                tag = " [test $]" if lab in EVAL_COST and any(r["ev"] for r in rows.values()) else ""
                print(f"- {lab}{tag}: " + " -> ".join(f"{r['fam']} {r['eff']} {r[lab]:.1f} (${tcost(r, lab):.3g})" for r in f))

    print("\n## Warnings\n")
    for lab in labs:
        seen = {}
        for r in rows.values():
            if r[lab] is not None:
                seen.setdefault(round(r[lab], 4), set()).add(r["fam"])
        dup = [v for v, fams in seen.items() if len(fams) > 1]
        if dup:
            print(f"- {lab}: same value in different families ({', '.join(f'{v:g}' for v in dup)}). Check on the page before you trust it.")
    if per_model and missing:
        print("- No per-test cost for: " + ", ".join(missing) + ". Download that family's model page.")
    if not per_model:
        print("- No model pages given: every frontier uses the whole Intelligence Index cost.")
    if unknown:
        print("- Keys not in TESTS (maybe a new or renamed test): " + ", ".join(sorted(unknown)))


if __name__ == "__main__":
    main()
