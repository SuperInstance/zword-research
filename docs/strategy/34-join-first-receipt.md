# The first receipt row

> Author: lead (Mavis) · Date: 2026-12-23 · Status: **built and verified, in a lab**
> Purpose: record step 2 of `27-next-phase-brief.md` — one real observation, sealed in the canonical receipt
> chain, verified by two readers that never shared code. Tags: **[VERIFIED]** read from a run · **[INFERRED]**
> reasoned · **[UNVERIFIED]** could not check.

---

## 1. What was built

Not in this workspace: `AGENTS.md` says this workspace is documents, not code, and the build phase lives
outside it. The lab is at `/home/proart/projects/zword-join/join/`, with the working copy of zword at
`/home/proart/projects/zword-join/zword` (step 0: `cargo build --locked --release` from the copy, 4m 34s,
`CARGO_TARGET_DIR` pointed at the workspace's `.scratch/zword-target`).

| Piece | What it is |
|---|---|
| `make_receipt.mjs` | the producer: reads one real sweep page, builds a lean row, seals it, signs the tip |
| `verify_stone.mjs` | reader A: the reference reader, using `quilt-stone`'s own `stone.mjs` |
| `verify_independent.py` | reader B: an independent reader, written from the spec, in a different language |
| `reseal.mjs` | re-seals a chain without re-signing it — the laundering case |
| `run_sandbox.sh` | runs all three cases in a sandbox, and prints both verdicts |

## 2. The observation

The input was a real sweep of a real binary: a Rust program of three functions, built with
`rustc -C opt-level=0` so the symbols survive, imported into zword, swept with
`zword sweep-prepare` then `zword sweep-run --max-candidates 6`, then read back with `zword sweep-page`.
The slice carried **8 entries**, 6 complete, 0 partial, 0 failed, 5 assumptions in total. [VERIFIED]

## 3. The row

The row is lean: it names the thing and it carries the digest. [VERIFIED]

| Field | Value | Why |
|---|---|---|
| `kind` | `result.sweep` | stone-v1 reserves `stone.*` kinds for the header and annotations, so a body row cannot use them (`STONE-SPEC.md` §4.6) |
| `seq` | 1 | the row's position |
| `producer` | `zword-join-lab` | who wrote it |
| `tool`, `tool_version` | `zword`, `0.2.3` | what produced the observation |
| `binary_id` | 64 hex | the artifact's digest — this is the identity a client queries by (`33-join-design.md` §2.2) |
| `sweep_id` | 64 hex | the run's identity |
| `granularity` | `sweep-slice` | what a row is about |
| `entry_count`, `complete`, `partial`, `failed`, `assumptions` | integers | the counts, not the payload |
| `slice_digest` | sha256 of `canonicalJSON(entries)` | the payload by digest, so the bytes stay in the store |
| `slice_digest_alg`, `slice_digest_form` | `sha256`, `sha256(canonicalJSON(entries))` | the digest's own recipe, so a reader can re-derive it |

No wall-clock, no randomness, no floats inside the hashed content — stone-v1's rule
(`STONE-SPEC.md` §4.6). The whole chain is **3 rows**: a `stone.header` (row 0), the body row (row 1), and a
`stone.sign` annotation (row 2) that is self-hashed against the tip without advancing it. [VERIFIED]

The body's `row_hash` is `1f949c76d6d6bd7b29d37abfa2fefcf9d9cab651095cb13862841c8548c9331a`.

## 4. The keyring

The keyring is published; the private key is not. One convention, chosen so that no reader has to guess:
the public key is an **SPKI PEM**, the way the q5 lab published `producer.pub.pem`. [VERIFIED]

**This was learned the hard way.** The first attempt published the key as 32 raw bytes in hex. Reader B
accepted it — it loads raw bytes — and reader A refused it, with `signature invalid for this tip and key`.
The cause was on our side, not the format's: Node's `verify()` wants a key object, and a raw buffer is not
one. The two readers disagreed, which is exactly the failure the corpus is meant to prevent. One
convention, published explicitly, fixed it. [VERIFIED]

## 5. The exit test

`28-verification-spec.md` §7 asks for: an exported chain file plus a published keyring, in a sandbox with no
zword, no state directory and no network, re-deriving genesis→tip and reporting chain ok **and** signature
ok **and** covers-tip, from two independent readers that agree.

The sandbox holds the chain file, the keyring, `stone.mjs` and the two readers — nothing else. `zword` is not
on its PATH, `ZWORD_STATE_DIR` is unset, and the run happens inside a network namespace (`unshare -rn`), so
there is no network. [VERIFIED]

| Case | Reader A (`stone.mjs`) | Reader B (independent) | Agree? |
|---|---|---|---|
| **ok** | chain ok, signature ok, covers tip — exit 0 | chain ok, signature ok, covers tip — exit 0 | **yes** |
| **tampered** (one count changed, not re-sealed) | chain not ok (`hash mismatch`) — exit 1 | chain not ok (`row_hash mismatch at seq 1`) — exit 1 | **yes** |
| **laundered** (same edit, re-sealed with the producer's key, old signature left) | chain not ok (`annotation hash mismatch`) — exit 1 | chain ok, **signature not ok** (the stapled signature row's own hash does not match) — exit 1 | **yes on the verdict, no on the reason** |

Both readers accept the published chain, and both refuse the two tampered ones. [VERIFIED]

## 6. What the disagreement in the last row means

The laundered case is the fleet's "P3-process lie class": edit a row, re-seal so the links are good again,
and leave the old signature in place. The two readers catch it at **different points**:

| Reader | What it reports | Why |
|---|---|---|
| A (`stone.mjs`) | the **chain** fails: `annotation hash mismatch` | the re-seal moved the tip, so the stapled annotation's own self-hash no longer matches the new tip |
| B (independent) | the **chain** passes, the **signature** fails | the reader treats the annotation as outside the hashed prefix, so the body links still hold; the signature names the old tip, so it no longer covers the tip |

Both verdicts are "not evidence", and the exit test only asks that they agree on the verdict. But the
difference is worth recording, because a reader that trusts only one of the two checks would call the
laundered chain good: a chain-only verifier accepts it, and the annotation's self-hash is what catches it.
A verifier that checks neither the tip nor the annotation's hash accepts a forged chain outright. [INFERRED]

## 7. What this does not cover

- **Identity.** Both readers report `binding_only: true`. The chain proves *a* key signed this tip; it does
  not prove who owns the key. The fleet has no key registry — `STONE-SPEC.md` §"no key registry exists" —
  and the operator is Casey's call (`28-verification-spec.md` §8). [VERIFIED for the flag, UNVERIFIED for the
  registry]
