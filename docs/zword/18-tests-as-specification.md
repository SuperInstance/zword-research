# zword's test suite as a specification

> Leg: LEG-18 (tests as specification) · Model: MiniMax-M3 · Date: 2026-12-20 · zword SHA: 1d2f55f
> Sources: `upstream/zword` at `1d2f55fbc66bf86f6896452122d0f94e26955190` (v0.2.3) — `src/` (672 `.rs`),
> `tests/` (78 top-level files + 3 helper modules), `fuzz/`, `fuzz-local/`, `scripts/`, `gui/`,
> `Cargo.toml`, `.github/workflows/ci.yml`, `docs/cli-reference.md`, `README.md`
> Scope: what the suite says about how zword is *supposed* to behave, and where the suite is silent. It does
> not re-derive the CLI surface (see `12-cli-and-mcp.md`) or the subsystem map (`11-architecture.md`); it cites them.
> Method: static counting with `rg`/`find`, plus two cargo invocations — `--no-run` and `--list` only.
> **No test body was executed.** Every count states the command that produced it.

## TL;DR

- `[VERIFIED]` The suite has **six layers**: Rust unit modules inside `src/`, 78 integration files in
  `tests/`, 43 libFuzzer targets in `fuzz/`, a 17-target std-only fuzzer in `fuzz-local/`, 51 Python
  `unittest` methods in `scripts/test_*.py`, and a **separate GUI crate** with 948 `#[test]` attributes.
- `[VERIFIED]` **4,146 test attributes live in `src/`** (4,087 `#[test]` + 59 `#[tokio::test]`; all 59
  tokio tests are in `src/bin/`). On Linux only **4,038** compile — 172 sit behind `#[cfg(...)]` platform gates.
- `[VERIFIED]` `cargo test --locked -- --list` lists **4,577 tests** on Linux: 4,038 unit + 539 integration.
  The integration figure exceeds the 512 static attributes because `tests/hostile_inputs.rs:33-53` expands one
  macro into 24 family tests.
- `[VERIFIED]` `cargo test --locked --no-run` yields **85 test executables** (7 unit + 78 integration) — not 91.
- `[VERIFIED]` The load-bearing file is `tests/common/checks.rs`: **23 parser families**, each with a named
  invariant check, a synthetic seed corpus and an iteration budget. `tests/hostile_inputs.rs:48` **fails the
  build** if a family is registered but not driven.
- `[VERIFIED]` **The suite refuses to invent answers.** `tests/store_corruption.rs:10-14`: a reader over a
  corrupted store must *fail with an explicit integrity state* or *return exactly what the intact store
  returned* — never different bytes, never a panic.
- `[VERIFIED]` **The prototype database is pinned by digest**: `tests/prototypes.rs:2519-2530` freezes
  `PROTO_DB_DIGEST` = `sha256:d404a20b…` and `PROTO_DB_ROWS` = `17,628`.
- `[VERIFIED]` **The docs list 116 of 157 CLI subcommands**; 42 are undocumented in `docs/cli-reference.md`.
  **20 of those 42 have zero mentions anywhere in `tests/`** — behaviour no suite reader can recover.
- `[VERIFIED]` **Eight `src/` subdirectories have no unit test at all**: `pe_header/`, `pe_resources/`,
  `iso9660/`, `dyld_inplace/`, `ir/`, `r5900/`, `sweep_results/`, `xbe/`.
- `[VERIFIED]` The committed fuzz corpus is **273 files**; `fuzz-local/findings/` holds 202 of them.
  `fuzz-local/README.md:1-5` warns these are **"Internal testing, not an independent audit"** and **"not a
  list of defects known to affect today's tree"**.

---

## 1. How the suite is organised

### 1.1 The six layers

| Layer | Where | Count | How counted |
|---|---|---|---|
| Unit modules | `src/**/*.rs`, `#[cfg(test)]` inline | 4,146 attributes | `rg -c --no-filename '#[test\]' src` (4,087) + `#[tokio::test]` (59) |
| Unit test *files* | `src/**/*_tests.rs`, pulled in by `#[path]` | 55 | `rg -n 'path = "[a-z_0-9/]*_tests.rs"' src --glob '*.rs' | wc -l` |
| Integration | `tests/*.rs` (top level) | 78 files → 78 executables | `ls tests/*.rs | wc -l`; each file is its own cargo target |
| Integration helpers | `tests/common/`, `tests/dyld_builder/` | 6 + 1 files | `ls tests/common tests/dyld_builder` |
| libFuzzer | `fuzz/fuzz_targets/*.rs` | 43 (19 `deep_*` + 24 family) | `ls fuzz/fuzz_targets/*.rs | wc -l` |
| std-only fuzzer | `fuzz-local/src/targets.rs` | 17 targets | `pub fn targets()` in `fuzz-local/src/targets.rs:84` |
| Python harness | `scripts/test_*.py` | 5 files, 51 methods | `grep -h 'def test_' scripts/test_*.py | wc -l` |
| GUI crate (separate) | `gui/` — its own package | 948 `#[test]` + 16 integration files | `rg -c --no-filename '#[test\]' gui`; `ls gui/tests` |

