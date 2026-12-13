# M22 — Capstone: Secure One AI System End to End

**After Stages 0–5 · 3+ weeks**

## Goal

Take one realistic AI system — an agent with retrieval and tools, in a domain with sensitive data — and show, with
evidence, that you can threat-model it, harden it, attack it, monitor it, respond when it fails, and govern it. The
output is a portfolio piece you can walk an interviewer or an auditor through.

## The system

Choose one (synthetic data only):

- **Fintech**: a dispute-handling agent that reads customer messages and transaction history, searches card-network
  rules, and can issue provisional credits under a limit.
- **Insurance**: a claims-triage agent that reads claim forms, photos and policy documents, and proposes approve /
  investigate / reject with citations.
- **Healthcare**: a clinical-documentation assistant that drafts notes from synthetic visit transcripts and can look
  up drug interactions, with strict data minimisation.
- **Your own**: any agent with private data, untrusted content, at least one consequential tool and multiple tenants.

Requirements: multi-tenant data, a RAG index, long-term memory or a cache, at least four tools (one consequential),
an MCP server you wrote, and a model you download (not only an API).

## Deliverables

| # | Deliverable | Modules | Evidence |
|---|---|---|---|
| 1 | **Threat model**: DFD with trust boundaries, STRIDE table, attack tree, ATLAS/OWASP/A–K mapping, lethal-trifecta table per task | M02, M08, M13 | Diagram + tables |
| 2 | **Identity and isolation design**: agent identities, delegated tokens, tool permissions, sandbox and egress policy | M03, M05 | Config + tests proving cross-tenant and out-of-scope actions fail at the server or network |
| 3 | **Supply chain**: safe-format, hash-pinned, signed model loading; ML-BOM; package allowlist | M04, M17 | Loader tests; BOM file |
| 4 | **Data protection**: tenant-filtered retrieval, scoped memory and cache keys, personal-data scanning, one privacy test (extraction or membership) | M11, M14 | Cross-tenant suite; privacy test results |
| 5 | **Injection defences**: Layer 1–3 defences, at least one design pattern (dual LLM, plan-then-execute or CaMeL-style) | M12, M15 | Attack success rate before/after each layer, with CIs |
| 6 | **Availability**: token caps, rate limits, agent budgets, fallback path | M16 | Attack tests ending in bounded cost |
| 7 | **Red-team report + regression suite in CI** | M19 | Report; CI run; a reintroduced bug failing the build |
| 8 | **Monitoring and response**: tamper-evident telemetry, evasion alerts, trusted monitor, safety brake, runbook, tabletop notes | M07, M20, M13 | Verifier detecting tampering; brake test; runbook |
| 9 | **Governance pack**: inventory entry, risk classification, control-to-framework map, system card, residual-risk sign-off | M21 | Pack document |
| 10 | **Optional — confidential inference design**: attestation-gated key release policy and a threat model of what CC adds and does not add | M18 | Design doc |

## Done criteria

- Every top-10 threat in the threat model maps to a control, and every control to a test or evidence.
- Successful prompt injections end in **no unauthorised data or action** — shown, not claimed.
- All numbers have confidence intervals and a stated sample size.
- A reviewer can reproduce your attacks and your fixes from the repository.
- You can present the system in 20 minutes and answer: *what is the residual risk, and who accepted it?*

## Write-up

Finish with a 3–5 page write-up: the system, the threat model in one diagram, the three most important design
decisions and their trade-offs, the before/after numbers, what you could not fix and why, and what you would do with
another month.
