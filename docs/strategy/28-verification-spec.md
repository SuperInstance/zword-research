# Verification: who must be able to re-derive a zword receipt chain

> Author: lead (Mavis) · Date: 2026-12-21 · Status: **Q5 resolved by Casey, 2026-12-21** — this is the specification
> Scope: the requirement a zword receipt chain must satisfy to count as evidence — who must be able to verify it,
> across which boundaries, and what that forces on the row, the key, the export and the verifier. It does not choose
> a dialect (Q1, settled), does not build anything, and does not decide Q3, Q4 or Q6.
> Measured against: `quilt-stone` @ `48edf034`, `quilt-mcp-receipts` @ `573f2b32`, zword @ `1d2f55f`,
> `quilt-rust` @ `000fd482`. Measurements and defects are in `29-verification-conformance.md`.
> Tags: **[VERIFIED]** read or measured this session · **[VERIFIED by leg]** primary source re-read by a leg ·
> **[DOCUMENTED]** asserted by a README/doc only · **[INFERRED]** reasoned · **[UNMEASURED]** not measured.

---

## TL;DR

- Casey, 2026-12-21: **anyone holding the chain file and the producer's public key must be able to re-derive it**;
  **verification itself must write a row**; **a clean-room project may stay sealed**.
- Those three fit together only if *evidence is tier-relative*: an **open** chain is evidence to the world, a
  **sealed** chain is evidence only inside its room, and row 0 says which. [INFERRED]
- The blocker was never cryptography. Both signing substrates already sign — stone's `signTip` (ed25519 over
  `"stone-v2" || tip`) and `quilt-mcp-receipts` v3 (`sigAlg:"ed25519"` + `sigKeyFp`). The blocker is **key
  distribution**: neither has a registry, and stone's spec says so outright. [VERIFIED by leg]
- qmr1's HMAC can never carry an open chain: verifying needs the shared secret, and holding it also grants
  signing. The README's "any agent, inside or outside the account" means *ask the server*, not *check it
  yourself*. [VERIFIED by leg]
- zword satisfies none of it today: no row is signed, no `key_id` or installation id is written into any row,
  no export or verify command exists, and a copied store always reads
  `cached, unauthenticated: integrity-checked only`. [VERIFIED by leg]
- Testing found three defects the spec must close: a signature that does not cover rows appended after it, a
  false "signature invalid" verdict caused by key *type*, and a canonical form that a second language gets wrong
  on 7 of 15 hazard cases. [VERIFIED — `29-verification-conformance.md`]
- The fleet already has the rule that makes this more than taste: **"No chain may be verified by a single repo —
  a verification monoculture is refused."** [DOCUMENTED] `docs/superinstance/02-conventions-and-culture.md:68`
- The most dangerous thing in zword is a word: `sweep-integrity` prints `"verified"` for another
  installation's records, and the CLI never mentions provenance at all. [VERIFIED by leg]
- Cost is not the constraint: sealing 2,953 lean rows is 0.95 % of a sweep
  (`docs/strategy/26-receipt-cost-measurement.md` §3.3). Signing, keyring and export costs are UNMEASURED.

---

## 1. What Casey decided

| Question | Answer | Consequence |
|---|---|---|
| Who must be able to re-derive a sealed zword chain for it to count as evidence? | **Anyone: chain file + public key** | No zword, no shared secret, no server, no trust in the producer |
| Must the act of verifying a chain be recorded? | **Yes — verification writes a row** | Verification becomes an artifact, not a console message |
| May a clean-room project forbid exporting a verifiable chain? | **Yes — sealed is a valid tier** | Not every chain is evidence to the world |

The first and third answers are in tension unless the tier is explicit. A clean-room project cannot be required to
publish keys and export chains; an auditor-grade chain cannot be satisfied by a local integrity check. So the
resolution is: **the tier is declared in the chain header, and "evidence" is relative to the tier.** [INFERRED]

---

## 2. Two tiers

| | **open** (default; required for evidence) | **sealed** |
|---|---|---|
| Who can verify | anyone with the chain file and the published public key | the producing room only |
| Key material | asymmetric only; `key_id` → public key published by the producer | may be symmetric (HMAC) or a private keyring |
| Export | permitted and intended | forbidden |
| Counts as evidence | yes, to anyone | no — outside its room it is a working record |

