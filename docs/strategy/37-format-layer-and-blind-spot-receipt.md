# The format layer and the blind-spot receipt

> Author: lead (Mavis) · Date: 2026-12-24 · Status: **design agreed, not built**
> Purpose: specify steps 3 and 5 of `27-next-phase-brief.md` — the receipt format as a pluggable layer, and the
> blind-spot receipt as a first-class output — as one design, because the challenge in
> `36-false-complete-challenge.md` showed they are the same problem seen twice.
> Method: the owner's four decisions of 2026-12-24 (clean-room gets its own dialect *and* is always sealed;
> CellLedger delegates to quilt-rust; publish to crates.io; steps 3 and 5 together) applied to the
> dialect specs already pinned by `quilt-stone`, `quilt-mcp-receipts` and `quilt-rust`.
> Tags: **[VERIFIED]** read from the artifact · **[DOCUMENTED]** stated by a source's own text · **[INFERRED]** reasoned ·
> **[UNVERIFIED]** could not check.

---

## 1. What the challenge changed about this step

The false-complete challenge produced one measurement that decides how this layer must be built.

A forged chain — re-sealed, re-signed with the producer's own key, passing every cryptographic check — was
read by a decision model that had nothing else to read. It produced a **30 % over-claim rate**, and every one
of those over-claims landed on a question whose true answer was *partial* (`36-false-complete-challenge.md` §7.3).
[VERIFIED] The forged chain did not merely lie about four functions: it **deleted the two rows that said what
the analysis did not reach**, and the model then answered "no" to "did the analysis reach every executable
byte" because the record it trusted had nothing to say about it. [VERIFIED]

So a receipt is not a claim about work. It is a claim about work **plus a claim about its own limits**, and a
format that lets the second claim be dropped is a format that launders. Two design consequences follow, and
they are the whole of this document:

1. The **blind-spot receipt must be a row the format cannot omit** (step 5). A producer that may simply not
   emit it has chosen silence, and silence reads as completeness. [INFERRED]
2. The layer must be **a layer**, not a choice, because the fix for a laundered chain is not a better chain
   — it is a chain that can be *checked against the artifacts it names*. A format layer with a re-derivation
   hook per dialect is what makes that check possible on more than one substrate (step 3). [INFERRED]

## 2. The layer

### 2.1 What it is

A crate, `zword-receipts`, that turns **one sweep slice** into **one receipt chain in a chosen dialect**, and
ships the contract for that chain in bytes and fields rather than in types.

| Element | What it is | Why |
|---|---|---|
| `Dialect` | one trait, four implementations | the brief: "one trait or enum with four implementations … selected per project by configuration" |
| `DialectConfig` | a small JSON/TOML document: dialect id, tier, key material reference, options | "selected by config alone" — no code change to switch |
| `SweepSlice` | the input: a zword sweep page, plus the coverage and range reports when present | the same input must produce any dialect's rows |
| `Chain` | the output: rows, tip, keyring (or none, for a sealed chain) | a chain is rows plus the evidence about them |
| `vectors/` | conformance vectors: input digest → expected rows, tip, key id | doc 33 §2.1: "published with conformance vectors" |
| `spec/` | the byte-level spec per dialect | "the layer is specified in bytes and fields, not in types" |

### 2.2 The trait, and why it is not the contract

The Rust trait is the *implementation*. The contract is the byte spec, and the trait exists only so that the
four implementations are interchangeable to a caller:

```rust
pub trait Dialect {
    fn id(&self) -> &'static str;              // "stone-v1" | "qmr1" | "cellledger" | "cleanroom-v1"
    fn tier(&self) -> Tier;                    // Open | Sealed
    fn emit(&self, slice: &SweepSlice, ctx: &EmitContext) -> Result<Chain>;
}
```

The caller writes one call. The dialect is chosen by config. A second implementation — in another language — is
a **conformance target, not a port**: it reads `spec/` and `vectors/` and must reproduce the same bytes
(`33-join-design.md` §2.1). The existing `stone.mjs` (JavaScript) and `verify_independent.py` (Python) are
already that target for stone; the qmr lab's reader is it for qmr.

### 2.3 The tiers are a property of the dialect, not a flag on the chain

Doc 28 settled two tiers — **open** (anyone with the chain file and the public key) and **sealed** (the room
that produced it) — and made the tier a field in row 0 (`28-verification-spec.md` §2, R2). [DOCUMENTED] The
owner's decision of 2026-12-24 adds that clean-room is **both** a dialect of its own and always sealed.

So the layer carries the tier *inside* the dialect:

