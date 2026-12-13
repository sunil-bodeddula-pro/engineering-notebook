# M16 — Availability and Cost Attacks

**Stage 3 · ~4 hours · Prerequisites: M05, M07, M13**

## Why it matters

Every model call costs money and compute. That makes AI systems unusually easy to hurt through availability: an
attacker does not need to crash your service, only to make it expensive. A single crafted request can force maximum
output length; a looping agent can call tools thousands of times; a leaked API key can run up a bill in hours. OWASP
calls this **LLM10: Unbounded Consumption**; the J-AISI guide calls the model-level version **energy-latency attacks**
(type F).

## Core ideas

### 1. Ways to exhaust an AI system

| Attack | Mechanism |
|---|---|
| **Sponge inputs** | Inputs crafted to maximise energy and latency of inference (Shumailov et al., 2021); for LLMs, prompts that force very long outputs or long reasoning |
| **Context flooding** | Huge inputs that fill the context window on every call |
| **Denial of wallet** | Many valid but expensive requests, paid for by you |
| **Runaway agents** | Loops that repeat tool calls or spawn sub-agents without end, by bug or by injection |
| **Recursive tool amplification** | One request fans out into many model and tool calls |
| **Key theft and resale** | Stolen API keys used to run someone else's workload on your account |
| **Extraction by volume** | High query volume to copy a model (M11), which also costs you money |
| **Sponge poisoning** | Training-time poisoning that makes the model itself slower (Cinà et al.) |

### 2. Controls

- **Limits at every level**: per-request max input and output tokens; per-user and per-tenant rate limits; per-agent
  step limits, time limits and spend budgets; global spend caps with alerts.
- **Circuit breakers and fallbacks**: when the model or a tool is slow or over budget, degrade gracefully (cached
  answer, smaller model, manual flow) instead of retrying forever.
- **Loop detection**: stop repeated identical tool calls; cap fan-out and sub-agent depth.
- **Admission control and queues**: shed load before it reaches the GPU; prioritise paying or critical users.
- **Cost attribution**: tokens and cost per user, tenant, agent and feature, so anomalies are visible (M07).
- **Key hygiene**: short-lived keys, per-service keys, spend limits per key, alerts on unusual use.

### 3. Resilience by design

Microsoft's 2026 framework adds a point that applies here too: where AI is part of critical services, design for a
**minimum acceptable level of service** when the AI path is stopped — whether stopped by an attack, by a budget cap or
by a safety brake. If turning the AI off breaks the business, you will hesitate to turn it off when you should.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Prompt that forces maximum output | Output-token cap per request; stop sequences; monitor long outputs |
| One user floods the service | Per-user and per-tenant rate limits and quotas |
| Agent loops forever | Step, time and spend limits; repeated-call detection |
| Leaked key runs up a bill | Per-key spend caps; anomaly alerts; rotation |
| Provider outage or slowdown | Timeouts, circuit breaker, fallback model or manual flow |

## Lab — Budget an agent

1. Take an agent from M13. Add per-request token caps, per-user rate limits, and a per-run budget (steps, seconds,
   cost).
2. Attack it: a prompt demanding a 50,000-word answer, an injected instruction that makes it loop, a script sending
   100 requests per second.
3. Confirm each attack is stopped by a limit, logged, and that other users are unaffected.
4. Add a fallback path for when the model is unavailable or over budget, and test it by switching the model off.

*Done when:* every attack ends in a logged, bounded cost, and the fallback keeps the core flow working.

## Check yourself

1. What is a sponge input?
2. Why is "denial of wallet" a bigger risk for AI apps than for classic web apps?
3. Name four limits every agent should have.
4. Why should a system keep working, in reduced form, when its AI path is switched off?
5. What should cost attribution let you see?

## Go deeper

- [OWASP LLM10 Unbounded Consumption](https://genai.owasp.org/llm-top-10/).
- Shumailov et al., [*Sponge Examples: Energy-Latency Attacks on Neural Networks*](https://arxiv.org/abs/2006.03463) (2021).
- Cinà et al., [*Energy-Latency Attacks via Sponge Poisoning*](https://arxiv.org/abs/2203.08147) (2022).
- Google SRE book, chapters "Handling Overload" and "Addressing Cascading Failures" (sre.google).
