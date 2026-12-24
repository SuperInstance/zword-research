# What zword is doing not-quite-best

> Target confirmed by Casey Digennaro, 2026-12-20: **zword**, the Rust reverse-engineering tool.
> Artifact: `upstream/zword` @ `1d2f55f` — which is **tag v0.2.3 plus one README-only commit**
> (`git describe` = `v0.2.3-1-g1d2f55f`; the released archives do not contain it).
> Scope: a low-level critique of the artifact, plus build, test, experiment and research lists.
> This is about the code and its evidence, not about its author. Every item is an observation with a
> citation and a falsifier.
> Tags: **[VERIFIED]** measured this session · **[VERIFIED by leg]** cited in a workspace doc ·
> **[INFERRED]** reasoned · **[UNMEASURED]** not measured.

---

## 1. How to read this

"Not-quite-best" does not mean bad. zword is a serious piece of work: 672 files / 781,034 lines in `src/`,
4,577 tests listed on Linux, `unsafe_code = "deny"` with a named allow-list, no outbound network code at all,
and a build that produces a working binary in 6:23. The findings below are the places where a **small** change
would buy a lot — ranked by impact × confidence. Two of them (F3, F4) are structural ceilings that will become
breaking changes if they are not addressed deliberately.

---

## 2. Ten findings

### F1 — The headline numbers are hand-maintained prose, not generated from artifacts [VERIFIED]

The last commit on `main` (`1d2f55f`, 2026-12-16) is a one-line README edit: `README.md:81` changes
"Zword decompiles all of them in **21 seconds**" to "**19 seconds**" for shell32.dll. The v0.2.3 release archive
(`41a9c7f`, twelve minutes earlier) still says 21. That is a prose number corrected by hand to match a run.

It is not an isolated slip — it is the pattern:

- The per-binary timing table (0.96 / 0.61 / 4.12 / 6.71 / 5.94 s) matches **no** committed artifact
  (`docs/zword/14-claims-audit.md`).
- Three readability tallies exist: 64/18/22 in the scorecard baseline, 53/33/18 in
  `benchmarks/evidence-status.md` (same doc).
- **CI runs no benchmark** (`docs/zword/14-claims-audit.md`, `15-supply-chain-and-security.md`).
- The eight gate binaries and the frozen Ghidra reference are not committed, so the headline cannot be
  recomputed by anyone outside the project (same).
