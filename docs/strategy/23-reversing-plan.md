# Reversing zword: a plan

> Author: lead (Mavis) · Date: 2026-12-20 · Status: plan, not started
> Sources: `upstream/zword` @ `1d2f55f` and this workspace's `docs/zword/*`. Nothing was built or modified for
> this doc; anchors marked [VERIFIED] were read this session.
> Tags: **[VERIFIED]** read this session · **[VERIFIED by leg]** read by a leg and cited in a workspace doc ·
> **[INFERRED]** reasoned · **[UNMEASURED]** not measured.

---

## 1. Four different jobs that share one name

| Goal | What it needs | Where we are |
|---|---|---|
| **Use it well** | the command surface, the traps, the state it writes | Done — `10`, `12`, `15`, `16` |
| **Verify its claims** | committed artifacts, the gate corpus, a full toolchain | Partly — `14`; blocked by an uncommitted corpus |
| **Extend it** | the IR contract, one decoder/lifter pair, the test suite as spec | Ready to start — `11`, `13`, `18` |
| **Re-implement it** | all of the above plus the store format and the sweep engine | Not advised; 672 source files / 781k lines |

This plan is about the third job, with the second as a stretch.

## 2. What we already have

`docs/zword/`: `10` overview · `11` architecture · `12` CLI and MCP · `13` formats and ISAs ·
`14` claims audit · `15` supply chain and security · `16` build and run · `17` external coverage ·
`18` tests as specification. Strategy and method: `docs/strategy/20`, `docs/strategy/21`.

## 3. The five seams where zword is easiest to enter

1. **The IR schema ladder.** `src/ir.rs:53-74` is a run of `*_IR_SCHEMA_VERSION` constants (7 through 28 and
   beyond); the file is 9,125 lines. This is the contract between the decoders and the decompiler: change it and
   you change what every lift must produce. [VERIFIED]
2. **The semantic profile.** `src/decompile/profile.rs:34` — `pub struct PassSet(pub u128)`, "Pass bits frozen
   per profile id… the set widens as layers need bits"; the file is 10,030 lines. A profile is written as an id,
   so widening the set is a compatibility decision. [VERIFIED]
3. **The one-call tools.** `src/onecall.rs:6861` — `pub enum Tool` with exactly seven variants
   (`FindFunction`, `FunctionAt`, `Decompile`, `Xrefs`, `Callers`, `Callees`, `FindString`). CLI and MCP
   both call these, so this is the narrowest place to understand the whole surface. [VERIFIED]
4. **A decoder/lifter pair.** `src/xtensa/decode.rs` (~1.2k lines) and `src/xtensa_ir.rs` (~613 lines) are the
   smallest complete example of "decode, then lift" in the tree — the template for adding or fixing an ISA.
   [VERIFIED]
5. **The store and its trust.** `src/store.rs`, `src/store/trust.rs` (the installation key), and the sweep claim
   journal (`src/sweep/in_flight.rs:7-20`) define what persists between calls. [VERIFIED]

## 4. A phased plan, each phase with an exit test

**Phase 0 — done.** Build, run, sweep, MCP probe (`docs/zword/16-build-and-run.md`).

**Phase 1 — state the IR contract in words.** Read `src/ir.rs` and `src/decompile/profile.rs` end to end and
write a doc that says what a lifted function *is*: its node kinds, its versioning rule, what a `PassSet` bit
buys. *Exit test:* predict the JSON shape of a `decompile` reply for a known function **before** running it,
then be right. If you cannot, you do not understand the contract yet.

**Phase 2 — close one gap behind a flag.** Candidates, ranked by value × feasibility:

| Candidate | Evidence it is open | Size |
|---|---|---|
| Rust v0 demangling | `src/symbols.rs:1613`: "Rust v0 (`_R`) names are not decoded." [VERIFIED] | small, self-contained, easy to test |
| R5900 effects | `src/r5900.rs:14`: every operation is `Opaque("R5900 instruction effects are not modeled")` [VERIFIED] | medium |
| RV32 lift | decodes but is not lifted (`docs/zword/13-formats-and-isas.md`) | medium |
| Xtensa without an ELF | the Xtensa path is ELF-only; no raw-firmware view in `firmware select` | large — but it is the one that unlocks embedded targets like NoModem |

*Exit test:* a test that fails before and passes after, written in the project's own style. Nothing else counts.

**Phase 3 — independently verify one published claim.** *Currently blocked.* The eight gate binaries and the
frozen Ghidra reference are not committed (`docs/zword/14-claims-audit.md`), and native replay needs clang,
`ld.lld`, `qemu-aarch64` and `perf`, none of which exist on this machine (`docs/zword/16-build-and-run.md`).
*Exit test:* reproduce or refute one number with a receipt — ideally the smallest one, not the headline.

**Phase 4 — the substrate join.** See `docs/strategy/20-...` option B: write sweep slices and capsule receipts
as chained rows and verify them with an independent verifier.

## 5. Constraints and stop conditions

- **The clone is read-only.** No commits, no branches, no `checkout`. Any change experiment happens in a copy
  outside `upstream/`.
- **Nothing goes upstream to zword.** This workspace is not a fork.
- **Memory.** The release build peaks at 7.58 GiB; `cargo test --no-run` reached 13.00 GiB of concurrent RSS on
  a 15 GB host (`docs/zword/16-build-and-run.md`). Do not start a test compile while other heavy work runs.
- **State.** Run zword with `ZWORD_STATE_DIR` pointed at a scratch directory; the MCP server otherwise writes an
  installation key and session registry into the home directory.
- **Stop if** a phase's exit test cannot be met in one sitting — that is information about the seam, not a reason
  to push harder.

## 6. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| IR schema version constants | [VERIFIED] | `src/ir.rs:53-74` (file 9,125 lines) |
| `PassSet(pub u128)`, bits frozen per profile id | [VERIFIED] | `src/decompile/profile.rs:31-34` (file 10,030 lines) |
| Seven one-call tools | [VERIFIED] | `src/onecall.rs:6859-6868` |
| Xtensa decoder ~1.2k lines, lifter ~613 | [VERIFIED] | `src/xtensa/decode.rs`, `src/xtensa_ir.rs` |
| Rust v0 names are not decoded | [VERIFIED] | `src/symbols.rs:1613` |
| R5900 effects are opaque | [VERIFIED] | `src/r5900.rs:14` |
| Sweep claim journal | [VERIFIED] | `src/sweep/in_flight.rs:7-20` |
| Gate corpus and Ghidra reference are not committed | [VERIFIED by leg] | `docs/zword/14-claims-audit.md` |
| Native replay needs clang / ld.lld / qemu-aarch64 / perf | [VERIFIED by leg] | `docs/zword/14-claims-audit.md`, `16-build-and-run.md` |
| Build 7.58 GiB; test compile 13.00 GiB concurrent | [VERIFIED by leg] | `docs/zword/16-build-and-run.md` |

## 7. UNMEASURED

- How long Phase 1 takes — nobody has read `src/ir.rs` end to end in this workspace; `11-architecture.md` maps
  it but does not state the contract.
- Whether the project's test suite would accept a new ISA without touching the schema ladder.
- Whether any published claim can be reproduced without the uncommitted corpus (Phase 3).