Rules that follow:

- Row 0 MUST carry `tier: "open" | "sealed"`. A verifier that meets an unknown tier MUST refuse, fail-closed.
- A sealed chain MUST NOT be exported, published, or referenced by an open chain.
- Converting sealed → open MUST mint a **new** chain; the sealed source is never mutated. This mirrors
  `upgrade_chain`, which re-hashes a verified segment into a new standalone set and leaves the source store
  untouched (`quilt-mcp-receipts/README.md:66-69`). [VERIFIED by leg]
- An open chain MUST NOT contain a row whose verification requires a secret. A chain of qmr1 HMAC rows is
  therefore **sealed**, not open — and there is no migration path, because existing qmr1 rows are never re-signed
  (`quilt-mcp-receipts/docs/qmr2-design.md:288-289`). [VERIFIED by leg]
- This is orthogonal to qmr2's *custody* law, which governs the hash dialect (`sha256-custody` vs
  `fnv1a-canary`), not who may verify (`quilt-mcp-receipts/README.md:56-65`).
- **No chain may be sealed with a substrate's built-in default secret.** Measured: a qmr1 chain sealed with the
  server's hardcoded dev constant (`quilt-mcp-receipts/server.mjs:42`) was verifiable — and signable — by an
  outsider holding no secret at all. A default secret makes a chain worse than sealed: it is forgeable. [VERIFIED]

---

## 3. The requirements

**R1 — Evidence is tier-relative.** An open chain is evidence to anyone; a sealed chain is evidence only inside
the room that produced it. A sealed chain is a legitimate artifact, not a failed open chain. (Casey, 2026-12-21.)

**R2 — Row 0 declares the tier; an unknown tier is refused.** Row 0 is the `stone.header` row
(`quilt-stone/STONE-SPEC.md:228`); `tier` is a field in it. The substrate has no tier concept today — the join
adds it. [INFERRED]

**R3 — An open chain MUST be verifiable with the chain file and the producer's published public key, and nothing
else.** No zword, no store, no installation key, no shared secret, no server, no network. Measured in a sandbox
with uid 65534, no network and the producer's private key unreachable (`29-verification-conformance.md` §3).

**R4 — Symmetric material MUST NOT carry an open chain's verifiability.** A qmr1 row's `sig` is
`HMAC-SHA256(secret, "qmr1:sig:" + id)`; verifying it requires the secret, and holding the secret grants signing
(`quilt-mcp-receipts/README.md:20-21`, `:175`, `:220-221`; `quilt-mcp-receipts/server.mjs:177`, `:200-202`).

**R5 — Chain verification and signature verification are two verdicts; "verified" MUST NOT be reported unless
both hold.** `verifyChain` never reads `sig` (`stone.mjs:1091-1137`); `verifyTipSignature` is a separate call
(`stone.mjs:1221-1281`; `quilt-stone/STONE-SPEC.md:262`).

**R6 — The signature MUST cover the chain's current tip.** Measured defect: a row appended after the last
`stone.sign` row re-seals into a chain that `verifyChain` accepts, and the signature still verifies, because
both consider only the prefix before the sign row. The join MUST reject `signRow.tip !== chain.tip`.
[VERIFIED — `29-verification-conformance.md` §4]

**R7 — Binding is not identity.** Without a keyring the verdict is `identity: null, binding_only: true`
(`stone.mjs:1198-1220`). A verifier MUST report "unattributed", never "verified by X". Stone's own comment is
the rule: an embedded public key "establishes only BINDING … never IDENTITY" (`stone.mjs:1210-1213`).

**R8 — Key distribution is a deliverable, under one fingerprint law.** Neither substrate has a registry
(`quilt-stone/STONE-SPEC.md:275-278`). The join MUST publish `{key_id → public key PEM}` per producer, and MUST
use `sha256(SPKI PEM)` as the key id — measured byte-identical from Node and Python, and it is already qmr2's
`sigKeyFp` law, shared deliberately so "each repo verifies the other's artifact under its own law, by name"
(`quilt-mcp-receipts/docs/qmr2-design.md:241-243`). [VERIFIED]

