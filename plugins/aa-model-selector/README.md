# AA Model Selector

Ask the **pick** skill for a model and effort for your task. Use **refresh** to check the benchmark data. Both skills can be read without running a hook. The optional session hook and command use Node.js 18 or newer.

The hook prints the relevant presets once at session start. It skips Claude sessions with a global model-picks marker in CLAUDE.md. For Codex it reads only the local models_cache.json catalog to check listed models and their supported efforts. It uses the requested effort and prefers the same model family when a fallback is needed. If the catalog is missing, check the suggested settings in the client.

The selector does not launch agents or change model settings. Ordinary use makes no network requests. Refresh downloads public pages from artificialanalysis.ai and produces a report for review. See [benchmark notes](data/README.md).
