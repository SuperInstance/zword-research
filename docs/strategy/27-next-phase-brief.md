# Next phase: building the join

> Author: lead (Mavis) · Date: 2026-12-21 · Status: **prepared, not started**
> Purpose: everything the next phase needs to know, in one place, so it does not re-derive what is already
> settled. Nothing here has been built.
> Tags: **[VERIFIED]** read or measured this session · **[VERIFIED by leg]** cited in a workspace doc ·
> **[INFERRED]** reasoned · **[UNMEASURED]** not measured.

---

## 1. Where this phase starts

The research phase is closed. On disk: 24 documents, ~7,500 lines, every `path:line` citation machine-checked.
The licence question is closed: **243 licence commits**, no outstanding decisions. The load-bearing unknown is
closed: the cost of a receipt row is measured at **0.95 %** of a sweep.

What remains is build work, and one thread of decisions that gate it (`24-open-questions.md` §1 Q3–Q6).

## 2. What is now fixed — do not re-litigate

| Settled | Value | Source |
|---|---|---|
| Receipt format | **Not one format.** A pluggable layer covering stone, `qmr1`/`qmr2`, `CellLedger` and a clean-room path, selectable per project — "sometimes cleanroom is needed but other times you need something to mesh with other work" | Casey, 2026-12-21 |
| Licensing | Substrate is **MIT / Apache-2.0**. `quilt-stone`, `quilt-mcp-receipts`, `quilt-chrono` are MIT. An Apache-2.0 project may depend on them | 243 commits, all verified |
| The gap | zword's receipts are **unchained** — 0 matches for `hash_chain\|prev_hash\|chain_hash\|merkle` in `src/`. By the fleet's own law they are rumors | `src/capsule.rs:1167`; `quilt-stone/STONE-SPEC.md:28` |
| The join | Option **B, receipts first**, then A. It is the smallest experiment that could falsify the thesis | `20-zword-as-prize-quilt-as-substrate.md` §8 |
| The substrate | **Not a runtime: a format.** Any runtime, swapped modularly; Rust the mainline default; other-language implementations for portability, compatibility and understandability | Casey, 2026-12-23; `33-join-design.md` §2.1 |
| The output | **A live graph**, not a pile of rows: zword's work graphed in Quilt, patterns encoded in pincher and lever-runner, decision models such as jev able to take the place of an engine in part of a run | Casey, 2026-12-23; `33-join-design.md` §2.2, §2.3 |
| Delivery route | **Fork-or-patch, not PR.** zword has been idle since 2026-12-16, 6 of 13 issues unanswered, Discussions disabled, no CONTRIBUTING | `25-not-quite-best.md` §8 |
| Verification | **Anyone with the chain file + the producer's public key**; verification writes a row; sealed is a valid tier. Evidence is tier-relative | Casey, 2026-12-21; `28-verification-spec.md` |

## 3. What the measurements dictate about the design

These are not preferences; they are what the numbers say. [VERIFIED 2026-12-21]

1. **Carry a digest, not the payload.** A lean row costs 0.085 % of one candidate's analysis; a row carrying the
   4.2 KB slice costs 1.76 % — about 20× more. At full-sweep scale that is 22.5 ms versus ~0.63 s. The receipt
   references the artifact by digest and the store holds the bytes.
2. **Default to sha256, not fnv1a64.** In `stone.mjs` fnv1a64 is 3–7× slower than sha256, because the fnv1a64
   path is hand-rolled JS while sha256 uses native crypto. The fleet runs both dialects, so "canary" is
   available when a project needs interop — but it should not be the default.
3. **The budget is not the problem.** Sealing 2,953 lean rows costs 22.52 ms against a 2.36 s sweep. The join
   is affordable; the design question is what a row *contains*, not whether to emit one.
4. **zword's JSON is safe to canonicalise.** Its sweep page survives `canonicalJSON` losslessly and
   canonicalisation is idempotent — no adapter layer is needed for the round trip.

## 4. The plan, in order

Each step has an exit test. Stop if a step's exit test cannot be met in one sitting — that is information about
the seam, not a reason to push harder (`23-reversing-plan.md` §5).

**Step 0 — a working copy.** `git clone upstream/zword .scratch/zword-work` (or a path outside this workspace).
The clone is read-only and stays read-only. *Exit test:* `cargo build --locked` succeeds from the copy with
`CARGO_TARGET_DIR` pointed at `.scratch/zword-target`. **Done 2026-12-23:** the copy is at
`/home/proart/projects/zword-join/zword`; `cargo build --locked --release` from it, 4m 34s.

**Step 1 — state the IR contract.** Read `src/ir.rs` (9,124 lines, 47 `*_IR_SCHEMA_VERSION` declarations over 45
distinct values, newest 61) and `src/decompile/profile.rs` (10,029 lines, `PassSet(pub u128)` with 99 bit
declarations, 98 of them ever set, reaching bit 121) end to
end, and write what a lifted function *is*. *Exit test:* predict the JSON shape of a `decompile` reply for a
known function **before** running it, then be right. **Done 2026-12-23:** `docs/zword/19-ir-contract.md`; the
first prediction missed, the second was partial, and both are kept unedited.

**Step 2 — emit one receipt row.** Take one real `sweep-page` payload, build a stone row
`{seq, prev, body, id}` with a lean body, seal it with `stone.mjs`. *Exit test:* an exported chain file plus a published keyring, in a sandbox with no zword, no state
directory and no network, re-derives genesis→tip and reports chain ok **and** signature ok **and**
covers-tip, from two independent readers that agree (`28-verification-spec.md` §7). **Done 2026-12-23:**
`docs/strategy/34-join-first-receipt.md` — a real sweep slice, sealed, signed, and verified by the reference
reader and by an independent Python reader that agree.

