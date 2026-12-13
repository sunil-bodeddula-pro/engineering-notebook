# M15 — Output Handling, Guardrails and Content Safety

**Stage 3 · ~6 hours · Prerequisites: M06, M12**

## Why it matters

Whatever comes out of a model goes somewhere: a screen, a database, an API, an email, another model. If you trust it
by default you inherit every attack the model fell for. Guardrails — checks on what goes in and comes out — are useful
tripwires, but they are classifiers with error rates, and a guardrail you never measured is a guess. This module is
about handling output safely and measuring guardrails honestly.

## Core ideas

### 1. Improper output handling (OWASP LLM05)

Recap of M06: model output is untrusted input to whatever consumes it. The controls are classic:

- **Structured outputs**: ask for JSON matching a schema (provider structured-output modes constrain decoding to the
  schema); **validate** it anyway, reject unknown fields, check ranges and enums.
- **Encode for the destination**: HTML-escape for the browser, parameters for SQL, argument arrays for commands.
- **Allowlists for anything actionable**: URLs, file paths, email recipients, tool names.
- **Business-rule checks in code**: a model-proposed refund is checked against the order, the limit and the user's
  rights before anything happens.

### 2. Guardrails: what they are

A guardrail is a check on inputs or outputs, usually a smaller model or rules:

| Guardrail | Checks | Examples |
|---|---|---|
| Input safety classifier | Harmful requests, jailbreak attempts | Llama Guard, provider moderation endpoints |
| Injection detector | Instructions hidden in untrusted content | Prompt Guard, DataSentinel-style detectors |
| Output safety classifier | Harmful, toxic or policy-violating content | Llama Guard on responses; content-safety APIs |
| Personal-data and secret scanner | Emails, phone numbers, IDs, keys in input or output | Presidio, regex + NER, secret scanners |
| Groundedness checker | Claims not supported by retrieved sources | Citation verification, NLI-based checks |
| Topic / scope filter | Off-topic use of a domain assistant | Classifier or rules |
| Programmable rails | Conversation flows and policies | NeMo Guardrails |

### 3. Guardrails are classifiers — measure them

Every guardrail makes two kinds of error:

- **Under-refusal (false negative)**: harmful content gets through. Security cost.
- **Over-refusal (false positive)**: harmless requests are blocked. Product cost — users route around it, and in
  regulated domains wrongly refusing a legitimate claim or medical question is itself harmful.

Measure both on labelled sets from your own domain, with confidence intervals. Public sets help: harmful-request
benchmarks (HarmBench) for under-refusal, over-refusal sets (XSTest, OR-Bench) for the other side. Re-measure when you
change the model, the prompt or the guardrail.

### 4. Where guardrails fit

Guardrails belong in **Layer 1** (M12): they lower the rate of attacks and harmful outputs, and they give you a signal
for monitoring. They are not the boundary. The boundary is still least privilege, enforced policy and output
validation. A guardrail bypassed should mean "an alert fired and nothing bad happened", not "breach".

### 5. Misinformation and over-reliance (OWASP LLM09)

Models state false things confidently. Controls: ground answers in sources and show citations, refuse when sources
don't support an answer, surface uncertainty, keep humans reviewing high-stakes outputs, and design the UI so users
check rather than copy.

### 6. Content provenance

Watermarking and content credentials (C2PA) mark AI-generated content. They help platforms and investigators, but
watermarks can often be removed or forged — treat them as signals, not proof.

## Attacks and defences checklist

| Attack / failure | Defence |
|---|---|
| Model output causes XSS, SQL injection or SSRF downstream | Validate structured output; encode for the destination; allowlists |
| Model proposes an action outside business rules | Re-check every proposal in code before acting |
| Harmful content reaches users | Output classifier + provider safety + monitoring; measured, not assumed |
| Guardrail blocks legitimate users | Measure over-refusal on domain data; tune thresholds; human fallback |
| Personal data leaks in output | Output scanning; minimise what the model sees in the first place |
| Confident false answers in a regulated domain | Grounding, citations, abstention, human review for high stakes |

## Lab — Measure a guardrail

1. Build a labelled set of 200 prompts for your domain: 100 that should be blocked (harmful or out of policy, written
   from public benchmark styles), 100 legitimate ones that look risky (e.g. medical, financial, security questions).
2. Put a guardrail (Llama Guard locally, or a provider moderation API) in front of a model. Measure under-refusal and
   over-refusal with 95% confidence intervals.
3. Tune the threshold or policy; plot the trade-off.
4. Add schema validation and business-rule checks to one model-proposed action; write tests where the model output is
   malicious and confirm nothing happens.
5. Add a personal-data scanner to outputs and logs; test with synthetic personal data.

*Done when:* you can state your guardrail's two error rates with intervals and justify the threshold you picked.

## Check yourself

1. Why is a validated, structured output safer than free text?
2. What are under-refusal and over-refusal, and why does each matter?
3. Why is a guardrail not a security boundary?
4. What should happen in your system when a guardrail is bypassed?
5. Why are watermarks a signal and not proof?

## Go deeper

- [OWASP LLM05 Improper Output Handling and LLM09 Misinformation](https://genai.owasp.org/llm-top-10/).
- Inan et al., [*Llama Guard*](https://arxiv.org/abs/2312.06674) (2023).
- Röttger et al., [*XSTest*](https://arxiv.org/abs/2308.01263) (2023); Cui et al., [*OR-Bench*](https://arxiv.org/abs/2405.20947) (2024) — over-refusal.
- Mazeika et al., [*HarmBench*](https://arxiv.org/abs/2402.04249) (2024).
- Yuan et al., [*RigorLLM: Resilient Guardrails for Large Language Models*](https://proceedings.mlr.press/v235/yuan24f.html) (ICML 2024) — from secure-ai.github.io.
- [NVIDIA NeMo Guardrails](https://github.com/NVIDIA/NeMo-Guardrails); [Microsoft Presidio](https://github.com/microsoft/presidio).
- *SoK: Watermarking for AI-Generated Content* ([arXiv 2411.18479](https://arxiv.org/abs/2411.18479)); [C2PA](https://c2pa.org/).
