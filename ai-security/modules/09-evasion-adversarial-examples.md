# M09 — Evasion and Adversarial Examples

**Stage 2 · ~7 hours · Prerequisites: M08; basic PyTorch (training a small classifier)**

## Why it matters

In 2013 researchers showed that a tiny, invisible change to an image could make a state-of-the-art classifier
confidently call a school bus an ostrich. A decade of work later, robust models are still much weaker than standard
ones on accuracy, and most proposed defences have been broken. If you deploy a model that makes decisions —
fraud scoring, content moderation, malware detection, document classification, a vision system — someone will try to
craft inputs that slip past it. Jailbreak suffixes for LLMs (M12) are the same idea applied to text.

## Core ideas

### 1. What an adversarial example is

An input changed by a small, deliberate perturbation so that the model's output changes, while a human would see no
meaningful difference. "Small" is usually measured by a norm (L∞: no pixel changes by more than ε; L2: total change
bounded).

Why it works: models are high-dimensional and locally close to linear; many small changes aligned with the gradient
add up to a large change in the output (the explanation in Goodfellow et al., 2015).

### 2. White-box attacks — you have the gradients

- **FGSM** (Fast Gradient Sign Method): one step of size ε in the direction of the sign of the loss gradient. Fast,
  weak, the "hello world".
- **PGD** (Projected Gradient Descent): many small FGSM steps, projected back into the ε-ball each time. The standard
  strong attack and the standard way to evaluate robustness (Madry et al., 2018).
- **Carlini–Wagner**: optimisation-based, finds minimal perturbations; broke many early defences.

### 3. Black-box attacks — you only have queries

- **Transfer attacks**: craft the example on your own substitute model; it often fools the target too, because
  models trained on similar data learn similar boundaries.
- **Score-based**: estimate gradients from the target's output probabilities. This is why **hiding confidence scores
  helps.**
- **Decision-based**: use only the final label; slower, but works against APIs that return a class.

### 4. Beyond pixels

- **Physical attacks**: stickers on stop signs that survive viewing angles and printing (Eykholt et al., 2018).
- **Text**: character swaps, synonym substitution, paraphrase — constrained so meaning is kept (TextAttack).
- **Malware and tabular data**: changes must keep the file working or the record valid — harder, still practical.
- **LLM jailbreak suffixes**: optimised token strings that make aligned models comply (Zou et al., 2023, GCG) — the
  same optimisation idea, in token space.

### 5. Defences, honestly

| Defence | Status |
|---|---|
| **Adversarial training** (train on PGD examples) | The most reliable empirical defence; costs clean accuracy and training time; robust only to the threat model trained on |
| **Certified defences** (randomized smoothing) | Provable guarantee within a radius; small radii, accuracy cost |
| Input preprocessing, "detectors", gradient masking | Usually broken by adaptive attacks (Athalye et al., 2018, *Obfuscated Gradients*) |
| Ensembles of weak defences | Not strong (He et al., 2017) |
| **System design** | Often the best answer: don't let one model's score be the only control; add rate limits, hidden scores, human review for edge cases, monitoring |

**The evaluation rule:** a defence is only credible if it was tested against an **adaptive** attacker who knows the
defence. Most published failures skipped this.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Gradient-based perturbation of an open model | Adversarial training; evaluate with PGD at your ε |
| Score-based black-box attack on an API | Return labels, not probabilities; rate-limit and monitor query patterns |
| Transfer attack from a substitute | Do not rely on secrecy of the model; layer controls |
| Physical-world attack on a vision model | Multiple sensors and models; plausibility checks; human review of anomalies |
| Evasion of a fraud or moderation model | Combine model with rules and behaviour signals; monitor drift in score distributions |

## Lab — Attack and harden a classifier

1. Train a small CNN on MNIST or CIFAR-10 (or a text classifier on a public dataset). Record clean accuracy.
2. Implement FGSM and PGD yourself (≈30 lines each). Plot accuracy against ε.
3. Use the Adversarial Robustness Toolbox (or TextAttack for text) to run the same attacks and compare with yours.
4. Adversarially train with PGD. Report clean and robust accuracy before and after, with 95% confidence intervals.
5. Run a transfer attack: craft examples on your standard model and test them on the robust one.
6. Black-box check: expose only the predicted label through a small API with a rate limit; note how much harder the
   attack becomes.

*Done when:* you have a plot and a table showing the robustness–accuracy trade-off, and you can explain why your
robust model is robust only within the ε you trained on.

## Check yourself

1. Why do small perturbations change a model's output so much?
2. What is the difference between FGSM and PGD, and why is PGD the standard evaluation?
3. How can an attacker with only API access craft adversarial examples?
4. What is an adaptive attack, and why do defences need to be tested against one?
5. How are GCG jailbreak suffixes related to adversarial examples?

## Go deeper

- Szegedy et al., [*Intriguing properties of neural networks*](https://arxiv.org/abs/1312.6199) (2013).
- Goodfellow, Shlens, Szegedy, [*Explaining and Harnessing Adversarial Examples*](https://arxiv.org/abs/1412.6572) (2015).
- Madry et al., [*Towards Deep Learning Models Resistant to Adversarial Attacks*](https://arxiv.org/abs/1706.06083) (2018).
- Athalye, Carlini, Wagner, [*Obfuscated Gradients Give a False Sense of Security*](https://arxiv.org/abs/1802.00420) (2018).
- Liu, Chen, Liu, Song, [*Delving into Transferable Adversarial Examples and Black-box Attacks*](https://arxiv.org/abs/1611.02770) (2017).
- Eykholt et al., [*Robust Physical-World Attacks on Deep Learning Visual Classification*](https://arxiv.org/abs/1707.08945) (2018).
- He et al., [*Adversarial Example Defenses: Ensembles of Weak Defenses are not Strong*](https://arxiv.org/abs/1706.04701) (2017).
- Cohen, Rosenfeld, Kolter, [*Certified Adversarial Robustness via Randomized Smoothing*](https://arxiv.org/abs/1902.02918) (2019).
- Zou et al., [*Universal and Transferable Adversarial Attacks on Aligned Language Models*](https://arxiv.org/abs/2307.15043) (2023).
- Tools: [Adversarial Robustness Toolbox](https://github.com/Trusted-AI/adversarial-robustness-toolbox), [TextAttack](https://github.com/QData/TextAttack), [RobustBench](https://robustbench.github.io/).
