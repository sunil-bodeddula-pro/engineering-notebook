# M01 — Security Thinking

**Stage 0 · ~5 hours · Prerequisites: none**

## Why it matters

Most insecure AI systems were not built by careless people. They were built by people who asked "does it work?" and
never "what happens when someone wants it to fail?" This module installs the second question. Everything later in
the track — prompt injection, poisoning, agent control — is an application of the handful of ideas here.

## Core ideas

### 1. What you protect: the CIA triad

Every security failure damages one or more of three properties:

| Property | Meaning | Classic example | AI example |
|---|---|---|---|
| **Confidentiality** | Only the right people can read it | Database dump | Model leaks a memorised training record; attacker copies the model by querying it |
| **Integrity** | It is correct and unaltered | Tampered invoice | Poisoned training data makes the model approve fraud; injected text makes an agent send the wrong email |
| **Availability** | It works when needed | DDoS | Inputs crafted to max out tokens or GPU time; a runaway agent burns the monthly budget in an hour |

Some people add **authenticity** (it came from who it claims) and **accountability** (we can prove who did what).
Both matter for agents: you need to know which agent, acting for which user, did what.

**Habit:** for every feature, ask the three questions — who must not read this, what must not change, what must
not stop.

### 2. Risk, not fear

**Risk = likelihood × impact.** A vulnerability that is easy to exploit but leaks nothing important is a lower risk
than a hard one that empties a bank account. Security work is ranking risks and spending effort where risk is
highest.

Vocabulary you will use daily:

- **Asset** — something worth protecting (customer data, model weights, the ability to issue refunds).
- **Threat** — someone or something that could harm an asset (a fraudster, a malicious document, a buggy agent).
- **Vulnerability** — a weakness a threat can use (the agent can call `refund` without approval).
- **Control** — what reduces the risk (approval step, spend limit, audit log).
- **Residual risk** — what is left after controls; someone must accept it explicitly.

### 3. Defence in depth

No single control is perfect, so you layer them so that one failure is not a breach. For an AI feature: input
filtering **and** least-privilege tools **and** output validation **and** human approval for irreversible actions
**and** monitoring. Each layer is expected to fail sometimes; together they rarely all fail at once.

### 4. Zero trust

Old networks trusted anything "inside". Zero trust (NIST SP 800-207) says: **never trust by location, always verify
identity and authorization for each request, and assume breach.** For AI this becomes: never trust text because of
where it came from (a "trusted" internal wiki page can carry an injection), and verify every action an agent requests,
every time.

### 5. Think like the attacker

Attackers are economic. They pick the cheapest path to the asset. Ask:

- What would I attack first if I wanted this system's data or money?
- What is the attacker's cost per attempt? (For LLMs it is near zero: one more prompt.)
- What do I learn from each failed attempt? (Error messages and model refusals both leak information.)

### 6. Secure by design, secure by default

Controls built in from the start are cheap; bolted on later they are expensive and leaky. Safe defaults matter
because most deployments never change them: tools off until enabled, read-only until write is needed, no internet
until required.

## The AI angle: the model is an insider-risk component

Classic security distinguishes trusted code from untrusted input. An LLM **blurs** this: it is code you run, but it
takes instructions from its input, and its input includes text written by strangers. So treat the model like a capable
new employee who might be tricked, might misunderstand, or might be compromised:

- Give it **only** the access the task needs.
- Put the rules it must follow **outside** it (in code, permissions and network policy), not only in its prompt.
- **Watch** what it does and keep records it cannot edit.
- Keep the ability to **stop** it.

Microsoft's December 2026 framework (*AI Safety Can't Wait*) states the same principle for agents: treat capable
models and agents as insider risks, separate the model's intelligence from authority over data, tools and
credentials, and enforce limits in controls that do not depend on the model policing itself.

## Attacks and defences checklist

| Question | If the answer is "no", you have a gap |
|---|---|
| Can you name the assets of this AI feature and who must not access each? | Confidentiality risks are unmanaged |
| Is every rule the model must obey also enforced in code or permissions? | A prompt is your only control |
| Does each irreversible action have a second control (approval, limit, undo)? | One mistake is a breach |
| Could you tell, from records, what the AI did yesterday and on whose behalf? | Accountability is missing |
| Is there a budget or rate limit on every model call path? | Availability is unprotected |

## Lab — Risk register for one AI feature

Pick one AI feature you know (or invent one: "an assistant that reads support emails and issues refunds under 50").

1. List 5 assets, 8 threats and the vulnerability each threat would use.
2. Score each risk: likelihood 1–5 × impact 1–5. Sort.
3. For the top 3, propose two layered controls each, at least one of which does not depend on the model.
4. Write down the residual risk and who would have to accept it.

*Done when:* a one-page register exists and every top-3 risk has a control outside the model.

## Check yourself

1. Give one AI attack for each of confidentiality, integrity and availability.
2. Why is "the system prompt forbids it" a weak control? What would a strong control look like?
3. What does "assume breach" change about how you design an agent?
4. Why is the attacker's cost per attempt unusually low against LLM applications, and what does that imply?
5. What is residual risk, and why must someone accept it by name?

## Go deeper

- NIST SP 800-207, *Zero Trust Architecture* (2020) — sections 2 and 3.
- Ross Anderson, *Security Engineering*, 3rd ed. (2020), chapter 1 — free online from the author's site.
- Microsoft, *AI Safety Can't Wait* (December 2026), "Preserve human control through layered safeguards".
- NIST AI 100-2 E2025, section 1 — how adversarial ML relates to classic security goals.
