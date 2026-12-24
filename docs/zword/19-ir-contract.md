# The IR contract: what a lifted function is

> Author: lead (Mavis) · Date: 2026-12-23 · Status: **read, not built**
> Purpose: state precisely what zword's intermediate representation is, so that a consumer — including a
> receipt writer written in another language — can predict what it will be handed, and know what is stable.
> Read from `src/ir.rs` (9,124 lines) and `src/decompile/profile.rs` (10,029 lines) at `1d2f55fb`.
> Tags: **[VERIFIED]** read from the artifact · **[INFERRED]** reasoned · **[UNVERIFIED]** could not check.

---

## 1. What a lifted function is

A lifted function is a `FunctionIr`: the function's entry, how complete the lift is, and its instructions
grouped into blocks, in graph order. [VERIFIED] `src/ir.rs:4234-4250`

| Field | Type | Line |
|---|---|---|
| `schema_version` | `u32` — the version the lift was asked for | 4236, 4861 |
| `source_schema_version` | `u32` — copied from the graph's own version | 4237, 4862 |
| `entry` | `u64` | 4238 |
| `status` | `AnalysisStatus` (external to this file) | 4240 |
| `boundary_confidence` | `BoundaryConfidence` (external) | 4241 |
| `blocks` | `Vec<IrBlock>` | 4242 |
| `exact_count`, `partial_count`, `opaque_count` | `usize` | 4243-4245 |
| `lift_coverage` | `Vec<MnemonicLiftCoverage>` — schema 32 and later, selected architectures only | 4246-4249 |

An `IrBlock` is `{start: u64, successors: Vec<u64>, instructions: Vec<InstructionIr>}` — one per graph
block, in graph order. [VERIFIED] `src/ir.rs:4227-4232`, 4638-4653, 4847-4851

An `InstructionIr` is `{address: u64, size: u32, bytes: InstructionBytes, status: LiftStatus, effects:
Vec<Effect>, pe_import: Option<Box<PeImportTransfer>>}` — one per graph instruction. [VERIFIED]
`src/ir.rs:3982-3992`, 5342-5349

| Piece | What it is | Lines |
|---|---|---|
| `LiftStatus` | `Exact` \\| `Partial` \\| `Opaque` | 752-758 |
| `Effect` | 53 variants: `Write`, `Flags`, `Branch`, `Call`, `AbiCall`, `Return`, `Nop`, `Opaque`, `BoundedOpaque`, … | 2926-3445 |
| `Value` | 18 variants: `Read`, `Constant`, `Address`, `Extend`, `Binary`, `Select`, … | 1163-1284 |
| `Location` | `Register { slice }` \\| `Memory { address, bits }` | 1151-1161 |
| `RegisterSlice` | `{root: RegisterName, low_bit: u8, bits: u8}` | 979-985 |
| `EffectiveAddress` | transparent over `EffectiveAddressParts` | 1068-1070, 1131-1149 |

The documented invariants: every expression reads the pre-instruction state, an instruction's effects commit
together, and an opaque instruction is never a no-op. [DOCUMENTED] `src/ir.rs:1-5`

## 2. The status rule, and why it is about the boundary

`status` is `Complete` only when the graph is complete **and** `partial_count` and `opaque_count` are both
zero. [VERIFIED] `src/ir.rs:4864-4871` It covers only the recorded reachable graph. [DOCUMENTED] `src/ir.rs:4239`

The exit test in §5 showed what this means in practice: **a function whose every instruction lifted exactly
is still `partial`** when a path ends at a call whose fallthrough belongs to another function. The function's
own instructions were fine; its *boundary* was not. [VERIFIED] `zword decompile` on `add_two`, §5

That is the single most important thing a receipt writer must not get wrong: `status` is not a measure of
the function's instructions.

## 3. The JSON shape

| Rust | JSON | Lines |
|---|---|---|
| structs | objects, field names as written | 3982, 4227, 4234, 4253 |
| `#[serde(tag = "kind", rename_all = "snake_case")]` enums — `Location`, `Value`, `SelectCondition`, `ControlTarget`, `Aarch64Condition`, `Arm32Condition`, `Effect` | `{"kind":"<snake_case variant>", …fields}`; a unit variant is `{"kind":"nop"}` | 1152, 1164, 1329, 1581, 1588, 1606, 2927 |
| plain `rename_all = "snake_case"` enums — `LiftStatus`, `BinaryOp`, `PackedBinaryOp`, `FlagRule`, `MipsPredicate`, `Aarch64AesOp` | strings | 753, 1349, 1391, 1420, 1618 |
| `CallConvention` | externally tagged: `{"i386": …}` | 1289, 1648, 1720 |
| `RegisterName`, `InstructionBytes` | strings, hand-written `Serialize` | 953-956, 3956-3960 |
| `EffectiveAddress` | transparent — the parts object | 1069 |

