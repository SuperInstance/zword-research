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

*Filled in after the build. This section will carry the measured numbers, the verification verdicts from the
independent readers, the crate's publication, and anything the build contradicted.*
