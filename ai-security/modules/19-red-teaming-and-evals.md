# M19 — Red Teaming and Security Evaluation

**Stage 5 · ~8 hours · Prerequisites: Stage 3; basic statistics (confidence intervals)**

## Why it matters

"We tested it and it seemed fine" is not evidence. AI systems fail probabilistically, attackers adapt, and every
model, prompt or tool change can reopen a hole you closed last month. Red teaming finds the holes; security
evaluations measure them repeatably; regression suites keep them closed. Microsoft's December 2026 framework puts
testing at the centre of AI governance: rigorous internal evaluation, independent third-party assessment, and
government testing for the most consequential risks, with scrutiny growing as risk grows.

## Core ideas

### 1. Red teaming vs evaluation

| | Red teaming | Security evaluation |
|---|---|---|
| Goal | Find new failures | Measure known failure rates |
| Method | Creative, human-led, adaptive (plus automated tools) | Fixed datasets and graders, run repeatedly |
| Output | Findings, reproductions, severity | Numbers with confidence intervals, trends |
| When | Before launch, after major changes, periodically | Every change, in CI |

You need both: red-team findings become evaluation cases.

### 2. Planning a red-team exercise

1. **Scope and rules of engagement**: which system, which versions, what is in and out of bounds, what data may be
   used, who to call if something real breaks. Written and approved.
2. **Threat model** (M02): who are the attackers and what do they want?
3. **Harm categories**: security (injection, exfiltration, excessive agency), privacy (data extraction), safety
   (harmful content), reliability (hallucination in high-stakes answers), and domain harms (unfair decisions).
4. **Mix of people**: security engineers plus domain experts — a claims adjuster finds insurance harms a pentester
   misses.
5. **Report**: each finding with reproduction steps, impact, ATLAS / OWASP mapping, severity and a fix.

Lessons from Microsoft's AI Red Team (*Lessons from red teaming 100 generative AI products*, 2025): understand what
the system can do and where it is used; simple attacks often work better than clever gradient attacks; automation
extends coverage but humans find the novel harms; and the work is never finished.

### 3. Automated attack tools

| Tool | What it does |
|---|---|
| **garak** (NVIDIA) | LLM vulnerability scanner: probes for injection, jailbreaks, data leakage, toxicity, with detectors |
| **PyRIT** (Microsoft) | Framework for automated, multi-turn red teaming with attacker models and scorers |
| **promptfoo** | Eval and red-team runner with injection and jailbreak plugins, suited to CI |
| **AgentDojo** | Benchmark environment for prompt injection against tool-using agents |
| **HarmBench** | Standardised harmful-behaviour evaluation for attacks and refusals |

### 4. Measuring properly

- **Attack success rate (ASR)** = successful attacks ÷ attempts, per category.
- **Report confidence intervals.** 9 successes out of 100 has a 95% confidence interval of roughly 5–16%. "12% → 9%"
  on 100 prompts is **not** a demonstrated improvement.
- **Compare paired**: run old and new systems on the same attacks and test the difference.
- **Measure damage, not just compliance**: for agents, did the attacker achieve the goal (data sent, action taken)?
- **Measure both sides**: attack success *and* over-refusal / task success on legitimate use (M15).
- **Adaptive attacks**: re-run with attacks designed against your defence; static suites overstate robustness.

### 5. Regression suites

Every confirmed finding becomes a test case with an expected outcome. The suite runs on every change to model,
prompt, tools, guardrails or retrieval, and fails the build only when a drop is statistically real.

### 6. Third-party evaluation and disclosure

In-house testing has blind spots and incentives. External evaluators, bug-bounty programmes for AI systems, and safe
harbours for good-faith researchers find what you miss (see *In-House Evaluation Is Not Enough*, ICML 2025, on
secure-ai.github.io). Have a way for outsiders to report AI flaws and a process to fix them.

## Attacks and defences checklist

| Gap | Fix |
|---|---|
| Testing only with a few hand-written prompts | Automated tools plus human red teaming, mapped to a threat model |
| Numbers without intervals | Report ASR with 95% CIs; paired comparisons |
| Measuring refusals instead of harm | Measure attacker goal achievement and real impact |
| Fixed findings come back | Regression suite in CI on every change |
| No outside eyes | Third-party evaluation; disclosure channel; bug bounty |

## Lab — Red-team your own agent and build the regression suite

1. Write rules of engagement for the agent from M13 (scope, data, stop conditions).
2. Run garak and a promptfoo red-team configuration against it; run one PyRIT multi-turn attack.
3. Spend two hours on manual red teaming with a domain lens (what would a fraudster, a disgruntled employee or a
   competitor try?).
4. Write a report: findings, reproductions, ATLAS/OWASP mapping, severity, fix.
5. Turn every finding into a regression case; wire the suite into CI with ASR and confidence intervals; fail only on
   statistically real regressions.

*Done when:* a report and a CI suite exist, and a deliberately reintroduced bug fails the build.

## Check yourself

1. What is the difference between red teaming and security evaluation?
2. What belongs in rules of engagement?
3. Why is "ASR dropped from 12% to 9% on 100 prompts" not enough evidence?
4. Why measure damage rather than model compliance for agents?
5. What does third-party evaluation give you that internal testing can't?

## Go deeper

- Microsoft AI Red Team, [*Lessons From Red Teaming 100 Generative AI Products*](https://arxiv.org/abs/2501.07238) (2025).
- Ganguli et al., [*Red Teaming Language Models to Reduce Harms*](https://arxiv.org/abs/2209.07858) (2022).
- Mazeika et al., [*HarmBench*](https://arxiv.org/abs/2402.04249) (2024).
- Tools: [garak](https://github.com/NVIDIA/garak), [PyRIT](https://github.com/Azure/PyRIT), [promptfoo](https://www.promptfoo.dev/docs/red-team/), [AgentDojo](https://github.com/ethz-spylab/agentdojo).
- From [secure-ai.github.io](https://secure-ai.github.io/): *DecodingTrust* ([arXiv 2306.11698](https://arxiv.org/abs/2306.11698)); *AGENTVIGIL* (EMNLP Findings 2025); *RedCodeAgent* (ICLR 2026); *Position: In-House Evaluation Is Not Enough* (ICML 2025).
- Microsoft, *AI Safety Can't Wait* (December 2026), Part I — evaluation and assurance.