- The radare2/rizin comparison measured zword **0.1.0**, three months stale (same).
- zword is absent from the DecBench official leaderboard; the request to be listed
  (Noelo-Lab/decbench#130, 2026-12-12) has **0 comments** (`docs/zword/17-external-coverage.md`).
- The only three write-ups that exist restate the README's numbers; none re-runs the benchmark (same).

*Falsifier:* a committed artifact that reproduces the table. *Fix:* generate the README's tables from committed
artifacts in CI, so the prose cannot drift from the evidence.

### F2 — Receipts exist, but nothing chains them [VERIFIED]

A capsule receipt claims that *this installation* produced a result — `produced_here`
(`src/capsule.rs:1169-1172`) registers the capsule's seal in the per-user state registry and sets
`Receipt.provenance`, which is computed at reply time, not stored in the capsule (`src/capsule.rs:115-136`).
The capsule seals and hashes what it holds. But a grep for `hash_chain|prev_hash|chain_hash|merkle` over
`src/` returns **0 matches**: nothing links one receipt to the next. The installation key is a plain 32-byte
file; if it is lost, zword creates a new one, the registry HMACs stop matching, and every store reads
`cached, unauthenticated: integrity-checked only` (`src/store/trust.rs:114-118`, `:662-713`). The downgrade
reaches the operator as a stderr warning and a `store_provenance` reply field, never as a hard failure
(`src/bin/zword-mcp.rs:15981-15986`) — [VERIFIED 2026-12-21].

The fleet's own law is the right test: **"a receipt without a chain is a rumor"**
(`quilt-stone/STONE-SPEC.md:28`). By it, zword's receipts are rumors. *Fix:* the join in
`docs/strategy/20-zword-as-prize-quilt-as-substrate.md` §5.

### F3 — The semantic profile is six bits from its ceiling [VERIFIED]

`pub struct PassSet(pub u128)` (`src/decompile/profile.rs:34`) carries **99** `Self(1 << N)` declarations, the
highest at **bit 121**; 98 of them are ever set, and 29 positions of the word are undefined. The file's own
comment says the bits "widen as layers
need bits" (`profile.rs:31-32`). There is no guard against running out. When the word runs out, the migration
touches every profile id and every
stored record, with no deprecation path. *Fix:* decide now — widen to a bitset, or allocate a second word.
**Read 2026-12-23:** the *profile-id* space, `ProfileId = u128`, already spends its top bit
(`SPILL_WIDTHS_PROFILE_OFFSET = 1 << 127`, `profile.rs:1610`) — that is the tighter ceiling
(`docs/zword/19-ir-contract.md` §5).

### F4 — The IR schema is versioned globally, 47 times [VERIFIED]

`src/ir.rs` declares **47** `*_IR_SCHEMA_VERSION` constants (7 upward) over **45 distinct values**; the newest
is 61, and 50-59 are unclaimed. A consumer must understand a ladder of
45 global versions rather than a set of independent capabilities. Note the tension with F3: the *per-feature*
mechanism (pass bits) is the one running out, while the *global* mechanism (schema version) has already been
spent 47 times. The published count of 46 was wrong — see `docs/zword/19-ir-contract.md` §4.

### F5 — Complexity is concentrated; the largest hand-written file is the entire MCP server [VERIFIED]

| File | Lines | Note |
|---|---|---|
| `src/decompile/protos/win32.rs` | 36,194 | generated |
| `src/bin/zword-mcp.rs` | **27,200** | hand-written; the whole MCP surface |
| `src/sweep.rs` | 19,222 | |
| `src/image.rs` | 12,726 | |
| `src/onecall.rs` | 11,643 | |
| `src/analysis.rs` | 10,847 | |
| `src/decompile/emit_text.rs` | 10,666 | |
| `src/decompile/profile.rs` | 10,029 | |
| `src/decomp_store.rs` / `src/store.rs` / `src/ir.rs` | 9,967 / 9,501 / 9,124 | |

207 files are ≥1,000 lines and 84 are ≥2,000, out of 672 files / 781,034 lines
(`git ls-files 'src/*.rs' 'src/**/*.rs' | xargs wc -l`).

### F6 — 42 of 157 commands are undocumented, and 20 of those appear in no test either [VERIFIED by leg]

`docs/cli-reference.md` documents 115 of 157 commands; 20 of the 42 undocumented ones are mentioned nowhere in
`tests/` (`docs/zword/12-cli-and-mcp.md`, `18-tests-as-specification.md`). That is behaviour no reader can
recover from either the docs or the suite.

### F7 — Panics on a hostile-input parser, and the two entry points differ in blast radius [VERIFIED by leg]

6,265 `unwrap()` and 647 `panic!` in `src/`, on a tool whose entire job is parsing untrusted binaries.
`unsafe_code = "deny"` is enforced crate-wide (`Cargo.toml:59`) — good — but panics are not. The MCP server
runs parsing in isolated worker processes; **the CLI does not** (`docs/zword/15-supply-chain-and-security.md`).
The safest path and the fastest path therefore have different failure modes.

### F8 — The fuzz evidence is explicitly not an audit [VERIFIED by leg]

273 committed fuzz files, 202 of them findings in `fuzz-local/findings/` — and `fuzz-local/README.md:1-5` says
they are "Internal testing, not an independent audit" and "not a list of defects known to affect today's tree"
(`docs/zword/18-tests-as-specification.md`). Read them as history, not as current bugs.

### F9 — Two state locations, no global flags, and a default that disagrees with the docs [VERIFIED by leg]

`--store` is per-command and defaults to `.zword` **relative to the current directory**; 11 commands write to
`.zword/objects` outside the store; the MCP server writes an installation key and a session registry outside
`--store`; and `--tools` defaults to `all` (171 tools) while `setup` writes `compact` (22)
(`docs/zword/12-cli-and-mcp.md`, `16-build-and-run.md`).

### F10 — Coverage holes that matter for a Rust tool [VERIFIED]

- **No Rust v0 demangling**: `src/symbols.rs:1613` — "Rust v0 (`_R`) names are not decoded." For a tool
  written in Rust, that is the most conspicuous gap in the tree.
- **R5900** decodes with every effect opaque (`src/r5900.rs:14`); **RV32** decodes but is not lifted.
- **Xtensa** is ELF-only; FP, MAC16 and special registers are opaque; zero-overhead loops force `partial`
  (`docs/zword/13-formats-and-isas.md`).
- Eight `src/` subdirectories have **no unit test at all**: `pe_header/`, `pe_resources/`, `iso9660/`,
  `dyld_inplace/`, `ir/`, `r5900/`, `sweep_results/`, `xbe/` (`docs/zword/18-tests-as-specification.md`).

---

## 3. Build list

| # | Item | Effort | What it proves / fixes | Where it lands |
|---|---|---|---|---|
| B1 | Write sweep slices and capsule receipts as chained rows and verify them with an independent verifier | small | F2 — the thesis in `docs/strategy/20` | new module + three MCP tools |
| B2 | Generate the README's benchmark tables from committed artifacts | small–medium | F1 — the prose stops drifting | `scripts/` + CI |
| B3 | A CI benchmark gate on a small **redistributable** corpus | medium | F1's root cause | `.github/workflows/` |
| B4 | Rust v0 demangling | small | F10 — self-contained and easy to test | `src/symbols.rs` |
| B5 | Decide the PassSet widening now (bitset or second word) | small now, breaking later | F3 | `src/decompile/profile.rs` |
| B6 | A "blind-spot receipt": record what a run could not see | small–medium | G6 in `docs/strategy/20` | sweep + one-call replies |
| B7 | Give the CLI the same worker isolation the MCP server has | medium | F7's asymmetry | `src/isolation/` |
| B8 | One global `--store` and one state location | small–medium | F9 | `src/main.rs`, `src/store/trust.rs` |
| B9 | Document the 42 undocumented commands | small | F6 | `docs/cli-reference.md` |
| B10 | Xtensa without an ELF (raw firmware) | large | unlocks embedded targets like NoModem | `src/xtensa/`, `firmware` |
| B11 | RV32 lift and R5900 effects | medium | F10 | `src/rv32*`, `src/r5900.rs` |

---

## 4. Test ideas

1. **Docs coverage test** — every `enum Command` variant must appear in `docs/cli-reference.md`. Would have
   caught the 42.
2. **Test coverage test** — every command variant must be exercised by at least one test. Would have caught the 20.
3. **Unit tests for the eight untested `src/` subdirectories** (F10).
4. **A no-panic property test** over hostile inputs. The store-corruption contract exists
   (`tests/store_corruption.rs:10-14`); a general no-panic property may not.
5. **A `partial`-reasons test** — every `partial` function must carry a machine-readable reason.
6. **A reproducibility test** — re-run a committed sweep and compare digests.
7. **Raise the iteration budget** on the 23 parser families in `tests/common/checks.rs` and record the tail.
8. **A default-agreement test** — the MCP `--tools` default must match what `setup` writes (F9).

## 5. Experiment ideas

1. **Cost of a receipt row** per sweep slice, measured against a 2.36 s / 116.5 MiB sweep — the number the
   substrate thesis needs.
2. **Canonical-JSON round trip** of one `decompile` and one `read_sweep_page` reply.
3. **Reproduce the README timing table** on a committed corpus — or prove it cannot be reproduced.
4. **Same-session zword vs Ghidra** — needs Ghidra and a JDK, neither present here.
5. **Budget sweep** — run the same sweep at `--budget-ms` 2,000 and 600,000 and record what `preparing` hid.
6. **Partial census** — on a large real binary, what fraction of functions return `partial` and why
   (194 of 2,953 on `/bin/bash`).
7. **PassSet burn rate** — bits consumed per release, to date the ceiling in F3.
8. **Truncated-store battery** — run the corruption contract against deliberately damaged stores.

## 6. Research ideas

1. Read `src/ir.rs` end to end and write the IR contract (Phase 1 of `docs/strategy/23-reversing-plan.md`).
2. Read the capsule module — ~4,923 lines, undocumented (`src/capsule.rs` + `src/capsule/`).
3. Map the 23 parser families in `tests/common/checks.rs` onto `src/` modules to produce a coverage map.
4. Read the 202 fuzz findings, remembering they describe a patched campaign checkout, not this tree (F8).
5. Compare zword's paging semantics (`next_call` cursors) with MCP practice.

---

## 7. What I would not change

The parts that make zword trustworthy, and should be left alone:

- One JSON document per call, with exit codes 0 / 1 / 2.
- The seven one-call tools shared by CLI and MCP (`src/onecall.rs:6861`).
- `unsafe_code = "deny"` with a named allow-list (`Cargo.toml:59`).
- The 23-parser-family harness whose registration check **fails the build** if a family is undriven
  (`tests/hostile_inputs.rs:48`).
- The store-corruption contract: fail with an explicit integrity state, or return exactly what the intact
  store returned — never different bytes, never a panic.
- The prototype database pinned by digest.

---

## 8. Practical context

Reported as observation, with no inference about anyone:

- The repository has been idle since 2026-12-16T00:51:10Z; 6 of the 13 open issues have no reply, including
  both 2026-12-20 feature requests (`docs/zword/17-external-coverage.md`).
- Discussions are disabled, the wiki is empty, there is no CONTRIBUTING or code of conduct, and GitHub Issues
  is the only public channel (same).

*Consequence for the build list:* B1, B3 and B5 need upstream acceptance. Plan them as fork-or-patch, not as
"open a PR and wait".

---

## 9. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Clone is v0.2.3 + 1 README-only commit | [VERIFIED] | `git describe` → `v0.2.3-1-g1d2f55f`; `git diff --stat v0.2.3..HEAD` → `README.md`, 1 insertion, 1 deletion |
| The post-tag commit edits a README timing number | [VERIFIED] | `git show 1d2f55f` — `README.md:81`, 21 s → 19 s |
| 0 hash-chain constructs in `src/` | [VERIFIED] | grep `hash_chain\|prev_hash\|chain_hash\|merkle` |
| `PassSet(pub u128)`; 99 bit declarations, 98 ever set, highest bit 121 | [VERIFIED] | `src/decompile/profile.rs:31-34`; grep `Self\(1 << (\d+)\)` — read 2026-12-23, `docs/zword/19-ir-contract.md` §5 |
| 47 IR schema version declarations over 45 distinct values, newest 61 | [VERIFIED] | grep `const [A-Z0-9_]+_IR_SCHEMA_VERSION` in `src/ir.rs` — read 2026-12-23, `docs/zword/19-ir-contract.md` §4 |
| File sizes; 672 files / 781,034 lines; 207 ≥1,000; 84 ≥2,000 | [VERIFIED] | `git ls-files 'src/*.rs' 'src/**/*.rs' \| xargs wc -l` |
| Rust v0 names not decoded | [VERIFIED] | `src/symbols.rs:1613` |
| R5900 effects opaque | [VERIFIED] | `src/r5900.rs:14` |
| 42 undocumented commands; 20 untested | [VERIFIED by leg] | `docs/zword/12-cli-and-mcp.md`, `18-tests-as-specification.md` |
| 6,265 `unwrap()`, 647 `panic!`; CLI without isolation | [VERIFIED by leg] | `docs/zword/15-supply-chain-and-security.md` |
| Fuzz corpus 273 files; not an audit | [VERIFIED by leg] | `docs/zword/18-tests-as-specification.md`; `fuzz-local/README.md:1-5` |
| Benchmark caveats; corpus not committed; 0.1.0 comparison | [VERIFIED by leg] | `docs/zword/14-claims-audit.md` |
| Absent from DecBench leaderboard; 3 write-ups restate the README | [VERIFIED by leg] | `docs/zword/17-external-coverage.md` |
| Repo idle since 2026-12-16; 6 of 13 issues unanswered | [VERIFIED by leg] | `docs/zword/17-external-coverage.md` |

## 10. UNMEASURED

- Whether the suite **passes** — 4,577 tests are listed on Linux; no test body was executed.
- Whether any published benchmark number can be reproduced here (needs the uncommitted corpus and a replay
  toolchain).
- How many PassSet bits a new layer actually consumes — the burn rate is inferred from 98 definitions, not
  measured per release.
- Whether the 46 schema versions are all still reachable from a stored record.
- What the 202 fuzz findings actually were, beyond the README's own caveat.