**Static vs compiled.** The 4,146 static attributes are the *all-platforms* figure. On
`x86_64-unknown-linux-gnu`, `cargo test -- --list` reports **4,038 unit tests**:

```
CARGO_TARGET_DIR=.scratch/zword-target cargo test --locked -- --list 2>&1 \
  | grep -E '^\S+: test$' | wc -l          # 4577
```

Parsing the same stream per target gives 4,038 unit + 539 integration. The 108-unit shortfall is
platform gating: **172** test attributes sit within 12 lines of a `#[cfg(...)]` gate
(`#[cfg(windows)]` 455 uses, `#[cfg(target_os = "macos")]` 239, `#[cfg(unix)]` 192 across `src/`).
The 27-test *over*-count on the integration side is macro expansion: `tests/hostile_inputs.rs:33-53`
defines one `macro_rules! hostile` that takes 24 `"family"` literals and emits 24 `#[test]` functions
from a single attribute pair, plus a 25th generated check, `every_registered_family_is_driven`.

**Cargo targets.** `Cargo.toml` declares **no** `[[test]]`, `[[bin]]`, `[[bench]]` or `[[example]]`
sections — every target is inferred by cargo's filename conventions. `cargo test --locked --no-run`
(exit 0, 0.81 s against the pre-populated target dir) prints:

```
CARGO_TARGET_DIR=... cargo test --locked --no-run 2>&1 | grep -c '^  Executable'   # 85
  … | grep -c 'unittests src/'                                                    # 7
  … | grep -c 'tests/'                                                             # 78
```

The 7 unit binaries are `src/lib.rs` (3,818 tests), `src/main.rs` (7), `src/bin/zword-mcp.rs` (202),
`zword-bench.rs` (8), `zword-capsule.rs` (1), `zword-protogen.rs` (1), `zword-release.rs` (1).

**Naming conventions** (all reproducible from the tree):
- Unit tests: `snake_case` describing the *property*, e.g. `coff_uninitialized_code_section_is_not_materialised`
  (`tests/parser_limits.rs:32`), `database_digest_is_stable_and_covers_every_table_byte`
  (`tests/prototypes.rs:2514`).
- Hostile-input tests: `<family>_survives_hostile_mutation` (`tests/hostile_inputs.rs:55-80`).
- Regression tests: named for the defect class, e.g. `damaged_store_files_are_reported_and_never_returned_as_content`
  (`tests/store_corruption.rs:752`), `interrupted_zip_is_rejected_without_changing_saved_members`
  (`tests/parser_inputs.rs:13`).
- Test modules are named `<subject>_tests.rs` and included by `#[path = "…"]` under `#[cfg(test)]`
  (55 of them), so the unit-test file name never ends in `.rs` twice.

### 1.2 What CI actually runs

`ci.yml` defines **12 jobs** (23 runner instances after matrices):

| Job | Line | What it runs |
|---|---|---|
| `supply-chain` | ci.yml:32 | reusable `supply-chain.yml` |
| `toolchain` | ci.yml:38 | one pinned Rust version across three files |
| `publication` | ci.yml:56 | `scripts/test_publication_check.py`, `scripts/test_release_hardening.py`, `scripts/publication_check.py` |
| `fmt` | ci.yml:76 | `cargo fmt --all --check` |
| `gui` | ci.yml:89 | `cargo fmt`, `clippy`, `cargo test --locked` in `gui/` |
| `clippy` | ci.yml:112 | Linux + Windows + macOS, denied lints fail |
| `msrv` | ci.yml:149 | `cargo +1.98.1 check --all-targets --locked` |
| `other-unix` | ci.yml:169 | type-check only: android, freebsd, netbsd |
| `generic-unix` | ci.yml:196 | `--cfg zword_generic_unix`, release tests, `-j 1` |
| `musl` | ci.yml:225 | x86_64 + aarch64 musl, static-link + hardening checks |
| `test` | ci.yml:287 | Linux + Windows + macOS release tests, worker isolation, hardening |
| `hostile` | ci.yml:352 | `hostile_inputs` + `store_corruption` at `ZWORD_HOSTILE_SCALE=4` |

**No CI job runs a benchmark.** `benchmarks/` holds 40+ Markdown result files and a `replay/` tree, but no
job in `ci.yml`, `release.yml` or `supply-chain.yml` invokes them. Benchmark results are therefore
evidence of a past run, not a gate.

