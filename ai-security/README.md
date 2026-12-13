# AI Security — Roadmap and Learning Material

A zero-to-advanced track for engineers who build AI systems and need to secure them. It teaches the **cyber-security
basics that AI security stands on** (only where they matter for AI), then the attacks and defences specific to
models, LLM applications, agents, AI infrastructure and AI governance.

Written December 2026. Interactive version: the AI security track at [interviewkata.com/ai-security](https://interviewkata.com/ai-security/)
(source in [`../site/ai-security/`](../site/ai-security/)), built in batches.

> **AI-prepared, not human-verified.** This roadmap and its learning material were prepared by AI agents from
> published research, standards and vendor documentation (see `SOURCES.md`). No human expert has verified them yet.
> Check the primary source before relying on any detail, and treat the labs as exercises for your own systems only.

## Start here

1. **[ROADMAP.md](ROADMAP.md)** — the stages, the 21 modules + capstone, the time plan, and what is deliberately
   left out of general cyber security.
2. **[modules/](modules/)** — the learning material, one file per module, in order.
3. **[SOURCES.md](SOURCES.md)** — the primary sources behind the material and what each one contributes.

## How each module is built

| Section | What it gives you |
|---|---|
| **Why it matters** | The failure this module prevents, in one or two paragraphs |
| **Core ideas** | The concepts, explained in plain words, with the AI angle on each |
| **Attacks and defences** | A table you can use as a checklist in design reviews |
| **Lab** | Something to build or break on your own machine, with done criteria |
| **Check yourself** | Questions you should answer without notes before moving on |
| **Go deeper** | Primary sources only: papers, standards, official docs |

## Rules for the labs

- Attack only systems you own or are explicitly allowed to test: your local models, your own apps, intentionally
  vulnerable training targets. Never point a lab at a third-party service.
- Use synthetic or public data. Never real personal, financial or health data.
- Write a short note after every lab: what you tried, what worked, what you measured.

## Layout

```
ai-security/
├── README.md       ← this page
├── ROADMAP.md      ← stages, modules, time plan
├── SOURCES.md      ← sources and what each contributes
└── modules/        ← 01 … 21 + 22 capstone
```

## Provenance

This roadmap and its material were written from primary sources (papers, standards, vendor documentation; see
`SOURCES.md`). The stage structure, module order, explanations, labs and questions are original. A public
cyber-security roadmap was consulted only as a checklist of which general topics exist; no text, diagram, grouping or
ordering was taken from it. Terms such as "prompt injection", "membership inference" or "zero trust" are ordinary
industry vocabulary. When you extend this material, write in your own words and cite the primary source.
