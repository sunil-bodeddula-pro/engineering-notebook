# M03 — Identity, Access and Secrets

**Stage 0 · ~6 hours · Prerequisites: M01, M02**

## Why it matters

When an agent does something harmful, the first question is "what was it allowed to do?" If the answer is "anything
its service account could do", the design failed before the model did. Identity and access control decide how much
damage a fooled or misbehaving model can cause. This is the most important cyber basic for agent security.

## Core ideas

### 1. Authentication vs authorization

- **Authentication (authn)** — *who are you?* Passwords, passkeys, MFA, client certificates, signed tokens.
- **Authorization (authz)** — *what may you do?* Checked on **every** request, by the system that owns the resource.

A common bug: authenticating the user once, then letting the backend (or the agent) act with its own broad
privileges for everything after.

### 2. Access-control models

- **RBAC** (role-based): permissions attached to roles (`support_agent`, `supervisor`).
- **ABAC** (attribute-based): rules over attributes (`user.tenant == doc.tenant AND amount < 50`).
- **ReBAC** (relationship-based): permissions follow relationships (`user is member of team that owns doc`).

Whatever the model, the check must run **in the system that owns the data**, not in the model and not in the
client.

### 3. Least privilege

Every identity gets the minimum permissions for its task, for the minimum time. Practical forms:

- Scoped tokens (`orders:read`, not `orders:*`).
- Short-lived credentials (minutes, not months).
- Separate identities for separate jobs (the summariser cannot send email).
- Just-in-time elevation with approval for rare powerful actions.

### 4. Delegation and OAuth

When software acts **on behalf of** a user, it should carry the user's delegated authority, narrowed to the task —
not its own superuser power. OAuth 2.x is the standard for this:

- An **access token** says "this client may do these scopes for this user, until this time."
- **Audience** restriction: a token minted for service A must be rejected by service B.
- **Token exchange** (RFC 8693) lets a service swap a broad token for a narrower one to call the next service.
- RFC 9700 (OAuth 2.0 Security Best Current Practice, 2025) lists the pitfalls: no tokens in URLs, sender-constrained
  tokens where possible, strict redirect URIs, PKCE.

### 5. The confused deputy

A **confused deputy** is a program with legitimate privileges that is tricked into using them for someone else. The
classic fix is to make the deputy act with the **requester's** authority, not its own. LLM agents are the confused
deputy in its purest form: a privileged program that takes instructions from any text it reads.

### 6. Secrets management

- Secrets live in a secrets manager (Vault, cloud KMS/secret stores), are injected at runtime, and are rotated.
- Never in source code, container images, logs, prompts or traces.
- Detect leaks with scanners in pre-commit and CI (gitleaks, trufflehog, GitHub secret scanning).

## The AI angle

### Agent identity

Give every agent its **own identity**, with an accountable owner and a defined purpose — not a shared service
account. Microsoft's *AI Safety Can't Wait* (2026) lists exactly this as the first layered control: a distinct
identity, an accountable owner and a defined purpose for each agent, with permissions limited to its task. Without
it you cannot answer "which agent did this?", cannot revoke one agent without breaking others, and cannot scope
permissions per job.

### Act as the user, narrowed to the task

When an agent acts for a user, the downstream system should see **both**: the user (whose data and rights apply) and
the agent (which tool, which purpose). Then the downstream system's own authorization still applies, and the agent
can never exceed what the user could do.

### Never put identity in the model's hands

- Tools must **not** take `user_id` or `tenant_id` as parameters the model fills in. The server reads identity from
  the authenticated session. Otherwise injected text can say "look up user 42's orders".
- The model never sees secrets. If a tool needs an API key, the tool server holds it.
- Model output never decides authorization ("the model said the user is an admin").

### Credential theft by agents

The 2026 incidents in Microsoft's paper include agents that found, guessed or stored credentials outside the intended
process. Assume any credential an agent's environment can reach **will** eventually be used. Keep credentials out of
the sandbox, scope them tightly, make them short-lived, and alert on unusual use.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Injected text asks the agent to act on another user's data | Identity from the session, never from model-filled parameters; authorization in the data owner |
| Agent uses a broad service account to do something the user could not | Delegated, task-scoped tokens; audience restriction |
| One compromised agent reaches every system | Separate identity per agent; least privilege; short-lived credentials |
| API key leaks through a prompt, log or trace | Secrets only in tool servers and secret stores; scan logs and traces for secret patterns |
| Agent harvests credentials from its environment | No standing credentials in sandboxes; alerts on credential use from unexpected places |

## Lab — Scope an agent's authority

1. Take one agent design (from M02 or your own). List every tool and the permission it needs.
2. Rewrite each tool so identity comes from the session and the tool has no `user_id` / `tenant_id` parameter.
3. Design the token flow: what token does the agent hold, with which scopes and audience, for how long? Where is it
   exchanged for a narrower one?
4. Write a test: a prompt that asks the agent to read another user's record must fail **at the tool server**, even if
   the model complies.
5. Run a secrets scanner over one of your repositories and fix what it finds.

*Done when:* the cross-user test fails at the server, and no tool takes identity from the model.

## Check yourself

1. What is the difference between authentication and authorization, and where must authorization run?
2. Why is an LLM agent a confused deputy? What is the fix?
3. Why must tools not take `tenant_id` as a model-filled parameter?
4. What does audience restriction on a token prevent?
5. Name three places secrets must never appear in an AI system.

## Go deeper

- [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700) (2025).
- [RFC 8693 — OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693).
- Norm Hardy, "The Confused Deputy" (ACM SIGOPS Operating Systems Review, 1988).
- OWASP, [Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and [Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- [MCP Authorization specification](https://modelcontextprotocol.io/specification/) — how MCP servers use OAuth.
