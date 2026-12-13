# M18 — Confidential Computing and Weight Protection

**Stage 4 · ~8 hours · Prerequisites: M04, M05**

## Why it matters

Encryption protects data at rest and in transit. But to run a model, its weights and the user's data must be
decrypted into CPU and GPU memory — where the cloud operator, the hypervisor, a compromised host or a malicious
insider could read them. Frontier model weights are among the most valuable digital assets in the world, and the
prompts sent to them can be a hospital's patient notes. **Confidential computing** protects data **in use**, with
hardware that encrypts memory and proves what software is running before anyone hands it a secret.

## Core ideas

### 1. Trusted execution environments (TEEs)

A TEE is a hardware-isolated environment whose memory is encrypted and integrity-protected, so that even privileged
software outside it (host OS, hypervisor, cloud admin) cannot read or tamper with it.

- **Process-level enclaves** (Intel SGX): a small protected region inside a process. Strong isolation, awkward to
  program.
- **Confidential VMs**: a whole virtual machine is the protected unit. **AMD SEV-SNP** and **Intel TDX** encrypt the
  VM's memory and protect its integrity against the host. Run normal software, unchanged.
- **GPU confidential computing**: NVIDIA Hopper and Blackwell GPUs extend the trust boundary to GPU memory and to
  traffic between CPU and GPU.

### 2. Attestation and key release

Hardware isolation is useless if you can't tell whether you are talking to a genuine TEE running the code you expect.
**Attestation** solves this (M04, RFC 9334):

1. The TEE produces **evidence**: a hardware-signed report of what it is and what it is running (measurements of
   firmware, kernel, software).
2. A **verifier** checks the evidence against reference values and a policy.
3. A **key broker** releases secrets (model decryption keys, database credentials) **only if** the policy passes,
   over a channel that ends inside the TEE.

NVIDIA's documentation describes the order for a confidential VM with GPUs: verify the CPU evidence; verify evidence
for **every** assigned GPU (identity, firmware measurements, CC mode, reference values, certificate status); confirm
the approved guest will receive the secrets; then release them over a protected channel. In the Confidential
Containers stack this is the **Trustee** architecture: a Key Broker Service, an Attestation Service that appraises
evidence, and a Reference Value Provider Service that holds known-good values — denying by default.

A practical detail from NVIDIA's guide: after attestation, the operator must explicitly set the GPU's **ready state**
(`nvidia-smi conf-compute -srs 1`); the GPU accepts no work until then, and attestation does not set it automatically.
Good design: nothing sensitive runs until verification is complete.

### 3. NVIDIA's three deployment modes

NVIDIA's documentation stresses that the modes **do not provide interchangeable security guarantees** — each has its
own trust boundary:

| Mode | Who is trusted | Typical use |
|---|---|---|
| **Confidential VMs** (CPU TEE: SEV-SNP or TDX + GPU CC) | The CPU TEE, the guest software (kernel, driver, CUDA, workload), GPU hardware and NVIDIA-signed firmware, attestation and key services. Host OS, hypervisor and other tenants are outside | Running a model or sensitive workload on someone else's infrastructure |
| **Confidential Containers** (Kata Containers sandbox VMs + GPU Operator + Trustee) | Each pod runs in a hardware-isolated VM; attestation required before pulling encrypted images or receiving sealed secrets | Kubernetes workloads, e.g. serving models as containers |
| **Confidential Bare Metal** (Grace Blackwell / Vera Rubin rack scale) | The tenant controls the host OS, kernel, drivers and workload; measured launch and fresh attestation before key release; the infrastructure owner stays outside the runtime boundary | AI labs protecting weights at rack scale |

GPU configurations differ too: single-GPU CC encrypts CPU↔GPU traffic; Blackwell multi-GPU CC also encrypts
GPU↔GPU traffic over NVLink; Hopper's multi-GPU **Protected PCIe** mode encrypts CPU↔GPU but **not** GPU↔GPU over
NVLink, so the fabric and physical access must be assessed separately. Data moves between guest and GPU through
**bounce buffers** in shared memory that carry only ciphertext. Each GPU is assigned whole to one confidential VM;
features such as MIG, MPS and GPUDirect RDMA are not supported in those configurations.

### 4. What confidential computing does **not** protect

This is the part people get wrong. From NVIDIA's threat models and general TEE practice:

- **The code inside the TEE.** If your inference server is vulnerable or malicious, the TEE faithfully protects a
  compromised workload. Guest admins and guest software are trusted.
- **End users' data from the model owner** in modes where the model owner controls the workload.
- **Physical attacks** (probing the package, fault injection) and **side channels** beyond what the CPU vendor's model
  covers.
