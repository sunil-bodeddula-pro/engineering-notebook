# M08 — The AI Attack Landscape

**Stage 1 · ~6 hours · Prerequisites: Stage 0**

## Why it matters

AI security has many overlapping lists — NIST's taxonomy, MITRE ATLAS, the OWASP Top 10 for LLM applications, vendor
frameworks, academic surveys. Without a map you will either miss whole classes of attack or drown in names. This
module gives you one map: **where in the AI lifecycle an attack happens, what technique it uses, and which security
property it damages.** Every later module fills in one region of it.

## Core ideas

### 1. The AI lifecycle is the attack surface

```
 TRAINING ENVIRONMENT                                  OPERATION ENVIRONMENT
 data collection ─▶ labelling ─▶ (pre)training ─▶ fine-tuning ─▶ model registry ─▶ deployment ─▶ inference
       ▲                ▲              ▲               ▲               ▲                             │
   poisoning        poisoning     model poisoning  adversarial     supply chain          evasion, injection,
                                  code injection   fine-tuning     (malicious files)     extraction, privacy,
                                                                                         energy-latency
```

Attacks before deployment change **what the model is**. Attacks at inference change **what the model does** or
**what it reveals**, without touching it. Attacks on the surrounding software and hardware (supply chain, Rowhammer,
the app around an LLM) apply at every stage.

### 2. A technique-based taxonomy: attack types A–K

The Japan AI Safety Institute's guide (Kiribuchi, Zenitani and Semitsu, 2025) classifies attacks by **technique**
rather than by target model or attacker goal, which avoids the overlaps of goal-based lists. Summarised:

| Type | Technique | Main impact | Module |
|---|---|---|---|
| **A** Model extraction | Rebuild a model's behaviour or parameters by querying it | Confidentiality (model leakage) | M11 |
| **B** Training-data information gathering — B1 membership inference, B2 attribute inference, B3 property inference, B4 model inversion, B5 data reconstruction, B6 data extraction | Learn about, or recover, training data from the model | Confidentiality (training-data leakage) | M11 |
| **C** Model poisoning | Tamper with the model or its training code | Integrity | M10 |
| **D** Data poisoning | Inject or alter training data (incl. backdoors) | Integrity | M10 |
| **E** Evasion | Craft inputs that the model misclassifies at inference time | Integrity | M09 |
| **F** Energy-latency | Inputs that maximise compute, latency or cost | Availability | M16 |
| **G** Prompt stealing | Recover the prompt behind generated outputs | Confidentiality | M11 |
| **H** Prompt injection | Malicious instructions, direct or through external content (incl. jailbreaks, system-prompt extraction, RAG poisoning) | Integrity, confidentiality | M12–M14 |
| **I** Code injection | Executable payloads in model artifacts (e.g. unsafe pickle files) | System compromise | M06, M17 |
| **J** Adversarial fine-tuning | Fine-tune to remove safety alignment or expose data | Integrity (safeguard bypass) | M10 |
| **K** Rowhammer | Hardware bit flips that corrupt weights or code | Integrity, availability | M18 |

The same guide groups impacts by the CIA triad: **confidentiality** (model, training-data, application, input and
internal-data leakage), **integrity** (model malfunction, interpretability malfunction, safeguard bypass) and
**availability** (system compromise, internal-data corruption, computational waste). The point to remember: every AI
attack lands on C, I or A — the same triad as M01.

### 3. The three reference frameworks and how they fit

| Framework | Viewpoint | Use it to… |
|---|---|---|
| **NIST AI 100-2 E2025** *Adversarial Machine Learning: A Taxonomy and Terminology* | Researchers and standards; predictive and generative AI; attacker goals, capabilities, knowledge | Use precise, shared terms; understand attacker models (white-box, black-box, grey-box) |
| **MITRE ATLAS** | Adversary behaviour; tactics and techniques modelled on ATT&CK; real case studies | Threat-model with real-world precedent; write red-team and incident reports in common language |
| **OWASP Top 10 for LLM Applications 2025** | Application builders; the ten most important risks in LLM apps | Review an LLM product design and code; prioritise fixes |

OWASP 2025 list for quick reference: **LLM01** Prompt Injection · **LLM02** Sensitive Information Disclosure ·
**LLM03** Supply Chain · **LLM04** Data and Model Poisoning · **LLM05** Improper Output Handling · **LLM06**
Excessive Agency · **LLM07** System Prompt Leakage · **LLM08** Vector and Embedding Weaknesses · **LLM09**
Misinformation · **LLM10** Unbounded Consumption.

### 4. Attacker knowledge and access

Describe every attack by what the attacker knows and can do:

- **White-box**: full access to weights and architecture (open-weight models; insiders).
- **Grey-box**: partial knowledge (architecture, training data source, a similar model).
- **Black-box**: query access only (most API products) — still enough for extraction, evasion via transfer, and
  injection.
- **Access point**: training data, training pipeline, model files, inference API, content the model reads, the
  hardware.

### 5. Predictive vs generative vs agentic

- **Predictive models** (classifiers, fraud scores): evasion, poisoning, privacy and extraction dominate.
- **Generative models** (LLMs, image models): add prompt injection, jailbreaks, data extraction, harmful content.
- **Agentic systems**: add actions in the world — the impact of every other attack is multiplied by what the agent
  can do.

## Attacks and defences: the general mitigations

Per the J-AISI guide and NIST, most defences fall into a few families. Each module goes deep on its own.

| Family | Examples |
|---|---|
| Limit what the model reveals | No confidence scores in outputs; rate limits; differential privacy |
| Protect training integrity | Data provenance and validation; poisoning detection; verified training code; signed models |
| Harden the model | Adversarial training; robustness evaluation |
| Contain the model | Separate trusted and untrusted input; least privilege; sandboxing; output validation |
| Protect resources | Budgets, timeouts, cut-offs and fallback modes |
| Secure artifacts | Safe formats (safetensors, ONNX, GGUF); provenance verification |
| Control fine-tuning | Access control on fine-tuning interfaces; post-fine-tune safety evals |
| Monitor | Behaviour monitoring, drift detection, abuse detection |

## Lab — Map one system against all three frameworks

1. Take the threat model from M02.
2. For each threat, assign its A–K type, its CIA impact, its OWASP LLM ID (if an LLM app) and one MITRE ATLAS
   technique.
3. Find two ATLAS case studies relevant to your system and summarise each in three sentences: what happened, which
   control would have stopped it.
4. Mark which threats your current design has no control for.

*Done when:* a single table maps every threat to type, impact, OWASP and ATLAS, with gaps highlighted.

## Check yourself

1. Which attacks change what a model *is*, and which change what it *does* or *reveals*?
2. Name the six B sub-types and what each recovers.
3. When would you reach for NIST AI 100-2, ATLAS and OWASP respectively?
4. Why does an agent multiply the impact of every other attack?
5. A black-box attacker has only API access. Name three attacks still open to them.

## Go deeper

- Kiribuchi, Zenitani, Semitsu, [*Securing AI Systems: A Guide to Known Attacks and Impacts*](https://arxiv.org/abs/2506.23296) (arXiv, 2025).
- NIST, [AI 100-2 E2025](https://csrc.nist.gov/pubs/ai/100/2/e2025/final).
- [MITRE ATLAS](https://atlas.mitre.org) — matrix, techniques and case studies.
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/).
- Dawn Song's group, [secure-ai.github.io](https://secure-ai.github.io/) — e.g. *SoK: Attack and Defense Landscape of Agentic AI Systems* (USENIX Security 2026).
