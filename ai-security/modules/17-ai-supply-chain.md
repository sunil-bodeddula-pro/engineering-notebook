# M17 — AI Supply Chain Security

**Stage 4 · ~6 hours · Prerequisites: M04, M06, M10**

## Why it matters

Almost nobody trains from scratch. You download base models, tokenizers, datasets, fine-tuning adapters, Python
packages, container images and MCP servers — each one written by someone else. Malicious model files that run code on
load have been found on public model hubs; coding assistants sometimes recommend packages that don't exist, which
attackers then register ("slopsquatting"). The AI supply chain is the classic software supply chain plus model and data
artifacts that are harder to inspect.

## Core ideas

### 1. What is in an AI supply chain

| Artifact | Risk |
|---|---|
| Model weights and configs | Code execution on load (pickle); backdoors (M10); swapped files |
| Tokenizers and processors | Custom code executed on load (`trust_remote_code`) |
| Datasets | Poisoning; licence and privacy problems; changed after you checked them |
| Fine-tuning adapters (LoRA) | Backdoors; safety removal |
| Python and system packages | Typosquatting, dependency confusion, compromised maintainers, hallucinated package names |
| Container images and base images | Vulnerable or malicious layers |
| MCP servers, plugins, agent skills | Run with your permissions; tool poisoning (M13) |
| Model APIs | Provider changes the model under the same name; data-retention terms |

### 2. Malicious model files

- **Pickle-based formats** (PyTorch `.pt`/`.pth`/`.bin`, joblib, some older formats) execute code when loaded (M06).
- `trust_remote_code=True` runs Python shipped in the repository.
- Even Keras `Lambda` layers can carry code.

Controls: load **safe formats** — `safetensors` (weights only, no code), GGUF, ONNX; scan pickles with tools such as
ModelScan or picklescan before anything else touches them; never enable remote code for unreviewed repositories; load
untrusted models only inside a sandbox (M05) with no credentials and no network.

### 3. Provenance and integrity

- **Pin by hash**: reference models by repository *and* commit/revision hash, not just a name that can change.
- **Sign and verify**: publishers sign model manifests; consumers verify before loading (OpenSSF model signing with
  Sigstore — identity-based signing and a transparency log).
- **SLSA** levels describe how trustworthy a build's provenance is (who built it, from what source, on what platform);
  apply them to training pipelines too: training data hashes, code commit, environment and outputs recorded and signed.
- **Internal model registry**: mirror approved models; only the registry is reachable from production.

### 4. Bills of materials

An **SBOM** lists software components; an **AI-BOM / ML-BOM** adds models, datasets, their versions, licences and
provenance (CycloneDX has ML-BOM support; SPDX 3.0 has AI and dataset profiles). You need it to answer "are we using
the model that was just reported as backdoored?" in minutes, not weeks.

### 5. Packages and hallucinated dependencies

LLMs suggest package names that don't exist; attackers register those names with malware (Spracklen et al., 2024).
Controls: pin exact versions with lockfiles and hashes; use a private package proxy with an allowlist; review new
dependencies; never let an agent `pip install` from the open internet without checks.

### 6. Secure AI development frameworks

NIST SP 800-218A extends the Secure Software Development Framework to generative AI and dual-use foundation models:
protect training data and weights, verify provenance, test for AI-specific vulnerabilities, and keep records. Google's
Secure AI Framework (SAIF) and CISA-led joint guidance on deploying AI systems securely cover the same ground from
different angles.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Malicious pickle model runs code on load | Safe formats only; scan; sandboxed loading; no `trust_remote_code` |
| Model replaced under the same name | Pin to revision hash; verify signatures; internal registry |
| Backdoored adapter or fine-tune from a hub | Known publishers; evaluate in a sandbox; post-load safety evals |
| Hallucinated or typosquatted package | Lockfiles with hashes; package allowlist via proxy; review new deps |
| Unknown exposure when a model is reported bad | AI-BOM listing models, datasets and versions in every service |
| Compromised MCP server or plugin | Install from trusted sources; pin versions; sandbox; least privilege |

## Lab — Lock down a model pipeline

1. Write a loader that accepts only `safetensors`/GGUF, pins repository + revision hash, verifies a signed manifest
   (M04) and refuses everything else.
2. Run ModelScan (or picklescan) over a few public pickle-format models and over a malicious one you craft yourself in
   a container; record what each tool catches.
3. Produce an ML-BOM (CycloneDX) for one of your AI services: models, datasets, packages, versions, licences.
4. Set up a package allowlist (a local proxy or `pip --require-hashes` with a lockfile) and show an unpinned install
   failing.
5. Ask a coding assistant for a library for an obscure task; check whether every suggested package actually exists
   and who publishes it.

*Done when:* your pipeline can load only verified, safe-format models, and you can answer "where do we use model X?"
from the BOM.

## Check yourself

1. Why is a `.pt` file from a hub dangerous, and what makes `safetensors` safer?
2. What does pinning to a revision hash protect against that pinning to a name does not?
3. What does an AI-BOM contain that an SBOM does not?
4. What is slopsquatting, and how do you defend against it?
5. Which SLSA ideas apply to a training pipeline?

## Go deeper

- Hugging Face, [safetensors](https://huggingface.co/docs/safetensors/) and [security documentation](https://huggingface.co/docs/hub/security).
- [Protect AI ModelScan](https://github.com/protectai/modelscan); [picklescan](https://github.com/mmaitre314/picklescan).
- [OpenSSF model signing](https://github.com/sigstore/model-transparency); [SLSA](https://slsa.dev).
- [CycloneDX ML-BOM](https://cyclonedx.org/capabilities/mlbom/).
- Spracklen et al., [*We Have a Package for You! A Comprehensive Analysis of Package Hallucinations by Code Generating LLMs*](https://arxiv.org/abs/2406.10279) (2024).
- [NIST SP 800-218A](https://csrc.nist.gov/pubs/sp/800/218/a/final); [Google SAIF](https://saif.google/).
- [OWASP LLM03 Supply Chain](https://genai.owasp.org/llm-top-10/).
