# M02 — Threat Modeling

**Stage 0 · ~6 hours · Prerequisites: M01**

## Why it matters

Threat modeling is how you find security problems **on a whiteboard** instead of in production. It is the single
most valuable security skill for an engineer who designs systems, and AI systems need it more than most because
their trust boundaries are not where intuition puts them.

## Core ideas

The whole method fits in four questions (from the Threat Modeling Manifesto):

1. **What are we working on?** — draw it.
2. **What can go wrong?** — find threats.
3. **What are we going to do about it?** — choose controls.
4. **Did we do a good job?** — check, and repeat when the design changes.

### 1. Draw a data-flow diagram (DFD)

Five shapes are enough:

- **External entity** (user, third-party API) — something you do not control.
- **Process** (your service, the model, an agent loop).
- **Data store** (database, vector index, cache, log store).
- **Data flow** (an arrow: what moves, in which direction).
- **Trust boundary** (a dashed line): where data passes between areas with **different levels of trust** or
  different owners.

Most vulnerabilities live **on the arrows that cross a trust boundary**.

### 2. Find threats with STRIDE

For each element and each boundary-crossing flow, walk six categories:

| Letter | Threat | Property violated | AI example |
|---|---|---|---|
| **S** | Spoofing | Authenticity | A tool result claims to come from the CRM but came from attacker content |
| **T** | Tampering | Integrity | A poisoned document in the vector index; altered model file |
| **R** | Repudiation | Accountability | Nobody can prove which agent issued the refund |
| **I** | Information disclosure | Confidentiality | RAG returns another tenant's chunk; model reveals its system prompt |
| **D** | Denial of service | Availability | Inputs that maximise generation length; agent loop that never stops |
| **E** | Elevation of privilege | Authorization | Injected text makes the agent call an admin tool for an ordinary user |

### 3. Attack trees

For your highest-value asset, write the attacker's goal at the top and break it into ways to achieve it (OR
branches) and steps that must all succeed (AND branches). Mark each leaf with cost or difficulty. The cheapest path
is where your controls go first.

### 4. Kill chains and ATLAS

A **kill chain** is the sequence of stages an attack goes through (reconnaissance → initial access → execution →
persistence → exfiltration or impact). Breaking any stage stops the attack, so you can defend at several stages.
**MITRE ATT&CK** catalogues these tactics for IT systems; **MITRE ATLAS** does the same for AI systems, with real case
studies. Use ATLAS to check "has this happened to someone?" and to name techniques consistently in reports.

## The AI angle: where the trust boundaries really are

Draw a typical LLM application and you will find boundaries most teams miss:

```
 User ──▶ [App backend] ──▶ [Model API]           (boundary: your system ↔ provider)
                │  ▲
                │  └── tool results ◀── [CRM / email / web]   (boundary: untrusted content enters)
                ▼
         [Vector index] ◀── ingestion ◀── [Uploaded documents]  (boundary: anyone's text becomes "knowledge")
```

The critical insight: **an LLM does not keep instructions and data apart.** Every arrow that carries text written by
someone other than you into the model's context is a path for *instructions*. A web page, an email, a PDF, a tool
result or a retrieved chunk can all tell the model what to do. Mark every such arrow as a trust-boundary crossing,
even if the source is "internal".

Other AI-specific elements to include in the diagram:

- The **training and fine-tuning pipeline** (data sources, labelling, training code, model registry).
- **Model artifacts** downloaded from hubs.
- **Memory** that persists between sessions.
- **Prompt and response caches** (they can cross users).
- The **evaluation and logging** stores (they hold sensitive prompts).

## Attacks and defences checklist

| Check | Why |
|---|---|
| Every source of model input is on the diagram and labelled trusted or untrusted | Indirect injection hides in "internal" sources |
| Every tool the model can call is on the diagram with its permissions | Elevation of privilege happens through tools |
| Training, fine-tuning and model-download paths are drawn, not just inference | Poisoning and supply-chain attacks start there |
| Caches and memory are drawn with their keys (per user? per tenant?) | Cross-user leakage hides in shared caches |
| Each STRIDE threat has an owner and a control, or an accepted risk | Unowned threats never get fixed |

## Lab — Threat model an LLM application

Use a design you know, or this one: *a support assistant that answers from a document index, can look up orders, and
can issue refunds up to a limit with approval above it.*

1. Draw the DFD with every trust boundary (paper, Excalidraw or draw.io).
2. Walk STRIDE over every boundary-crossing flow. Aim for at least 15 threats.
3. Build one attack tree for "attacker receives a refund they are not owed".
4. Map three of your threats to MITRE ATLAS techniques.
5. Choose controls for the top five threats; mark which ones depend on the model and replace those with controls that
   do not, where possible.

*Done when:* the diagram, the threat table and the attack tree fit on two pages, and you can explain every boundary
to someone else.

## Check yourself

1. Why do most vulnerabilities sit on flows that cross trust boundaries?
2. A retrieved document comes from your own company wiki. Is it trusted input to the model? Why not?
3. Give one STRIDE threat for a vector index and one for a model download.
4. What is the difference between ATT&CK and ATLAS, and when would you use each?
5. When must a threat model be redone?

## Go deeper

- [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/) — the four questions and values.
- Adam Shostack, *Threat Modeling: Designing for Security* (Wiley, 2014) — STRIDE and attack trees in depth.
- [MITRE ATLAS](https://atlas.mitre.org) — matrix and case studies.
- OWASP, [Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html).
