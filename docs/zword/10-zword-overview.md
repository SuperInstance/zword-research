# zword: overview

> Lead: MiniMax-M4 · Date: 2026-12-20 · zword SHA: 1d2f55fbc66bf86f6896452122d0f94e26955190
> Sources: `upstream/zword` at 1d2f55f (README.md, Cargo.toml, CHANGELOG.md, docs/architecture.md, git history),
> plus the leg docs in this directory. Every number below is tagged; see the leg doc named in each section for the
> full evidence.
> Scope: the front door. What zword is, its shape, what it is good at, what to be careful about, and where the
> rest of this workspace's zword docs live. It does not re-derive anything the leg docs already prove.

## TL;DR

- [VERIFIED] zword is a **Rust reverse-engineering engine for AI agents**: it reads executables, libraries,
  firmware and app packages, finds functions, follows references, and decompiles machine code to typed C.
  It ships a CLI (`zword`), an MCP server (`zword-mcp`), and an optional desktop client (`zword-gui`).
  Apache-2.0. (`README.md:7-31`, `Cargo.toml:1-14`)
- [VERIFIED] It is **two weeks old and very large**: first public commit 2026-12-07, 15 commits, one commit
  author, four tags (v0.2.0 … v0.2.3, last 2026-12-16). `src/` is 781,034 lines in 672 files; `gui/` adds
  109,056; `tests/` 49,241. (`git log`, `git for-each-ref refs/tags`, `wc -l`)
- [VERIFIED] **It builds and runs here**: release build in 6 min 23 s wall, peak 7.58 GiB RSS; `zword --version`
  reports the pinned commit; a whole-binary sweep of `/bin/bash` exported 2,953 functions (0 failed, 194 partial)
  in 2.36 s at 116.5 MiB peak RSS; the MCP server lists 171 tools over stdio. (16-build-and-run.md)
- [VERIFIED] **The design centre is the "one-call answer"**: CLI and MCP are two front-ends over the same
  `src/onecall.rs` functions, and every answer carries a status (complete / partial / unsupported / failed /
  pending), an observed-versus-inferred split, and paging. (11-architecture.md, 14-claims-audit.md §1 row 14)
- [VERIFIED] **Coverage is broad and mostly hand-written**: 5.1% of `src/` is generated; x86 uses `iced-x86`,
  AArch64/ARM32 use `yaxpeax-arm`, eleven other ISAs (RISC-V, MIPS32/64, R5900, PowerPC, SPARC, AVR, Xtensa,
  m68k, Cell PPU/SPU, MIPS-I) have hand-written decoders. (13-formats-and-isas.md)
- [VERIFIED] **The public benchmark story is strong but partly self-measured**: the DecBench headline reproduces
  in-repo, but three of the five peer columns are DecBench's published numbers, the README's first-look timing
  table matches no committed artifact, and CI runs no benchmark at all. (14-claims-audit.md)
- [VERIFIED] **Things that will bite an integrator**: the durable store does not survive a minor release
  (sweeps must be re-prepared), six documented sweep tools are in no MCP tool group, the "capsule" subsystem is
  4,923 lines of self-declared experiment that the architecture doc never mentions, and one store is one trust
  domain with no isolation between MCP clients. (11-architecture.md, CHANGELOG.md:9)
- [INFERRED] For Casey the prize is the engine, not the interface: zword is a backend with a CLI, an MCP server
  and a preview GUI, and no substrate. See `docs/strategy/21-zword-x-quilt.md`.

## 1. What it is

Zword reads a binary, discovers its functions, lifts machine code into an architecture-neutral IR, builds SSA,
recovers types and control structure, and prints C-like pseudocode in which every line can be traced back to
instruction addresses and bytes. It is built for agents: answers are JSON, bounded in size, paged with an explicit
`next_call`, and labelled with what was observed in the file versus inferred. (`README.md:33-45`,
`docs/architecture.md:13-21`)

Binaries in the repository (`src/main.rs`, `src/bin/`, `gui/`):

| Binary | Source | Role |
|---|---|---|
| `zword` | `src/main.rs` (default-run) | CLI: inspect, find, decompile, callers, strings, sweeps, interop, signatures |
| `zword-mcp` | `src/bin/zword-mcp.rs` (1.17 MB) + `src/bin/zword_mcp/` | MCP server over stdio or loopback HTTP; `setup` registers it with agent clients |
| `zword-gui` | `gui/` (separate crate, not a workspace member) | egui desktop preview that attaches to the MCP server |
| `zword-bench`, `zword-capsule`, `zword-protogen`, `zword-release` | `src/bin/` | benchmark harness, capsule tool, prototype generator, release helper |