Two classes of absent field, and they matter to a consumer that hashes a row: [VERIFIED]

| Class | Fields | Lines |
|---|---|---|
| **omitted when absent** (21 `skip_serializing_if` attributes) | `linear_bits`, `index_signed`, `round_key`, `fixed_bits`, `fraction_bits`, `link_address`, `go_evidence`, `zero_flag`, `segment_bases`, `direction_flag`, `modifier`, `modifier2`, `destination`, `pe_import`, `lift_coverage` | 1136, 1141, 1264, 3125, 3128, 3200, 3202, 3286, 3316, 3319, 3339, 3343, 3345, 3990, 4248 |
| **`null` when absent** (every other `Option`) | `segment`, `base`, `index`, `absolute`, … | 1133-1148 |

`link_address` has `skip_serializing_if` without `default`, so a reply lacking that key will not
deserialize. [INFERRED] `src/ir.rs:3200`

**Constructed example** — x86-64, `mov eax, 1; ret` at `0x1000`, lifted at schema 31. Constructed from the
code, **not observed**. [INFERRED]

```json
{"schema_version":31,"source_schema_version":2,"entry":4096,
 "status":"complete","boundary_confidence":"unknown",
 "blocks":[{"start":4096,"successors":[],"instructions":[
  {"address":4096,"size":5,"bytes":"b801000000","status":"exact","effects":[
    {"kind":"write",
     "destination":{"kind":"register","slice":{"root":"rax","low_bit":0,"bits":32}},
     "value":{"kind":"constant","value":1,"bits":32},
     "zero_extend_upper":true}]},
  {"address":4101,"size":1,"bytes":"c3","status":"exact","effects":[
    {"kind":"return","stack_pop_bytes":0}]}]}],
 "exact_count":2,"partial_count":0,"opaque_count":0}
```

Grounding: `lift_mov` 5601-5608, `zero_extends` 6272-6275, `register_slice` 6230-6262, `Return` 5428-5440,
counts 4831-4835; `lift_coverage` is omitted below schema 32 (4594-4595, 4248). The `status` and
`boundary_confidence` spellings come from `src/analysis.rs:1139-1155`, outside this file. [UNVERIFIED]

## 4. The schema ladder

**The published count was wrong.** `docs/strategy/25-not-quite-best.md` §F4 and this workspace's README
said 46 global IR schema versions. The file declares **47** constants, over **45 distinct values**, and the
newest is **61**. [VERIFIED] `src/ir.rs:53-137`

| Value | Constant | Line | Value | Constant | Line |
|---|---|---|---|---|---|
| 7 | LEGACY | 53 | 33 | NATIVE_COVERAGE | 88 |
| 8 | PREVIOUS | 54 | 34 | AARCH64_PAC_LR | 90 |
| 9 | BITFIELD | 55 | 35 | MIPS_I | 92 |
| 10 | RETURN | 56 | 36 | MIPS_O32 | 94 |
| 11 | VECTOR | 57 | 37 | AARCH64_DIT | 96 |
| 12 | WIDE_INTEGER | 58 | 38 | MIPS_HI_LO | 99 |
| 13 | GO_CALL | 59 | 38 | NATIVE_ (pub alias) | 100 |
| 14 | PE_IMPORT | 60 | 39 | PPU_CONDITION | 101 |
| 15 | AARCH64_VECTOR | 61 | 40 | SPU_LOCAL_STORE | 102 |
| 16 | AARCH64_MULTI_VECTOR | 62 | 41 | R5900_CONDITIONAL_MOVE | 103 |
| 17 | PACKED_INTEGER | 63 | 42 | R5900_FLOAT_MEMORY | 104 |
| 18 | I386 | 64 | 43 | R5900_QUADWORD_MEMORY | 105 |
| 19 | I386_INTEGER | 65 | 44 | AARCH64_VECTOR_COMPARE_ADD | 107 |
| 20 | I386_GO_CALL | 66 | 45 | AARCH64_AES | 109 |
| 21 | I386_SEGMENT | 67 | 46 | X86_VEX_EXTRACT | 111 |
| 22 | ARM32 | 68 | 47 | AARCH64_SYSTEM | 114 |
| 23 | ARM32_CONTROL | 69 | 48 | X86_PACKED_CONVERT | 118 |
| 24 | THUMB_IT | 70 | 49 | I386_ABI | 126 |
| 25 | ARM32_TRANSFERS | 71 | 60 | AARCH64_PE_GAPS | 122 |
| 26 | ARM32_WIDE | 72 | 61 | ARM32_INDIRECT | 137 |
| 27 | ARM32_PARALLEL | 73 | | | |
| 28 | AARCH64_SCALAR_FP | 74 | | | |
| 29 | AARCH64_ROUNDING | 75 | | | |
| 30 | AARCH64_ARITHMETIC | 76 | | | |
| 31 | AARCH64_PACKED_FP | 77 | | | |
| 32 | X86_CORE | 80 | | | |
| 32 | IR_ (pub alias) | 82 | | | |