**Step 3 — make the format a layer, not a choice.** One trait or enum with four implementations — stone,
`qmr1`/`qmr2`, `CellLedger`, clean-room — selected per project by configuration. The layer is specified in bytes
and fields, not in types, so an implementation in another language is a reading of the same spec and not a port
of one implementation; the format ships with conformance vectors. *Exit test:* the same
sweep slice emits valid rows in two different formats from the same call, selected by config alone.

**Step 4 — expose it over MCP.** Three tools mirroring `quilt-mcp-receipts`: read, verify, append.
The rows are addressable, so a decision model can take part in a run and say what it did not see.
*Exit test:* a second process verifies and writes a verification row into **its own** chain, and the
subject chain's digest is unchanged afterwards.

**Step 5 — the blind-spot receipt** (`25-not-quite-best.md` B6). Record what a run could not see as a
first-class output, so a partial answer is never mistaken for a complete one. *Exit test:* a sweep over a target
with a known coverage hole emits the hole as a row.

## 5. What gates each step

| Question | Gates | Why |
|---|---|---|
| ~~Q3 — which Quilt runtime is the substrate: the TypeScript core that runs, or `quilt-rust` which owns the ledger?~~ **Settled 2026-12-23: neither — the format is the substrate.** Any runtime, swapped modularly; Rust the mainline default | — | `33-join-design.md` §2.1 |
| ~~Q4 — product direction: zword as a Quilt capability, or Quilt as zword's evidence layer?~~ **Settled 2026-12-23: zword's work is graphed live in Quilt**, and a decision model may take the place of an engine in part of a run | — | `33-join-design.md` §2.2, §2.3 |
| ~~Q5 — who consumes the receipts: human, agent, or auditor?~~ **Resolved 2026-12-21** | Step 2 | Anyone with the chain file + the producer's public key; verification writes a row; sealed is a valid tier (`28-verification-spec.md`) |
| ~~Q6 — is NoModem in scope as a worked target?~~ **Settled 2026-12-23: no.** It is studied for the paradigms it holds, not built as the join's target | — | `33-join-design.md` §2.4 |

Q5 was the sharpest, and it is now settled: portability across installations is exactly the property zword
lacks today — measured, a copied store reads `origin unknown` and no stored row carries a key id, an
installation id or a signature (`29-verification-conformance.md` §8). The remaining gates are Q3, Q4 and Q6.

## 6. Environment readiness [VERIFIED 2026-12-21]

| Thing | State |
|---|---|
| Toolchain | pin is **1.98.1** (`rust-toolchain.toml`), installed and active inside the clone; stable and 1.99 also present |
| Built binaries | `.scratch/zword-target/release/{zword,zword-mcp}`, 49 MB and 70 MB, from the pinned tree |
| Disk | 781 G free of 1,007 G |
| Memory | 15 GB total, 12 GB available. Release build peaks 7.58 GiB; `cargo test --no-run` reached 13.00 GiB concurrent — **do not start a test compile while other heavy work runs** |
| `.scratch/zword-target` | **33 GB** (32 G debug, 934 M release) |
| Node | v24.21.0 — needed for `stone.mjs` and `verify_all.mjs` |
| `quilt-stone` | cloned at `.scratch/quilt-stone` @ `48edf034`, real `stone.mjs` available |
| Missing | clang, ld.lld, gdb, radare2, rizin, ghidra, qemu-aarch64, perf, jq — blocks `23-reversing-plan.md` Phase 3 only |

## 7. Risks carried forward

- **The upstream is idle.** Plan as fork-or-patch; do not plan around a PR being merged.
- **F3 — `PassSet` is six bits from its ceiling** (bit 121 of 128). Widening is cheap now and breaking later.
  Read 2026-12-23: 99 declarations, 98 ever set, no guard, and the *profile-id* space already spends bit 127
  (`docs/zword/19-ir-contract.md` §5).
- **F4 — 47 global IR schema declarations over 45 distinct values** (newest 61; 50-59 unclaimed). A consumer
  must understand a ladder, not a set of capabilities. The published count of 46 was wrong
  (`docs/zword/19-ir-contract.md` §4).
- **F7 — the CLI has no worker isolation** while the MCP server does. Anything that parses untrusted bytes on
  the CLI path inherits that asymmetry.
- **The conformance claim is not self-contained.** `verify_all.mjs` scans siblings of its own directory and
  needs the fleet checked out together; from one clone it verified 5 of 6 chains. Do not plan a verification step
  that assumes a single checkout reproduces it.

## 8. What was deliberately not done

**No working copy of zword was created.** `AGENTS.md` says this workspace is research output — documents, not
code — and `rm` is blocked by policy here, so a 178 MB copy would be a permanent artifact in a documents-only
workspace. Step 0 above is one command and should be run wherever the build phase is meant to live.

**No test suite was executed.** 4,577 tests are listed on Linux; no test body has ever run in this workspace.

## 9. UNMEASURED

- Whether the suite passes.
- Whether `append_receipt`'s validation ladder, HMAC signing and transport keep the join near 0.95 % — the
  measurement covers `canonicalJSON` + hash + `sealChain` only, so it is a lower bound.
- Whether `stone.mjs`'s 14 dialects include one that fits zword's payloads, or a new dialect is needed.
- How long Step 1 takes — nobody in this workspace has read `src/ir.rs` end to end.
