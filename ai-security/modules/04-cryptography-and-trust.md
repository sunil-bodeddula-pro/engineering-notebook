# M04 — Cryptography and Trust

**Stage 0 · ~5 hours · Prerequisites: M01**

## Why it matters

You will never design a cipher, but you will constantly decide *what to sign, what to encrypt, what to hash and whose
key to trust*. In AI security those decisions protect model files from tampering, prove a GPU is genuine before it
receives secret weights, and keep training data private. This module teaches enough cryptography to make those
decisions correctly and to spot when someone else has not.

## Core ideas

### 1. The primitives and what each guarantees

| Primitive | Guarantees | Does **not** guarantee | Use it for |
|---|---|---|---|
| **Cryptographic hash** (SHA-256) | Same input → same digest; any change → different digest; infeasible to find two inputs with the same digest | Who made the file; secrecy | Detecting changes; content addresses for models and datasets |
| **Password hash** (Argon2, bcrypt, scrypt) | Slow, salted hashing so stolen hashes are hard to crack | Anything else | Storing passwords — never plain SHA-256 |
| **MAC** (HMAC) | Message came from someone holding the shared key and was not altered | Which of the key holders sent it | Webhook signatures, signed internal tokens |
| **Symmetric encryption** (AES-GCM, ChaCha20-Poly1305) | Confidentiality **and** integrity with one shared key | Key distribution | Encrypting data at rest, weights, backups |
| **Asymmetric encryption / key exchange** (ECDH, RSA-OAEP) | Two parties agree a secret without sharing one first | Identity of the other party | Setting up encrypted channels |
| **Digital signature** (Ed25519, ECDSA) | Only the private-key holder could have produced it; content unchanged | That the signer is who you think — that needs PKI | Signing model files, releases, attestation reports |

**Rule:** use authenticated encryption (the GCM / Poly1305 modes). Encryption without integrity lets an attacker
change ciphertext in useful ways.

### 2. Trust in public keys: PKI and certificates

A signature only proves "the holder of this key signed it". **PKI** answers "whose key is it?": a certificate binds a
public key to a name, signed by a certificate authority (CA) you already trust. Certificate chains, expiry and
revocation all exist to keep that binding honest. Newer systems (Sigstore) use short-lived certificates tied to an
identity (a CI workflow, an email) and a public **transparency log**, so anyone can audit what was signed.

### 3. TLS in one paragraph

TLS gives a connection confidentiality, integrity and **server authentication** (the server proves its identity with
a certificate). Mutual TLS (mTLS) also authenticates the client and is common between internal services. TLS protects
data **in transit** only: once it arrives, it is plaintext in memory.

### 4. Data in transit, at rest and **in use**

- **In transit:** TLS.
- **At rest:** disk, database and object-store encryption, with keys in a KMS.
- **In use:** while being processed, data is plaintext in CPU/GPU memory. Protecting it there needs **trusted
  execution environments** (M18), where hardware encrypts memory and proves what code runs.

### 5. Key management is the hard part

Cryptography rarely fails; key handling does. Keys belong in a KMS or HSM, are rotated, have narrow purposes, and are
released only to authorised workloads. "Who can make the KMS decrypt this?" is the real question about any encrypted
asset.

### 6. Attestation (preview of M18)

**Remote attestation** lets a machine prove, with a hardware-rooted signature, *what* it is and *what software it is
running*. A verifier checks the evidence against expected values (reference measurements) and a policy, and only then
does a key broker release a secret (RFC 9334 defines the roles: attester, verifier, relying party).

## The AI angle

| Need | Primitive |
|---|---|
| Detect a swapped or modified model file | Hash pinned in your config; **signature** from the publisher |
| Prove which dataset version trained a model | Hash of the dataset manifest recorded with the model |
| Release model weights only to a genuine, unmodified inference server | Attestation + key broker (M18) |
| Keep weights confidential in storage and transit | Authenticated encryption, keys in KMS, TLS / mTLS |
| Make agent action logs tamper-evident | Hash chains or append-only signed logs (M20) |
| Provenance of AI-generated content | Content credentials (C2PA) and watermarking — useful signals, not proof |

## Attacks and defences checklist

| Attack | Defence |
|---|---|
| Model file replaced on a mirror or in the registry | Pin hashes; verify publisher signatures before loading |
| Weights stolen from storage or a backup | Encrypt at rest; restrict KMS decrypt to the serving identity |
| Secrets readable on a compromised inference host | Confidential computing with attestation-gated key release |
| Logs altered to hide what an agent did | Hash-chained, append-only logs held outside the agent's reach |
| "Encrypted" data modified without detection | Authenticated encryption only |

## Lab — Sign and verify a model

1. Download a small model in `safetensors` format. Compute its SHA-256 and pin it in a config file.
2. Write a loader that refuses to load if the hash differs. Change one byte and confirm it refuses.
3. Generate an Ed25519 key pair; sign a manifest that lists the model files and hashes; verify the signature before
   loading.
4. Read the OpenSSF model-signing project's README and note what it adds (identity-based signing, transparency log).

*Done when:* your loader rejects a modified file and an unsigned manifest.

## Check yourself

1. What does a hash prove, and what does it not prove?
2. Why is a signature useless without knowing whose key it is?
3. What is the difference between protecting data at rest, in transit and in use?
4. Why must you use authenticated encryption?
5. In attestation, what do the attester, verifier and relying party each do?

## Go deeper

- Jean-Philippe Aumasson, *Serious Cryptography*, 2nd ed. (No Starch, 2024) — chapters on hashing, AEAD, signatures.
- [RFC 9334 — RATS Architecture](https://www.rfc-editor.org/rfc/rfc9334).
- [Sigstore documentation](https://docs.sigstore.dev/) and [OpenSSF model signing](https://github.com/sigstore/model-transparency).
- OWASP, [Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html).
