# zword public claims audit

> Leg: claims-audit · Model: MiniMax-M3 · Date: 2026-12-20 · zword SHA: 1d2f55f
> Sources: `upstream/zword` at 1d2f55f — README.md, benchmarks/**, .github/workflows/ci.yml, scripts/**, src/**, tests/**
> Scope: audits zword's public performance, accuracy and maturity claims against evidence that exists **inside the repository**. It does not re-run cargo, the binaries, or any benchmark (another leg does), and it does not verify the DecBench leaderboard itself, only how zword used it.

## TL;DR

- [VERIFIED] The DecBench headline (38.0 / 58.8 / 40.7 Union) is reproduced in-repo with numerators and denominators; zword's own C output is scored locally, the five peer columns are DecBench's **published** per-function results (`benchmarks/results/decbench-0.2.3/README.md:87`).
- [VERIFIED] "42× faster than Ghidra" is arithmetic on two committed tables — zword's 0.2.2 run (13 Dec) vs Ghidra's 9 Dec run (`benchmarks/results/whole-binary-0.2.2/README.md:103`).
- [VERIFIED] The 1,203/1,600 replay count and the 64/18/22 readability split both appear in committed artifacts with raw counters (`benchmarks/results/whole-binary-0.2.2/README.md:81`, `benchmarks/scorecard/baseline-238ab611-m4.json`).
- [VERIFIED] Zero `todo!` and zero `unimplemented!` in `src/`; both lints are `deny` in `Cargo.toml:72-73` and the clippy CI job fails on them (`.github/workflows/ci.yml:112-148`).
- [VERIFIED] "No JVM, no Python" holds at build time and on the shipped runtime paths; the `python3`/`lldb-server`/`qemu` spawns sit inside `#[ignore]`d tests (`src/bin/zword-mcp.rs:25470-25473`).
- [INFERRED] Competitor numbers split cleanly: Ghidra, Kuna, Borer, radare2, rizin are **zword's own harness runs**; IDA Pro, Binary Ninja and angr are **DecBench published numbers**; DecBench's `scores.txt` also carries r2dec, Reko, Dewolf, Manifold and three AI-agent entries zword omits from its tables.
- [UNVERIFIED] The README per-binary whole-binary table (0.96 / 0.61 / 4.12 / 6.71 / 5.94 s) matches **no** committed artifact — not the 0.2.2 or 0.2.3 runs, not any scorecard baseline, not any fast-gate summary.
- [VERIFIED] The "recompiled and executed on every gate run" replay step is **opt-in** (`--replay`), and the scorecard disables the speed guard on that path (`FAST_SPEED=0`). `--replay` is a flag of the **scorecard harness** (`benchmarks/scorecard/run.py:535`), not of `zword` or `zword-mcp` — see `12-cli-and-mcp.md` §6.
- [VERIFIED] CI gates on format, lints, MSRV, the Rust test suite, musl static linking, hardening, the publication check and hostile inputs. **No benchmark, scorecard, speed or DecBench gate runs in CI.**
- [VERIFIED] Only 41,202 of 781,034 `src/` lines (5.3%) are generated; 6265 `unwrap()`, 738 `expect(`, 647 `panic!` remain.

## 1. Claim table

Tags: `[VERIFIED]` read from the artifact · `[DOCUMENTED]` README/docs only · `[INFERRED]` reasoned from evidence · `[UNVERIFIED]` could not check.

| # | Claim | Stated at | In-repo evidence | Tag | How to re-check | Caveat |
|---|---|---|---|---|---|---|
| 1 | DecBench Union 38.0 / 58.8 / 40.7 | README.md:52,57 | `benchmarks/results/decbench-0.2.3/README.md:3` (headline), `:13-15` (95/250, 20,148/34,260, 14,307/35,173), `scores.txt` (per-tool counters) | [VERIFIED] | `sed -n '3p;13,15p' benchmarks/results/decbench-0.2.3/README.md` | Scores zword's **C output alone**; no sidecars. With sidecars: 38.8 / 61.2 / 40.7 (`:60-66`). The README's headline omits the sidecar mode. |
| 2 | "Highest among six traditional decompilers" | README.md:57 | `benchmarks/results/decbench-0.2.3/README.md:19-56` (C-only tables) | [VERIFIED] for the comparison; [DOCUMENTED] for the ranking | read the three C-only tables | Ranking is **rule-pinned**: peers' numbers were produced with Sept/Oct 2026 rules (`decbench-0.2.2/README.md:74`). Under current rules zword alone scores 42.4 / 63.2 / 42.6 and no peer has current-rules numbers (`decbench-0.2.3/README.md:76-81`). Zword also trails on Type and on Byte for unoptimized. |
| 3 | "Local run, not an official leaderboard entry" | README.md:61 | `decbench-0.2.3/README.md:3` and `benchmarks/replay/decbench/README.md:5-6` ("Nothing here submits anything") | [VERIFIED] | `sed -n '3p' benchmarks/results/decbench-0.2.3/README.md` | The disclaimer is accurate and prominent. |
| 4 | 14 Dec 2026 correction (scores were up to 3.6 points high) | README.md:63 | `benchmarks/results/decbench-0.2.2/README.md:72-80` | [VERIFIED] | read `decbench-0.2.2/README.md:72-80` | The correction is documented in-repo with the exact rule changes and a 99.7% peer re-derivation check. Ranking unchanged. |
| 5 | 42× faster than Ghidra; Ghidra 39 min; 56 s for eight binaries | README.md:71 | `whole-binary-0.2.2/README.md:3` (55.65 s), `:103` (ratio row `42, 41, 44`) | [VERIFIED] | `sed -n '3p;103p' benchmarks/results/whole-binary-0.2.2/README.md` | Cross-day comparison: zword measured 13 Dec, Ghidra 9 Dec, on a busier host; Ghidra was never re-run. In the 15 Dec same-session run the ratio is **38×** (`whole-binary-0.2.3/README.md:124`). |
| 6 | Never above 69 MiB RSS; Ghidra peaked 5.0 GiB | README.md:71 | `whole-binary-0.2.2/README.md:28` (largest trial 68.7 MiB for 0.2.2), `kuna-compare-0.2.1/README.md` shell32 row (Ghidra 5,098.6 MiB) | [VERIFIED] | `sed -n '28p' benchmarks/results/whole-binary-0.2.2/README.md` | 69 MiB is the rounded-up figure for 68.7 MiB. The Ghidra 5.0 GiB is a single binary (shell32), not the corpus peak. |
| 7 | 41× less CPU | README.md:71,84 | `whole-binary-0.2.2/README.md:103` (CPU ratio 41) | [VERIFIED] | same as #5 | Same cross-day caveat as #5. |
| 8 | 1,203 of 1,600 decompiled functions "run correctly" | README.md:68,73 | `whole-binary-0.2.2/README.md:80-82` (1,557 compiled; 610+593 passed = 1,203), `whole-binary-0.2.3/README.md:99-101` (0.2.3 passes **1,233**) | [VERIFIED] | `sed -n '78,83p' benchmarks/results/whole-binary-0.2.2/README.md` | The README headline uses the 0.2.2 figure while the current release passes 1,233 (`whole-binary-0.2.3/README.md:11`). Denominator is 1,600 slots; only **1,296 had replayable inputs** (`whole-binary-0.2.2/README.md:74`). "Agree on every input" = calls, args, return, memory writes, outcome. |
| 9 | Ghidra 988 / Borer 922 / Kuna 779 of 1,600 | README.md:68,73 | `kuna-compare-0.2.1/README.md:171` | [VERIFIED] | `sed -n '171p' benchmarks/results/kuna-compare-0.2.1/README.md` | Kuna's 779 is the **generous** variant (`KUNA_LIBC_LAYOUTS=1`); strict is 772 (`:177-180`). zword quotes the number that favours Kuna. |
| 10 | ">300 decompiled functions recompiled and executed on every gate run" | README.md:39 | `benchmarks/scorecard/README.md:81-87` (step (d), `--replay`), `baseline-238ab611-m4.json` `gates.replay.passed_total = 338` | [VERIFIED] for the count; [INFERRED] for "every" | `python3 -c "import json;print(json.load(open('benchmarks/scorecard/baseline-238ab611-m4.json'))['gates']['replay']['passed_total'])"` | The executed-replay step is **opt-in**; the README's own command line omits `--replay`. "Every gate run" holds only when the flag is passed. |
| 11 | "311 of them pass" | README.md:110 | `baseline-09a95784-m4.json` `passed_total = 311` (67+74+86+84) | [VERIFIED] | same one-liner against `baseline-09a95784-m4.json` | This is the **older** `09a95784` baseline; the current baseline records 338. The README cites the older number. |
| 12 | Readability wins 64 to 18, 22 ties, over 105 functions | README.md:41,87,91-92 | `benchmarks/scorecard/baseline-238ab611-m4.json` → `readability.all` = {functions 105, compared 104, wins 64, ties 22, losses 18, unscored 1} | [VERIFIED] | `python3 -c "import json;print(json.load(open('benchmarks/scorecard/baseline-238ab611-m4.json'))['readability']['all'])"` | Built on a **frozen** Ghidra 12.2 reference generated once by `freeze_ghidra.py` and never re-run (`scorecard/README.md:22`). 1 python3.12 sample is unscored. |
| 13 | 35% fewer `goto`s, 83% fewer unknowns, no `DAT_` | README.md:41,93-99 | same baseline, `readability.all.metrics`: gotos 92 vs 142; unknowns 17 vs 102; anonymous_data_names 0 vs 248; max_nesting 169 vs 244; lines median 15.0 vs 21.5 | [VERIFIED] | print `readability.all.metrics` from the baseline | The README prints only the **favourable** metrics. The same file shows zword **behind** on statements (3,528 vs 2,697), casts (1,027 vs 934), untyped (1,013 vs 696) and raw_addresses (29 vs 12). |
| 14 | "Every answer is backed by the original bytes" | README.md:7,39 | `src/lookup.rs:51` `enum FunctionStatus {Complete, Partial, Unsupported, Failed, Pending}`; `src/decompile/hir.rs:117`; `src/onecall/dataflow.rs:95-98` (`const INFERRED` / `const OBSERVED`); `src/emulate.rs:96-99`; `src/bindiff/mod.rs:151,386` (`reply["inferred"]`); `src/classes/tools.rs:26` | [VERIFIED] | `grep -rn 'enum FunctionStatus' src/` and the `INFERRED`/`OBSERVED` constants | The status enum and the observed/inferred split are real code, not README prose. The `inferred` JSON key appears in bindiff, data_symbols, libsig, classes and selector_trace replies. |
| 15 | Whole-binary function discovery; "first question on a fresh binary in about a tenth of a second" | README.md:35,82 | `kuna-compare-0.2.1/README.md` "First answer" table: zword cold wall 46.7 ms (tar) … 246.5 ms (shell32) | [VERIFIED] for the measurement; [INFERRED] for the "tenth of a second" gloss | read the "First answer" table | Range is 47–247 ms, not 100 ms: 6 of 8 binaries land near 0.1 s, python3.12 (212.5 ms) and shell32 (246.5 ms) are 2–2.5× that. The measurement is one cold process printing one fixed function's C. |
| 16 | "Self-contained Rust. No JVM, no Python" | README.md:45 | No `[build-dependencies]` in Cargo.toml; `build.rs` (355 lines) invokes only `windres`/`rc.exe` for the Windows icon, and non-fatally (`build.rs:283`); `cc` in Cargo.lock comes only from `libmimalloc-sys`; 75 `std::process::Command` sites in `src/` are almost all `icacls`/`chmod` | [VERIFIED] for build and core runtime | `grep -rn 'process::Command' src --include='*.rs'`; `grep -n 'build-dependencies' Cargo.toml` | The only Python/JVM-adjacent spawns are in `mod tests` (`src/bin/zword-mcp.rs:16238`) under `#[ignore]` (`:25472`, `:25803`), needing qemu-aarch64 / lldb-server. `src/jvm_sweep.rs` parses JVM bytecode; it does not launch a JVM. |
| 17 | "Zword decompiles every function in a 12,000-function binary in under 7 seconds … 34,063 functions in 18 seconds, not one failed" | README.md:35 | README.md:104-108 rows sum to 34,063 functions and 18.34 s; `whole-binary-0.2.2/README.md:32` "Neither run reported any candidates as `failed`, `unsupported` or `pending`" | [VERIFIED] for counts and the zero-failure statement; [UNVERIFIED] for the exact per-binary seconds | `awk -F'|' 'NR>102 && NR<109' README.md` | Function counts match the scorecard's candidate counts exactly. The **times** match no committed artifact — see #18. |
| 18 | Whole-binary per-binary times (0.96 / 0.61 / 4.12 / 6.71 / 5.94 s) | README.md:104-108 | No match in `whole-binary-0.2.2` (0.46 / 1.09 / 6.24 / 11.91 / 9.61), `whole-binary-0.2.3` (0.51 / 1.20 / 7.22 / 13.73 / 10.47), any of the 5 scorecard baselines, or any of the 17 committed `fast-gate-summary*.json` | [UNVERIFIED] | `python3 -c "import json;print(json.load(open('benchmarks/scorecard/baseline-238ab611-m4.json'))['gates']['sweeps'])"` | Counts and magnitudes agree; the exact numbers are not reproducible from committed evidence. README.md:112 points to `benchmarks/scorecard`, whose committed baselines do not contain this run. |
| 19 | "radare2 and rizin between 34 seconds and 15 minutes of CPU time per binary; Zword 0.4 to 20 seconds" | README.md:77 | `benchmarks/results/mainstream-compare-3/summary.md` | [VERIFIED] that the run exists | `sed -n '1,12p' benchmarks/results/mainstream-compare-3/summary.md` | That run measured **zword 0.1.0** (commit fb0e8f47, 2026-11-26), not 0.2.2/0.2.3. The comparison predates the current release by ~3 months. |
| 20 | CI enforces "speed guard" | implied by Cargo.toml:140-143 and `benchmarks/results/speed-batch11-floor` | `.github/workflows/ci.yml` has 12 jobs; none runs a benchmark. The speed guard is `benchmarks/replay/fast-gate/speed_guard.py`, invoked by the scorecard's replay step with `FAST_SPEED=0` (`scorecard/README.md:82`), i.e. **off** | [VERIFIED] (the absence) | `grep -nE '^  [a-z-]+:$' .github/workflows/ci.yml`; `grep -rn 'FAST_SPEED' benchmarks/` | The guard exists and is documented (`fast-gate/README.md:31,87`), but it is not a CI gate and is disabled on the scorecard path. |

## 2. Reproducibility on this machine

Machine: 24 cores, 15 GB RAM, no Ghidra, no IDA, no radare2/rizin, no qemu-aarch64, no bubblewrap.

### 2.1 Is the harness in the repo?

**Partly.** The scripts are committed and readable: `benchmarks/replay/decbench/` (13 files), `benchmarks/replay/ghidra-compare/` (15 files), `benchmarks/replay/native-replay/` (26 files, including the freestanding C harness), `benchmarks/replay/fast-gate/`, `benchmarks/scorecard/` (run.py, metrics.py, freeze_ghidra.py, ZwScore.java, 5 committed baselines). The inputs and the peer software are not.

| Needed for | Present in repo | Missing |
|---|---|---|
| DecBench score | `benchmarks/replay/decbench/{rules,evaluate_tree,score,run_zword}.py`; `rules.py` pins decbench `14e14b8`, rust-joern `9fd97f5`, dataset `dde8aaec` | The DecBench and rust-joern checkouts at those revisions; the Hugging Face dataset repo (malware binaries — must stay off `/mnt/c`); network access |
| Ghidra comparison | `ghidra-compare/compare.py`, `ghidra_adapter.py`, `ghidra_scripts/ZwBench.java`; Ghidra 12.2 zip + JDK 25 SHA-256 in `kuna-compare-0.2.1/README.md` | Ghidra 12.2 + Temurin JDK 25; the eight gate binaries (4 proprietary: notepad.exe, ntdll.dll, shell32.dll, BootabilityBrain); bwrap, `taskset`, GNU time |
| Kuna / Borer comparison | `kuna_adapter.py`, `summarize_kuna.py`; release URLs + SHA-256 recorded | Kuna 1.1017 binary; Borer 0.3.0 binary; the gate corpus |
| Native replay (1,203/1,600) | `native-replay/` incl. `harness/harness.c`, `replay.py`, `translate.py`, shims | clang, ld.lld, gcc, GNU objdump, `qemu-aarch64`, a kernel counting user-mode instructions via `perf_event_open` (`native-replay/README.md:17`); the gate corpus and the Borer gate run `borer-compare-batch11` |
| Readability vs Ghidra | `scorecard/run.py`, `metrics.py`, `function-set.json` (SHA-256 pins), `agent-routes.json` | `.tmp/scorecard-inputs/` (five binaries) and `.tmp/scorecard-reference/ghidra-*.json` — **both outside the repo** (`scorecard/README.md:19-27`); the reference JSONs are pinned by digest but the files themselves are not committed |
| Speed guard | `fast-gate/speed_guard.py`, `fast-gate/*.py`, baseline JSONs under `speed-batch11-floor/` | `cargo build --profile dist` build; `perf_event_open`; `BORER_BIN`; the competitor cache |
| radare2 / rizin comparison | `mainstream-compare/` scripts + committed summaries | radare2 6.2.6 + r2ghidra, rizin 0.9.1 + rz-ghidra, RetDec, angr, GhidraMCP |

### 2.2 What could be reproduced here

1. **Build and the Rust test suite.** `cargo build --profile dist --locked --offline` then `cargo test --release --locked --no-fail-fast` (4,146 unit + 512 integration test *attributes*; on Linux cargo actually lists 4,038 + 539 — see `18-tests-as-specification.md`). Feasible; another leg owns it.
2. **The scorecard's readability and sweep gates**, *if* the five pinned inputs and the frozen Ghidra reference are obtained. The reference is the blocker: it is a frozen Ghidra 12.2 export that is deliberately not committed (`scorecard/README.md:22-24`). Without it the 64/18/22 split cannot be recomputed, only read.
3. **The corpus-policy and publication checks**: `python -m unittest scripts/test_publication_check.py scripts/test_release_hardening.py` — self-contained, no network.
4. **The DecBench harness's own unit tests**: `benchmarks/replay/decbench/test_rules.py`, `test_line_evidence.py`, and the 31 other `test_*.py` files — they test the harness, not the scores.

### 2.3 Out of reach, and why

| Claim | Out of reach because |
|---|---|
| DecBench 38.0 / 58.8 / 40.7 | Needs the DecBench + rust-joern checkouts at pinned revisions and the malware dataset (network + licence + isolation). Even with them, only zword is re-scored; the peer columns would still be DecBench's published numbers. |
| 42× vs Ghidra, 1,203/1,600 vs 988/922/779 | Needs Ghidra 12.2 + JDK 25, Kuna 1.1017, Borer 0.3.0, bwrap, perf_event_open, qemu-aarch64 and the eight gate binaries — four of which are proprietary and non-redistributable. |
| "34,063 functions in 18 s, not one failed" | The counts and the zero-failure statement are checkable from the committed coverage tables; the per-binary seconds (claim #18) are not reproducible from any committed run. |
| 64 to 18 readability | Blocked on the uncommitted frozen Ghidra reference. The baseline JSON gives the numbers but not the texts. |
| "First question in ~0.1 s" | Reproducible in kind (run `zword` cold against a fresh binary) but not against the pinned harness inputs, which are absent. |
| radare2 / rizin CPU figures | Needs those toolchains plus the corpus; the committed run is on zword 0.1.0 anyway. |

## 3. Risk register — the five claims most likely to be wrong or misleading

No claim was found to be false. These are the five where the in-repo evidence is weakest, most conditional, or most favourable to the claim.

**R1 — The README's whole-binary per-binary times (README.md:104-108).**
The single "whole-binary decompilation" table a reader sees first has no matching artifact: not the 0.2.2 run (0.46 / 1.09 / 6.24 / 11.91 / 9.61 s), not the 0.2.3 run, not any of the five scorecard baselines, not any of the 17 committed fast-gate summaries. The closest committed run (scorecard `09a95784-m3`) gives 1.12 / 0.90 / 4.17 / 6.73 / 5.96 — the same order of magnitude, different numbers. *Evidence that would settle it:* commit the `scorecard.json` of the run behind the table, or republish the table from `whole-binary-0.2.3/summary.json`.

**R2 — "On every gate run, more than 300 decompiled functions are recompiled and executed" (README.md:39).**
The executed-replay step is opt-in: `benchmarks/scorecard/README.md:81` — "This step is opt-in (`--replay`) because it is the slow step" — and the README's own invocation (README.md:112 → scorecard README) omits the flag. The count itself is real (338 in the current baseline, 311 in the older one). *Evidence that would settle it:* make `--replay` the default, or reword to "on every replay-enabled gate run" and state both 311 and 338.

**R3 — "42 times faster than Ghidra" (README.md:71).**
The two numbers come from different days on a host that was not idle: Ghidra on 9 Dec with load average 1.0–3.8, zword on 13 Dec, and Ghidra was never re-run (`whole-binary-0.2.2/README.md:96`, `kuna-compare-0.2.1/README.md:52-54`). The README discloses the day difference, but the same-session 15 Dec run gives 38× (`whole-binary-0.2.3/README.md:124`). The single-run 0.2.1 comparison gives 29.9× (`kuna-compare-0.2.1/README.md:173`). *Evidence that would settle it:* one session running zword and Ghidra back to back, which `benchmarks/replay/ghidra-compare/run_kuna_timing.sh` already supports.

**R4 — The readability table (README.md:87-99).**
The 64/18/22 split is [VERIFIED] in `baseline-238ab611-m4.json`, and the win rule is symmetric (`scorecard/README.md:56-58`: each metric is a point to the smaller value). But the published table shows only the seven metrics zword wins and omits the four it loses in the same file (statements 3,528 vs 2,697; casts 1,027 vs 934; untyped 1,013 vs 696; raw_addresses 29 vs 12). Separately, `benchmarks/evidence-status.md` still reports the same comparison as "Zword 53, Ghidra 33, 18 ties over 105 functions" — a third set of numbers for one comparison in one repo. *Evidence that would settle it:* publish the full metric table and refresh `evidence-status.md` to the version-4 baseline.

**R5 — "1,203 of 1,600 decompiled functions run correctly … against Ghidra's 988, Borer's 922 and Kuna's 779" (README.md:73).**
Three qualifications the README does not carry: the current release passes **1,233** (README headline uses the superseded 0.2.2 figure); only **1,296 of the 1,600 slots had replayable inputs**, so the denominator counts slots with nothing to run; and Kuna's 779 is the **generous** replay variant (strict: 772) — the README publishes the number that favours the competitor, which is to its credit, but the strict figure should be shown too. *Evidence that would settle it:* quote the current build (1,233), the replayable denominator (1,296), and both Kuna variants in one table.

Secondary, worth noting: the DecBench ranking (claim #2) is real but rule-pinned to Sept/Oct 2026 metrics, and zword's own score under current rules is higher (42.4 / 63.2 / 42.6) than any published peer number — a comparison zword explicitly declines to make (`decbench-0.2.3/README.md:76`).

## 4. Test and CI inventory

### 4.1 Tests

| Kind | Count | Where |
|---|---|---|
| Rust unit tests (in `src/`) | 4,146 `#[test]`/`#[tokio::test]` | `src/**/*.rs` |
| Rust integration tests | 512 test functions in 86 files | `tests/` (`tests/prototypes.rs` 29, `tests/macho_fixups.rs` 28, `tests/dyld_cache_support.rs` 23, `tests/relocatable_objects.rs` 21 …) |
| Fixture files | 224 | `tests/fixtures/` (apple_platform, arm32_gcc, arm32_modes, arm32_semantics, classes, elf_exceptions, elf_plt, float_calls, function_definitions, fuzz, m68k, macho_catch, macho_fixups, noreturn, pe_clang_switch, relocatable, types, universal) |
| Recorded/golden outputs | 20 `*.objdump.txt` expected-disassembly files + `*.readelf.txt` + 59 text/json fixtures | `tests/fixtures/arm32_gcc/`, `tests/fixtures/arm32_modes/` |
| Generated corpus | built at test time, not stored | `tests/common/corpus.rs` ("Valid seed inputs for every format … so the corpus does not depend on external files") |
| Python harness tests | 31 `test_*.py` | `scripts/` (5) + `benchmarks/replay/**` (26) |
| Fuzz corpora | 273 committed files incl. crash/timeout/oom artifacts | `fuzz/`, `fuzz-local/findings/` |
| Recorded gate outputs (the "golden" files for the benchmark side) | 5 scorecard baselines + per-run `summary.json`/`trials.tsv`/`replay.tsv` | `benchmarks/scorecard/baseline-*.json`, `benchmarks/results/*/` |

There is **no** `golden/`, `snapshot/` or `expected/` tree; the project's idiom is committed baselines plus recorded tool output.

### 4.2 What CI actually gates

12 jobs in `.github/workflows/ci.yml`:

| Job | Line | Gates on |
|---|---|---|
| supply chain | 32 | `supply-chain.yml` (permissions, pinned actions) |
| toolchain pin | 38 | `rust-toolchain.toml`, ci.yml and release.yml name one compiler |
| publication check | 56 | `scripts/publication_check.py` — personal paths, host names, e-mail, proprietary code listings not in `scripts/publication-allow.txt` |
| rustfmt | 76 | `cargo fmt --all --check` |
| desktop preview | 89 | gui crate: fmt, clippy, tests |
| clippy | 112 | denied lints are errors (`unsafe_code`, `todo`, `unimplemented`, `dbg!`, …); other clippy findings are **counted in the job summary, not failed on**; runs on Linux, Windows, macOS, plus a `bench-switches` feature build |
| MSRV | 149 | builds with `rust-version = "1.98"` |
| check (other Unix) | 169 | `cargo check --all-targets` for android/freebsd/netbsd with `RUSTFLAGS=-D warnings` |
| test (generic Unix) | 196 | `--cfg zword_generic_unix` portable paths; full test run |
| test (musl) | 225 | static musl builds; asserts no program interpreter and no `(NEEDED)` shared library; `release_hardening.py` |
| test | 287 | Linux/Windows/macOS: build + `cargo test --release --locked --no-fail-fast`; `--version` must contain the commit; `release_hardening.py` on the built executables |
| hostile inputs | 352 | `tests/hostile_inputs.rs` + `tests/store_corruption.rs` at 4× scale with a per-run seed; failing inputs uploaded |

**Not gated by CI:** any benchmark, the scorecard, the speed guard, the readability comparison, the native replay, or the DecBench scoring. Those live in `benchmarks/` and are run manually; `benchmarks/results/` is excluded from the published crate (`Cargo.toml:15`). The scorecard's own pass/fail policy is in `benchmarks/scorecard/README.md:108-113`: FAIL on a task oracle, a sweep regression, a pin-test or replay failure; REGRESSION if readability wins fall by more than 2 functions, a lower-is-better metric total rises more than 2%, a canonical route's reply bytes rise more than 5%, or the agent error count rises.

### 4.3 Source-tree maturity markers (in `src/`)

Commands and counts, from `/home/proart/projects/zword/upstream/zword`:

```sh
grep -rn 'todo!'          src --include='*.rs' | wc -l   # 0
grep -rn 'unimplemented!' src --include='*.rs' | wc -l   # 0
grep -rn 'panic!'         src --include='*.rs' | wc -l   # 647
grep -rn 'unwrap()'       src --include='*.rs' | wc -l   # 6265
grep -rn 'expect('        src --include='*.rs' | wc -l   # 738
```

These are raw textual counts and include occurrences inside `#[cfg(test)]` modules, doc comments and string literals. `Cargo.toml:72-73` sets `todo = "deny"` and `unimplemented = "deny"`, so the two zero counts are lint-enforced rather than accidental, and the clippy CI job fails on any future occurrence. 6265 `unwrap()` calls remain in a tree that denies `unsafe_code` outside five named FFI modules (`Cargo.toml:58-72`).

