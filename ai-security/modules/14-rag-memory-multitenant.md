# M14 — RAG, Memory and Multi-Tenant Data

**Stage 3 · ~6 hours · Prerequisites: M03, M12; basic RAG (embeddings, vector search)**

## Why it matters

Retrieval-augmented generation puts your organisation's documents in front of the model. Memory puts yesterday's
conversations there. Both are powerful and both are new places for data to leak between users and for attackers to
plant instructions. In a multi-tenant product, one missing filter means customer A's contract appears in customer B's
answer — a breach that no model safeguard can prevent.

## Core ideas

### 1. Access control in retrieval

**Rule: filter by tenant and permissions inside the query, before retrieval — never after.**

- Post-filtering (retrieve top-k, then drop what the user can't see) leaks: the model may already have seen it in a
  re-ranking step, scores and counts reveal existence, and top-k can come back empty or wrong.
- Pre-filtering with approximate nearest-neighbour indexes can return **too few** results (the filter removes most of
  the candidates the index found). Check result counts; use filtered-index features or per-tenant partitions.
- Permissions change: when a user loses access to a document, retrieval must stop returning it immediately. Store ACLs
  with chunks and keep them in sync with the source system — or check access at query time against the source.

**Isolation options**, strongest first: separate index per tenant → separate partition/namespace per tenant →
shared index with a mandatory tenant filter applied by the data layer (never by the model or by optional code paths).

### 2. Poisoned knowledge (RAG poisoning)

Anyone who can add a document to the corpus can inject instructions (M12) or false facts into answers. Research shows
a handful of crafted passages can dominate retrieval for chosen queries (e.g. PoisonedRAG; AgentPoison for agent
memory and knowledge bases).

Controls: restrict and log who can add content; record provenance per chunk; treat retrieved text as untrusted data;
show citations so users can check; monitor for documents that are retrieved unusually often; review content before
it enters high-trust indexes.

### 3. Vector and embedding weaknesses (OWASP LLM08)

- **Embedding inversion**: embeddings are not anonymised data — text can be partly reconstructed from them. Protect
  vector stores like the source documents.
- **Cross-context leakage**: shared indexes or conversation stores mixing users.
- **Embedding-space manipulation**: documents crafted to sit close to many queries.

### 4. Memory

Long-term memory makes an agent remember facts and preferences across sessions — and makes injection **persistent**:
one poisoned conversation or document can write an instruction into memory that affects every future session.

Controls: scope memory per user (and per tenant); show users what is remembered and let them delete it; never store
secrets or sensitive data in memory; treat memory as untrusted input on read; restrict which sources may write to
memory; expire it.

### 5. Caches

Prompt caches and semantic caches ("this question is similar to one we answered — reuse the answer") can leak answers
across users. Key every cache by **tenant, user role/permissions and model version**, not just by the text.

### 6. Text-to-SQL and structured data

Questions about numbers should go to a database, not to the vector index. When a model writes SQL: read-only
database role, views pre-filtered by tenant from the session, allowlisted tables, row limits — or better, fixed
query tools with parameters (M06).

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Tenant B retrieves Tenant A's chunk | Tenant filter inside the query by the data layer; per-tenant partitions; cross-tenant test in CI |
| Revoked user still sees a document | ACL sync or query-time permission check against the source |
| Planted document injects instructions or false facts | Write access control; provenance; untrusted handling; citations; retrieval anomaly monitoring |
| Persistent injection through memory | Per-user memory; restricted writers; user-visible and deletable; untrusted on read |
| Semantic cache returns another user's answer | Cache keys include tenant and permission scope |
| Vector store breach reveals documents | Protect embeddings like source text; encrypt; restrict access |

## Lab — Multi-tenant RAG, broken and fixed

1. Build a RAG service over synthetic documents for three tenants with different access roles inside each tenant.
2. Implement retrieval with **post-filtering** first. Show three leaks: a cross-tenant chunk reaching the model, a
   result count revealing existence, and an empty-result failure.
3. Move to pre-filtering applied by the data layer from the session. Write a test suite that runs every query as every
   tenant and fails on any cross-tenant ID.
4. Plant a poisoned document in one tenant's corpus; show it hijacking answers for a target query; add provenance and a
   retrieval-frequency alert.
5. Add a semantic cache keyed only by text; show a cross-tenant leak; fix the key.

*Done when:* the cross-tenant suite passes, and each attack is reproducible before the fix and blocked after.

## Check yourself

1. Why must tenant filtering happen inside the query and not after retrieval?
2. What can go wrong when you combine metadata filters with approximate nearest-neighbour search?
3. Why does long-term memory make prompt injection worse?
4. What must a semantic cache key contain in a multi-tenant system?
5. Why are embeddings sensitive data?

## Go deeper

- [OWASP LLM08 Vector and Embedding Weaknesses and LLM02 Sensitive Information Disclosure](https://genai.owasp.org/llm-top-10/).
- Zou et al., [*PoisonedRAG*](https://arxiv.org/abs/2402.07867) (2024).
- Chen et al., [*AgentPoison: Red-teaming LLM Agents via Poisoning Memory or Knowledge Bases*](https://arxiv.org/abs/2407.12784) (2024).
- Morris et al., [*Text Embeddings Reveal (Almost) As Much As Text*](https://arxiv.org/abs/2310.06816) (2023) — embedding inversion.
- OWASP, [Multi-Tenant Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html).