- **The eight tamper variants.** `29-verification-conformance.md` §4's variants are step 4's negative
  control; this lab ran the two that matter most for a first row.
- **The format layer.** This is stone-v1 only. The pluggable layer (four dialects, per project) is step 3.
- **Rust.** The mainline implementation is to be Rust (`33-join-design.md` §2.1); this lab is JavaScript and
  Python, deliberately, because a second implementation in another language is the point.
- **MCP.** No read/verify/append tools yet; that is step 4.
- **The live graph.** The rows are a chain, not yet a graph. Q4's "graphed live in quilt" is not built.
- **A real target.** The sweep ran on a three-function program, not on `/bin/bash` (2,953 functions, 2.36 s,
  measured in `16-build-and-run.md`). The row's cost at that scale is what `26-receipt-cost-measurement.md`
  predicted, and that is not re-measured here. [UNVERIFIED]

## 8. How to re-check

```bash
cd /home/proart/projects/zword-join/join
node make_receipt.mjs sweep-page.json out   # re-seals and re-signs with a fresh throwaway key
bash run_sandbox.sh                          # three cases, two readers, sandboxed
```

The chain file and the keyring land in `out/`. The private key lands beside them and is never published.

## 9. UNMEASURED

- Whether a row's cost at sweep scale is still ~0.95 % of a sweep, and whether the *lean* body costs what
  the measurement says it does.
- Whether the independent reader agrees with the reference reader on chains this lab did not produce —
  especially the older dialects, whose serialisation differs (fleet insertion order, rawpipe, quant).
- Whether a verification row can be written into a second chain without changing the subject chain's digest.
  That is step 4's exit test.