## 2. Shape and timeline

| Fact | Value | Source |
|---|---|---|
| First public commit | 2026-12-07 `9ab355d` "Zword: initial public release" | `git log --reverse` |
| Tags | v0.2.0 2026-12-09 · v0.2.1 2026-12-10 · v0.2.2 2026-12-13 · v0.2.3 2026-12-16 | `git for-each-ref refs/tags` |
| HEAD | 2026-12-16 `1d2f55f` (README wording fix after the 0.2.3 commit `41a9c7f`) | `git log` |
| Commit authors | 1 ("Patrick Saif", github `sai2fast`) | `git shortlog -sn` |
| `src/` | 672 `.rs` files, 781,034 lines, 5.1% generated | `find`, `wc -l`, 13-formats-and-isas.md |
| `gui/` | 109,056 lines | `find gui/src -name '*.rs' \| xargs wc -l` |
| `tests/` | 78 integration files, 49,241 lines; 4,146 unit tests in `src/` | 14-claims-audit.md §4.1 |
| Toolchain | `rust-toolchain.toml` pins 1.98.1; `rust-version = "1.98"`; edition 2024 | `Cargo.toml:4-6` |
| Licence | Apache-2.0; third-party notices under `licenses/` | `LICENSE`, `licenses/` |

[INFERRED] Fifteen commits for 890k lines means the public history is a squashed drop, not the development
history: the per-release detail lives in `CHANGELOG.md` (97 KB) and `docs/architecture.md` (79 KB), not in
`git log`. Treat the changelog as the real commit log.

## 3. How it is put together (one paragraph)

Seven layers in the author's model — artifact graph, image loaders, code discovery, semantic front-ends
(lifters), decompiler, durable analysis store, interfaces — plus two the doc omits: process isolation
(`src/isolation/`, 4,806 lines) and the capsule (`src/capsule.rs` + `src/capsule/`, 4,923 lines, described at
`src/capsule.rs:1` as a "bounded experiment"). Both the CLI and the MCP server call into `src/onecall.rs`;
the store under `.zword` holds content-addressed graphs, pseudocode and sweep results keyed by analyzer
version, IR schema version and a 128-bit semantic profile, so any change to the analysis rules changes every
artifact ID. Full map: `11-architecture.md`.

## 4. What it is good at (each verified in this workspace)

- **Speed on first contact.** No project, no auto-analysis wait: 20 CLI invocations on this host ran in
  0.003–0.358 s; a full sweep of `/bin/bash` took 2.36 s. (16-build-and-run.md)
- **Evidence in the answer.** `FunctionStatus` (`src/lookup.rs:51-57`) and the observed/inferred constants
  (`src/onecall/dataflow.rs:95-98`) are code, not prose; answers also label untrusted text taken from the
  analysed file. (14-claims-audit.md, `src/bin/zword-mcp.rs:765`)
- **Breadth with honesty about edges.** Per-format and per-ISA status is spelled out in
  `docs/architecture.md` ("Current implementation status"), including what stays partial.
  (13-formats-and-isas.md)
- **Engineering discipline.** `unsafe_code` denied with enumerated exceptions; `todo!` and `unimplemented!`
  are lint-denied and absent; 12 CI jobs cover fmt, clippy, MSRV, tests on three OSes, musl static linking,
  hardening, a publication check and hostile inputs. (14-claims-audit.md §4)
- **Agent ergonomics.** Paged answers, a compact tool catalog with on-demand groups, shared sessions between
  the desktop and agents, and a `setup` command that edits client configs with backups and a `--print` mode.

## 5. What to be careful about

