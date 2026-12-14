# AA Model Selector

One local plugin for Claude Code and ChatGPT Work / Codex. It recommends a model and reasoning effort for 14 task types. The same presets drive the session hook, the pick skill and the offline command. Your current chat and explicit settings stay in place.

## Install from GitHub

Use a GitHub account with access to `lan23333/aa-model-selector`. Choose the commands for your client.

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

Start a new session. For ChatGPT Work, restart the desktop client using the same account and look for **AA Tools** in the Plugins Directory. Availability depends on the client and workspace. Review the optional session hook in Codex with `/hooks` or Settings → Hooks. The skills also work independently of the hook. See [OpenAI local marketplaces](https://developers.openai.com/plugins/build/plugins) and [Claude Code plugins](https://code.claude.com/docs/en/plugins).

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
