# Evidence and limits

## Eco assessment, December 21, 2026

The [OpenAI refresh](aa-codex-2026-12-21.md) and [Anthropic refresh](aa-claude-2026-12-21.md) support the optional [Eco presets](eco.json). Default routing remains unchanged. Claude Code aliases can resolve to versions outside these reports.

For routine coding, Sol medium scores 53.5 on Terminal-Bench and 41.4 on FrontierCode. Terra medium scores 31.8 and 34.5, so Eco reserves it for simpler scripts, tools and drafts. Sol high improves Terminal-Bench to 58.1 but drops to 40.2 on FrontierCode. For complex changes, Astra medium reaches 60.6 and 44.8. On Claude, Haiku xhigh scores 28.8 and 29.9 versus Opus medium at 53.0 and 33.1. Eco accepts that tradeoff for routine work.

[OpenAI's 3x comparison](https://openai.com/index/introducing-gpt-6-3-astra/) uses GPT-6.2 Astra as its baseline. A [community follow-up](https://github.com/openai/codex/issues/67942) measured a change over time on Pro accounts. Neither provides a reliable conversion between Sol and Astra. The selector uses task presets without rescaling benchmark dollars.

## December 14 baseline

The presets reflect task preferences. The [OpenAI snapshot](aa-codex-2026-12-14.md) and [Anthropic snapshot](aa-claude-2026-12-14.md) were extracted from [Artificial Analysis OpenAI](https://artificialanalysis.ai/providers/openai) and [Anthropic](https://artificialanalysis.ai/providers/anthropic) on December 14, 2026. Each report includes warnings about ties and fields outside the extractor's metric list.

| Task | Codex | Claude Code |
|---|---|---|
| Search and small edits | GPT-6 Luna medium | Haiku low |
| Summaries | GPT-6 Luna high | Haiku medium |
| Routine coding | GPT-6.2 Sol medium | Opus medium |
| Complex implementation | GPT-6.3 Astra medium | Fable low |
| Debugging | GPT-6.3 Astra high | Fable low |
| Architecture | GPT-6.3 Astra xhigh | Fable high |
| Unresolved reasoning | GPT-6.3 Astra max | Fable max |

Luna medium scores 40.5 on automation versus 12.0 at low. Its terminal score is only 2.5, so use the tools or code preset for substantial terminal work. Luna high adds one point in long-context reading over medium. The preference for high on summaries is a judgment call.

Sol medium scores 53.5 on Terminal-Bench and 41.4 on FrontierCode. Astra medium scores 60.6 and 44.8. Astra high and xhigh reach 64.1 and 66.7 on Terminal-Bench. Max improves FrontierCode to 48.4 but takes 12.2 minutes per index task versus 5.6 at xhigh. No architecture-specific test establishes a unique best effort.

Claude presets preserve the original model choices. Opus medium scores 53.0 on Terminal-Bench and Fable low scores 54.5, with FrontierCode rising from 33.1 to 38.4. Fable high reaches 49.1 on FrontierCode. Sonnet max is the terminal fallback. Fable lacks a vision score, so its visual recommendation is provisional.

Use TB and FC for coding, Auto for tool use, LCR for reading, Know and Halluc for research, Docs and Brief for writing, HLE for difficult reasoning, and Vision for image understanding. Lower Halluc is better. Missing scores and costs remain unknown. Per-test costs use the model pages where available. HLE cost uses the related HLE Diamond evaluation.

The OpenAI extract has 44 rows across nine models. GPT-6 Sol medium was missing. Some models lack LCR or HLE. The command checks availability against the local catalog when present. Fallback order follows the configured model list within a family first, then across families. A fallback is an availability choice and may have different performance. API benchmark dollars do not measure [ChatGPT plan usage](https://learn.chatgpt.com/docs/pricing).