- **Network and storage data** outside the TEE — encrypt those separately.
- **Availability**: the operator can still switch you off.

### 5. Other ways to protect weights

- Access control and segmentation around training and serving clusters; few people with weight access; two-person
  rules for export.
- Encrypted weights with keys released only by attestation.
- Monitoring for bulk egress from weight stores.
- The RAND report *Securing AI Model Weights* (Nevo et al., 2024) defines security levels against increasingly
  capable attackers, up to nation states — a useful frame for "how much is enough?".

### 6. Hardware attacks on models (J-AISI type K)

**Rowhammer** flips bits in memory by rapidly accessing neighbouring rows. Flipping a few chosen bits in model weights
can cause targeted misbehaviour or plant a backdoor (e.g. Hong et al., 2019; Li et al., 2024, *One-bit-flip
matters*). Defences: ECC memory, hardware mitigations, integrity checks on weights in memory, and TEEs with memory
integrity protection.

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Cloud operator or host admin reads weights or prompts from memory | Confidential VM / containers with GPU CC |
| Secrets released to a tampered or fake server | Attestation of CPU **and every GPU** before key release; deny by default |
| Workload inside the TEE is compromised | Normal app security still applies — the TEE does not help here |
| GPU↔GPU traffic sniffed in multi-GPU Hopper PPCIe | Assess fabric and physical security; or use Blackwell multi-GPU CC |
| Weights exfiltrated by an insider | Least privilege, two-person export, egress monitoring, encrypted weights |
| Rowhammer bit flips in weights | ECC; integrity checks; memory-integrity-protected TEEs |

## Lab — Attestation-gated key release (no special hardware needed)

1. Read NVIDIA's Confidential VM threat model and "Attesting the GPU" page; write down, in your own words, what is
   trusted, what is not, and the four steps before secret release.
2. Run the Trustee quickstart locally (Docker Compose, evaluation only). Use `kbs-client` to request a secret without
   TEE evidence and confirm the **policy denies it** — that denial is the expected success result in a non-TEE
   environment.
3. Write the release policy you would use for a model-serving workload: which measurements, which GPU modes, which
   image digests.
4. Threat-model a "confidential inference" offering for a hospital: what does CC protect, what doesn't it, which other
   controls (M03, M05, M07, M14) are still required?
5. Stretch: if you have access to a cloud confidential VM with an H100, run NVIDIA's attestation SDK and check CC mode.

*Done when:* you can explain attestation-gated key release end to end, and list four things a TEE does not protect.

## Check yourself

1. What is protected "in use", and why do TLS and disk encryption not cover it?
2. Walk through the steps before a key broker releases a model key to a confidential VM with two GPUs.
3. Why do NVIDIA's three modes not provide interchangeable guarantees?
4. Name four things confidential computing does not protect.
5. How can Rowhammer attack a model, and what defends against it?

## Go deeper

- [NVIDIA Confidential Computing documentation](https://docs.nvidia.com/confidential-computing) — Overview; Confidential VMs ([threat model](https://docs.nvidia.com/confidential-computing/virtual-machines/threat-model), [attesting the GPU](https://docs.nvidia.com/confidential-computing/virtual-machines/deployment-guide/attest)); Confidential Containers ([attestation](https://docs.nvidia.com/confidential-computing/containers/attestation)); Confidential Bare Metal.
- [NVIDIA Attestation](https://docs.nvidia.com/attestation/) and the [Attestation SDK](https://github.com/nvidia/attestation-sdk).
- [NVIDIA Secure AI with Blackwell and Hopper GPUs whitepaper](https://docs.nvidia.com/nvidia-secure-ai-with-blackwell-and-hopper-gpus-whitepaper.pdf).
- [Confidential Containers](https://confidentialcontainers.org/docs/) and [Trustee](https://github.com/confidential-containers/trustee).
- [Intel TDX documentation](https://www.intel.com/content/www/us/en/developer/tools/trust-domain-extensions/documentation.html); [AMD SEV-SNP whitepaper](https://docs.amd.com/v/u/en-US/SEV-SNP-strengthening-vm-isolation-with-integrity-protection-and-more).
- [RFC 9334 — RATS Architecture](https://www.rfc-editor.org/rfc/rfc9334).
- Nevo et al., *Securing AI Model Weights* (RAND, 2024).
- Hong et al., [*Terminal Brain Damage: Exposing the Graceless Degradation in Deep Neural Networks Under Hardware Fault Attacks*](https://arxiv.org/abs/1906.01017) (USENIX Security 2019).
