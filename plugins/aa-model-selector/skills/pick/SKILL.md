---
name: pick
description: Choose a Claude Code or ChatGPT/Codex subagent model and reasoning effort before an authorized delegation. Also use for manual model recommendations, speed tradeoffs and unavailable model fallbacks.
---

# Pick a model

Use the user's requested platform or the current host. Use the Codex column for ChatGPT Work. Respect explicit choices. This skill does not switch the main chat, change user configuration, or authorize delegation.

Before an authorized subagent launch, classify that specific assignment using the session table or [presets](../../data/picks.json). Apply its model and effort directly when supported. For independent Codex tasks supply a self-contained message, `fork_turns="none"` where available, `model` and `reasoning_effort`. For a Claude non-fork Agent use `model` and `effort`. Keep full-history forks, explicit choices and custom profiles intact. No manual command or extra model call is needed.

When Eco is enabled, keep planning and final review in the main chat. Give authorized implementers a scoped plan and acceptance tests. Check their diff and test results. Use the current session table or apply [Eco overrides](../../data/eco.json) over the base presets. The picker reads `AA_ECO=1` and supports `--eco` for one-off recommendations.

## Manual recommendations

1. Match the work to a task in [the presets](../../data/picks.json). Distinguish routine coding, complex implementation, an unknown failure, an architectural decision and a previously unresolved problem. Reserve max on Codex for difficult tasks after a failed attempt.
2. If local commands are available, run `node "<plugin root>/scripts/pick.mjs" codex code` with the matching platform and task key. The plugin root is two directories above this file. Omit the task to list all. On Claude pass `--no-fable` if Fable is unavailable. Without a shell, read the table directly. For Claude, `alternate` applies when Fable is unavailable.
3. Prefer the host's current model list over cached suggestions. On Codex check model-specific effort support. If no compatible choice is known, qualify the suggestion and point to `/model`. A replacement model can change cost and quality. Identify any fallback. If a previous attempt failed, retry only the failed part when requested.
4. Give the model, effort and a short reason. For supporting scores use [the evidence notes](../../data/README.md) and the corresponding snapshot. Benchmark costs cannot predict a ChatGPT usage allowance. Verify important facts with sources. For visual work inspect each view individually.
