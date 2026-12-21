# AA Model Selector

Use Node.js 18 or newer. In Codex, review the two plugin commands in `/hooks` or Settings → Hooks, then open a new session. No global instruction file is required.

## Eco mode

Set `AA_ECO=1` before launching the client. Start a fresh session after changing it. Use `--eco` with `scripts/pick.mjs` for a one-off preview. Eco supplies a task table even if Claude has an existing model-picks marker. Explicit choices still take precedence.

| Delegated task | Codex | Claude Code |
|---|---|---|
| Read and summarize | Luna medium | Haiku medium |
| Multi-step tools | Terra medium | Sonnet medium |
| Simple scripts | Terra medium | Haiku high |
| Routine coding | Sol medium | Haiku xhigh |
| Complex implementation | Astra medium | Opus medium |
| Debugging | Sol high | Fable low |
| Drafting | Terra medium | Haiku high |
| Difficult terminal work | Astra high | Sonnet high |

[Eco overrides](data/eco.json) inherit all omitted fields from [default presets](data/picks.json). Use `AA_NO_FABLE=1` or the Claude CLI option `--no-fable` on the picker for an Opus fallback. The parent plans and reviews changes. Retries remain under the parent's control. No fixed subscription discount or quota measurement is used.

## Before a subagent starts

`SessionStart` tells the parent to classify each delegated assignment by its deliverable and use the matching preset when the host permits. A Claude global model-picks marker suppresses duplicate rows while keeping the instruction active. The plugin grants no authority to delegate.

`PreToolUse` handles fresh Claude Agent/Task and Codex spawn_agent calls. When neither model nor effort was supplied, a local English/Chinese keyword classifier checks the opening assignment and falls back to the short description. Unrecognized tasks, custom profiles, resumes, explicit overrides and full-history forks pass through. The classifier is a fallback and can miss ambiguous wording.

- Codex uses `model` and `reasoning_effort`. Independent v2 calls require `fork_turns="none"` and a self-contained assignment. The hook never removes inherited history. It checks listed models and effort support in the local `models_cache.json`. It prefers the same family for fallback. If the catalog is missing or no compatible pair exists, it leaves the call alone. [Codex hooks](https://learn.chatgpt.com/docs/hooks) require an allow decision to return replacement arguments, so only matching spawn calls receive this decision.
- Claude Code uses `model` and `effort` for non-fork agents. Per-call effort requires [Claude Code 2.1.292 or newer](https://code.claude.com/docs/en/sub-agents). The hook leaves permission decisions to Claude. Auto mode may reject input changes. Set `AA_NO_FABLE=1` before launching Claude to request the alternate presets when Fable is unavailable.

Ordinary selection makes no network requests and saves no prompts. The parent model is unchanged. Use **pick** for a manual recommendation and **refresh** to check the [benchmark evidence](data/README.md).
