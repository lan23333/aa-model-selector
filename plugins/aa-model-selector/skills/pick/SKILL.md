---
name: pick
description: Choose a Claude Code or ChatGPT/Codex subagent model and reasoning effort before an authorized delegation. Also use for manual model recommendations, speed tradeoffs and unavailable model fallbacks.
---

# Pick a model

Use the user's requested platform or the current host. Use the Codex column for ChatGPT Work. Respect explicit choices. This skill does not switch the main chat, change user configuration, or authorize delegation.

## Required dispatch check

Before **every** independently authorized assignment, including file edits, reviews, retries, nested assignments, `followup_task` and Claude resumes, classify the current deliverable using [task keys](../../data/picks.json). Run `node "<plugin root>/scripts/pick.mjs" codex TASK --dispatch` or substitute `claude`. Run this separately for each assignment. Never rely on the last lookup, a role name or an idle agent.

1. Default to a fresh, self-contained independent assignment. Pass all returned `fields` when supported. Codex uses `fork_turns="none"`, `model` and `reasoning_effort`. Claude uses `model` and `effort`.
2. For potential reuse, supply `--confirmed MODEL EFFORT` only with host evidence for that exact agent. Require `action=reuse` and suitable context. Missing evidence, a changed task requiring another pair or an independence requirement means start fresh. Never send the new work first and check later.
3. For `verify`, confirm availability and supported effort against the live model list before a fresh launch. For `local`, failed lookup, or no permitted compatible pair, keep the task in the parent. Respect user-selected settings, mandatory profiles and required full-history forks. Explain any override or fallback. Never silently substitute inheritance.
4. Check the host result after launch. Track task, requested pair and confirmed pair separately. If runtime settings are unavailable, report them as unverified and do not reuse that agent. A recommendation or submitted request alone cannot confirm execution.

When Eco is enabled, keep planning and final review in the main chat. Give authorized implementers a scoped plan and acceptance tests. Check their diff and test results. Use the current session table or apply [Eco overrides](../../data/eco.json) over the base presets. The picker reads `AA_ECO=1` and supports `--eco` for one-off recommendations.

## Manual recommendations

1. Match the work to a task in [the presets](../../data/picks.json). Distinguish routine coding, complex implementation, an unknown failure, an architectural decision and a previously unresolved problem. Reserve max on Codex for difficult tasks after a failed attempt.
2. If local commands are available, run `node "<plugin root>/scripts/pick.mjs" codex code` with the matching platform and task key. The plugin root is two directories above this file. Omit the task to list all. On Claude pass `--no-fable` if Fable is unavailable. Without a shell, read the table directly. For Claude, `alternate` applies when Fable is unavailable.
3. Prefer the host's current model list over cached suggestions. On Codex check model-specific effort support. If no compatible choice is known, qualify the suggestion and point to `/model`. A replacement model can change cost and quality. Identify any fallback. If a previous attempt failed, retry only the failed part when requested.
4. Give the model, effort and a short reason. For supporting scores use [the evidence notes](../../data/README.md) and the corresponding snapshot. Benchmark costs cannot predict a ChatGPT usage allowance. Verify important facts with sources. For visual work inspect each view individually.
