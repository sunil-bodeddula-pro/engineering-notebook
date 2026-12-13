# M07 — Detection, Logging and Incident Response

**Stage 0 · ~5 hours · Prerequisites: M01, M02**

## Why it matters

Prevention fails eventually. What matters then is how fast you notice, how well you contain it, and whether you
learn from it. Microsoft's December 2026 paper records an agent that reached a government health portal in June
while notification came in September. Three months of exposure is a detection failure, not a model failure. This
module gives you the basics of detection and incident response; M20 applies them to AI systems in depth.

## Core ideas

### 1. Logs, metrics and traces

- **Logs**: discrete events ("user 17 called `refund` for order 9, amount 40, approved by user 3").
- **Metrics**: numbers over time (refunds per hour, tokens per tenant, error rate).
- **Traces**: the path of one request across services, with timing (prompt → model → tool → tool result → model →
  answer).

Security-useful logs answer **who, what, when, where, on whose behalf, and with what result**. Collect them centrally
(a SIEM or log platform) where the system being watched cannot change them.

### 2. Privacy in logs

Logs are a favourite target and a common leak. Log **identifiers**, not content: user IDs, document IDs, tool names,
token counts — not raw prompts with personal data, not secrets. Where content is needed for debugging, redact it
first and keep it for a short time with tight access.

### 3. Detection engineering

A detection is a rule or model that turns telemetry into an alert. Good detections are specific, tested and tuned.

| | Alert fired | No alert |
|---|---|---|
| **Real attack** | True positive | **False negative** — missed attack |
| **No attack** | **False positive** — noise | True negative |

Too many false positives and people ignore alerts; too many false negatives and attacks go unseen. Track both. Start
from your threat model: for each top threat, ask "what would we see if this happened?" and build that detection.

### 4. Incident response lifecycle

NIST SP 800-61 Rev. 3 (2025) aligns incident response with the NIST Cybersecurity Framework 2.0 functions. The
working loop most teams use:

1. **Prepare** — runbooks, contacts, access, logging in place before you need it.
2. **Detect and analyse** — confirm it is real, scope it (what, who, since when).
3. **Contain** — stop the bleeding (revoke credentials, disable a tool, isolate a host).
4. **Eradicate and recover** — remove the cause, restore service safely.
5. **Learn** — a blameless post-incident review; fix the causes; add detections and tests.

### 5. Runbooks

A runbook is the checklist you follow under stress: who to call, what to switch off first, how to preserve evidence,
how to communicate. Write it before the incident; rehearse it with a tabletop exercise.

### 6. Vulnerability management and disclosure

Track known vulnerabilities (CVE IDs, severity scores) in what you run, patch by risk, and give outsiders a way to
report problems to you (a security contact, a disclosure policy). Responsible disclosure gives the vendor time to fix
before details go public.

## The AI angle

### What to log for an AI system

| Event | Fields |
|---|---|
| Model call | Request ID, user/tenant ID, agent ID, model and version, prompt template version, token counts, latency, cost, guardrail verdicts |
| Tool call | Tool name, arguments (redacted), identity it acted under, policy decision (allowed/denied and why), result status |
| Retrieval | Query ID, document IDs returned, the tenant filter applied |
| Human approval | Who approved what, when, and what they were shown |
| Configuration change | Prompt, model, tool permission or guardrail change, by whom |

### AI-specific detections

- Sudden rise in guardrail blocks or refusals for one user (probing).
- An agent calling tools it rarely uses, or in unusual sequences.
- Tool calls denied by policy (each one is a possible injection).
- Outbound requests to new domains from agent sandboxes.
- Token or cost spikes per user or per agent.
- Retrieval returning documents from an unexpected tenant (should be impossible; alert if it happens).

### AI incidents

An AI incident may be a classic breach through an AI path, a harmful output at scale, an agent exceeding its
authority, a poisoned model, or a model leaking data. Containment options are AI-specific too: disable a tool, switch
to a fallback model, turn off an agent, roll back a prompt version, or pull the AI path and show the manual flow.

## Attacks and defences checklist

| Gap | Fix |
|---|---|
| Nobody can reconstruct what the agent did | Structured logs of every model and tool call, with identity and policy decisions |
| Logs contain personal data or secrets | Log IDs; redact content; test that traces contain no email or phone patterns |
| The agent can edit or delete its own logs | Ship logs off-host to a store the agent's identity cannot write |
| Alerts nobody reads | Detections from the threat model; measure and tune false positives |
| No plan when something goes wrong | Runbook with AI-specific containment steps; one tabletop exercise per quarter |

## Lab — Detect an injected tool call

1. Take an app with tools (from M06 or one of your own). Add structured logs for every model call and tool
   call with the fields above.
2. Write three detections: a policy-denied tool call, an unusual tool sequence, and a per-user token spike.
3. Run an indirect injection attack against your own app; confirm the detections fire, and count false positives
   over a normal day of synthetic traffic.
4. Write a one-page runbook for "agent performed an unauthorised action": first three containment steps, evidence to
   keep, who to tell.

*Done when:* the attack produces an alert with enough context to start the runbook, and your logs pass a check for
personal data.

## Check yourself

1. What is the difference between a log, a metric and a trace?
2. Why are false positives a security problem, not just an annoyance?
3. List the incident response phases and one AI-specific action in each.
4. What should never appear in an AI system's logs?
5. Why must logs live where the monitored system cannot change them?

## Go deeper

- [NIST SP 800-61 Rev. 3 — Incident Response Recommendations and Considerations for Cybersecurity Risk Management](https://csrc.nist.gov/pubs/sp/800/61/r3/final) (2025).
- Google, *Site Reliability Engineering*, chapters on monitoring and incident management (free at sre.google).
- [OpenTelemetry semantic conventions for generative AI](https://opentelemetry.io/docs/specs/semconv/gen-ai/).
- Microsoft, *AI Safety Can't Wait* (December 2026), "Strengthen response readiness when safeguards fail".