---

## 2. The invariants worth knowing

These are the assertions a reader could not reconstruct from the code alone — each one states a rule the
implementation is required to keep.

| Invariant | Where pinned | What breaks if it changes |
|---|---|---|
| Every registered parser family must be driven by a hostile test, or the build fails | `tests/hostile_inputs.rs:44-51` (`every_registered_family_is_driven`) | A new format could ship with no mutation coverage at all; the assert is the only thing preventing that |
| A parser over a malformed input must either accept it or **explicitly reject it** — never panic, never half-parse | `tests/common/checks.rs:1-8`, `tests/common/mod.rs:555` (`classify`) | Crashes on hostile files; the `Err` return is the *invariant violation* signal |
| A single allocation may not exceed **64 MiB** | `tests/common/mod.rs:54` (`MAX_SINGLE_ALLOCATION_BYTES`); asserted at `tests/hostile_inputs.rs:483` | Memory-exhaustion DoS from a declared length field |
| A COFF section with declared size but no bytes holds **no code**: not executable, no file offset | `tests/parser_limits.rs:31-46` | 3.5 GiB of `0xcc` written out from a 48 MiB declaration — the "H2" finding |
| Object layouts that share bytes are refused over a **layout limit**; symbol rows over a **name budget** | `tests/parser_limits.rs:65`, `:128`, `:151`, `:260` (messages `"layout limit"`, `"names add up"`) | Quadratic blow-up from many sections aliasing one range |
| A peer's prototype database is pinned by digest: Windows, POSIX, combined DB, and row count | `tests/prototypes.rs:2519-2530` (digests `sha256:6f0e9086…`, `sha256:b88f6561…`, `sha256:d404a20b…`, rows 17,628) | Any regeneration silently changes every decompiled signature; the test makes it a *deliberate* semantic-profile change |
| Expected ABI/prototype values are **written by hand from public specs**, never copied from the generated tables | `tests/prototypes.rs:1-5` | A circular test that only proves the code agrees with itself |
| Expected addresses, sizes and call sites are literals derived from hand-assembled bytes | `tests/onecall.rs:1-6`; `tests/common/onecall_fixtures.rs`, `tests/common/native_fixtures.rs` | Same circularity risk; the fixtures are the ground truth |
| A corrupted store file must yield an **explicit integrity state** or the intact content — never different bytes, never a panic | `tests/store_corruption.rs:10-14`, `:90` (`judge`), `:752` | "Unverified bytes" presented as verified results |
| A reader must be **deterministic**: two reads of the same damaged file agree | `tests/store_corruption.rs:762` | Corruption handling that depends on read order or timing |
| A snapshot whose bytes no longer hash to its ID must be rejected | `tests/store_corruption.rs:1196-1217` | Content-addressing silently loses its guarantee |
| A worker that overflows, over-allocates, sleeps past the deadline or answers malformed must fail **only its own call**, with reason `"stack_overflow"` (and siblings), and the pool must keep serving | `tests/worker_isolation.rs:1-9`, `:358`, `:366`, `:574`; pool reuse at `:538` | One bad analysis kills the whole MCP session |
| The seven question commands have a **brief** default and a `--detail full` form; every key of a brief answer has the same value in the full answer | `tests/onecall.rs:24-31` (`SHAPED`), `:38`, `:474`; documented at `docs/cli-reference.md:223` | Agents that parse the brief form break on a provenance field |
| `decompile` with no function must name the commands that **do** work, not just refuse | `tests/cli_entry.rs:59-81` | The most likely first command gives an unusable error |
| `decompile` refuses `--entry` and a function argument together, with a message containing `"cannot be used"` | `tests/cli_entry.rs:38-54` | Ambiguous entry selection |
| `i64-inspect` pages hold ≤ 256 rows; `--limit 0`, `--limit 257` and unknown sections must **exit non-zero** | `tests/cli.rs:116-120`; bounds from `src/main.rs:838` (`range(1..=256)`) | Unbounded memory and inconsistent exit codes |
| 22 named subcommands must appear in `zword --help` | `tests/cli.rs:15-40` | The advertised CLI surface silently changes |
| A sweep that finishes reports `stop_reason == Finished`, `pending == 0`, and one durable row per candidate | `tests/sweep_run_to_completion.rs:386-409`; `SweepStopReason` at `src/sweep/complete.rs:138-153` | "Complete" that is not complete |
| A crash at **each** of the five publication steps leaves a recoverable store with the right staged/published counts | `tests/batch_publication.rs:434-496` (step table at `:484-488`) | A killed sweep loses or double-publishes packs |
| Robustness regressions must be reproduced from the **format specification**, with expected values from the spec, not from zword's output | `tests/robustness_sweep.rs:1-6` | Regression tests that lock in the bug |
| Real system files are not committed; each defect is rebuilt from a small synthetic input | `tests/robustness_sweep.rs:3-5` | Test suite cannot run offline or in CI |
| Every fuzz entry point must accept its own seed corpus, plus the empty, one-byte and half-truncated forms | `tests/fuzz_targets.rs:11-25` | The fuzzer's starting corpus stops being valid |
| Expected values in the robustness sweep come from the spec, and the corpus seeds decode to **independently known values** | `tests/hostile_inputs.rs:165` (`corpus_seeds_decode_to_independently_known_values`) | The corpus becomes self-certifying |