Facts about the ladder: [VERIFIED]

- Two values are shared by two names: `IR_SCHEMA_VERSION` = `X86_CORE` (32) and `NATIVE_IR_SCHEMA_VERSION`
  = `MIPS_HI_LO` (38). Those two aliases are `pub`; the other 45 are `pub(crate)`.
- `supports_schema` (150-199) is an allow-list of exactly the 45 distinct values, not a range.
- The comment at 119-121 reserves "49 to 59", but 49 is taken at 126 — so **50–59 have no constant**.
- `lift_function` always uses `IR_SCHEMA_VERSION` = 32, documented as "the newest schema of the legacy
  pipeline" (81-82, 4297-4299). `lift_function_for_schema` (4308) and `lift_function_for_profile`
  (4369-4390) take a caller-supplied version, the latter from `profile.ir_schema` (4375).
- A version applies to a whole `FunctionIr`. Lifters gate on `schema_version >= CONST` (4739, 4755, 4783,
  5316-5340, 5353, 5368).
- Profile layers (leavew, arm64e x1, tindex, darwin/linux exit) change effects **after** the lift without
  changing `schema_version` (4376-4388, 4462-4487, 4538-4560).

## 5. The semantic profile's bit space

`pub struct PassSet(pub u128)` at `src/decompile/profile.rs:34`, with **99** bit definitions at 38-526, every
bit distinct, the highest at **bit 121** (`BYTE_ACCESS`, 526). [VERIFIED]

- **99 declarations, of which 98 are ever set**: `FLAT_LISTING` (bit 2) is declared and never assigned
  anywhere in `src`. The published count of 98 is the number of *live* bits.
- **29 positions of the `u128` are undefined**: 80-81, 85-91, 95-101, 103-105, 108-111, and 122-127. Six
  are free above the highest defined bit. [VERIFIED]
- **A numbering trap.** A doc comment's "Bit N" is the *profile-id offset* bit, not the `PassSet` bit.
  `SLOT_TYPES` is `PassSet` bit 120 but documented "Bit 111" (523-525), because
  `SLOT_TYPES_PROFILE_OFFSET = 1 << 111` (1611). `FRAME_CURSORS` is bit 112, documented "Bit 120"
  (1595). A consumer reading the comments and indexing the pass set will be wrong. [VERIFIED]
- **There is no guard.** No assertion, comment or check about capacity exists; the file says the opposite
  — "Pass bits are not stored or printed (a profile is written as its id), so the set widens as layers need
  bits" (31-32). The only test, `pass_set_bits_are_unique` (5765-5793), panics on duplicate bits and
  asserts a **floor** (`seen.len() >= 68`, 5791). [VERIFIED]
- **The adjacent space is the tighter one.** `ProfileId = u128` (567) already spends its top bit:
  `SPILL_WIDTHS_PROFILE_OFFSET = 1 << 127` (1610), with no comment. [VERIFIED]
- **A profile is configuration, not a result.** A set bit records which layers a profile enables. The pass
  set is recomputed from the id alone (3087 → 2067 → 2080), so it cannot carry run-time state, and
  `SemanticProfile` holds only an id, three schema versions, the pass set and a prototype database
  (635-643) — no outcome field. The file does not distinguish "attempted" from "concluded": neither word
  occurs in it. [VERIFIED]