**R9 — Genesis MUST travel with the chain.** `quilt-cell-ledger/1` and `quilt-edge/1` root at a per-chain commit
that "generally cannot be recovered from the entries"; a caller must supply `ryuGenesisCommit` /
`ryuEdgeGenesis` or receive a verdict saying so, counted apart as `chainsNeedingGenesis`
(`quilt-stone/STONE-SPEC.md:114-118`; `stone.mjs:1102-1112`; `verify_all.mjs:272-276`). **Not a pass.**
`stone-v1` avoids this by construction: row 0 carries `STONE-GENESIS-1` (`quilt-stone/STONE-SPEC.md:88`, `:228`).

**R10 — The canonical form is part of the contract.** A second reader reproduces stone only if it parses numbers
as IEEE-754 doubles, sorts keys by UTF-16 code units, and escapes lone surrogates; a naive `json.dumps` reader
disagreed on 7 of 15 hazard cases and would call a valid chain tampered. Producers MUST NOT emit floats, integers
above 2^53, or non-ASCII keys. [VERIFIED — `29-verification-conformance.md` §6] Note that `CellLedger` takes the
opposite decision on purpose — it keeps the float marker (`85.0`, not `85`) so its JS/Python ports stay on-chain
(`quilt-rust/packages/core/src/ledger.rs:235-241`): two canonical forms, two failure modes.

**R11 — Verification MUST write a row, into the verifier's own chain, never into the subject.** Verified: the
subject's digest was byte-identical before and after, and the verification chain itself verified in a sandbox.
[VERIFIED — `29-verification-conformance.md` §5]

**R12 — Two readers.** An open chain's evidence status requires a verification row from a reader that is not the
producer's own implementation — the fleet's two-reader rule
(`docs/superinstance/02-conventions-and-culture.md:68`). Measured: stone's verifier and an independent Python
implementation agreed on all 12 cases. [VERIFIED]

**R13 — A verifier MUST distinguish "could not check" from "the signature is bad".** Measured defect: `edVerify`
tries `verify(null, msg, sig, pub)` and falls back only on `ERR_INVALID_ARG_TYPE`; on Node v24.21.0 that first
call throws `ERR_OSSL_UNSUPPORTED`, so a PEM-string key returns `signature invalid for this tip and key` — a
false negative that reads exactly like a forgery (`stone.mjs:1190-1196`). [VERIFIED]

**R14 — Rows carry digests, not payloads.** A lean row costs 0.085 % of one candidate's analysis; a row carrying
the 4.2 KB slice costs 1.76 % (`docs/strategy/26-receipt-cost-measurement.md` §4). An open chain must never leak
the analysed bytes.

**R15 — Verification by proxy does not satisfy R3.** Asking a server to verify is not verifying. `verify_chain`
runs server-side with the server's configured secret (`quilt-mcp-receipts/server.mjs:239-331`, `:620-628`).

**R16 — The tip must be anchored, not merely the rows.** Per-row signatures do not anchor a tip: a truncated
chain verifies as a shorter chain, because every surviving row's signature still covers its own `id` and `prev`.
**Measured** on `quilt-mcp-receipts` @ `573f2b32`: dropping the tail of a 3-row chain — to 2 rows, to 1 row, or
emptying the store — returns `ok:true` with the shorter `count` and the new tip, for qmr1 HMAC **and** for v3
ed25519 under a public keyring; truncating to 2 rows and appending a *different* row 3 also verifies; and a
running server does not notice its store shrinking (`29-verification-conformance.md` §7.1). Only removing a
middle or first row is caught, and by `E_SEQ_MISMATCH` — position, not signature. qmr1 lists tip anchoring as a
non-goal (`quilt-mcp-receipts/DESIGN.md:186`) and names the fix itself: an external tip commit turns truncation
into "a detectable count/tip regression against the anchor" (`quilt-mcp-receipts/DESIGN.md:156-159`); stone
anchors the tip by signing it, which R6 then requires to be the *current* tip. An open chain MUST therefore sign
or publish its tip. [VERIFIED]

---

## 4. What each system can carry today