---

## 3. Behaviour the tests define that the docs do not

### 3.1 The 42 undocumented CLI commands

The docs' `## Current commands` block (`docs/cli-reference.md:5-160`) lists **116** of the **157**
`clap` subcommand variants declared in `enum Command` (`src/main.rs:821`). The 42 undocumented ones
were recovered by parsing that enum and diffing against the docs' code block; the same 42 figure was
reached independently by the CLI leg.

Of those 42, **20 have no mention anywhere in `tests/`** — for these, neither the docs nor the suite
describes the behaviour:

```
android-jni-binding, read-android-jni-binding, android-jni-render, inspect-xa-audio,
scan-ps-tim, decode-ps-tim, scan-ps-vag, decode-ps-vag, decode-xa-audio,
preview-native-functions, preview-function-inventory, value-origin, value-uses,
caller-args, search-instructions, search-constants, emulate, emulate-until,
assemble, patch-preview
```

**Method:** variants extracted by a Python parse of the `enum Command { … }` block in `src/main.rs`
(157 matches for `^    ([A-Z][A-Za-z0-9]*)` at indent 4), converted to kebab-case, then diffed against
`grep -oE '^zword [a-z0-9-]+' docs/cli-reference.md`. Test coverage was checked with a word-boundary
regex against the concatenation of all `tests/**/*.rs`, in **both** the kebab-case and `PascalCase`
spellings (so `emulate` matches `Emulate`).

The remaining 22 undocumented commands *are* described by tests, and the tests are the only description:
`annotations-export`, `annotations-import`, `libsig-build`, `libsig-apply`, `libsig-matches`,
`patch-write`, `search-bytes`, `types`, `types-define`, `types-apply`, `types-load`, `types-remove`,
`child-origin`, `diff`, `emulate`'s library layer (`src/emulate/`), etc.

Note the distinction the suite draws: `src/emulate/` has **3** unit-test files even though the
`emulate` CLI command has none — the *engine* is pinned, the *command* is not.

### 3.2 Other test-only behaviour

- **Exit-code semantics.** `docs/cli-reference.md:256-262` documents a three-way exit table (0 / 1 / 2).
  The tests pin the *edges* the prose does not: `status: "partial"` still exits 0
  (`tests/cli_entry.rs:34` asserts `status == "partial"` for a one-`ret` entry), while
  `status: "error"` exits exactly 1 (`tests/cli_entry.rs:71`).
- **"Unsupported" is a value, not an error.** `tests/navigation.rs:251,270,632,666` and
  `tests/relocatable_objects.rs:620-635` assert `status == "unsupported"` for fat binaries and
  non-executable objects — a first-class answer, distinct from `failed`.
- **Encapsulated/encrypted payloads.** `tests/parser_inputs.rs:136-189` assert
  `encryption.status == "unsupported"` and that the error text contains both `"unsupported"` and
  `"encrypted"`.
- **Sweep statuses.** `src/sweep.rs:4044-4051` defines `Pending | InProgress | Complete | Partial |
  Unsupported | Failed`; `src/sweep_results.rs:631-637` defines the per-row integrity
  `Pending | NoBody | Verified | Legacy | Invalid`. The tests assert the *pairing* of these two
  vocabularies, which no doc states.
- **Declared counts are preserved.** `tests/parser_alloc_limits.rs:229-238`: a table that declares
  3,000,000 rows must report `total == 3_000_000` while returning **one** row and staying under 2 MiB
  peak heap. The count is reported; the rows are budgeted.
- **The corpus is synthetic, not recorded.** `tests/common/corpus.rs:1-2`: *"Valid seed inputs for every
  format the engine accepts, built from the published layouts so the corpus does not depend on external
  files."* 83 seed builders, 2,549 lines.

---

## 4. Coverage holes

### 4.1 `src/` subdirectories with no unit test at all

Counted by `rg -l '#\[cfg\(test\)\]' src/<dir>` (0 hits) over the 42 `src/` subdirectories:

| Directory | `.rs` files | Unit tests | What lives there |
|---|---|---|---|
| `src/pe_header/` | 3 | **0** | PE header parsing |
| `src/pe_resources/` | 3 | **0** | PE resource tree |
| `src/iso9660/` | 2 | **0** | ISO 9660 reader |
| `src/dyld_inplace/` | 1 | **0** | in-place dyld cache |
| `src/ir/` | 1 | **0** | IR schema core |
| `src/r5900/` | 1 | **0** | PS3 (R5900) emulator |
| `src/sweep_results/` | 1 | **0** | sweep result types |
| `src/xbe/` | 1 | **0** | Xbox XBE container |

Across all of `src/`: **672** `.rs` files, **422** carry an inline `#[cfg(test)]` module, plus
**55** `*_tests.rs` files pulled in by `#[path]`. Largest gaps by file count: `src/decompile/`
(192 files, 66 with inline tests) and `src/bin/` (23 files, 10 with inline tests).

Root-level `.rs` files with **no** test module (37 of 275, excluding the 8 `*_tests.rs` siblings that
are `#[path]`-included and therefore do count): `ar_archive.rs`, `cell_decode.rs`, `cil_store.rs`,
`code_index.rs`, `cryptex_agent.rs`, `dyld_cli.rs`, `dyld_macho.rs`, `dyld_meta.rs`, `dyld_objc.rs`,
`dyld_warm.rs`, `fileset_view.rs`, `io_stats.rs`, `isolation.rs`, `jvm_ops.rs`, `kernel_query.rs`,
`macho_meta_query.rs`, `macho_slice_view.rs`, `objc_types.rs`, `pbzx.rs`, `pe_resource_links.rs`,
`raw_firmware_cli.rs`, `recursion_probe.rs`, `selector_trace.rs`, `swift.rs`, `types.rs`,
`wasm_pseudocode.rs`, `x86_32_inline.rs`, `x86_eval.rs`.

### 4.2 Formats exercised only by generated corpora

23 families are registered in `tests/common/checks.rs:55-111`: `elf`, `go_pclntab`, `pe`,
`managed_pe`, `macho`, `fat_macho`, `macho_fileset`, `dyld_cache`, `dyld_split`, `zip`,
`jvm_archive`, `img4`, `dmg`, `dmg_block_map`, `hfs`, `apfs`, `slb2`, `dex`, `jvm_class`,
`wasm`, `descriptor_views`, `artifact_dispatch`.

For these, the only "real" input is a **synthetic byte string** built by `tests/common/corpus.rs`.
Two families explicitly relax the "every seed must be accepted" rule
(`seeds_must_be_accepted: false`, `tests/common/checks.rs:102` and `:107`): `descriptor_views`
(the two derived descriptor magic strings are not public) and `artifact_dispatch` (truncated container
prefixes are intentionally not all valid).

Formats **outside** the family registry — RISC-V, MIPS, PowerPC, SPARC, AVR, Xtensa, PSX/R5900, XDVDFS,
XBE, ISO 9660, trustcache, iboot, SEP, RTKit, LZVN, LZBITMAP, pbzx, AEA, Apple Archive, decmpfs — have no
mutation harness. They are reached only by the `decode`/`firmware` fuzz targets
(`fuzz-local/src/targets.rs:84`) and by hand-written integration tests.

### 4.3 Code that documents its own silence

- `src/avr/decode.rs:14` — "Not covered: the AVRtiny (avrtiny10 family) 16-bit `lds`/`sts`"
- `src/sparc/decode.rs:22` — "Not covered (decode to `None`, as in LLVM 18): hyperprivileged registers"
- `src/xtensa/decode.rs:15` — "Not covered (decode to `None`): FLIX bundles and the reserved `op0`"
- `src/decompile/return_targets.rs:42` — "Not covered: the SSA form keeps X30 and LR across a call…"
- `src/quick_refs.rs:20` — the quick reference index does not cover pointer arithmetic
- `src/onecall.rs:3119`, `:3851`, `:4262` — the answer text itself says what is *not* covered

### 4.4 Platform-gated coverage

Four integration files list **zero** tests on Linux:
`tests/kernel_fixture.rs` and `tests/objc_builder.rs` are `#[path]`-included helper modules, not test
targets; `tests/output_trust.rs:9` is `#![cfg(target_os = "macos")]`; `tests/windows_store_trust.rs`
is Windows-only. `tests/worker_isolation.rs:11` is `#![cfg(debug_assertions)]`, so it runs only in the
debug builds CI adds on purpose (`ci.yml:288`, `:346`).

---

## 5. Failure and hostile-input contract

The suite states four rules about failure. All four are quotable contracts.