| # | Issue | Evidence | Why it matters to an integrator |
|---|---|---|---|
| 1 | Store does not survive a minor release: sweeps from 0.2.2 or earlier return `unsupported` on 0.2.3 and must be re-prepared | `CHANGELOG.md:9`, `docs/release-0.2.3.md` | "Durable analysis" is release-scoped; plan for re-sweeps, or pin the binary |
| 2 | Six sweep tools (`prepare_sweep`, `run_sweep_slice`, `sweep_progress`, `read_sweep_page`, `read_sweep_integrity`, `read_sweep_ranges`) are in no tool group | 11-architecture.md §10 (`src/bin/zword-mcp.rs:633-736`, `:9929`) | An agent following the docs verbatim cannot see tools the docs name |
| 3 | Benchmark claims mix zword's own runs with third-party published numbers; the README's first-look timing table matches no committed artifact; no benchmark runs in CI | 14-claims-audit.md §1, §3 | Quote the numbers with their provenance or re-measure on your own corpus |
| 4 | Semantic profile is a 128-bit flag bag; editing `profile::current()` invalidates every stored artifact | 11-architecture.md (`src/decompile/profile.rs:34`, `:635`, `:3600`) | Any fork that changes analysis behaviour must add a profile bit and a sweep profile version |
| 5 | One store is one trust domain; no isolation between MCP clients | `src/bin/zword-mcp.rs:766`, `:820` | Do not share one store across agents that should not see each other's annotations |
| 6 | The MCP server writes `~/.local/state/zword/` (installation key, store registry, sessions) outside `--store` | 16-build-and-run.md §1 | Set `ZWORD_STATE_DIR` in fleets and CI |
| 7 | Rust v0 (`_R`) symbols are not demangled; only legacy `_ZN..17h<hash>E` | `src/symbols.rs:1613` | Rust-heavy targets (this fleet included) get hash names, not real ones |
| 8 | Xtensa is lifted, but floating point, MAC16 and the ESP32-S3 PIE vector instructions are opaque | `src/xtensa_ir.rs:1-20` | DSP-heavy firmware decompiles only on its control path |
| 9 | The capsule subsystem is undocumented and self-labelled experimental | `src/capsule.rs:1`; 0 mentions in `docs/architecture.md` | Do not build on it without reading it first |
| 10 | 6,265 `unwrap()`, 647 `panic!` in `src/`; sweeps catch a panicking function and report it failed | 14-claims-audit.md §4.3 | Fine for sweeps; a long-lived shared server deserves a soak test |

## 6. Docs in this workspace

| Doc | What it answers |
|---|---|
| `11-architecture.md` | Where is the code that does X? Layer map, module map, one end-to-end walkthrough, change recipes |
| `12-cli-and-mcp.md` | How do I drive it? Commands, tools, answer envelope, setup (pending) |
| `13-formats-and-isas.md` | What can it read? Format and ISA matrices with maturity tags |
| `14-claims-audit.md` | Can I trust the numbers? Claim-by-claim audit with provenance and a risk register |
| `15-supply-chain-and-security.md` | Is it safe to run and depend on? (pending) |
| `16-build-and-run.md` | Does it work here, and how? Build recipe, timings, store layout, MCP probe |
| `17-external-coverage.md` | What does the outside world say, and who wrote it? (pending) |

## 7. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Engine description, binaries, licence | [VERIFIED] | `README.md:7-31`; `Cargo.toml:1-14`; `LICENSE` |
| Age, commit count, single author, tags | [VERIFIED] | `git log`, `git shortlog -sn`, `git for-each-ref refs/tags` |
| 781,034 / 109,056 / 49,241 lines | [VERIFIED] | `find … \| xargs wc -l` over `src/`, `gui/src`, `tests/` |
| Builds in 6:23, runs, sweep and MCP numbers | [VERIFIED] | 16-build-and-run.md §1 |
| One-call convergence on `src/onecall.rs` | [VERIFIED] | 11-architecture.md (`src/main.rs:4616`, `src/bin/zword-mcp.rs:10997`) |
| Coverage and generated-code share | [VERIFIED] | 13-formats-and-isas.md |
| Benchmark provenance, CI scope, unwrap counts | [VERIFIED] | 14-claims-audit.md |
| Store invalidation across releases | [VERIFIED] | `CHANGELOG.md:9` |
| Hidden sweep tools; capsule undocumented | [VERIFIED] | 11-architecture.md §10; `src/capsule.rs:1` |
| "The prize is the engine, not the interface" | [INFERRED] | Casey's framing; see `docs/strategy/21-zword-x-quilt.md` |

## 8. Gaps / UNMEASURED

- Windows and macOS behaviour: every measurement here is Linux x86-64 on WSL2.
- Non-ELF formats were not run here (only ELF x86-64 binaries); the format matrix is code-and-test reading.
- Accuracy claims (DecBench, replay, readability) were not re-measured: the corpora, the peer tools and the
  frozen Ghidra reference are not in the repository. See 14-claims-audit.md §2.
- The author-provenance and supply-chain picture is still being written (15, 17).
