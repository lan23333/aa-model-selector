# AA Model Selector

AA Model Selector automatically chooses a model and reasoning effort before a main chat launches an independent subagent. Claude Code and ChatGPT Work / Codex use the same 14 task categories with separate model presets. The parent chat keeps its own settings.

## Eco mode

Set `AA_ECO=1` in the environment of Claude Code or Codex before starting a session. Unset it or use `AA_ECO=0` for the default presets. Preview a recommendation without changing your session from the repository root.

```sh
node plugins/aa-model-selector/scripts/pick.mjs codex code --eco
node plugins/aa-model-selector/scripts/pick.mjs claude implement --eco
```

The main chat plans and reviews authorized changes. [Eco presets](plugins/aa-model-selector/README.md#eco-mode) apply to independent delegated work. The plugin never starts agents or changes the main model.

## Automatic selection

1. Install the plugin locally with Node.js 18 or newer on PATH.
2. In Codex, review **both** AA Model Selector commands in `/hooks` or Settings → Hooks. Recheck after updates. Start a new chat.
3. Ask the main chat to delegate a task as usual. No pick command is needed. The plugin never starts a subagent on its own.

For example, ask the main chat to use one independent agent to find all references to a function and another to diagnose a flaky test. With the preferred models available, the presets are as follows.

| Delegated work | Codex | Claude Code |
|---|---|---|
| Find references | GPT-6 Luna medium | Haiku low |
| Implement routine changes | GPT-6.2 Sol medium | Opus medium |
| Diagnose a flaky test | GPT-6.3 Astra high | Fable low |
| Review system architecture | GPT-6.3 Astra xhigh | Fable high |

The parent runs [the mandatory AA check](plugins/aa-model-selector/README.md#dispatch-and-reuse) for every assignment, including retries and follow-ups. Reuse requires host confirmation of both model and effort. Otherwise the parent starts a fresh independent agent or handles the work locally. A local pre-launch hook fills omitted settings for recognized English and Chinese tasks. Explicit choices, custom profiles and full-history forks keep their settings. See [how routing works](plugins/aa-model-selector/README.md) for limits.

## Install from GitHub

Choose the commands for your client.

### Claude Code

```sh
claude plugin marketplace add lan23333/aa-model-selector
claude plugin install aa-model-selector@aa-tools --scope user
```

### Codex and ChatGPT Work

```sh
codex plugin marketplace add lan23333/aa-model-selector
codex plugin add aa-model-selector@aa-tools
```

## Install from a local checkout

Run these commands in the repository root. Use the pair for your client. Keep the checkout available for updates.

```sh
claude plugin marketplace add .
claude plugin install aa-model-selector@aa-tools --scope user
```

```sh
codex plugin marketplace add .
codex plugin add aa-model-selector@aa-tools
```

For ChatGPT Work, restart the desktop client using the same account and look for **AA Tools** in the Plugins Directory. Automatic selection requires a local client with plugin hook support. Manual skills work independently. See [OpenAI local marketplaces](https://developers.openai.com/plugins/build/plugins) and [Claude Code plugins](https://code.claude.com/docs/en/plugins).

## Use

- In Claude Code try `/aa-model-selector:pick debug an intermittent test`.
- In ChatGPT Work or Codex ask “Use AA Model Selector to pick a model and effort for an architecture review.” Use `/model` in Codex CLI to apply the recommendation.
- Use the **refresh** skill to review new benchmark evidence. Refreshing requires Python 3 and curl. Ordinary selection needs no network or API key.

For direct access with Node.js 18 or newer, run from the repo root.

```sh
node plugins/aa-model-selector/scripts/pick.mjs codex
node plugins/aa-model-selector/scripts/pick.mjs codex architecture
node plugins/aa-model-selector/scripts/pick.mjs claude debug --no-fable
node --test
```

See [presets](plugins/aa-model-selector/data/picks.json), [benchmark evidence](plugins/aa-model-selector/data/README.md) and [runtime behavior](plugins/aa-model-selector/README.md). Edit the source checkout and update the installed plugin to distribute changes. The local marketplace does not publish the plugin publicly.