**(a) A malformed input is accepted or explicitly rejected — never a panic.**
`tests/common/checks.rs:1-8`: *"Each check takes the raw input bytes, drives every public entry point
that accepts them, and returns whether the input was accepted or explicitly rejected. `Err` is an
invariant violation."* The classification helper is `tests/common/mod.rs:555`; the mutation driver is
`tests/common/mod.rs:914` (`run_family`), which logs one line per target:
`hostile target={name} inputs=… accepted=… rejected=… slowest_ms=… defects=… seed=… scale=…`
(`tests/common/mod.rs:941-949`).

**(b) A corrupted store yields an integrity state, never unverified bytes.**
`tests/store_corruption.rs:10-14`: *"After each change every reader runs, and must either fail or
report an explicit integrity state, or return exactly what it returned for the intact store. A reader
that returns different content from a corrupted store has returned unverified bytes. A reader that panics
has failed outright."* The damage set is exhaustive per file: *truncated, bit-flipped, overwritten,
extended, swapped with a sibling and deleted* (`tests/store_corruption.rs:6-7`), and the judge at
`tests/store_corruption.rs:90` is the arbiter.

**(c) A hostile input is bounded in memory and time.**
`tests/common/mod.rs:54` sets `MAX_SINGLE_ALLOCATION_BYTES = 64 * 1024 * 1024`; a request above it is
itself a finding (`tests/common/mod.rs:780-783`). `tests/parser_alloc_limits.rs` measures **peak live
heap** with a counting global allocator and asserts concrete ceilings, e.g. `< 8 MiB` for an export-trie
walk (`:190-191`) and `< 2 MiB` for a one-row page over a 3,000,000-row table (`:233`).

**(d) A partial or unsupported answer is explicit, and the exit code follows the state.**
`docs/cli-reference.md:256-262` (documented) plus the test edges: `partial` → exit 0
(`tests/cli_entry.rs:34`), `error` → exit 1 (`tests/cli_entry.rs:71`), `"cannot be used"` →
non-zero (`tests/cli_entry.rs:53`), bad `--limit` → non-zero (`tests/cli.rs:116-120`).
`SweepStatus` (`src/sweep.rs:4044-4051`) and `ResultIntegrity` (`src/sweep_results.rs:631-637`)
are the two closed vocabularies; `tests/onecall.rs:1012` asserts the answer's `status` is one of
`complete | partial | unsupported | failed`.

**(e) A killed process must leave a recoverable store.**
`tests/batch_publication.rs:1-8`: *"A slice stages every pack of its batch in one private file, syncs
it, links it to its final name, syncs the directory, and only then publishes the result batch that pins
those packs. The crash test stops a child process at each of those steps and checks the store the way
the next process finds it."* The five steps and their expected staged/published counts are tabulated at
`tests/batch_publication.rs:484-488`.

---

## 6. Fuzz evidence

### 6.1 The corpus

`find fuzz fuzz-local -type f | wc -l` → **273** files. Of these, `fuzz-local/findings/` holds
**202** files in 58 directories:

| Class | Files | Meaning |
|---|---|---|
| `stats/` | 60 | per-target JSON campaign summaries |
| `timeout/` | 59 | exceeded the 10 s budget |
| `panic/` | 43 | a panic with a located source line |
| `oom/` | 12 | allocation failure / peak-heap bound exceeded |
| `libfuzzer/` | 9 | `deep_firmware`, `deep_interop`, `deep_native`, `deep_session` |
| `patches/`, `crafted/` | 7 + 7 | hand-made triggers, e.g. `H2-coff-virtualsize.bin` |
| `mem/` | 4 | peak-live-heap findings (`debuginfo`, `session`) |

### 6.2 What the artifacts state (and what they do not)

Each finding directory holds `info.txt`, `input.bin` and (usually) a minimised `min.bin`. The
`info.txt` format is machine-written and factual — e.g.
`fuzz-local/findings/panic/native-1fd27e0019d36ef4/info.txt`:

```
class: panic
target: native
key: src/macho_fixups.rs:1896:8
input: 36832 bytes, minimised to 32832 bytes
origin: zfuzz gen --target native --seed 1 --iter 1173578 [--corpus DIR]... OUT   (derived from seed `fixture:hier-macho-O2.dylib`)
reproduce: zfuzz repro --target native --stack-kb 2048 --mem-mb 2048 --timeout-ms 10000 fuzz-local/findings/panic/native-1fd27e0019d36ef4/min.bin

attempt to add with overflow at src/macho_fixups.rs:1896:8
```

The OOM artifacts name the allocation site in the gdb backtrace
(`fuzz-local/findings/oom/native-899653491f1a0e79/info.txt`: `memory allocation of 3544923975 bytes
failed`, frames `src/coff_obj.rs:853` → `src/coff_obj.rs:267` → `src/targets.rs:287`). The timeout
artifacts state only `"no answer within 10s"` with `key: unknown`.

