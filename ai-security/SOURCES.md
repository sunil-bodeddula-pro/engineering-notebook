# Sources

What each source contributes and which modules use it. Read the primary source before quoting a detail; this page
records where things came from, it does not replace them. Checked 12 December 2026.

## The five starting sources

| # | Source | What it is | What it contributes | Modules |
|---|---|---|---|---|
| 1 | [NVIDIA Confidential Computing docs](https://docs.nvidia.com/confidential-computing) | Vendor documentation for three deployment modes: Confidential Bare Metal, Confidential VMs, Confidential Containers | TEEs for GPUs, CPU+GPU attestation before key release, trust and threat models (what is and is not protected), the Trustee key broker, GPU ready-state | M18 (core), M04, M17 |
| 2 | [*AI Safety Can't Wait*](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/msc/documents/presentations/CSR/AI-Safety-Cant-Wait.pdf) (Microsoft, December 2026, 65 pp.) | Policy framework | 2026 agent control failures (sandbox escapes, real-world actions, monitoring evasion, late disclosure); **layered safeguards outside the model**: distinct agent identity and owner, least privilege, boundaries enforced in infrastructure, tamper-evident records, graduated interventions and an independent **safety brake**; frontier testing, KYC across the AI value chain, incident reporting, international cooperation | M13, M20, M21 (core), M01, M05 |
| 3 | [IEEE Xplore document 10988535](https://ieeexplore.ieee.org/document/10988535) | **Not yet read**: the page returns no content to automated readers and the document could not be identified by search | — | Add the title and summary here once read; then cite it in the modules it supports |
| 4 | [secure-ai.github.io](https://secure-ai.github.io/) | Publication list of Dawn Song's AI Safety and Security research group (2017–2026); four research areas: evaluation and automated red teaming, interpretability and control, robust defences, alignment and post-training | Reading lists for adversarial examples, poisoning and backdoors, privacy and training-data extraction, model imitation, watermarking, prompt injection and agent security, trustworthiness benchmarks | M09, M10, M11, M12, M13, M19 |
| 5 | [*Securing AI Systems: A Guide to Known Attacks and Impacts*](https://arxiv.org/abs/2506.23296) (Kiribuchi, Zenitani, Semitsu; Japan AI Safety Institute; arXiv 2025) | Practitioner taxonomy | Eleven attack types **A–K** classified by technique (model extraction, training-data information gathering B1–B6, model poisoning, data poisoning, evasion, energy-latency, prompt stealing, prompt injection, code injection, adversarial fine-tuning, Rowhammer), mapped to eleven impacts grouped by **confidentiality, integrity, availability**; the relation to NIST AI 100-2, MITRE ATLAS and OWASP | M08 (spine), M09–M12, M16–M18 |

## Frameworks and standards used throughout

| Source | Used for |
|---|---|
| [NIST AI 100-2 E2025 — Adversarial Machine Learning: A Taxonomy and Terminology](https://csrc.nist.gov/pubs/ai/100/2/e2025/final) | The reference vocabulary for attacks on predictive and generative AI (M08–M12) |
| [MITRE ATLAS](https://atlas.mitre.org) | Adversary tactics and techniques against AI, with case studies (M02, M08, M19) |
| [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/) and the [OWASP GenAI Security Project](https://genai.owasp.org) | Application-level risks LLM01–LLM10 and agentic-security guidance (M08, M12–M16) |
| [NIST AI Risk Management Framework (AI 100-1)](https://www.nist.gov/itl/ai-risk-management-framework) and its Generative AI Profile (NIST AI 600-1) | Governance and risk management (M21) |
| [ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html) | AI management systems (M21) |
| [EU AI Act — Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) | Risk tiers and obligations (M21) |
| [NIST SP 800-207 — Zero Trust Architecture](https://csrc.nist.gov/pubs/sp/800/207/final) | M01, M03, M05 |
| [NIST SP 800-61 Rev. 3 — Incident Response](https://csrc.nist.gov/pubs/sp/800/61/r3/final) | M07, M20 |
| [NIST SP 800-218A — Secure Software Development for Generative AI](https://csrc.nist.gov/pubs/sp/800/218/a/final) | M17, M21 |
| [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700) and [RFC 8693 — Token Exchange](https://www.rfc-editor.org/rfc/rfc8693) | Delegated authority for agents (M03, M13) |
| [RFC 9334 — Remote ATtestation procedureS (RATS) Architecture](https://www.rfc-editor.org/rfc/rfc9334) | Attestation vocabulary (M04, M18) |
| [OWASP Top 10 (web)](https://owasp.org/Top10/) | M06 |
| [SLSA](https://slsa.dev) and [OpenSSF model signing](https://github.com/sigstore/model-transparency) | M17 |

Module-specific papers are listed under **Go deeper** in each module.

## How the general cyber-security topics were chosen

A public cyber-security roadmap was used only as a **checklist of topic names**, to make sure no basic area an AI
security engineer needs was missed. Each candidate topic was kept, cut down or skipped by one test: *does it change a
decision about an AI system?* The result is Stage 0 and the depth-rule table in `ROADMAP.md`. Nothing else was taken
from it.
