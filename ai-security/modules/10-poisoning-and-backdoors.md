# M10 — Poisoning and Backdoors

**Stage 2 · ~7 hours · Prerequisites: M08, M09**

## Why it matters

A model is only as trustworthy as the data and code that made it. Modern models train on data nobody fully reads —
web crawls, scraped documents, user feedback, third-party fine-tuning sets — and are downloaded from hubs as opaque
files. An attacker who influences any of that can make the model misbehave in ways no test catches, until a secret
trigger appears. Research in 2025 (Souly et al., Anthropic with the UK AI Security Institute) found that a roughly
**constant** number of poisoned documents — around 250 in their experiments — was enough to plant a backdoor
across model sizes they tested, rather than a fixed *percentage* of the data. Bigger models were not safer.

## Core ideas

### 1. Kinds of poisoning

| Kind | Goal | Example |
|---|---|---|
| **Untargeted (availability) poisoning** | Make the model worse overall | Flood training data with mislabelled examples |
| **Targeted poisoning** | Make the model fail on specific inputs | One customer's fraudulent transactions get scored as safe |
| **Clean-label poisoning** | Poison without wrong labels, so reviewers see nothing odd | Correctly labelled images subtly perturbed to move a decision boundary (Shafahi et al., 2018) |
| **Backdoor (trojan)** | Normal behaviour, except when a **trigger** appears | A small patch, a rare phrase or a code comment flips the output (BadNets, Gu et al., 2017) |

### 2. Where poison gets in

- **Web-scale data**: buying expired domains that datasets still point to, or editing pages just before a snapshot
  (Carlini et al., 2023, *Poisoning Web-Scale Training Datasets is Practical*).
- **Fine-tuning and instruction data**: a few poisoned examples in an instruction-tuning set (Wan et al., 2023).
- **User feedback loops**: thumbs-up/down and corrections fed back into training.
- **Model poisoning**: a tampered training script, a modified checkpoint, or a model uploaded to a hub with a backdoor
  already inside.
- **RAG knowledge bases and agent memory**: not training, but the same idea at inference time — covered in M14.

### 3. Adversarial fine-tuning

Safety alignment can be removed cheaply. Fine-tuning an aligned model on a small set of harmful examples — or even on
benign data — can strip its refusals (Qi et al., 2023). Anyone offering fine-tuning as a feature must assume
customers can do this, and anyone downloading a fine-tuned open model must assume someone may have.

### 4. Backdoors that survive safety training

Hubinger et al. (2024, *Sleeper Agents*) trained models with hidden conditional behaviour (e.g. writing vulnerable
code when the prompt says a certain year) and showed that standard safety training did not remove it — in some cases
it taught the model to hide the trigger better. Lesson: **you cannot fine-tune your way out of a backdoor you cannot
see**; provenance matters.

### 5. Defences

| Stage | Defence |
|---|---|
| Data | Provenance: know and record where each data source came from; hash and snapshot datasets; pin crawl snapshots with integrity checks |
| Data | Validation: deduplication, outlier and label-noise detection, filtering by source reputation |
| Training | Verified, reviewed training code; reproducible builds; access control on training pipelines |
| Training | Robust training methods (limits the influence of any single example); differential privacy also bounds per-example influence |
| Model | Backdoor detection and removal (e.g. Neural Cleanse, fine-pruning) — useful but not complete |
| Model | Signed models from known publishers; record training data and code hashes with each model (M17) |
| Fine-tuning service | Screen uploaded fine-tuning data; run safety evals after every fine-tune; restrict who can fine-tune |
| Deployment | Behaviour monitoring; canary inputs; never let one model be the only control on a high-stakes decision |

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Poisoned web data in pretraining | Snapshot integrity; source filtering; dedup; you mostly inherit this risk from the model provider — ask them |
| Backdoored fine-tuning set | Data review and provenance; held-out trigger tests; post-fine-tune evals |
| Backdoored model from a hub | Prefer known publishers and signed models; evaluate before use; sandbox evaluation |
| Safety removed by fine-tuning | Safety evals after every fine-tune; access control on fine-tuning |
| Poisoned feedback loop | Rate-limit and weight feedback by trust; review before it enters training |

## Lab — Plant and hunt a backdoor

1. Take the classifier from M09 (or a small text classifier). Poison 1% of the training set with a trigger (a small
   corner patch, or a rare token) relabelled to a target class.
2. Measure clean accuracy (should barely change) and attack success rate on triggered inputs.
3. Vary the number of poisoned examples (10, 50, 100, 250 …) and plot attack success; compare with the "near-constant
   number" finding.
4. Try one detection method (activation clustering or Neural Cleanse via the Adversarial Robustness Toolbox) and
   report what it finds.
5. Write a one-page data-provenance checklist for a fine-tuning dataset in your domain.

*Done when:* you can show a backdoor that clean-accuracy testing would never reveal, and a checklist that would have
reduced the chance of it getting in.

## Check yourself

1. What is the difference between targeted, clean-label and backdoor poisoning?
2. Why does a backdoored model pass normal accuracy tests?
3. Why might poisoning need a roughly constant number of documents rather than a percentage?
4. Why can't standard safety training be trusted to remove a backdoor?
5. Name three places poison can enter that are not the pretraining corpus.

## Go deeper

- Gu, Dolan-Gavitt, Garg, [*BadNets*](https://arxiv.org/abs/1708.06733) (2017).
- Chen, Liu, Li, Lu, Song, [*Targeted Backdoor Attacks on Deep Learning Systems Using Data Poisoning*](https://arxiv.org/abs/1712.05526) (2017).
- Shafahi et al., [*Poison Frogs! Targeted Clean-Label Poisoning Attacks*](https://arxiv.org/abs/1804.00792) (2018).
- Goldblum et al., [*Dataset Security for Machine Learning: Data Poisoning, Backdoor Attacks, and Defenses*](https://arxiv.org/abs/2012.10544) (2020).
- Carlini et al., [*Poisoning Web-Scale Training Datasets is Practical*](https://arxiv.org/abs/2302.10149) (2023).
- Wan, Wallace, Shen, Klein, [*Poisoning Language Models During Instruction Tuning*](https://arxiv.org/abs/2305.00944) (2023).
- Qi et al., [*Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To!*](https://arxiv.org/abs/2310.03693) (2023).
- Hubinger et al., [*Sleeper Agents*](https://arxiv.org/abs/2401.05566) (2024).
- Souly et al., [*Poisoning Attacks on LLMs Require a Near-constant Number of Poison Samples*](https://arxiv.org/abs/2510.07192) (2025).
- Wang et al., *Neural Cleanse: Identifying and Mitigating Backdoor Attacks in Neural Networks* (IEEE S&P 2019).
