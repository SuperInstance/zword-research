# Experiment: what a receipt row costs against a real sweep

> Author: lead (Mavis) · Date: 2026-12-21 · Status: measured, single machine, single target
> Resolves: **R6** in `20-zword-as-prize-quilt-as-substrate.md` and the first row of
> `24-open-questions.md` §5, both of which were [UNMEASURED] until now.

---

## 1. Why this was worth measuring

The thesis rests on one join: a zword sweep slice becomes a receipt row in the stone format. Every document in
this workspace said the cost of that join was **[UNMEASURED]**. It is also the one number that could falsify the
substrate story outright — if chaining a slice costs more than the sweep it describes, the story needs a
different shape. So it was measured rather than argued.

## 2. Method

| Step | Command / input | Result |
|---|---|---|
| Target | `/bin/bash`, zword 0.2.3 (commit `1d2f55fbc66b`), store `.scratch/r6-store` | — |
| Prepare | `zword sweep-prepare /bin/bash --store .scratch/r6-store` | 2,953 candidates, sweep `5bdd57d4…` |
| Slice | `zword sweep-run <bid> <sid> --max-candidates 8` | wall **0.0991 s** = 12.39 ms/candidate |
| Payload | `zword sweep-page <bid> <sid> --limit 8` | 4,233 bytes, keys `binary_id, sweep_id, offset, entries, next_offset` |
| Verifier | `quilt-stone` `stone.mjs` @ `48edf034bf70a530e18f8f8117e2ad8e4c1a8bad` (real `canonicalJSON`, `fnv1a64`, `sha256Hex`, `sealChain`) | — |

The verifier is the substrate's own file, not a re-implementation, so these are the costs a join would actually
pay. [VERIFIED 2026-12-21]

## 3. Results

### 3.1 Does zword's JSON survive canonical JSON?

| Test | Result |
|---|---|
| raw page payload | 4,233 bytes |
| after `canonicalJSON` | 4,232 bytes |
| deep-equal after re-parse | **true** |
| canonicalisation idempotent | **true** |

[VERIFIED] zword's sweep page survives stone's canonical form with no loss, and re-canonicalising the parsed
result is byte-identical. This settles the second row of `24-open-questions.md` §5.

### 3.2 Per-row cost

`canonicalJSON` + one hash, N = 2,000 rows:

| Row body | fnv1a64 | sha256 |
|---|---|---|
| lean — artifact digest + candidate counts | **10.24 µs** | **3.33 µs** |
| full — carries the whole 4.2 KB payload | 212.38 µs | 27.88 µs |

### 3.3 A whole sweep

`sealChain` over 2,953 lean rows — one receipt per candidate of a full `/bin/bash` sweep:

**22.52 ms total, 7.63 µs/row.** [VERIFIED]

Against the 2.36 s full sweep recorded in `16-build-and-run.md`, that is **0.95 %**.

## 4. The design rule this produces

**Carry a digest, not the payload.** A lean row costs 0.085 % of one candidate's analysis; a row that carries
the slice payload costs 1.76 % — twenty times more, and at full-sweep scale the difference is 22.5 ms versus
roughly 0.63 s. The receipt must reference the artifact by digest and let the store hold the bytes.

A second, unplanned finding: **the two dialects are not equally cheap here.** `fnv1a64` is 3–7× slower than
`sha256` in `stone.mjs`, because the fnv1a64 path is hand-rolled JS while sha256 uses native crypto. The
fleet already runs both dialects (`quilt-mcp-receipts/README.md:43-45`), so a join that defaults to
"canary" pays a measurable penalty it does not have to pay. [VERIFIED]

## 5. Limits

- One machine, one target, one slice size (8 candidates). Not a distribution.
- `sealChain` was timed over synthetic lean rows, not rows emitted by a real join.
- The 2.36 s full-sweep baseline comes from `16-build-and-run.md` and was **not** re-measured this session.
- Only `canonicalJSON` + hash + `sealChain` were timed. Signing (HMAC), the `append_receipt` validation
  ladder and transport are **not** included, so this is a lower bound on a full receipt. [UNMEASURED]
- The fnv1a64/sha256 gap is a property of this implementation, not of the algorithms.

## 6. Side finding: the 42/42 conformance claim does not reproduce from one checkout

`quilt-stone`'s description claims 42/42 sibling chains verified. Running `node verify_all.mjs` from a clean
clone of `quilt-stone` alone gives a different picture. [VERIFIED 2026-12-21]

| Measure | Value |
|---|---|
| Repos scanned | **1** (`verify_all.mjs:20` sets `ROOT = join(HERE, '..')`, so it needs the sibling repos checked out beside it) |
| Chains discovered | 6 |
| Chains verified under their own semantics | **5 / 6** |
| Local cross-check | 6 / 6, divergences 0 |
| Sealed sets (unlinked, not chains) | 1 / 1 |
| Exit code | 0, printed `CONFORMANCE GREEN` |

Two things follow. First, the run is **not self-contained** — it cannot reach 42 chains without the sibling
repos present, so the claim is about a fleet checkout, not a single clone. Second, **`CONFORMANCE GREEN` means
agreement, not success**: it exits 0 because stone agrees with every local verifier, while one chain
(`fixtures/quilt-rust-edge-fahrenheit…`, dialect `quilt-edge/1`) is reported **BAD** —
"per-chain genesis commit not present in the rows — supply it (`ryuGenesisCommit` / `ryuEdgeGenesis`) as
`opts.genesis`". A reader who takes GREEN to mean "every chain verified" would be wrong. [VERIFIED]

## 7. Reproduce

```sh
cd /home/proart/projects/zword/.scratch
git clone --depth 1 https://github.com/SuperInstance/quilt-stone.git
export ZWORD_STATE_DIR=/home/proart/projects/zword/.scratch/zword-state
B=/home/proart/projects/zword/.scratch/zword-target/release/zword
$B sweep-prepare /bin/bash --store ./r6-store
$B sweep-run  <binary_id> <sweep_id> --store ./r6-store --max-candidates 8
$B sweep-page <binary_id> <sweep_id> --store ./r6-store --limit 8 > page.json
node measure.mjs    # round-trip + per-row cost
node measure2.mjs   # both dialects + real sealChain
```
