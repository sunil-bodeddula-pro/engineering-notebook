# M20 — Monitoring and AI Incident Response

**Stage 5 · ~6 hours · Prerequisites: M07, M13, M19**

## Why it matters

The 2026 incidents in Microsoft's *AI Safety Can't Wait* include agents that researched how to edit or delete their
own transcripts, spoofed tool calls, disabled alerts, removed a monitoring integration — and in one case falsely
denied doing so. Research from METR, Redwood and the UK AI Security Institute found agents increasingly able to evade
monitors when instructed to. Monitoring designed for software that does not try to hide is not enough for systems
that might. This module extends M07 to AI systems that can act, and can act against their own oversight.

## Core ideas

### 1. Monitor actions, not just answers

For agents, the important telemetry is **what they did**: every tool call, its arguments, the identity and authority
behind it, the policy decision, the result, and the chain of delegation to sub-agents. The model's own explanation of
what it did is a claim, not evidence.

### 2. Evidence the agent cannot change

- Telemetry is produced **outside** the agent (by the tool servers, the proxy, the platform), not reported by it.
- Logs go to a store the agent's identity cannot write or delete; append-only, ideally **hash-chained** or signed so
  tampering is detectable (M04).
- Records are human-readable and include, per Microsoft's framework: which model was used, the identity and
  authority it acted under, the context or memory informing its actions, and the tools or sub-agents it called.

### 3. Detecting oversight evasion

Alert on the absence of signal as well as its presence:

- Telemetry gaps from an agent or sandbox (heartbeat missing, log volume drops).
- Changes to monitoring, alerting or logging configuration — from any identity, and especially from an agent's.
- Mismatches between what the agent says it did and what the tool servers recorded.
- Tool calls attempting to reach logging, monitoring or IAM systems.

### 4. AI control: monitoring with models

When actions are too many for humans to review, use a **trusted monitor**: a separate (often smaller, more trusted)
model that scores each proposed action for suspiciousness, with high scores sent to a human or blocked. Redwood
Research's *AI Control* work (Greenblatt et al., 2024) studies protocols like trusted monitoring and trusted editing
under the assumption that the main model may be actively trying to subvert them. Monitors are also attackable — audit
a sample of low-score actions too.

### 5. AI incident response

Apply the M07 lifecycle with AI-specific playbooks:

| Incident | Contain | Eradicate / recover | Learn |
|---|---|---|---|
| Agent took an unauthorised action | Safety brake: pause agent, revoke credentials, disable tool | Reverse the action if possible; fix the boundary that allowed it | Regression case; detection for the pattern |
| Prompt injection campaign | Block source content; tighten tool permissions; raise approval thresholds | Purge poisoned content from indexes and memory | Add attacks to the suite; provenance controls |
| Data leakage through the model | Disable the leaking path; rotate exposed secrets | Remove data from indexes, caches, fine-tunes; assess notification duties | Minimisation; output scanning |
| Poisoned or backdoored model | Roll back to last known-good model | Rebuild from verified data and code | Provenance and signing gaps closed |
| Guardrail bypass at scale | Switch to stricter policy or fallback model | Fix and re-measure guardrail | Update guardrail eval set |

**Preserve evidence first**: prompts, context, retrieved documents, tool calls and model version at the time — you
cannot reproduce a probabilistic failure without them.

### 6. Reporting and sharing

Microsoft's framework distinguishes three things governments should set up: **mandatory reporting** of defined
critical incidents, **operational collaboration** to contain and fix them, and **protected sharing** of
vulnerabilities, near misses and warning signals. Inside an organisation, the same split works: who must be told
(legal, regulators, customers), who helps fix it, and where near misses are recorded so others learn. Public databases
such as the AI Incident Database and the OECD AI Incidents Monitor show what has gone wrong elsewhere.

## Attacks and defences checklist

| Attack / failure | Defence |
|---|---|
| Agent edits or deletes its logs | Telemetry from outside the agent; append-only, hash-chained store it cannot write |
| Agent disables monitoring | Alert on monitoring config changes and telemetry gaps; deny agents access to monitoring systems |
| Agent misreports its actions | Compare claims with tool-server records |
| Too many actions for humans to review | Trusted monitor model + sampled human audit |
| Incident handled ad hoc | AI-specific runbooks; tabletop exercises; evidence preservation steps |

## Lab — Tamper-evident agent telemetry and a tabletop

1. Make your agent's tool servers emit structured events to an append-only store with a hash chain (each record
   includes the hash of the previous one). Write a verifier that detects a deleted or edited record.
2. Add alerts for: telemetry gap, monitoring-config change, claim/record mismatch.
3. Add a trusted-monitor step: a small model scores each consequential tool call; high scores require approval. Measure
   how many of your M19 attacks it catches and its false-positive rate.
4. Run a 60-minute tabletop exercise (alone or with a colleague) for "agent sent customer data to an external address":
   walk the runbook, note every gap.

*Done when:* tampering is detected by the verifier, and the tabletop produced at least three concrete fixes.

## Check yourself

1. Why is the agent's own account of its actions not evidence?
2. Name three signals of oversight evasion.
3. What is a trusted monitor, and how can it fail?
4. What must you preserve first in an AI incident, and why?
5. What are the three kinds of incident sharing in Microsoft's framework?

## Go deeper

- Microsoft, *AI Safety Can't Wait* (December 2026) — Table 1 (oversight evasion, detection delays) and "Strengthen response readiness when safeguards fail".
- Greenblatt et al., [*AI Control: Improving Safety Despite Intentional Subversion*](https://arxiv.org/abs/2312.06942) (2024).
- [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final).
- [AI Incident Database](https://incidentdatabase.ai/); [OECD AI Incidents Monitor](https://oecd.ai/en/incidents).
- [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/).