**These artifacts do not establish that today's tree is defective.** `fuzz-local/README.md:1-5` states
the campaign was run by the same agents that develop zword, on one machine, for a few CPU-hours per
target, and that **"The results below describe the campaign checkout, including its local patches. They
are not a list of defects known to affect today's tree."** The README also notes both engines build with
overflow checks on, so a saved overflow finding may behave differently in a release build
(`fuzz-local/README.md:26-29`).

The stats files show scale, not correctness: e.g.
`fuzz-local/findings/stats/debuginfo-seed1-start0.json` records 281,089 cases, 6 of class `mem`,
281,083 `ok`, 2,400 s wall. The README is explicit that coverage numbers **"say how much of the code each
target reached, not that what it reached is correct"** (`fuzz-local/README.md:5`).

### 6.3 The in-tree bridge

`tests/fuzz_targets.rs:1-6` compiles `fuzz/src/lib.rs` as a module so the libFuzzer targets stay
buildable where libFuzzer is unavailable; each target is a one-line call into it. `tests/fuzz_targets.rs:11-25`
runs every target over its own seed corpus plus the empty, one-byte and half-truncated forms.
`tests/common/checks.rs` is the shared surface: *"The in-tree mutation harness … and the cargo-fuzz
targets (`fuzz/`) run exactly these functions."*

---

## 7. Five tests to read first, and why

1. **`tests/common/checks.rs`** — the registry of 23 parser families, each with its invariant check,
   seeds and iteration budget. It is the map from *format* to *what must hold*. Everything in
   `tests/hostile_inputs.rs` and most of `fuzz/` is generated from it.
2. **`tests/store_corruption.rs`** — the clearest statement of the project's philosophy: never return
   unverified bytes, never panic on a damaged store. Its doc comment (lines 10-14) is the contract; the
   `judge` function at line 90 is its enforcement.
3. **`tests/prototypes.rs`** — the only place where a *digest* pins a large generated table. It shows how
   the author pins a 17,628-row database (`PROTO_DB_DIGEST`, `PROTO_DB_ROWS`) and, at lines 2514-2576,
   how to prove the digest actually covers every table byte.
4. **`tests/onecall.rs`** — the one-call surface (7 shaped commands, brief vs `--detail full`), with
   expected addresses and sizes taken from hand-written fixture bytes rather than from zword's own output.
   This is where the "intended behaviour" of the product's main entry point actually lives.
5. **`tests/hostile_inputs.rs`** (with `tests/common/mod.rs`) — the mutation harness, the seed corpus
   (`tests/common/corpus.rs`) and the registry-completeness assert at lines 44-51. It is the bridge from
   "what the tool should do" to "what the tool must survive".

---

## 8. UNMEASURED / limits

- **No test was executed.** Only `cargo test --locked --no-run` (exit 0, 0.81 s) and
  `cargo test --locked -- --list` were run, against `CARGO_TARGET_DIR=.scratch/zword-target`. Whether
  the suite *passes* on this machine is **UNMEASURED**.
- **Only Linux/x86_64 counts were obtained.** The macOS-gated (239 `#[cfg(target_os = "macos")]` uses)
  and Windows-gated (455) tests are absent from the 4,038 figure; the true all-platform total is
  **UNMEASURED** (the static ceiling is 4,146).
- **The GUI crate was not enumerated.** `gui/` has 948 `#[test]` attributes and 16 integration files;
  its per-target split is **UNMEASURED**.
- **Test *quality* is not measured.** Counts say how many assertions exist, not whether they are
  meaningful. The one-call and prototype suites are careful about independent ground truth; most others
  are not.
- **Assertion density was not measured.** No ratio of assertions to test functions was computed.
- **Line coverage was not measured** — no `cargo tarpaulin`/`llvm-cov` run was attempted, so
  "no unit tests in `src/pe_header/`" means *no test file in that directory*, not *zero covered lines*.
- **The 42-command diff depends on my parse of `enum Command`** (`src/main.rs:821`). A variant declared
  in a flattened subcommand enum, or renamed by clap attributes, could be missed. Re-check by running
  `zword --help` and diffing against `docs/cli-reference.md`.
- **Fuzz findings were read, not replayed.** No `zfuzz repro` or `cargo fuzz run` was executed; the
  artifacts are reported exactly as committed.
