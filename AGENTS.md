# AA Model Selector

## Required dispatch check

Before **every** independently authorized assignment, including file edits, reviews, retries, nested assignments, `followup_task` and Claude resumes, classify the current deliverable using [task keys](plugins/aa-model-selector/data/picks.json). Run `node "plugins/aa-model-selector/scripts/pick.mjs" codex TASK --dispatch` or substitute `claude`. Run this separately for each assignment. Never rely on the last lookup, a role name or an idle agent.

1. Default to a fresh, self-contained independent assignment. Pass all returned `fields` when supported. Codex uses `fork_turns="none"`, `model` and `reasoning_effort`. Claude uses `model` and `effort`.
2. For potential reuse, supply `--confirmed MODEL EFFORT` only with host evidence for that exact agent. Require `action=reuse` and suitable context. Missing evidence, a changed task requiring another pair or an independence requirement means start fresh. Never send the new work first and check later.
3. For `verify`, confirm availability and supported effort against the live model list before a fresh launch. For `local`, failed lookup, or no permitted compatible pair, keep the task in the parent. Respect user-selected settings, mandatory profiles and required full-history forks. Explain any override or fallback. Never silently substitute inheritance.
4. Check the host result after launch. Track task, requested pair and confirmed pair separately. If runtime settings are unavailable, report them as unverified and do not reuse that agent. A recommendation or submitted request alone cannot confirm execution.

This policy does not authorize delegation or change the main chat. Keep the picker, both hosts' dispatch instructions, and regression tests consistent.
