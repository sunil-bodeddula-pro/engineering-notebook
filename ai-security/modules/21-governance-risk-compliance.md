# M21 — Governance, Risk and Compliance

**Stage 5 · ~6 hours · Prerequisites: M01, M19, M20**

## Why it matters

Technical controls answer "is this system secure?" Governance answers "who decided it was secure enough, on what
evidence, and who is accountable when it isn't?" Regulators, auditors, enterprise customers and boards now ask these
questions about AI. An engineer who can map their controls to a recognised framework — and produce the evidence —
gets AI features approved; one who can't gets them blocked or, worse, shipped without anyone knowing the risk.

## Core ideas

### 1. The main frameworks

| Framework | What it is | Core structure |
|---|---|---|
| **NIST AI RMF 1.0** (AI 100-1) + **Generative AI Profile** (NIST AI 600-1) | Voluntary US risk-management framework | Four functions: **Govern** (culture, roles, policies), **Map** (context and risks), **Measure** (assess and track), **Manage** (prioritise and act); the GenAI profile lists GenAI-specific risks and actions |
| **ISO/IEC 42001:2023** | Certifiable AI management system standard | Plan-do-check-act management system for AI: policy, risk assessment, impact assessment, controls, monitoring, improvement |
| **EU AI Act** (Regulation (EU) 2024/1689) | Law, phased in from 2025 | Risk tiers: **prohibited** practices; **high-risk** systems (incl. creditworthiness assessment and life/health insurance pricing, and many uses in employment and essential services) with obligations for risk management, data governance, logging, transparency, human oversight, accuracy, robustness and **cybersecurity**; transparency duties for some systems; obligations for general-purpose AI models, stricter for those with systemic risk |
| **OWASP, MITRE ATLAS, NIST AI 100-2** | Technical references | Used as evidence that threats were identified and tested (M08, M19) |
| **Google SAIF, CISA-led joint guidance, UK AI Cyber Security Code of Practice** | Security-specific guidance | Secure design, development, deployment and operation of AI systems |

You rarely implement a framework from scratch; you **map** your existing controls and evidence to it and close the
gaps.

### 2. Risk management for AI in practice

1. **Inventory**: every AI system, its owner, purpose, models, data and users (the AI-BOM from M17 helps).
2. **Classify**: by impact (who is affected, how badly, reversibility) and by regulation (EU AI Act tier, sector
   rules).
3. **Assess**: threat model (M02), impact assessment (fairness, privacy, safety), red-team results (M19).
4. **Treat**: controls; residual risk accepted by a named owner.
5. **Monitor**: incidents, drift, evaluation trends; re-assess on change.

### 3. Sector rules for the domains you build in

- **Finance**: model risk management (model validation, documentation, independent review), fair-lending rules,
  payment-card data rules (PCI DSS) for anything touching card data.
- **Insurance**: fairness in pricing and claims; explainability of decisions; high-risk status under the EU AI Act
  for life and health insurance pricing and risk assessment.
- **Healthcare**: health-data privacy (e.g. HIPAA in the US), medical-device rules when software informs clinical
  decisions, and strict limits on sending patient data to third-party models.

Common thread: **document the decision, keep a human accountable, be able to explain and to stop.**

### 4. Frontier and ecosystem governance

Microsoft's *AI Safety Can't Wait* (December 2026) describes the policy layer above individual organisations:

- **Set and stay within a safe frontier**: internal evaluation, independent third-party assessment and — at the true
  frontier — mandatory government testing before release; graduated limits on autonomous AI research and development;
  legal authority prepared in advance for capabilities too consequential for private decision alone.
- **Mobilise the ecosystem**: risk-based **Know Your Customer** checks at several points of the AI value chain (who is
  obtaining frontier-scale compute or high-risk capabilities, who ultimately controls it, whether activity suggests
  compromise or misuse); layered safeguards and safety brakes for human control (M13).
- **Prepare society**: faster vulnerability remediation, stronger critical and open-source infrastructure, AI-enabled
  defence, biosecurity screening, readiness for advances affecting cryptography; incident reporting and response
  protocols (M20).
- **International cooperation**: comparable testing evidence, a common KYC baseline, shared incident taxonomies and
  points of contact.

For an application engineer the practical consequences are: expect customer verification and usage monitoring
requirements from model providers, expect evidence requirements for human control (identity, permissions, records,
brakes), and expect incident reporting duties.

### 5. AI-enabled misuse

AI also changes the threats your *other* systems face: more convincing phishing and voice cloning (social
engineering), faster vulnerability discovery, automated fraud. Governance includes updating fraud, identity
verification and security-awareness controls for that world.

## Attacks and defences checklist

| Gap | Fix |
|---|---|
| Nobody knows which AI systems exist | AI inventory with owners and AI-BOM |
| Risk accepted implicitly | Named risk owner signs residual risk |
| Controls exist but no evidence | Map controls to NIST AI RMF / ISO 42001 / EU AI Act; keep test reports, logs and decisions |
| High-risk use treated like a chatbot | Classify under the EU AI Act and sector rules early, before design |
| Policies on paper only | Policies tied to enforced controls and monitored metrics |

## Lab — Governance pack for one AI system

1. Pick the system you hardened in Stage 3. Write its inventory entry: owner, purpose, users, models, data, tools.
2. Classify it under the EU AI Act and your sector's rules; justify the tier.
3. Map your existing controls (M03–M20) to the NIST AI RMF functions and to ISO/IEC 42001's main clauses in a single
   table; mark gaps.
4. Write a one-page model card / system card including intended use, limits, evaluation results with intervals,
   security testing summary, and human-oversight design.
5. Write the residual-risk statement and who accepts it.

*Done when:* an auditor reading the pack could trace every major risk to a control and every control to evidence.

## Check yourself

1. Name the four NIST AI RMF functions and one activity in each.
2. How does ISO/IEC 42001 differ from the NIST AI RMF?
3. Which of your domains' uses could be high-risk under the EU AI Act, and what follows?
4. What is KYC in the AI value chain, and why does the Microsoft framework call for it?
5. Why does a governance pack need evidence, not just policies?

## Go deeper

- [NIST AI RMF 1.0](https://www.nist.gov/itl/ai-risk-management-framework) and [NIST AI 600-1 Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence).
- [ISO/IEC 42001:2023](https://www.iso.org/standard/81230.html).
- [EU AI Act — Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) — Article 6 and Annex III (high-risk), Article 15 (accuracy, robustness, cybersecurity).
- Microsoft, [*AI Safety Can't Wait*](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/msc/documents/presentations/CSR/AI-Safety-Cant-Wait.pdf) (December 2026).
- [Google SAIF](https://saif.google/); UK DSIT, *Code of Practice for the Cyber Security of AI* (2025); CISA et al., *Deploying AI Systems Securely* (2024).
- AIR-Bench 2024 ([arXiv 2407.17436](https://arxiv.org/abs/2407.17436)) — safety benchmark built from regulation- and policy-specified risk categories (from secure-ai.github.io).