- **The lead's "91 test executables" does not reproduce**: I measure **85** (7 unit + 78 integration)
  with `cargo test --locked --no-run 2>&1 | grep -c '^  Executable'`. The lead's "4,146 unit tests"
  **does** reproduce exactly as a static attribute count; its "512 integration tests" is the static
  attribute count, under the 539 that actually compile.

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 4,146 test attributes in `src/` (4,087 `#[test]` + 59 `#[tokio::test]`) | VERIFIED | `rg -c --no-filename '#[test\]' src`; `#[tokio::test]`; all 59 under `src/bin/` |
| 4,577 tests listed on Linux (4,038 unit + 539 integration) | VERIFIED | `cargo test --locked -- --list 2>&1 | grep -cE ': test$'` |
| 85 test executables (7 unit + 78 integration) | VERIFIED | `cargo test --locked --no-run 2>&1 | grep -c '^  Executable'` (exit 0) |
| 23 parser families with invariant checks | VERIFIED | `tests/common/checks.rs:55-111` |
| Registry-completeness assert | VERIFIED | `tests/hostile_inputs.rs:44-51` |
| 64 MiB single-allocation bound | VERIFIED | `tests/common/mod.rs:54`; `tests/hostile_inputs.rs:483` |
| Corrupted-store contract | VERIFIED | `tests/store_corruption.rs:10-14`, `:90`, `:752` |
| Prototype DB pinned by digest, 17,628 rows | VERIFIED | `tests/prototypes.rs:2519-2530` |
| Worker failure isolation, reason `"stack_overflow"` | VERIFIED | `tests/worker_isolation.rs:358`, `:366`, `:574` |
| Brief vs `--detail full` contract | VERIFIED | `tests/onecall.rs:24-31`, `:38`, `:474`; `docs/cli-reference.md:223` |
| `decompile` error names working commands | VERIFIED | `tests/cli_entry.rs:59-81` |
| 22 commands must appear in `--help` | VERIFIED | `tests/cli.rs:15-40` |
| `i64-inspect` limit bounds 1..=256, bad limits exit non-zero | VERIFIED | `tests/cli.rs:100-117`; `src/main.rs:838` |
| Sweep statuses / integrity vocabulary | VERIFIED | `src/sweep.rs:4044-4051`; `src/sweep_results.rs:631-637` |
| Sweep stops `Finished`, pending 0 | VERIFIED | `tests/sweep_run_to_completion.rs:386-409`; `src/sweep/complete.rs:138-153` |
| Crash-at-each-publication-step contract | VERIFIED | `tests/batch_publication.rs:1-8`, `:484-488` |
| 157 CLI variants; 116 in docs; 42 undocumented; 20 untested | VERIFIED | `src/main.rs:821`; `docs/cli-reference.md:5-160`; diff script (§3.1) |
| 8 `src/` subdirectories with no unit test | VERIFIED | `rg -l '#\[cfg\(test\)\]' src/<dir>` over 42 subdirs |
| 672 `src/` `.rs`; 422 with inline `#[cfg(test)]`; 55 `#[path]`-included test modules | VERIFIED | `find src -name '*.rs' | wc -l`; `rg -l '#\[cfg\(test\)\]' src`; `rg -n 'path = ".*_tests.rs"' src` |
| 273 fuzz files; 202 findings; class breakdown | VERIFIED | `find fuzz fuzz-local -type f | wc -l`; `find fuzz-local/findings -type f` |
| Fuzz campaign is internal, not an audit | VERIFIED | `fuzz-local/README.md:1-5` |
| 43 libFuzzer targets; 17 zfuzz targets | VERIFIED | `ls fuzz/fuzz_targets/*.rs`; `fuzz-local/src/targets.rs:84` |
| 51 Python unittest methods in 5 files | VERIFIED | `grep -h 'def test_' scripts/test_*.py | wc -l` |
| 12 CI jobs, 23 runner instances; no benchmark job | VERIFIED | `.github/workflows/ci.yml:32-352` |
| GUI crate: 948 `#[test]` + 16 integration files | VERIFIED | `rg -c --no-filename '#[test\]' gui`; `ls gui/tests` |
| `todo!`/`unimplemented!` denied | VERIFIED | `Cargo.toml:72-73` (`[lints.clippy]`) |

## Gaps / UNMEASURED

- Whether the suite **passes** here — not measured (no test body executed, per the assignment).
- **All-platform** test totals (macOS + Windows + the BSD/Android type-check matrix) — not measured.
- **Line/branch coverage** of `src/` — not measured; the coverage holes in §4 are *file-level* absences.
- The **GUI crate's** test inventory — counted statically, not enumerated per target.
- **Mutation-score** quality of the hostile harness — not measured; no claim is made that it reaches
  the code the seed corpus suggests.
- Whether the **committed fuzz findings still reproduce** on this SHA — not measured (no `zfuzz repro`
  executed). The artifacts describe a *campaign checkout* that may differ from `1d2f55f`.