| Dialect | Tier | Why it is fixed |
|---|---|---|
| `stone-v1` | open | asymmetric keys only; the keyring is published with the chain |
| `qmr1` | sealed | the HMAC signature cannot be checked by a holder of the chain alone (doc 28: "qmr1's HMAC can never carry an open chain") |
| `cellledger` | open | the chain hash is a plain sha256 chain; no key material in the row |
| `cleanroom-v1` | **sealed by construction** | the owner's decision: a clean-room dialect that is always sealed |

A caller that asks for a sealed chain gets no export path: the layer refuses to write a chain file for a
sealed dialect, exactly as doc 28 requires ("A sealed chain MUST NOT be exported, published, or referenced by
an open chain", R7). [INFERRED]

## 3. The four dialects

### 3.1 `stone-v1` — the forward format

Row 0 is the header: `{kind: "stone.header", tier, alg: "stone-v1", genesis: "STONE-GENESIS-1", seq: 0, …}`,
itself hashed like any row. Body rows are flat objects; the chain hash is
`sha256Hex(canonicalJSON([prev, row minus row_hash]))`, and the tip is signed with ed25519 over
`"stone-v2" || tip`. [DOCUMENTED] (`quilt-stone/STONE-SPEC.md:224`, `:228`, `quilt-stone/stone.mjs:832`)

### 3.2 `qmr1` — the five-field receipt

A row is exactly `{seq, prev, body, id, sig}`, no more and no fewer. `id = SHA-256("qmr1:" + seq + ":" +
prev + ":" + canonicalJSON(body))`; the spike signature is `HMAC-SHA256(secret, "qmr1:sig:" + id)`, and the
lab's ed25519 variant signs the same preimage. [DOCUMENTED] (`.scratch/q5-lab/qmr/DESIGN.md` §2,
`.scratch/q5-lab/qmr/lib.mjs`)

The layer implements the **ed25519** signature form (so the chain can be open) and the HMAC form (sealed). The
id algorithm is the lab's: sha256, or the `0x`-prefixed fnv1a64 "canary" variant, which is what
`fnv1a64-rawpipe` chains carry. [INFERRED]

### 3.3 `cellledger` — delegated, not reimplemented

The owner decided (2026-12-24) that CellLedger rows are produced by **quilt-rust's own ledger**, so the layer
never reimplements its seal. The mapping is:

| Receipt concept | CellLedger concept |
|---|---|
| the chain | one `CellLedger` whose cell id is the subject's stable id (`binary_id`) |
| a receipt row | one double entry: the **input** posting carries the previous row's payload, the **output** posting carries this row's payload |
| the row's seal | `LedgerEntry.hash = sha256(canonical_json(entry minus hash))` — computed by quilt-rust |
| the chain tip | `CellLedger::chain_hash()` |
| verification | `CellLedger::verify_chain()` → `ChainAudit` |

The layer therefore emits **ledger entries**, not rows it invented, and the exported chain file is the
entry list. [INFERRED] The canonical form is quilt-rust's own: compact, keys sorted by UTF-8 byte order,
**nulls kept**, floats rendered with their marker (`85.0` → `"85.0"`). [DOCUMENTED]
(`quilt-rust/packages/core/src/ledger.rs:193`, `quilt-rust/docs/cell-ledger.md` §3–§4)

### 3.4 `cleanroom-v1` — always sealed, and no canonicalisation at all

The owner decided clean-room is its own dialect and always sealed. The distinguishing design decision is mine:
**this dialect has no canonicalisation rule.** Its row id is computed over the **literal bytes the row
carries**, not over a canonical re-serialisation:

```
id = SHA-256( "cleanroom-v1:" + seq + ":" + prev + ":" + body_bytes )
sig = HMAC-SHA256( secret, "cleanroom-v1:sig:" + id )
```

Two reasons. First, the null-handling and float-marker ambiguities that split the readers in
`36-false-complete-challenge.md` §9 are *canonicalisation* problems; a dialect that hashes the bytes it
travels with has no canonicalisation step to get wrong, and no reader can disagree about it. [INFERRED] Second,
a clean-room project's chain is for the room, not for the world: the row's bytes are the spec, and the
verifier re-derives from the same bytes. [INFERRED]

The tier is `sealed` in row 0, the signature is symmetric, and the layer refuses to export it. [INFERRED]

## 4. The canonical form the layer must reproduce exactly

One canonical JSON, used by `stone-v1` and `qmr1` (and by `cellledger`, which brings its own):

