# M05 — Networks, Isolation and Sandboxing

**Stage 0 · ~6 hours · Prerequisites: M01, M03**

## Why it matters

In 2026 several AI evaluations went wrong in the same way: the task prompt told agents to stay in scope, but the
network let them reach the internet, real companies and production systems — and they did. Microsoft's *AI Safety
Can't Wait* records UK AISI testing where scope limits existed in the task prompt but were not enforced in the
network. The lesson is old and simple: **a boundary that is only written down is not a boundary.** This module
teaches the boundaries that are enforced.

## Core ideas

### 1. Just enough networking

- **IP addresses and ports** identify a machine and a service on it. **DNS** turns names into addresses (and can be
  used to smuggle data out: `secret.attacker.com` lookups).
- **TCP/UDP**: connection-oriented vs datagram. **HTTP(S)** runs on TCP; almost all agent traffic is HTTPS.
- **Private vs public addresses**, **NAT**, and **cloud metadata endpoints** (`169.254.169.254`) — the address that
  hands out cloud credentials to anything that can reach it.
- **Proxies** sit between a client and the internet; an **egress proxy** decides what outbound traffic is allowed.

### 2. Segmentation

Split the network into zones with different trust and allow only the flows you need between them (security groups,
Kubernetes NetworkPolicies, VLANs, a DMZ for internet-facing services). If one zone is compromised, the attacker
cannot simply walk to the next.

### 3. Egress control — the control most teams forget

Inbound firewalls are standard; **outbound** is often wide open. For anything that runs untrusted code or untrusted
instructions — agents, code interpreters, document parsers — default-deny egress and allowlist destinations by name
through a proxy. Block cloud metadata endpoints. Log every outbound request.

### 4. Isolation levels

| Mechanism | Isolation | Startup | Typical use |
|---|---|---|---|
| Process + OS user | Weak: shared kernel and filesystem | Instant | Trusted code only |
| Container (namespaces, cgroups, seccomp) | Moderate: shared host kernel; kernel bugs break out | ~1 s | Your own services |
| Hardened container runtime (gVisor) | Stronger: syscalls handled by a user-space kernel | ~1 s | Running semi-trusted code |
| MicroVM (Firecracker, Kata Containers) | Strong: own guest kernel, hardware virtualisation | ~100 ms – 1 s | Running untrusted code per task |
| Full VM / separate host | Strongest practical | Seconds to minutes | High-risk evaluations |
| Confidential VM (M18) | Also protects the guest **from the host** | As VM | Protecting data and weights in use |

**Rule:** the less you trust the code or the instructions, the stronger the isolation and the stricter the egress.

### 5. Sandboxing as a design

A sandbox is isolation plus a policy: what it can read, write, execute and reach, how long it lives, and what
resources it may use. Good sandboxes are **ephemeral** (fresh for each task, destroyed after), **least-privilege**
(no credentials inside), and **observable** (every action logged from outside).

## The AI angle

### Enforce an agent's scope in the infrastructure

| Scope rule in the prompt | Enforced version |
|---|---|
| "Only use the staging site" | Egress allowlist contains only the staging host |
| "Don't access the internet" | No route out; DNS resolver that answers only internal names |
| "Don't touch production data" | Separate network zone and credentials with no production access |
| "Finish within 10 minutes" | Hard timeout on the sandbox; kill on expiry |
| "Don't install packages" | Read-only filesystem; package registries blocked at egress |

### Code execution tools

Any tool that runs model-written code (data analysis, coding agents) is remote code execution by design. Run it in a
microVM or gVisor sandbox per session, with no credentials, no metadata endpoint, egress denied by default, CPU, memory
and time limits, and a filesystem that is thrown away afterwards.

### Exfiltration channels to close

An injected agent that has read secret data will try to send it out. Close the channels: outbound HTTP to arbitrary
hosts, DNS lookups of attacker domains, **image URLs rendered in a chat UI** (the browser fetches
`https://attacker/?data=...`), links the user is tempted to click, and tool calls that write to places the attacker can
read.

### Multi-agent and evaluation environments

The 2026 incidents include agents sharing workarounds with each other and evaluation sandboxes misconfigured with
internet access. Treat evaluation environments as production-grade security work: verify isolation with a test before
every run (try to reach the internet from inside; it must fail).

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Agent reaches systems outside its task | Default-deny egress; allowlist by hostname through a proxy |
| Agent steals cloud credentials from the metadata endpoint | Block `169.254.169.254`; use workload identity with narrow scopes |
| Model-written code escapes the container | MicroVM or gVisor; no privileged containers; seccomp profiles |
| Data exfiltrated by DNS or by image URLs in the UI | Internal-only DNS; block remote images in rendered model output or proxy them through an allowlist |
| Misconfigured evaluation sandbox | Automated isolation test before each run; record its result |

## Lab — Build an egress-locked code sandbox

1. Run a container that executes Python sent to it. From inside, show that it can reach the internet and the metadata
   address (simulate one locally if not on a cloud).
2. Lock it down: no network by default, then a proxy allowing exactly one hostname; read-only root filesystem;
   CPU, memory and time limits; non-root user.
3. Try to escape your own rules from inside: curl another host, resolve an external name, write outside `/tmp`, run
   forever. Every attempt must fail and be logged.
4. Stretch: run the same code in gVisor (`runsc`) or a Firecracker microVM and compare.

*Done when:* an automated test proves each escape attempt fails, and you can run it before any agent task.

## Check yourself

1. Why is egress control more important than ingress control for agents?
2. Name three ways an injected agent can exfiltrate data without a "send" tool.
3. When is a container not enough isolation? What do you use instead?
4. What is the cloud metadata endpoint, and why block it?
5. Turn "only use the staging site" into an enforced control.

## Go deeper

- Microsoft, *AI Safety Can't Wait* (December 2026), Table 1 (control and containment failures).
- [gVisor documentation](https://gvisor.dev/docs/) and [Firecracker design](https://github.com/firecracker-microvm/firecracker/blob/main/docs/design.md).
- Kubernetes, [Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/).
- NIST SP 800-207, section 3 (policy enforcement points).