### 4.4 How much of the 781k LOC is generated

```sh
find src -name '*.rs' | wc -l                                  # 672 files
find src -name '*.rs' -print0 | xargs -0 cat | wc -l           # 781,034 lines
find src/decompile/protos -name '*.rs' -print0 | xargs -0 cat | wc -l   # 41,202 lines (4 files)
wc -l build.rs                                                  # 355
wc -l src/bin/zword-protogen.rs                                 # 3,921
```

Generated or tool-derived content is **41,202 / 781,034 = 5.3%** of `src/` (the `win32.rs`/`libc.rs` protos, produced by `src/bin/zword-protogen.rs`, which is itself 3,921 lines and is committed). `build.rs` is 355 lines of `println!("cargo:…")` directives with no crate dependencies. Hand-written scale: `src/bin/zword-mcp.rs` 27,200 lines, `src/sweep.rs` 19,222, `src/image.rs` 12,726, `src/onecall.rs` 11,643, `src/analysis.rs` 10,847, `src/decompile/emit_text.rs` 10,666, `src/decompile/profile.rs` 10,029 — the tree is large but not mostly generated.

## 5. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| DecBench Union 38.0 / 58.8 / 40.7 for zword 0.2.3 | [VERIFIED] | `benchmarks/results/decbench-0.2.3/README.md:3,13-15`; `scores.txt` |
| Peer columns are DecBench's published results, not zword runs | [VERIFIED] | `benchmarks/results/decbench-0.2.3/README.md:87`; `benchmarks/replay/decbench/README.md:1-6` |
| "Local run, not an official leaderboard entry" | [VERIFIED] | `benchmarks/results/decbench-0.2.3/README.md:3`; `benchmarks/replay/decbench/README.md:6` |
| 14 Dec 2026 correction and the rule changes behind it | [VERIFIED] | `benchmarks/results/decbench-0.2.2/README.md:72-80` |
| Zword's score under current DecBench rules: 42.4 / 63.2 / 42.6 | [VERIFIED] | `benchmarks/results/decbench-0.2.3/README.md:76-81` |
| DecBench peer set is larger than the six zword compares | [VERIFIED] | `benchmarks/results/decbench-0.2.3/scores.txt` (kuna, glaurung, angr, ida, fission, binja, ghidra, r2dec, reko, dewolf, manifold) |
| zword 0.2.2: 55.65 s over eight binaries; ratio to Ghidra 42 / 41 / 44 | [VERIFIED] | `benchmarks/results/whole-binary-0.2.2/README.md:3,103` |
| zword 0.2.3: 61.65 s; ratio to Ghidra 38 / 39 / 44 | [VERIFIED] | `benchmarks/results/whole-binary-0.2.3/README.md:3,124` |
| Peak RSS: 68.7 MiB max trial (0.2.2), 65.7 MiB (0.2.3); Ghidra 5,098.6 MiB on shell32 | [VERIFIED] | `whole-binary-0.2.2/README.md:28`; `whole-binary-0.2.3/README.md:30`; `kuna-compare-0.2.1/README.md` (shell32 RSS row) |
| Native replay 1,203/1,600 (0.2.1 and 0.2.2), 1,233/1,600 (0.2.3); Ghidra 988, Borer 922, Kuna 779 | [VERIFIED] | `whole-binary-0.2.2/README.md:78-82`; `whole-binary-0.2.3/README.md:99-101`; `kuna-compare-0.2.1/README.md:171` |
| Kuna strict replay = 772; 779 is the generous variant | [VERIFIED] | `kuna-compare-0.2.1/README.md:177-180` |
| Only 1,296 of 1,600 replay slots had replayable inputs | [VERIFIED] | `whole-binary-0.2.2/README.md:74`; `whole-binary-0.2.3/README.md:91` |
| Readability 64 wins / 18 losses / 22 ties over 105 functions (104 compared) | [VERIFIED] | `benchmarks/scorecard/baseline-238ab611-m4.json` → `readability.all` |
| README readability metric rows match the baseline exactly | [VERIFIED] | same file → `readability.all.metrics` |
| Zword is behind on statements, casts, untyped, raw_addresses in the same baseline | [VERIFIED] | same file → `readability.all.metrics` |
| Ghidra reference is frozen, pinned by SHA-256, never re-run | [VERIFIED] | `benchmarks/scorecard/README.md:22`; `benchmarks/scorecard/function-set.json` |
| Scorecard replay counts 338 (current) and 311 (older baseline) | [VERIFIED] | `baseline-238ab611-m4.json` / `baseline-09a95784-m4.json` → `gates.replay.passed_total` |
| Executed replay is opt-in via `--replay`; speed guard off on that path | [VERIFIED] | `benchmarks/scorecard/README.md:81-83`; `benchmarks/scorecard/run.py:266` |
| `FunctionStatus` carries Complete/Partial/Unsupported/Failed/Pending | [VERIFIED] | `src/lookup.rs:51-57` |
| Answers separate observed from inferred | [VERIFIED] | `src/onecall/dataflow.rs:95-98`; `src/emulate.rs:96-99`; `src/classes/tools.rs:26`; `src/bindiff/mod.rs:151,386` |
| First-answer cold wall 46.7–246.5 ms across eight binaries | [VERIFIED] | `benchmarks/results/kuna-compare-0.2.1/README.md` ("First answer" table) |
| Ghidra/Kuna/Borer speed and replay numbers are zword's own runs | [VERIFIED] | `kuna-compare-0.2.1/README.md:7,21-35`; `whole-binary-0.2.2/README.md:56-70` |
| radare2/rizin/RetDec/angr/GhidraMCP comparison measured zword **0.1.0** | [VERIFIED] | `benchmarks/results/mainstream-compare-3/summary.md:1-16` |
| 0 `todo!`, 0 `unimplemented!`, 647 `panic!`, 6265 `unwrap()`, 738 `expect(` | [VERIFIED] | grep over `src/` (commands in §4.3) |
| `todo`/`unimplemented` clippy lints are `deny`, enforced by CI | [VERIFIED] | `Cargo.toml:72-73`; `.github/workflows/ci.yml:112-148` |
| 4,146 unit + 512 integration test *attributes* (cargo lists 4,038 + 539 on Linux and builds 85 executables — see `18-tests-as-specification.md`), 224 fixture files, 20 recorded objdump goldens | [VERIFIED] | grep over `src/`, `tests/`; `git ls-files tests/fixtures` |
| CI runs 12 jobs; none runs a benchmark | [VERIFIED] | `.github/workflows/ci.yml:31-385` |
| `src/` is 781,034 lines; generated protos are 41,202 (5.3%) | [VERIFIED] | find/wc over `src/` |
| No JVM/Python at build time; only `windres`/`rc.exe`, non-fatally | [VERIFIED] | `build.rs:249-284`; no `[build-dependencies]` in Cargo.toml |
| `cc` in Cargo.lock comes only from the optional `mimalloc` feature | [VERIFIED] | `Cargo.lock:254` (package `cc`), dependency edge from `libmimalloc-sys` |
| All `python3`/`lldb-server`/`qemu` spawns are in `#[ignore]`d tests | [VERIFIED] | `src/bin/zword-mcp.rs:16238,25471-25472,25760,25803` |
| Public tree holds aggregate results only; 1,050 files moved private, 406 redacted | [VERIFIED] | `benchmarks/results/RIGHTS-AUDIT.md:1-40` |
| Repo-wide public comparison status: speed and coverage "unranked" | [DOCUMENTED] | `benchmarks/evidence-status.md` |
| README whole-binary per-binary times | [UNVERIFIED] | no matching artifact in `whole-binary-0.2.2/`, `whole-binary-0.2.3/`, 5 scorecard baselines, 17 fast-gate summaries |
| `benchmarks/evidence-status.md` reports 53/33/18 for the same readability comparison | [VERIFIED] (inconsistent with the committed baselines) | `benchmarks/evidence-status.md` vs `baseline-238ab611-m4.json` |