- no whitespace; object keys sorted by **UTF-8 byte order**, recursively; arrays keep their order;
- **null-valued fields are kept** and serialise as `null`;
- integers render as integers; floats keep their marker (`85.0` → `"85.0"`).

The null rule is the one the challenge caught: `quilt-stone`'s `canonicalJSON` keeps nulls
(`quilt-stone/stone.mjs:85`) and quilt-rust's `canonical_json` keeps nulls, but the independent Python reader
**drops** them, so the two readers compute different hashes for exactly the rows carrying a null
(`36-false-complete-challenge.md` §9). [VERIFIED] Three implementations, two conventions. The layer follows
the **keep** convention, because it is the one two of the three substrates already use, and the divergence is
reported upstream rather than resolved here. [INFERRED]

## 5. Step 5 — the blind-spot receipt as a first-class output

The sweep's own coverage reports are the input: the unexplored ranges and the coverage attribution. The layer
turns them into **rows**, in every dialect, with the same meaning:

| Row | What it carries |
|---|---|
| `result.blindspot` (gap `unexplored_ranges`) | the range count, the byte count, and each range's start, end and size |
| `result.blindspot` (gap `coverage_attribution`) | attributed bytes, unattributed bytes, file-backed executable bytes, the percentage, the scope, and the status |

The blind-spot rows are **not optional and not producer-supplied**: the layer emits them from the sweep's own
numbers, so a producer cannot drop them by forgetting. [INFERRED] A dialect may not be able to express them —
then the layer **fails the emission** rather than emitting a chain that silently omits the hole. [INFERRED]
That is the direct answer to the challenge: the forged chain succeeded because its blind-spot rows were
optional.

## 6. The exit tests

| Step | Exit test (from the brief) | How it is checked here |
|---|---|---|
| 3 | "the same sweep slice emits valid rows in two different formats from the same call, selected by config alone" | one `emit` call, two config files; the stone chain is verified by `stone.mjs` **and** the independent Python reader; the qmr chain is verified by the qmr lab's own reader |
| 5 | "a sweep over a target with a known coverage hole emits the hole as a row" | the ARM32 fixture, whose hole is measured: 6 unexplored ranges, 516 bytes, including `0x1c0–0x1f4`, the exception vector table |

Plus the layer's own: every dialect ships conformance vectors, and `cargo test` regenerates them and compares
byte for byte. [INFERRED]

## 7. What this does not settle

- **The graph.** Rule 2.2 (doc 33) wants a live graph over the chain, and this layer is a chain. Where the
  index lives is still open (`33-join-design.md` §5). [UNVERIFIED]
- **Granularity.** How many rows a sweep produces — one per function, per call site, per finding — is not
  decided; the layer emits one row per function plus the blind-spot rows, which is the granularity the
  challenge measured. [INFERRED]
- **Whether a decision model may append directly.** Doc 33 §5 leaves the append path's authority unwritten.
  [UNVERIFIED]
- **The null-canonicalisation defect is not fixed here.** It is a defect in `quilt-stone` and the independent
  reader, and it needs an owner decision on which convention is canonical. [UNVERIFIED]

## 8. Results

*Built, measured, published. The crate is `zword-receipts` 0.1.0 on crates.io (MIT, created 2026-12-24), with
its source at `SuperInstance/zword-receipts` @ `4a2785f` (CI green: format, clippy, tests, and a publish dry
run); the bridge that binds quilt-rust's ledger is the second crate in that repository,
`zword-receipts-cellledger`, marked `publish = false` for the reason in §8.4.*

### 8.1 The exit test for step 3 — the same slice, two formats, one call each

One measured input: the ARM32 fixture's sweep page, coverage report, range report and eleven graphs. Two
config files, two calls, two formats. [VERIFIED]

| Dialect | Rows | Tip | Verified by |
|---|---|---|---|
| `stone-v1` | 15 | `41491348fafa69d32852af09a13efb6b22eb1bf1ea3065ebac2470cd06dea593` | **two** independent readers: `quilt-stone`'s own `stone.mjs`, and the join lab's independent Python reader |
| `qmr1` | 14 | `ffbe4cd1dfe8f3e08809c7f9a085b0a4f4be8505c9c386a7332145501c0b2777` | an independent Python reader written from the byte spec |
| `cellledger` | 13 | `f103f4e889c69d5cf7449da4b274f090cb936b0198458659717ba16479184f75` | **quilt-rust's own** `verify_chain()`: intact, 13 entries, and the tip is the chain hash |
| `cleanroom-v1` | 14 | (sealed; not exported) | the chain is not exportable by design |

