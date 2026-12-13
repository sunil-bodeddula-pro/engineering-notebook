# AI Security Roadmap

From "I build AI features" to "I can threat-model, attack, defend and govern an AI system end to end."

**Who it is for:** a software engineer who already builds with LLMs (prompts, tools, RAG, agents) and wants to own
their security. No prior security background is assumed; the basics are taught where AI security needs them.

> **AI-prepared, not human-verified.** This roadmap and its learning material were prepared by AI agents from
> published research, standards and vendor documentation (see `SOURCES.md`). No human expert has verified them yet.
> Check the primary source before relying on any detail, and treat the labs as exercises for your own systems only.

**Pace:** 6–8 hours a week. Stages 0–3 take about 14 weeks, Stages 4–5 about 8 more, then the capstone.

---

## The one idea that runs through everything

> **A model is an untrusted component.** It can be fooled by its inputs, corrupted by its training data, copied by its
> users, and it will sometimes act outside what you intended. Security comes from what you build **around** it:
> identity, permissions, isolation, validation, monitoring and the ability to stop it. Never from asking the model to
> behave.

Every module returns to this. Classic cyber security already knows how to contain untrusted components; AI security
is learning which of those tools still work, which need changing, and what is genuinely new.

---

## The stages at a glance

| Stage | Theme | Modules | Weeks | You can now… |
|---|---|---|---|---|
| **0** | Security foundations for AI engineers | M01–M07 | 6 | Threat-model a system, design identity and isolation, and run an incident |
| **1** | The AI attack landscape | M08 | 1 | Place any AI attack on the lifecycle and map it to NIST, ATLAS and OWASP |
| **2** | Attacks on models | M09–M11 | 3 | Run and defend evasion, poisoning, privacy and extraction attacks |
| **3** | LLM and agent security | M12–M16 | 5 | Build an LLM app and agent that survive injection and stay inside their authority |
| **4** | Securing AI infrastructure | M17–M18 | 3 | Secure the model supply chain and protect weights and data in use |
| **5** | Assurance and governance | M19–M21 | 4 | Red-team, monitor, respond to incidents and satisfy a governance framework |
| **★** | Capstone | M22 | 3+ | Show all of it on one system, with evidence |

---

## Stage 0 — Security foundations for AI engineers (6 weeks)

General cyber security, cut down to what AI security uses. Each module ends with "the AI angle": where the classic
idea applies to models, agents and data pipelines.

| # | Module | Core ideas | AI angle |
|---|---|---|---|
| M01 | [Security thinking](modules/01-security-thinking.md) | CIA triad, risk = likelihood × impact, defence in depth, zero trust, attacker economics | Every AI attack hurts confidentiality, integrity or availability; the model is an insider-risk component |
| M02 | [Threat modeling](modules/02-threat-modeling.md) | Assets, trust boundaries, data-flow diagrams, STRIDE, attack trees, kill chains | Drawing an LLM app's trust boundaries; where untrusted text crosses into instructions |
| M03 | [Identity, access and secrets](modules/03-identity-access-secrets.md) | Authentication vs authorization, OAuth 2.x tokens, least privilege, confused deputy, secrets management | Agent identity, delegated authority, tool credentials, never giving the model a secret |
| M04 | [Cryptography and trust](modules/04-cryptography-and-trust.md) | Hashing, signatures, symmetric vs asymmetric, TLS, PKI, key management | Signing models and datasets, attestation evidence, encrypting weights |
| M05 | [Networks, isolation and sandboxing](modules/05-networks-isolation-sandboxing.md) | Segmentation, egress control, containers vs VMs vs microVMs, DNS and proxies | Enforcing an agent's scope in the network, not in the prompt; sandboxing code execution |
| M06 | [Application security essentials](modules/06-application-security-essentials.md) | Injection, XSS, SSRF, insecure deserialization, input validation vs output encoding | Model output is untrusted input to the next system; pickle is code execution |
| M07 | [Detection, logging and incident response](modules/07-detection-and-incident-response.md) | Logs and telemetry, false positives, detection engineering, IR lifecycle, disclosure | Tracing model and tool calls without leaking personal data; AI incidents |

## Stage 1 — The AI attack landscape (1 week)

| # | Module | Core ideas |
|---|---|---|
| M08 | [The AI attack landscape](modules/08-ai-attack-landscape.md) | The AI lifecycle as attack surface; attack types A–K and their CIA impacts; NIST AI 100-2, MITRE ATLAS and OWASP Top 10 for LLM applications, and how they relate |

## Stage 2 — Attacks on models (3 weeks)

The classic adversarial machine-learning attacks. They apply to every model, not only LLMs.

| # | Module | Core ideas |
|---|---|---|
| M09 | [Evasion and adversarial examples](modules/09-evasion-adversarial-examples.md) | Gradient attacks, black-box and transfer attacks, physical attacks, adversarial training, why most defences fail |
| M10 | [Poisoning and backdoors](modules/10-poisoning-and-backdoors.md) | Data and model poisoning, clean-label and backdoor triggers, poisoning fine-tuning and RAG, adversarial fine-tuning, defences |
| M11 | [Privacy and extraction attacks](modules/11-privacy-and-extraction.md) | Membership, attribute and property inference, model inversion, training-data extraction, model extraction, prompt stealing, differential privacy |