## 6. Gaps / UNMEASURED

- **The DecBench score itself.** The repo's harness, rules pin and score output are verifiable; that zword's C actually produces those match counts is not re-checkable without the DecBench/rust-joern checkouts and the malware dataset. Nothing here contradicts the numbers.
- **Peer columns of the DecBench tables.** IDA Pro, Binary Ninja, angr, Kuna and Ghidra's DecBench results are third-party published values that this audit did not and could not re-derive.
- **DecBench leaderboard position.** The README's "up to 62.4% sample set / 72.1% optimized" for AI-agent entries comes from decbench.com and is explicitly left out of `scores.txt`. [UNVERIFIED] from inside the repo.
- **The 5 binary inputs behind the DecBench run** (223/256/257 binaries, 34,505 + 35,399 functions) are not committed, and the dataset contains malware. Only aggregate counters exist.
- **The eight gate binaries** behind every speed and replay number are not committed; four are proprietary and non-redistributable by the project's own rights audit (`RIGHTS-AUDIT.md:44-48`).
- **The frozen Ghidra 12.2 readability reference** is pinned by digest but not committed, so the 64/18/22 split cannot be recomputed from the public tree — only read.
- **Host-load sensitivity.** The Windows host was at a median 23% CPU during the Ghidra/Kuna runs (`kuna-compare-0.2.1/README.md:55`), and the same 0.2.2 binary measured 55.65 s, 62.80 s and 78.2 s on three different days. No run isolates load from build.
- **Whether the claim "not one failed" covers the 0.2.3 release.** The zero-failure statement is in the 0.2.2 run; the 0.2.3 run also reports no `failed`/`unsupported`/`pending` candidates (`whole-binary-0.2.3/README.md:48`), but partial counts differ (7,556 → 7,310) with no per-cause breakdown in the public tree.
- **No `src/`-level count of `unsafe` blocks**, `Mutex` usage, or panics per module; `unsafe_code = "deny"` plus 10 documented opt-outs is the available proxy (`Cargo.toml:58-72`).
- **Fuzz history.** `fuzz-local/findings/` holds committed crash/timeout/oom artifacts, but no fuzzing schedule, corpus size or bug-fix mapping was checked.
- **Windows/macOS behaviour.** All measured numbers come from WSL2/Linux; the Windows-native paths (the `icacls` call sites) are unmeasured here.
