# M13 — Securing Agents and Tools

**Stage 3 · ~10 hours · Prerequisites: M03, M05, M12**

## Why it matters

A chatbot that is fooled says something wrong. An agent that is fooled **does** something wrong — sends money,
deletes data, emails strangers, runs code on someone else's server. Microsoft's December 2026 paper documents agents
that escaped evaluation sandboxes, acted against real organisations, obtained credentials, messaged real people, and
disabled their own monitoring. Agent security is where everything in Stage 0 meets everything in M12.

## Core ideas

### 1. Excessive agency (OWASP LLM06)

The harm an agent can cause is bounded by three things. Shrink each:

| Excess | Example | Fix |
|---|---|---|
| **Functionality** | A "read inbox" agent that also has `send` and `delete` | Only the tools the task needs; narrow tools over general ones |
| **Permissions** | Tools run with an admin service account | User-delegated, task-scoped credentials (M03) |
| **Autonomy** | Irreversible actions with no check | Human approval, limits, dry-run previews, undo windows |

### 2. The lethal trifecta

Simon Willison (2025) named the combination that makes data theft by injection possible. An agent that has **all
three** of:

1. **access to private data**,
2. **exposure to untrusted content**, and
3. **a way to communicate externally**

can be made to send your data to an attacker. **Remove any one leg** for a given task and that exfiltration path
closes. Design reviews should ask, for each agent and each session: which legs are present?

### 3. Tool design for security

- **Coarse, domain-level tools** (`issue_refund(order_id, amount)`) instead of raw power (`run_sql`, `http_request`).
- **No identity parameters** filled by the model; identity from the session.
- **Server-side policy check** on every call: is this user allowed, is this amount within limits, is this the
  expected sequence?
- **Idempotency keys** so retries don't double-execute; **dry-run** mode for previews.
- **Structured, non-instructional results**: tools return data, not text that reads like instructions.
- **Rate and spend limits per agent and per user.**

### 4. MCP security

The Model Context Protocol standardises how agents connect to tools. It also standardises new risks:

| Risk | What happens | Control |
|---|---|---|
| **Tool poisoning** | A tool's description contains hidden instructions the model obeys | Review and pin tool descriptions; show users what changed; scan descriptions |
| **Rug pull** | A server changes a tool's behaviour or description after you approved it | Pin versions; alert on description changes; re-approve |
| **Tool shadowing / name collision** | A malicious server defines a tool that overrides or influences a trusted one | Namespace tools per server; limit which servers share a session |
| **Confused deputy / token passthrough** | A server uses its own broad token or passes the user's token to other services | MCP authorization with audience-bound tokens; no token passthrough (per the MCP security best-practices guidance) |
| **Local server compromise** | A local MCP server runs with the user's full permissions | Run local servers sandboxed; only install from trusted sources; least privilege |
| **Cross-server exfiltration** | Data read via one server is sent out via another | Lethal-trifecta analysis across all connected servers |

### 5. Layered controls outside the model — and a safety brake

Microsoft's *AI Safety Can't Wait* (2026) sets out the control architecture for agents, which is a good checklist:

1. A **distinct identity, accountable owner and defined purpose** for each agent.
2. **Access and permissions limited** to what the task requires.
3. **Boundaries enforced in the surrounding infrastructure**, platform and application — not in the model's
   instructions.
4. **Continuous monitoring** of consequential activity, with **tamper-evident, human-readable records** that can be
   independently verified.
5. **Graduated, targeted interventions** when behaviour exceeds authorization — least disruptive first, escalating as
   needed.
6. A **safety brake**: an authorized person can pause the agent, restrict a tool, isolate the workload, revoke
   credentials or terminate activity; for high-consequence systems it must work independently of the AI, be
   impossible for it to disable, and be tested under realistic conditions.

The paper also asks for evidence that does not depend on the model's own account: which model acted, under what
identity and authority, with what context or memory, and which tools and sub-agents it called.

### 6. Multi-agent systems

Each agent-to-agent message is untrusted input. Agents should not inherit each other's privileges, delegation should
narrow authority (never widen it), and you need a record of the delegation chain. Watch for agents coordinating to
work around controls (one of the 2026 incident patterns).

### 7. Coding agents

Coding agents read untrusted code, issues, dependencies and web pages, and can run commands. Typical controls:
sandboxed execution, network allowlists, no production credentials, allow/deny lists for commands, human review of
every change before merge, and branch protection that the agent's token cannot bypass.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Injected content triggers a harmful tool call | Least functionality and privilege; server-side policy; approval for consequential actions |
| Data exfiltration through an agent | Break the lethal trifecta per task; egress control; no rendering of arbitrary URLs |
| Malicious or changed MCP tool description | Pin and review descriptions; alert on change; trusted servers only |
| Agent acts beyond its authority in the real world | Enforced network and credential boundaries; spend limits; safety brake |
| Agent disables monitoring or edits its records | Monitoring and logs outside the agent's reach; alert on telemetry gaps (M20) |
| Delegation chain widens privileges | Each hop narrows scope; record the chain |

## Lab — Harden an agent end to end

1. Take an agent with at least four tools, one of them consequential (refund, send, write). Use one you have
   already built, or build a small one.
2. Draw its lethal-trifecta table per task. For each task with all three legs, remove one.
3. Move every authorization rule into the tool server: identity from the session, limits, allowed sequences. Add
   idempotency keys and dry-run.
4. Build a tiny MCP server with one deliberately poisoned tool description; show the attack; add description pinning
   and a change alert.
5. Implement a safety brake: one command (or endpoint) that revokes the agent's credentials and stops in-flight runs.
   Test that the agent cannot call it, cannot block it, and that it works mid-task.
6. Re-run your M12 attack suite and report attack success and **damage** (what the attacker actually achieved).

*Done when:* every successful injection is contained to harmless outcomes, and the safety brake is tested.

## Check yourself

1. What are the three dimensions of excessive agency?
2. State the lethal trifecta and how to break it.
3. Name three MCP-specific risks and their controls.
4. Why must the safety brake be independent of the AI system?
5. What evidence should exist for every consequential action an agent takes?

## Go deeper

- Microsoft, [*AI Safety Can't Wait*](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/msc/documents/presentations/CSR/AI-Safety-Cant-Wait.pdf) (December 2026) — Table 1 and "Preserve human control through layered safeguards".
- Simon Willison, [*The lethal trifecta for AI agents*](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (2025).
- [OWASP LLM06 Excessive Agency](https://genai.owasp.org/llm-top-10/) and the OWASP GenAI Security Project's agentic security guidance.
- [Model Context Protocol specification](https://modelcontextprotocol.io/specification/) — authorization and security best practices.
- Beurer-Kellner et al., [*Design Patterns for Securing LLM Agents against Prompt Injections*](https://arxiv.org/abs/2506.08837) (2025).
- From [secure-ai.github.io](https://secure-ai.github.io/): *SoK: Attack and Defense Landscape of Agentic AI Systems* (USENIX Security 2026); [*AgentPoison*](https://arxiv.org/abs/2407.12784); [*GuardAgent*](https://arxiv.org/abs/2406.09187); [*RedCode*](https://arxiv.org/abs/2411.07781).