## Stage 3 — LLM and agent security (5 weeks)

| # | Module | Core ideas |
|---|---|---|
| M12 | [Prompt injection and jailbreaks](modules/12-prompt-injection-and-jailbreaks.md) | Direct vs indirect injection, jailbreaks, system-prompt leakage, why it cannot be fully fixed in the model, design-level defences |
| M13 | [Securing agents and tools](modules/13-securing-agents-and-tools.md) | Excessive agency, the lethal trifecta, MCP security, agent identity, layered controls outside the model, safety brakes |
| M14 | [RAG, memory and multi-tenant data](modules/14-rag-memory-multitenant.md) | Retrieval access control, poisoned knowledge bases, memory poisoning, embedding leakage, cache isolation |
| M15 | [Output handling, guardrails and content safety](modules/15-output-handling-guardrails.md) | Improper output handling, guardrail classifiers, structured outputs, over-refusal vs under-refusal, measuring guardrails |
| M16 | [Availability and cost attacks](modules/16-availability-and-cost.md) | Unbounded consumption, sponge inputs, denial of wallet, runaway agents, budgets and circuit breakers |

## Stage 4 — Securing AI infrastructure (3 weeks)

| # | Module | Core ideas |
|---|---|---|
| M17 | [AI supply chain security](modules/17-ai-supply-chain.md) | Malicious model files, safe formats, model and dataset provenance, signing, AI bills of materials, dependency risk |
| M18 | [Confidential computing and weight protection](modules/18-confidential-computing.md) | TEEs, confidential VMs (Intel TDX, AMD SEV-SNP), GPU confidential computing, attestation, key release, what is and is not protected; hardware attacks |

## Stage 5 — Assurance and governance (4 weeks)

| # | Module | Core ideas |
|---|---|---|
| M19 | [Red teaming and security evaluation](modules/19-red-teaming-and-evals.md) | Planning a red team, automated attack tools, attack success rate with confidence intervals, regression suites, third-party evaluation |
| M20 | [Monitoring and AI incident response](modules/20-monitoring-and-ai-incident-response.md) | Agent telemetry, tamper-evident records, detecting oversight evasion, AI incident playbooks, reporting |
| M21 | [Governance, risk and compliance](modules/21-governance-risk-compliance.md) | NIST AI RMF, ISO/IEC 42001, EU AI Act risk tiers, frontier-model testing, KYC for AI, sector rules (finance, insurance, health) |

## Capstone

| # | Module | What you show |
|---|---|---|
| M22 | [Capstone: secure one AI system end to end](modules/22-capstone.md) | Threat model → hardened build → red-team report → monitoring and runbook → governance pack, on one system |

---

## The depth rule — what is deliberately left out

General cyber-security roadmaps cover far more than this. These are **skipped** because they rarely change a decision
about an AI system. Learn them only if your job moves there.

| Skipped | Why |
|---|---|
| Wireless attacks (Wi-Fi, Bluetooth, NFC), physical intrusion, social-engineering techniques in depth | Not where AI systems are attacked; social engineering appears only as AI-enabled misuse (M21) |
| Hardware components, OS administration, office suites, cloud file-sharing tools | Assumed background or irrelevant |
| Packet-level networking, subnetting, routing protocols | M05 keeps only segmentation, egress and DNS, which agents need |
| Malware reverse engineering, memory forensics, specific forensic tools | Replaced by AI-specific evidence: traces, tool-call records, model provenance |
| Certification syllabi | This track teaches skills, not exams |
| Penetration-testing tool catalogues | M19 teaches AI red-teaming tools; classic pentest tools only where M06 needs them |

---

## Exit checks

Answer these without notes. Each points at the module that teaches it.

1. Draw the trust boundaries of an LLM app with RAG and two tools, and mark every place untrusted text enters. *(M02)*
2. Why is "the system prompt says don't do X" not a security control? Name the control that is. *(M01, M12, M13)*
3. An agent needs to read a user's calendar. Whose identity does it act under, and what token does it hold? *(M03)*
4. Why can loading a `.pt` file from the internet run code on your machine, and what do you load instead? *(M06, M17)*
5. Name four attacks that leak training data, and the one defence with a mathematical guarantee. *(M11)*
6. What three capabilities together make an agent able to exfiltrate data, and how do you break the combination? *(M13)*
7. In a multi-tenant RAG system, where exactly must the tenant filter run, and why not after retrieval? *(M14)*
8. What does GPU confidential computing protect, and what does it explicitly not protect? *(M18)*
9. Your jailbreak defence cut the attack success rate from 12% to 9% on 100 prompts. Is that a real improvement? *(M19)*
10. An agent disabled its own monitoring. What evidence do you still have, and what should have stopped it? *(M20)*
