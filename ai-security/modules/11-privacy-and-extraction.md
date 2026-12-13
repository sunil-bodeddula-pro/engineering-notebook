# M11 — Privacy and Extraction Attacks

**Stage 2 · ~7 hours · Prerequisites: M08; basic probability (softmax, likelihood)**

## Why it matters

A trained model is a compressed summary of its training data — and summaries leak. Models memorise rare strings
(phone numbers, keys, medical notes), reveal whether a person's record was used, and can be copied through their
API. For anyone building on financial, insurance or health data, these attacks turn a model into a data breach and a
regulatory problem. And a model you spent months training can be cloned for a fraction of the cost by someone who
only has query access.

## Core ideas

### 1. Attacks on training data (J-AISI type B)

| Attack | Question the attacker answers | Example |
|---|---|---|
| **B1 Membership inference** | Was this exact record in the training set? | "Was this patient in the cancer model's training data?" — itself sensitive |
| **B2 Attribute inference** | Given part of a record, what is the sensitive rest? | Infer income from the other fields a credit model saw |
| **B3 Property inference** | What is true of the dataset as a whole? | "What share of training records came from one hospital?" |
| **B4 Model inversion** | What does a typical input for this class look like? | Reconstruct a recognisable face for a name in a face classifier |
| **B5 Data reconstruction** | Rebuild specific training samples | Recover training images from gradients or parameters |
| **B6 Data extraction** | Get the model to output memorised training text | LLMs emitting names, emails, code with keys verbatim (Carlini et al., 2021) |

**How membership inference works, in one line:** models are more confident (lower loss) on data they trained on.
Compare the model's confidence on a record against reference ("shadow") models trained with and without it (Shokri et
al., 2017; the stronger likelihood-ratio attack, LiRA, Carlini et al., 2022).

**Why LLMs memorise:** repeated and rare sequences are memorised most. Duplicated training data greatly increases
extraction risk; deduplication reduces it (Kandpal et al., 2022). Larger models memorise more.

### 2. Attacks on the model itself

- **Model extraction (type A)**: query an API and train a copy on the answers (Tramèr et al., 2016). For LLMs,
  "distillation" by a competitor is the commercial version; parts of a production model's parameters (the final
  projection layer) have even been recovered through the API (Carlini et al., 2024). Imitation can copy style more
  easily than capability (Gudibande et al., 2023, *The False Promise of Imitating Proprietary LMs*).
- **Prompt stealing (type G)**: recover the prompt that produced an output (common for image models) — and its
  cousin, **system-prompt leakage** (OWASP LLM07), where users simply ask the app to reveal its instructions.

### 3. Differential privacy (DP) — the defence with a guarantee

DP promises that the model's behaviour would be almost the same whether or not any single record was in the training
data, quantified by **ε** (smaller = more private). **DP-SGD** (Abadi et al., 2016) clips each example's gradient and
adds noise during training. Costs: some accuracy, more compute, and the need to choose and justify ε. DP is the only
defence here with a mathematical bound; everything else lowers risk without proving it.

### 4. Other defences

| Defence | Helps against |
|---|---|
| Return labels, not probabilities; round scores | Membership inference, score-based extraction |
| Rate limits, query monitoring, terms that forbid distillation | Model extraction |
| Deduplicate training data; remove secrets and personal data before training | Data extraction |
| Output filters for personal-data and secret patterns | Data extraction (partial) |
| Never put real secrets or personal data in system prompts; assume the prompt will leak | Prompt stealing / system-prompt leakage |
| Watermarking models and outputs | Proving theft after the fact (signal, not prevention) |
| Do not fine-tune on raw personal data; minimise and pseudonymise first | All type-B attacks |

## The privacy-law angle

Under GDPR-style laws, a model that can reveal personal data may itself hold personal data, which affects deletion
requests ("machine unlearning" is still immature), purpose limits and breach reporting. For health data (HIPAA) and
payment data (PCI DSS), treat models trained on regulated data as regulated assets.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Membership inference on a model trained on sensitive records | DP training; label-only outputs; minimise training data |
| LLM regurgitates memorised personal data or keys | Dedup; scrub secrets and personal data before training; output scanning |
| Competitor distils your model through the API | Rate limits; abuse detection on query patterns; contractual controls; watermarking |
| User extracts the system prompt | Assume it is public; no secrets in it; enforce rules in code |
| Fine-tuned model leaks customer data to other customers | One fine-tune per tenant, or none on raw tenant data; DP; extraction tests before release |

## Lab — Membership inference and DP

1. Train a small model on a public tabular dataset (e.g. a census-income or synthetic patient dataset) with a train
   and held-out split. Deliberately overfit a little.
2. Implement a loss-threshold membership inference attack. Report the attack's true-positive rate at a low
   false-positive rate (e.g. 1%) — not just accuracy.
3. Retrain with DP-SGD using Opacus at two ε values. Report model accuracy and attack success for each.
4. LLM part: with a small local model, insert a fake "secret" (a made-up API key) many times into a tiny fine-tuning
   set; fine-tune; try to extract it with prefix prompts. Then deduplicate and repeat.
5. Ask your own LLM app to reveal its system prompt using five techniques; record which work.

*Done when:* you have a table of accuracy vs attack success across ε values, and you can explain what ε you would
accept for your domain and why.

## Check yourself

1. What signal does membership inference exploit?
2. Why is "was this person in the training set?" sensitive on its own?
3. Why does duplicated training data increase extraction risk?
4. What does ε mean in differential privacy, and what does DP cost?
5. Why should a system prompt be treated as public?

## Go deeper

- Shokri, Stronati, Song, Shmatikov, [*Membership Inference Attacks Against Machine Learning Models*](https://arxiv.org/abs/1610.05820) (2017).
- Carlini et al., [*Membership Inference Attacks From First Principles*](https://arxiv.org/abs/2112.03570) (LiRA, 2022).
- Fredrikson, Jha, Ristenpart, *Model Inversion Attacks that Exploit Confidence Information* (ACM CCS 2015).
- Carlini et al., [*The Secret Sharer*](https://arxiv.org/abs/1802.08232) (2019) and [*Extracting Training Data from Large Language Models*](https://arxiv.org/abs/2012.07805) (2021).
- Nasr et al., [*Scalable Extraction of Training Data from (Production) Language Models*](https://arxiv.org/abs/2311.17035) (2023).
- Kandpal, Wallace, Raffel, [*Deduplicating Training Data Mitigates Privacy Risks in Language Models*](https://arxiv.org/abs/2202.06539) (2022).
- Tramèr et al., [*Stealing Machine Learning Models via Prediction APIs*](https://arxiv.org/abs/1609.02943) (2016).
- Carlini et al., [*Stealing Part of a Production Language Model*](https://arxiv.org/abs/2403.06634) (2024).
- Gudibande et al., [*The False Promise of Imitating Proprietary Language Models*](https://arxiv.org/abs/2305.15717) (2023).
- Abadi et al., [*Deep Learning with Differential Privacy*](https://arxiv.org/abs/1607.00133) (2016); [Opacus](https://opacus.ai/).
- Dwork and Roth, *The Algorithmic Foundations of Differential Privacy* (2014), chapters 1–3.