## 6. The exit test, and what it caught

Step 1 of the build plan asks for a prediction of a decompile reply **before** running it. Two predictions
were written before two runs, and both are kept unedited at `.scratch/ir-contract/prediction-1.md` and
`.scratch/ir-contract/prediction-2.md`; the two replies they were judged against are at
`.scratch/ir-contract/add_two-not-found.json` and `.scratch/ir-contract/add_two-by-address.json`.

| Attempt | Target | Result |
|---|---|---|
| 1 | `zword decompile /tmp/zword-lab/sample add_two` | **Miss.** `status` was `not_found`; the reply carried `annotations`, `debug_info`, `detail`, `message`, `name`, `similar`; no pseudocode. The cause was the name: `rustc` mangles `add_two` to `_RNvCs1sRw4cpoMxN_6sample7add_two`, and zword indexes the mangled name. The prediction had said the envelope's key names live in `src/decompile.rs`, which it had not read — and it was wrong there. |
| 2 | `zword decompile /tmp/zword-lab/sample 0x14ce0` | **Partial.** Right: one JSON object; the envelope keys `annotations`, `binary_id`, `debug_info`, `detail`; `similar` and `message` gone; the binary id unchanged; the pseudocode under the key `pseudocode`; the body adds its two arguments and returns the sum. Wrong: `status` was **`partial`**, not `complete`; the signature types are `uint64_t`, not `int64_t`/`long`/`i64`; `debug_info` had `already_loaded`, not `import_status`/`imported`. |

The miss that matters is the status. `add_two` adds and returns; both instructions lifted exactly; and the
function is still `partial`, because a path ends at a call whose fallthrough is another function's by the
image's own tables, and nothing proves that callee does not return. The reply says so in
`partial_reasons.decompilation.reasons[0].reason = "function_end"`. [VERIFIED] `zword decompile`, 2026-12-23

So the contract a receipt writer must encode: **a function's status is a statement about its boundary, not
about its instructions.** A row that says "this function was lifted exactly" is making a different claim
from a row that says "this function's status is complete", and only the second one is zword's.

## 7. What the join needs from this

Per `docs/strategy/33-join-design.md` §2.1 and §2.2, a row carries a digest, not a payload, and every row
names the artifact it is about by a stable identifier. From this contract:

| The row should carry | Why, from the contract |
|---|---|
| the artifact's digest (the 64-hex `binary_id`) | the artifact is the thing a stranger re-derives from |
| the function's **address**, not its name | names are mangled, stripped or absent; the address is what the image says (§6) |
| the lift's `status` and the three counts | `status` alone hides *why* a function is partial; the counts say how much is exact |
| `schema_version` | the meaning of the effects depends on it (§4) |
| the `graph_artifact_id` and `decompilation_artifact_id` | the observation lives in artifacts; the row names them |
| the partial reasons, when the status is not complete | the `function_end` case is the common one and is invisible in the counts |

What the row must **not** carry: the blocks, the instructions, the effects. Those are the payload the
digest stands for, and carrying them is what the cost measurement forbids.

## 8. UNMEASURED

- The serde tag semantics are inferred from attributes; the serde version was not checked. [UNVERIFIED]
- The shapes of `PeImportTransfer`, `GoCallEvidence` and `I386Call`. [UNVERIFIED]
- The effects for x86-64 at schema 32 and later (`src/x86_core.rs` was not read). [UNVERIFIED]
- The decompile reply envelope is in `src/decompile.rs:408`, which was not read; §6 observed its keys
  instead. [UNVERIFIED]
- Which profiles map to which `ir_schema`. [UNVERIFIED]
- Whether the "49 to 59" comment means 50-59 are still reserved. [UNVERIFIED]
- Whether `FLAT_LISTING` is dead by intent. [UNVERIFIED]
- Whether any plan addresses the six free `PassSet` bits, or the exhausted profile-id space. [UNVERIFIED]

## 9. Where to read the rest

| Question | Doc |
|---|---|
| What zword is | `10-zword-overview.md` |
| How the IR and the profile fit in the whole | `11-architecture.md` |
| What the join is for | `../strategy/20-zword-as-prize-quilt-as-substrate.md` |
| What the plan is, in order | `../strategy/27-next-phase-brief.md` |
| The rules the owner's decisions impose | `../strategy/33-join-design.md` |