| System | Re-derivable by a stranger | Signature | Key distribution | Open tier today |
|---|---|---|---|---|
| **stone** (`stone-v1`) | yes, from row 0 — genesis is in the header | ed25519 over `"stone-v2" || tip` (`stone.mjs:1167-1184`) | none; verifier supplies the key out of band | **yes**, with a published keyring plus the R6 tip check |
| **qmr1** (HMAC) | `id` chain yes; `sig` **no** | HMAC-SHA256, shared secret | env var or a gitignored file; no distribution mechanism documented | **no** — sealed only |
| **qmr2 v3** | yes | ed25519 per row, `sigKeyFp` | per-call `keyring`; no registry, no PKI, no revocation | yes, with a published keyring |
| **CellLedger** (`quilt-rust`) | yes, if genesis travels with the rows | **none** — no signature construct anywhere in the file | n/a | **no**, until a tip signature exists |
| **zword** | **no chain at all** — measured: a copied store reads `origin unknown`, and no stored row carries a key id, installation id or signature | none; the one MAC covers snapshot metadata only; a capsule adds an unkeyed SHA-256 and a provenance label only its own installation can read | installation key is symmetric and per-user | **no** |

Measured on the real server (`.scratch/q5-lab/qmr/RESULTS.md`): a second installation with **no shared
secret** and only a public keyring verified 3/3 ed25519 rows offline; the same chain with no keyring failed
`E_UNKNOWN_SIGNER at_seq:1`; a chain mixing an ed25519 row with an HMAC row failed `E_BAD_SIGNATURE at_seq:2`
unless the secret was also supplied; and `verify_chain` / `verify_attribution` left the store byte-identical.

Sources: stone — this session; qmr — `.scratch/q5-evidence.md` and `29-verification-conformance.md` §7;
CellLedger — `quilt-rust/packages/core/src/ledger.rs` (`verify_chain` at `:871`, `chain_hash` at `:851`,
`canonical_json` at `:193`, no matches for `ed25519|signature|hmac|public_key` in the file); zword — `§5` below.

---

## 5. What zword must add

| Today | Required | Source |
|---|---|---|
| No row carries a `key_id`, an installation id or a signature | a signed tip at minimum; `key_id` in the signature row | `src/store/trust.rs:18-21`; no signing in row paths |
| No command exports or re-verifies receipts | an export that writes the chain file plus a published keyring | no `verify\|attest\|receipt\|export` subcommand exists |
| The installation key MACs store records; if it is lost zword creates a new one and every store reads `cached, unauthenticated: integrity-checked only` | the installation key must not be the basis of evidence | `src/store/trust.rs:114-118`, `:662-713` |
| A store from another installation is always `Received` or `Unknown` | an open chain must be portable and self-describing | `src/store/trust.rs:23-29`, `:37-40` |
| `sweep-integrity` prints `"integrity":"verified"` for **another installation's** records — it checks unkeyed SHA-256 self-consistency | never call that verification; R5 and R15 exist for this | `src/sweep_results.rs:1452-1517`; measured |
| Provenance is surfaced only by the MCP server; the CLI prints identical JSON with empty stderr | provenance must travel inside the exported artifact, not in a server reply | `src/bin/zword-mcp.rs:15434-15458`; measured |
| The only MAC in a store covers snapshot metadata, never analysis rows | a signature must cover the rows | `src/snapshot_verify.rs:96-145` |

The trust model is not wrong; it is answering a different question. "Nothing inside a store can assert trust for
it" (`src/store/trust.rs:18-21`) is exactly right for a local cache. It is simply not an evidence system.

---

## 6. The verification row

A verification row is appended to the **verifier's own** open chain, signed by the verifier's key:

```json
{ "kind": "receipt", "seq": 1, "subject": "verification",
  "subject_chain_sha256": "<sha256 of the subject file>",
  "subject_rows": 11, "subject_tip": "<body tip>", "dialect": "stone-v1",
  "reader": "python-independent", "runtime": "python 3.14.4",
  "verdict": "evidence" | "rejected",
  "attributed": true, "covers_tip": true, "reasons": [] }
```

Rules: the subject is never written to; a **rejected** verdict is a row too, because a refutation is evidence;
the verification chain is itself open-tier and signed with `signer_role: "verifier"`; and R12 requires at least
one row from a reader that is not the producer's implementation.