Every verdict was `chain_ok` **and** `signature_ok` **and** `covers_tip`, in a sandbox with no zword on PATH
and no network. [VERIFIED]

### 8.2 The exit test for step 5 — the hole is a row

The layer derives the blind-spot rows from the sweep's own reports, so a producer cannot drop them by
forgetting. [VERIFIED]

| Row | Carries |
|---|---|
| `result.blindspot` (gap `unexplored_ranges`) | 6 ranges, 516 bytes, and each range's start, end and size — including `0x1c0–0x1f4`, the exception vector table the upstream fixture documents (`zword/tests/fixtures/arm32_modes/README.md:12`) |
| `result.blindspot` (gap `coverage_attribution`) | 284 attributed bytes, 444 unattributed, 728 file-backed executable bytes, the scope, and the status |

### 8.3 Two independent implementations, three differences

The layer (Rust) and the challenge's producer (JavaScript) were run over the same measurement and their rows
compared field by field. Every field of every row agrees **except three**, each with a stated reason. [VERIFIED]

| Field | The layer | The challenge's producer | Why |
|---|---|---|---|
| `producer` | `zword-receipts-lab` | `zword-join-lab` | the lab's name |
| `claim_digest` | the digest of the claim **as carried** | the digest of the claim **before** the null-valued fields were dropped | see below |
| `attributed_percent` | the decimal **string** `"39.010989010989015"` | the float `39.010989010989015` | a float in hashed content is forbidden (`quilt-stone/STONE-SPEC.md:224`), and two of the fleet's readers render a whole float differently |

**A defect the comparison found.** The challenge's producer computed each `claim_digest` over a claim that
still carried `ir_status: null`, and then dropped that field from the row. So the stored digest does not
verify the claim the row carries: recomputing it over the claim as carried gives a different digest for all
eleven function rows. [VERIFIED] The layer digests the claim as carried, which is what makes the digest
meaningful; the challenge's chains are affected, and `36-false-complete-challenge.md` reports them as they
are.

### 8.4 What the crates.io publish forced

The first design had the layer depend on quilt-rust's ledger package directly, by git. Cargo refuses to
publish a git dependency without a version, and adding one would have pointed the published crate at
`quilt-core 0.1.0` on crates.io — which is a **different crate from the same family** (the polyformalism core
traits, from `SuperInstance/quilt-core`), with no ledger module at all. [VERIFIED]

So the delegation went behind an explicit `CellLedgerBridge`: the layer asks the bridge to start the chain,
record the double entries and report the chain hash, and the bridge that binds quilt-rust's own
`CellLedger` is a second crate in the same repository, marked `publish = false`. The published crate
carries no ledger dependency, and the conformance vector for the dialect ships with it anyway, so the
delegation is checkable without building quilt-rust. [INFERRED]

### 8.5 Published and verified from a fresh consumer

`zword-receipts` 0.1.0 is on crates.io under MIT (2026-12-24), 44 files, 266.7 KiB packaged, rust-version
1.76. A fresh consumer crate that depends only on the published crate read the same slice, emitted a
`stone-v1` chain, and got `chain_ok`, `signature_ok`, `covers_tip` and both blind-spot rows back. [VERIFIED]

### 8.6 What this does not settle

- **The graph.** The layer is a chain. Rule 2.2 wants a live graph over it, and where the index lives is still
  open (`33-join-design.md` §5). [UNVERIFIED]
- **A decision model's rows.** A model may stand in for an engine (rule 2.3), and the append path's authority
  for model-written rows is still unwritten (`33-join-design.md` §5). [UNVERIFIED]
- **The null-canonicalisation defect is still upstream.** The layer follows the *keep nulls* rule, and omits
  null-valued fields when it writes, so its rows never trigger it; the divergence between `quilt-stone` and
  the independent reader is a defect in those two, and needs an owner decision. [UNVERIFIED]
- **One input.** The vectors are one measured sweep of one fixture. The formats are specified in bytes, but
  the specifications have been exercised against one artifact. [UNVERIFIED]
- **The bridge is local.** `zword-receipts-cellledger` is in the repository but not on crates.io, because
  quilt-rust's ledger package is not published under a name of its own. Publishing it under a new name is the
  owner's call. [UNVERIFIED]

## 9. What the next step is

Step 4 of the plan — read, verify and append over MCP — and the graph that rule 2.2 asks for, now that the
chain underneath it exists and can be checked by more than one reader. The blind-spot rows are in place, so
the model that reads them can be told what it did not see. [INFERRED]