---

## 7. Exit tests (replaces the Step 2 and Step 4 exit tests in `27-next-phase-brief.md`)

- **Step 2 — emit one receipt row.** An exported chain file plus a published keyring, in a sandbox with no zword,
  no state directory and no network, re-derives genesis→tip and reports chain ok **and** signature ok **and**
  covers-tip, from two independent readers that agree.
- **Step 4 — expose it over MCP.** A second process verifies and writes a verification row into its own chain,
  and the subject chain's digest is unchanged afterwards.
- **Negative control.** All eight tamper variants in `29-verification-conformance.md` §4 must come back
  non-evidence, including the laundering case (edit, re-seal, signature now names the old tip).

---

## 8. What this does not decide

- Q3 (which Quilt runtime), Q4 (product direction) and Q6 (NoModem in scope) remain open.
- **Who operates the key registry.** The requirement is that one exists and is published; the operator is
  Casey's call.
- Whether upstream zword wants any of this (`24-open-questions.md` §2 item 7 asks the maintainer; Casey has
  now specified the requirement, not the maintainer's intent).
- Which dialect a given project uses — Q1 settled that it is per project.

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| "A receipt without a chain is a rumor" | [VERIFIED] | `quilt-stone/STONE-SPEC.md:28-31` |
| 14 dialects; `stone-v1` is the forward format | [VERIFIED by leg] | `quilt-stone/STONE-SPEC.md:81-96`, `:224-232` |
| Per-chain genesis cannot be recovered from rows | [VERIFIED by leg] | `quilt-stone/STONE-SPEC.md:98-122`; `stone.mjs:1102-1112` |
| `signTip` signs `"stone-v2" || tip` with ed25519 | [VERIFIED by leg] | `stone.mjs:1167-1184` |
| `verifyChain` never checks signatures | [VERIFIED by leg] | `stone.mjs:1091-1137` vs `:1221-1281` |
| No key registry exists | [VERIFIED by leg] | `quilt-stone/STONE-SPEC.md:275-278` |
| qmr1 verification needs the shared secret | [VERIFIED by leg] | `quilt-mcp-receipts/README.md:175`, `:220-221`; `server.mjs:177` |
| v3 ed25519 rows + per-call keyring, no PKI | [VERIFIED by leg] | `quilt-mcp-receipts/docs/qmr2-design.md:245-299` |
| Existing qmr1 rows are never re-signed | [VERIFIED by leg] | `quilt-mcp-receipts/docs/qmr2-design.md:288-289` |
| zword rows carry no key id or signature | [VERIFIED by leg] | `.scratch/q5-evidence.md` §B |
| A copied store reads "cached, unauthenticated" | [VERIFIED by leg] | `src/store/trust.rs:114-118` |
| Key loss mints a new key | [VERIFIED by leg] | `src/store/trust.rs:662-713` |
| CellLedger has no signature construct | [VERIFIED] | `quilt-rust/packages/core/src/ledger.rs` (grep, 0 matches) |
| CellLedger keeps the float marker in canonical JSON | [VERIFIED] | `quilt-rust/packages/core/src/ledger.rs:235-241` |
| Two-reader rule | [DOCUMENTED] | `docs/superinstance/02-conventions-and-culture.md:68` |
| Signature does not cover rows appended after it | [VERIFIED] | `29-verification-conformance.md` §4 |
| False "signature invalid" from a PEM-string key | [VERIFIED] | `29-verification-conformance.md` §2 |
| Canonical form diverges for a naive reader | [VERIFIED] | `29-verification-conformance.md` §6 |

## Gaps / UNMEASURED

- **Signing, keyring and export cost.** The 0.95 % figure covers `canonicalJSON` + hash + `sealChain` only.
- **Key registry operation.** No registry exists in any substrate; nothing here measures how one would be run.
- **CellLedger was not executed.** It is assessed from source; a build was not attempted (crate-internal
  dependencies plus a heavy workspace dependency set).
- **No zword test suite has run**, and zword was not rebuilt for this work.
- **Whether any deployment enables the qmr v3 gate** is unmeasured.
