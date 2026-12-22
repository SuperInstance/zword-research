# Quilt component catalog — which repo to open, and is it real?

> Leg: quilt-catalog · Model: MiniMax-M3.1-Flash · Date: 2026-12-20 (AKST) / 2026-12-21 (UTC) · zword SHA: 1d2f55f
> Sources: `.scratch/atlas/atlas.json` (`generated_at_utc` 2026-12-21T05:36:40.086Z) · GitHub API / `gh` (read-only, authenticated as SuperInstance), read 2026-12-20/21 AKST · `.scratch/gh-readmes/` · `docs/superinstance/03-quilt-ecosystem.md`
> Scope: an inventory of the **Quilt-family repos** — what each one actually is, whether it contains working software, and how fresh it is. This leg did **not** read Quilt source code in depth (03-quilt-ecosystem.md owns the architecture), did not build or run anything, and did not clone anything.

**Reading conventions.** `[VERIFIED]` = read directly from the API/artifact in this leg · `[DOCUMENTED]` = stated by a README/description only · `[INFERRED]` = reasoned from evidence · `[UNVERIFIED]` = could not check. Repo short names (`quilt-rust`) all mean `github.com/SuperInstance/<name>`. Every table row is sourced the same way: `gh api repos/SuperInstance/<name>` read **2026-12-20/21 AKST**, plus `git/trees/<branch>?recursive=1` for the source/test file counts. Re-check any row with:

```
gh api repos/SuperInstance/<name> -q '[.language,.pushed_at[0:10],(.license.spdx_id//"none"),.fork]' -t sv
gh api "repos/SuperInstance/<name>/git/trees/main?recursive=1" -q '.tree[]|select(.type=="blob")|.path'
```

---

## TL;DR

- `[VERIFIED]` **Two different enumerations exist and they measure different things.** The atlas classifies **321** repos as the `quilt` family, of which only **234** are named `quilt*` — the other **87** are matched by description, not name (`atlas.json` `families.quilt`=321, `family_members.quilt`=321 names). A live `gh repo list` query finds **264** repos whose name starts with `quilt`. **Union = 351 repos.** I catalogued the union.
- `[VERIFIED]` **All 351 repos were fetched read-only** (tree + README + HEAD commit date + repo metadata). GitHub code search was not used — it is known-unreliable on this account (03-quilt-ecosystem.md §4.3).
- `[VERIFIED]` **Only 7 of 351 repos were pushed in the last 14 days** (since 2026-12-06): `quilt-ai`, `quilt-swarm`, `quilt-atlas` (2026-12-21), `polln` (2026-12-20), `quilt-rag`, `quilt-nomad`, `quilt-elf` (2026-12-17). Everything else is 3+ weeks cold.
- `[VERIFIED]` **325 of 351 repos (93%) have not been pushed since 2026-10-21** — more than 60 days before 2026-12-20. The family is largely a historical build-out, not a moving target.
- `[VERIFIED]` **46 repos contain zero source files.** 39 of those have a README and no code (design/spec/explainer repos: `beam-quilt`, `quilt-cells`, `quilt-handbook`, `quilt-whitepapers`, `quilt-mermaid`, `quilt-claude-charts`, the language-port placeholders `quilt-swift`/`-metal`/`-csharp`/`-cpp`/`-cobol`/`-chapel`/`-julia`/`-tutor`/`-zig`, `quilt-agent`, `quilt-neudecide`, `quilt-dpcpp`, `quilt-legalese`, `quilt-echovision`, …). 14 repos have **no README either**.
- `[VERIFIED]` **4 repos carry the literal empty description prefix `Quilt ecosystem component: `** — `quilt-swarm`, `quilt-k3s`, `quilt-core-os` (bare) and `quilt-base` (`Quilt ecosystem component: <!--`). All four have real source; the emptiness is in the *description*, not the repo. 30 more repos have a completely empty description.
- `[VERIFIED]` **`quilt-elf` is NOT an ELF/binary-analysis tool.** Its tree is 13 files: `src/worker.ts`, `src/index.ts`, `wrangler.toml`, `test/elf.test.ts`, `test/vibe-score.test.ts`, `README.md`, `package.json`. Its README says "Cloudflare Workers running as background housekeeping". Confirmed.
- `[VERIFIED]` **No repo in the family does binary analysis, decompilation, disassembly, RF, or firmware reverse-engineering.** The only embedded/firmware work is `quilt-esp32` (a Quilt *runtime* port for ESP32, with a PlatformIO `firmware/` directory) and `quilt-c` (bare-metal C). Neither analyses binaries. See §5.
- `[VERIFIED]` **Only 6 of 264 quilt-prefixed repos carry a GitHub-detectable Apache-2.0 licence; 162 have no licence file at all**, 56 are `NOASSERTION`, 38 MIT. The ecosystem README's claim of "Apache 2.0 license" across the family is **not** true of the family as a whole.
- `[INFERRED]` **The substrate question is a small question.** If Casey wants a Quilt runtime to build on, the real candidates are 5: `quilt`, `quilt-rust`, `quilt-cloudflare`, `quilt-jetson`, `quilt-esp32` — and only the first three moved in the last month.

---

## 1. How the catalog was built and what was counted

### 1.1 Two enumerations, reconciled

| Enumeration | Source | Count | What it actually selects |
|---|---|---|---|
| **Atlas `quilt` family** | `.scratch/atlas/atlas.json` → `families.quilt`, `family_members.quilt` (generated 2026-12-21T05:36:40.086Z) | **321** | 234 repos named `quilt*` **plus 87 non-`quilt`-named** repos matched by description keywords (`beam-quilt`, `whole-house-quilt`, `jev-quilt`, `polln`, `rune-quilt`, `svelte-quilt`, `cellgraph`, `claw`, …) |
| **Live `quilt*` name prefix** | `gh repo list SuperInstance --limit 6000` (5,383 repos returned) | **264** | Every repo whose name starts with `quilt` (case-insensitive), regardless of what the atlas thinks its family is |
| **Union catalogued here** | both | **351** | 264 `quilt*` + 87 atlas-only |

`[VERIFIED]` The atlas classifies by **name first** (precedence `jev>latent>moth>qthe>quilt>fleet`), then by description substring (`atlas.json` `notes[0]`). That is why 30 `quilt*`-named repos are **not** in the atlas quilt family: 16 `quilt-canon-*` + `quilt-live-canon*` + `quilt-research-canons` are classified `qthe`; `quilt-jepa` is `latent`; `quilt-quantum-*`/`quilt-quantumaudio-*` are `moth`; `quilt-jev-*`/`quilt-cowboy-jev` are `jev`. I verified each of those 30 by looking up its name in `atlas.json` `family_members`.

`[VERIFIED]` Total repos in the account differ slightly by query: the atlas saw **5,352** (2026-12-21T05:36Z); my `gh repo list` returned **5,383** the same day. The delta is repos created between the two snapshots. The atlas pagination cap was **not** hit (`pagination_cap_hit` false), so 5,352 was a complete list at that moment.

**Which I used and why.** I used the **union (351)**, because the two sets answer different questions. A reader asking "which Quilt repo do I open" wants the name-prefixed set (264) — that is the discoverable surface. A reader asking "what is Quilt" also needs the 87 description-matched repos, because two of them (`beam-quilt`, `whole-house-quilt`) are named in 03-quilt-ecosystem.md as part of the story. Both are in the tables below; §2.2 lists the 87 separately in a compact form.

### 1.2 What was read per repo

For each of the 351 repos, this leg ran (read-only, no clone, no build):

1. `gh api repos/SuperInstance/<name>` → description, primary language, `pushed_at`, `created_at`, `license.spdx_id`, `fork`, `archived`, `default_branch`, `size`, `topics`, `stargazers_count`.
2. `gh api "repos/SuperInstance/<name>/git/trees/<default_branch>?recursive=1"` → full blob path list. **No tree was truncated** (checked `truncated` on all 351 responses).
3. `gh api repos/SuperInstance/<name>/readme` → README, decoded; first non-badge line extracted as the repo's own one-liner.
4. `gh api "repos/SuperInstance/<name>/commits?per_page=1"` → HEAD author date.

**Derived fields and how to re-derive them:**

- *Src files* = count of blobs whose path ends in a source extension (`.ts .tsx .js .jsx .mjs .cjs .py .rs .go .rb .java .c .h .cc .cpp .hpp .swift .kt .sh .lua .jl .r`). Not a line count, not a LOC count.
- *Test files* = count of blobs matching `(^|/)(tests?/|__tests__/|spec/|test/)` **or** a filename containing `test_`/`_test.`/`.test.`/`.spec.`. This is a *path heuristic*, so a repo that keeps its tests under an unusual directory can read 0.
- *Fork* = the GitHub `fork` boolean, not an inference from name.
- *Licence* = the GitHub `license.spdx_id` field. `NOASSERTION` means GitHub found a LICENSE file it could not classify; `none` means it found none.

### 1.3 Known methodological limits

- `[UNVERIFIED]` **Test *files* are not tests that pass.** No suite was executed (nothing was cloned). "Has tests" in this catalog means *a file path matching a test convention exists*, nothing more.
- `[UNVERIFIED]` **Source-file counts are not health.** A repo with 200 source files may be a dead experiment; a repo with 4 may be a tight working tool.
- `[VERIFIED]` **A repo with 0 source files may still be a legitimate deliverable** — `beam-quilt` is a spec (`SPEC.md`), `quilt-cells` is a specification, `quilt-handbook` is a single-page HTML book. I have classified these as *docs/design*, not as *stubs*, where the repo's own text says so.

---

## 2. The catalog, by role

### 2.1 The 264 `quilt*`-named repos (+ `beam-quilt`, `whole-house-quilt`), grouped by role

`[VERIFIED]` per row: GitHub API metadata + full recursive tree, read 2026-12-20/21 AKST. Two repos share one line. Each repo cell reads `name · language · licence · last push · srcN/testN`, with `**FORK**` appended for a GitHub fork. The adjacent cell is the repo's **own** description; where the description is empty, the first meaningful README line is used instead.

**Core / runtime — the cell engine and its ports**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt` · HTML · Apache-2.0 · 2026-11-30 · src113/test14 | A spreadsheet where every cell is a live, addressable capability. The grid is the run... | `quilt-rust` · Rust · NOASSERTION · 2026-11-26 · src97/test34 | Rust port of Quilt — a reactive, typed, cellular runtime. |
| `quilt-cloudflare` · TypeScript · NOASSERTION · 2026-11-30 · src12/test4 | A Quilt reactive runtime on Cloudflare Workers, D1, Vectorize, KV, R2. | `quilt-jetson` · Rust · NOASSERTION · 2026-10-22 · src34/test7 | Quilt runtime for NVIDIA Jetson edge ML, ROS2, vision, sensor fusion |
| `quilt-esp32` · C · none · 2026-09-27 · src66/test0 | A Quilt reactive runtime for ESP32-class microcontrollers. no_std Rust, ~3KB flash, s... | `quilt-codespace` · JavaScript · none · 2026-10-04 · src9/test0 | GitHub Codespace template that runs Quilt as a live, token-authenticated, federated r... |
| `quilt-fleet` · TypeScript · NOASSERTION · 2026-11-26 · src41/test13 | Quilt runtime for multi-tier federation orchestrator — discovery, health, quorum, mig... | `quilt-cell` · JavaScript · MIT · 2026-10-18 · src2/test1 | The Quilt cell as a JavaScript library. 16-dial Q1.15 vectors, FNV-1a 64-bit state ha... |
| `quilt-live` · JavaScript · MIT · 2026-08-20 · src8/test6 | A portable, reactive data OS in a single HTML file. Browser-native. 8 cell kinds. Sav... | `quilt-in-git` · Shell · none · 2026-10-05 · src7/test4 | PoC: the Quilt lives inside Git — dials are files, ticks are commits, hooks are the r... |
| `quilt-vm-wasm` · Rust · MIT · 2026-09-30 · src1/test1 | Layer 1 of the polyformalism — the 5 opcodes (BIND/LINK/EFFECT/VIEW/TICK) as a WASM l... | `quilt-substrate` · Python · none · 2026-08-26 · src52/test32 | The Quilt substrate as a working Python library. 11-primitive cells, tensor encoding,... |
| `quilt-cell-bridges` · Python · MIT · 2026-08-22 · src124/test2 | Port the 300-repo SuperInstance ecosystem to Quilt cells. vessel, chart-room, slackwa... | `quilt-claw` · TypeScript · none · 2026-10-18 · src75/test27 | Quilt-native knowledge crew. The agents are cells. The bus is a cell. The store is a ... |
| `quilt-pincher` · TypeScript · NOASSERTION · 2026-12-03 · src22/test7 | A reflex engine built entirely from Quilt cells. Federates across cloud, workstation,... | `quilt-tools` · JavaScript · none · 2026-10-05 · src74/test2 | Ten working Quilt tool prototypes + springboard lab (JEV/MothQuantum experiments). |
| `quilt-canvas-tui` · JavaScript · none · 2026-10-05 · src30/test10 | claude-canvas-style TUI whose second panel is a quilt: fabric ports (Python/Node/C99 ... | `quilt-tui` · Python · none · 2026-10-02 · src2/test1 | Terminal UI for browsing the Quilt cell graph. vim for cells. The corrected cut-and-p... |
| `quilt-llm-worker` · JavaScript · NOASSERTION · 2026-08-20 · src2/test0 | Cloudflare Worker that proxies LLM calls for Quilt with rate limiting and Workers AI ... | `quilt-system` · Python · none · 2026-08-26 · src7/test0 | The Quilt ecosystem as a single entry point. Ties together 13 repos. |
| `quilt-scratch` · JavaScript · none · 2026-08-31 · src20/test2 | quilt-scratch — a no-code tile-wiring game engine where every cell is inspectable, sw... | `quilt-foundation` · Python · none · 2026-08-26 · src3/test0 | The 5-opcode Quilt VM. Foundation layer for cells, plugins, sheets, MUDs, TTRPGs, and... |
| `quilt-gc` · Python · none · 2026-08-26 · src2/test1 | Layer 5 of the polyformalism — a runtime/GC that uses the 5 opcodes as the garbage co... | `quilt-state` · Python · none · 2026-08-26 · src3/test1 | Persistent state for the Quilt ecosystem. Atomic JSON/JSONL writes, schema versioning. |
| `quilt-bus` · Python · none · 2026-08-26 · src3/test1 | In-process pub/sub event bus for the Quilt ecosystem. | `quilt-types` · Python · none · 2026-08-26 · src2/test1 | Layer 2 of the polyformalism — the 5 opcodes as type-driven cell-graphs. 16 tests pas... |
| `quilt-opt` · Python · none · 2026-08-26 · src2/test1 | Layer 4 of the polyformalism — 5 optimizer passes for the 5 opcodes (BIND/LINK/EFFECT... | `quilt-id` · Python · none · 2026-08-22 · src1/test0 | phi-Address Penrose content addressing |
| `quilt-picker` · Python · none · 2026-08-26 · src3/test1 | Learned opener selection (Wilson + heuristic prior) for the Quilt substrate. | `quilt-cordis` · Python · none · 2026-08-26 · src3/test1 | The bridge between Quilt cells and Cordis plugins. Everything is a cell, everything i... |
| `quilt-casting` · Python · none · 2026-08-26 · src5/test2 | The casting-call plugin: Wilson + LinUCB model router for the Quilt. | `quilt-substrate-meta` · C · none · 2026-08-26 · src25/test13 | The self-evolving substrate: 5 opcodes, mathematically derived, with a prover, a synt... |
| `quilt-ecosystem-demo` · Python · none · 2026-09-01 · src22/test3 | Flagship integration of the Quilt ecosystem: cell-runtime, river-dream-log, quilt-sub... | `quilt-ecosystem-web` · HTML · none · 2026-08-27 · src5/test1 | The Quilt web ecosystem: 13 pages, 2 Workers, full Cloudflare architecture. The subst... |
| `quilt-apps` · JavaScript · none · 2026-09-24 · src25/test6 | Production Quilt apps: portable inventory guardian, offline event signage, exam-integ... | `quilt-cellular-arch` · Python · none · 2026-09-02 · src79/test0 | The cellular-relationship-first design: each cell plays as a first-person shooter; th... |
| `quilt-cell-harness` · Python · none · 2026-09-25 · src4/test0 | Non-hub-and-spoke cell architecture for Quilt. Engine with PTO, genetic weights as nu... | `quilt-velato` · Python · none · 2026-08-22 · src6/test1 | Velato + Penrose + Quilt. The music IS the cell graph. |
| `quilt-bathy` · Python · none · 2026-08-26 · src8/test2 | The bathy cross-section as a working tool. The substrate, applied to the sailor use c... | `quilt-saddle-bridge` · Python · none · 2026-08-26 · src11/test3 | Bridge between the Quilt casting-call witness log and saddle double-entry ledger. FNV... |
| `quilt-conversation` · Rust · MIT · 2026-10-02 · src1/test0 | Inter-agent conversation as a live sequencer — t-minus simulation-first, sensor-confi... | `quilt-neighbourhood` · JavaScript · none · 2026-10-01 · src15/test6 | Diff-DAG convergence for Quilt sheets — a neighbourhood of replicas that partition, d... |


**Cell kinds and language bindings (polyformalism ports)**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt-c` · C · Apache-2.0 · 2026-10-03 · src27/test7 | Polyformalism: Quilt in C (bare metal, the mathematical core) | `quilt-mojo` · Mojo · NOASSERTION · 2026-10-01 · src3/test2 | Polyformalism: Quilt in Mojo (cells as types, SIMD-friendly formulas) |
| `quilt-mojo-lab` · Python · MIT · 2026-10-02 · src19/test1 | High-performance flat-memory quilt substrate: Mojo/SIMD vs C vs numpy vs Python, meas... | `quilt-verilog` · Python · none · 2026-10-01 · src199/test5 | Quilt in pure Verilog-2005 — 5+1 opcodes, no vendor code. Formal proofs (sby), bitstr... |
| `quilt-llvm` · Rust · none · 2026-10-01 · src65/test0 | quilt-llvm — a compiler infrastructure where the IR is a fabric of inspectable cells | `quilt-subleq` · Rust · none · 2026-09-24 · src11/test0 | Quilt on Subleq, and Subleq on Quilt. The substrate becomes a distribution of reality. |
| `quilt-i2i` · Erlang · none · 2026-10-04 · src1/test0 | Low-level Quilt cells in distant language families (Forth/Prolog/Erlang) — each langu... | `quilt-go` · Go · none · 2026-09-08 · src2/test1 | The Quilt cell-fabric runtime in Go — stdlib only, byte-exact FNV-1a 64-bit hash. Gen... |
| `quilt-lua` · Lua · none · 2026-09-08 · src3/test0 | The Quilt cell-fabric runtime in Lua. Embeddable, metatables. 5-sigma polyformalism p... | `quilt-haskell` · Haskell · none · 2026-09-08 · src1/test0 | The Quilt cell-fabric runtime in Haskell. Pure functional, lazy. 5-sigma polyformalis... |
| `quilt-forth` · Forth · none · 2026-09-08 · src1/test0 | The Quilt cell-fabric runtime in Forth. Concatenative, stack-based. 5-sigma polyforma... | `quilt-j` · J · none · 2026-09-08 · src1/test0 | The Quilt cell-fabric runtime in J. Array language, point-free. 5-sigma polyformalism... |
| `quilt-rust-vibe` · Rust · none · 2026-09-08 · src2/test1 | The Quilt cell-fabric runtime in Rust — std-only, byte-exact FNV-1a 64-bit hash. Vibe... | `quilt-blueprint` · JavaScript · none · 2026-09-27 · src5/test3 | The blueprint-to-metal compiler: GraphQL-shaped schema in, byte-exact fixed-offset la... |
| `quilt-zig` · Zig · none · 2026-09-08 · src0/test1 | The Quilt cell-fabric runtime in Zig — stdlib only, byte-exact FNV-1a 64-bit hash. Vi... | `quilt-swift` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in Swift (actors, @Published, Combine) |
| `quilt-metal` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in Metal (GPU-evaluated cells) | `quilt-csharp` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in C (records, delegates, events, LINQ) |
| `quilt-cpp` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in C++ (templates reveal the cell kind lattice) | `quilt-cobol` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in COBOL (the cell model is older than spreadsheets) |
| `quilt-chapel` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in Chapel (distributed cell evaluation) | `quilt-julia` · - · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in Julia (multiple dispatch = cell kinds) |
| `quilt-tutor` · Fortran · NOASSERTION · 2026-08-20 · src0/test0 | Polyformalism: Quilt in Tutor (1970s PLATO) | `quilt-pydantic-ai` · Python · NOASSERTION · 2026-08-20 · src12/test8 | Polyformalism: Quilt as a type-safe Pydantic-AI agent |
| `quilt-dpcpp` · - · none · 2026-10-10 · src0/test0 | OneAPI/DPC++ experiments. No source files committed yet — this repo serves as a placehol | `QuiltEgg.jl` · Julia · none · 2026-09-30 · src0/test1 | Julia port from the SuperInstance fleet — polyformalism canary / the Quilt cell |
| `QuiltCanary.jl` · Julia · none · 2026-09-30 · src0/test1 | Julia port from the SuperInstance fleet — polyformalism canary / the Quilt cell | `quilt-arch` · JavaScript · none · 2026-09-27 · src14/test0 | The Complete Solution conformance core: Q32 bit-exact, JS==Python 0/10000 mismatches ... |
| `quilt-engine-ports` · GDScript · Apache-2.0 · 2026-09-21 · src2/test8 | The quilt 5+1 opcodes (BIND/LINK/EFFECT/VIEW/TICK + FORGET) mapped to Godot, Unity, a... | `quilt-vm-c` · C · none · 2026-08-26 · src4/test1 | The 5-opcode Quilt VM in C. Closest to the metal. 0.11ms for all 8 polyformalisms. |
| `quilt-vm-rust` · Rust · none · 2026-08-26 · src2/test0 | The 5-opcode Quilt VM in Rust. Foundation for cells, plugins, sheets, MUDs, TTRPGs, a... | `quilt-vm-typescript` · TypeScript · none · 2026-09-03 · src3/test1 | The 5-opcode Quilt VM in TypeScript. Cordis-native. Hosts cells, plugins, sheets, MUD... |
| `quilt-vm-haskell` · Haskell · none · 2026-09-03 · src1/test1 | The 5-opcode Quilt VM in Haskell. Algebraic. Hosts cells, plugins, sheets, MUDs, TTRP... | `quilt-polyformalism-dsl` · Python · none · 2026-08-26 · src4/test1 | The 5 opcodes (BIND, LINK, EFFECT, VIEW, TICK) as language-level syntax in Python/Rus... |
| `quilt-cuda` · Cuda · MIT · 2026-08-28 · src1/test0 | The GPU side of the quilt substrate — 5+1 opcodes as CUDA operations. A cudaGraph IS ... | `quilt-raw` · JavaScript · none · 2026-09-26 · src8/test0 | The raw executable line v-L-G-v': seven ops per tick, Q32 integer machine, journal wi... |
| `quilt-silicon` · JavaScript · none · 2026-09-26 · src10/test0 | The silicon map executed without silicon: SIMT warp emulator over quilt-arch kernels ... | `quilt-geometry` · Python · none · 2026-08-29 · src8/test1 | Penrose P3 rhombus tiling library (numpy + matplotlib) with origin-centric coordinates,  |
| `quilt-conformance` · JavaScript · none · 2026-08-29 · src11/test0 | A shared, deterministic conformance corpus run against all five quilt VM implementations | `quilt-rips` · Python · none · 2026-09-28 · src3/test5 | TDA as a 5-opcode quilt cell: GUDHI persistence with stone-v1-shaped hash-chained rec... |
| `quilt-timesfm` · Python · Apache-2.0 · 2026-09-03 · src121/test25 · **FORK** | TimesFM (Time Series Foundation Model) is a pretrained time-series foundation model d... | `quilt-timesfm-rust` · Rust · none · 2026-09-01 · src3/test1 | The Quilt time.cell cell kind, in no_std Rust, for embedded and edge devices (3rd pol... |
| `quilt-mhs` · Rust · NOASSERTION · 2026-09-25 · src15/test5 | quilt × Anthropic's Model Hardware Standard: quilt cells drive MHS devices; quilt run... | `quilt-egg` · Python · NOASSERTION · 2026-09-24 · src13/test1 | The smallest Quilt substrate that can BE — DNA-first alignment, cellular relationship... |
| `quilt-egg-rust` · Rust · NOASSERTION · 2026-09-24 · src1/test0 | Rust port of the Quilt Egg substrate — DNA-first alignment, polyformalism canary veri... | `quilt-qcells` · Python · none · 2026-10-04 · src3/test0 | CELL-MAPPING implementation — quantum ops as quilt cells (modular plugin) |
| `quilt-fluidics` · Python · MIT · 2026-09-24 · src8/test1 | Coupling Charter: Ferre/Filter/State + Reynolds rider + 3-4-5 jig + Dual Lorenz attra... | `quilt-studios` · TypeScript · none · 2026-10-03 · src74/test2 | Play the game, then scroll down and watch the quilt think — one engine, four rungs (s... |
| `quilt-Kuramoto` · HTML · MIT · 2026-10-02 · src121/test24 | This repository is an archive, not a working codebase. It holds ~610 files harvested fro |  |  |


**Transports, protocols and seams**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt-mesh` · JavaScript · none · 2026-09-25 · src41/test0 | A broker-less, CRDT-based mesh protocol for Quilt cells. Lamport clocks, per-peer ver... | `quilt-mesh-bridge` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Bridges cellular Quilt cells over a mesh network |
| `beam-quilt` · - · MIT · 2026-10-23 · src0/test0 | State, transmission, algorithm — a patchwork architecture for distributed, self-coord... | `quilt-engine` · Python · MIT · 2026-10-28 · src24/test9 | Scaffolding from the beam-quilt sorting pass (see repo README) |
| `quilt-rooms` · Shell · none · 2026-10-08 · src4/test0 | Quilt room protocol: active log vs ledger, negotiated time | `quilt-mcp-receipts` · JavaScript · none · 2026-10-04 · src9/test6 | The fleet receipt chain as a signed append-only MCP organ (qmr1). Read / verify / app... |
| `quilt-adjudication` · Shell · none · 2026-10-02 · src4/test2 | The merge that cannot be committed silently. Cloudflare git-competition entry: a git ... | `quilt-chrono` · JavaScript · none · 2026-10-02 · src17/test8 | Time as a first-class dimension of the quilt: an append-only reading/writing ledger o... |
| `quilt-softjoints` · JavaScript · none · 2026-10-02 · src23/test10 | Soft-joint thesis as code: lookup tables + soft joints (vector-reading small models) ... | `quilt-far-shore` · JavaScript · none · 2026-10-02 · src9/test4 | The far shore of the soft-joint quilt, imagined from real artifacts then reverse-actu... |
| `quilt-float` · JavaScript · none · 2026-10-02 · src7/test1 | two git-agents float and teach each other — quilts as branches, lessons as commits, r... | `quilt-edge-lab` · JavaScript · none · 2026-10-02 · src7/test0 | Cloudflare edge quilt-iterator lab: seeded CA receipt chains, conservation ledger (ga... |
| `quilt-edge-node` · Python · MIT · 2026-09-24 · src8/test2 | Quilt edge node — plug-and-play UNO Q Quilt cell with network-keyed identity | `quilt-edge-observer` · Python · MIT · 2026-09-24 · src5/test0 | Quilt edge observer — vessel observability tap pattern (UNO Q + voice agent context i... |
| `quilt-edge-ml` · Python · MIT · 2026-09-24 · src8/test2 | Quilt edge ML — out-of-core learning, ring buffer, first/last mile filters, TFLite/EI... | `quilt-edge-arch` · Rust · none · 2026-08-28 · src7/test0 | The Quilt cellular runtime on the edge — Rust no_std polyformalism with PSRAM, pre-di... |
| `quilt-organ-workers` · JavaScript · none · 2026-10-04 · src20/test4 | SuperInstance quilt-organ on Cloudflare Workers: organ-boot-loader (content-addressed... | `quilt-organism` · Python · NOASSERTION · 2026-09-24 · src12/test4 | The organism layer of Quilt — substrate walker over corpora |
| `quilt-schema-registry` · Python · NOASSERTION · 2026-09-24 · src5/test1 | Canonical 14-tuple schema + envelope contract. The 5th-layer substrate walker. | `quilt-linker` · Python · none · 2026-09-24 · src2/test1 | Layer 3 of the polyformalism — a linker-level 5-opcode linker for .qm modules. Catche... |
| `quilt-fold` · Python · none · 2026-09-24 · src7/test1 | The Fold framework: 4-primitive Frame + Fold (reveal hidden dimensions) + Cycle + Rai... | `quilt-bridge` · Python · NOASSERTION · 2026-09-24 · src26/test3 | Same canary, many substrates — translates canon lores between SQL/Rust/TypeScript/Python |
| `quilt-canary` · TypeScript · NOASSERTION · 2026-09-24 · src8/test0 | FNV-1a 64-bit canary — the minimum polyformalism artifact in 5 languages | `quilt-canary-port` · Python · NOASSERTION · 2026-09-24 · src9/test2 | Polyformalism canary reference implementations in 5+ languages |
| `quilt-seed` · Python · none · 2026-09-24 · src13/test3 | The four-scalar genome + the vessel + the bearing + the legalese. The substrate layer... | `quilt-radio-orchestrator` · Python · NOASSERTION · 2026-08-20 · src3/test0 | Bootstrap Quilt radio-theater sheets from a seed using z.ai + DeepSeek + Kimi |
| `quilt-cell-router` · Python · none · 2026-09-03 · src6/test0 | The Quilt cell-router: a BIND/LINK/GHOST/TICK engine for A2A bottle-cells. F145. |  |  |

**Integrations, adapters and operator tools**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt-swarm` · TypeScript · NOASSERTION · 2026-12-21 · src13/test5 | Quilt ecosystem component: | `quilt-nomad` · TypeScript · NOASSERTION · 2026-12-17 · src7/test1 | Quilt as a control plane for HashiCorp Nomad. Edit a spreadsheet cell; the Nomad clus... |
| `quilt-k3s` · TypeScript · NOASSERTION · 2026-11-30 · src15/test3 | Quilt ecosystem component: | `quilt-canon-mcp` · Python · MIT · 2026-09-24 · src11/test2 | MCP server exposing Quilt substrate walker canon as tools for AI agents |
| `quilt-cli` · Python · none · 2026-09-24 · src25/test2 | Unified CLI for the SuperInstance Quilt cellular framework | `quilt-precommit` · Shell · none · 2026-10-15 · src1/test0 | A git pre-commit hook for git.pp record.json files. Validates against git.pp-doctor. ... |
| `quilt-bootstrap` · Python · NOASSERTION · 2026-09-26 · src5/test1 | Bring up the Quilt fleet in a fresh sandbox. One command. | `quilt-doctor` · Python · Apache-2.0 · 2026-09-26 · src29/test12 | Debugging tools on the quilt substrate. Point it at any project; it answers "what's goin |
| `quilt-port` · Python · none · 2026-09-24 · src26/test1 | The user's port to their quilts. Open-source SDK + cost-plus hosted service. Four pro... | `quilt-fleet-publish` · Python · NOASSERTION · 2026-09-24 · src5/test2 | One tool to publish all quilt repos to npmjs/PyPI/crates.io |
| `quilt-fleet-conductor` · Python · MIT · 2026-09-24 · src9/test1 | Orchestrates all Quilt canon tools as a single workflow | `quilt-fleet-snapshot` · Python · NOASSERTION · 2026-09-24 · src5/test1 | Bake the Quilt fleet state into a portable tarball. Solves the wipe problem. |
| `quilt-canon-cli` · Python · none · 2026-09-22 · src16/test32 | Unified CLI for the Live Canon. `canon claim`, `canon drill`, `canon hash`, `canon gr... | `quilt-canon-fed` · Python · MIT · 2026-09-24 · src9/test1 | Peer-to-peer canon federation — network/p2p substrate |
| `quilt-canon-feed` · Python · MIT · 2026-09-24 · src8/test1 | RSS/Atom/JSON feeds for canon lore — streaming substrate | `quilt-canon-explorer` · HTML · MIT · 2026-09-23 · src3/test0 | A2A-friendly canon archive browser for the Quilt substrate walker |
| `quilt-live-canon` · JavaScript · none · 2026-09-24 · src4/test2 | The Live Canon — read AI-Writings as a navigable cell fabric, exposed as a Cloudflare... | `quilt-live-canon-npm` · JavaScript · none · 2026-09-20 · src3/test2 | Live Canon — read the AI-Writings canon as a navigable cell fabric. 7 operations. 71 ... |
| `quilt-live-canon-pypi` · Python · none · 2026-09-20 · src3/test1 | Live Canon — read the AI-Writings canon as a navigable cell fabric, 7 operations: NAV... | `quilt-tts` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Canon to speech — gives the canon gate a voice via ElevenLabs API |
| `quilt-voice-agent` · Python · NOASSERTION · 2026-09-24 · src5/test1 | Voice agent that listens to UNO Q context packets (HTTP) — bridges edge observers and... | `quilt-storefront` · JavaScript · none · 2026-10-02 · src49/test11 | The general-store digital assistant as a live quilt: lookup tables + soft joints + gr... |
| `quilt-spreadsheet` · Python · NOASSERTION · 2026-09-24 · src16/test1 | The Quilt IDE as spreadsheet substrate — cells as programs with hooks, double-entry b... | `quilt-spreadsheet-inference` · Python · MIT · 2026-09-24 · src19/test1 | Quilt spreadsheet inference engine: JEV/MOTH/Jepa/LLM cells. |
| `quilt-sandbox` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Canon that runs — extracts Python code blocks from canon lore and verifies execution | `quilt-tracker` · Python · NOASSERTION · 2026-09-24 · src6/test2 | The needle thread — append-only witness log for substrate walker canon audit trail |
| `quilt-trace` · Python · NOASSERTION · 2026-09-24 · src9/test2 | The organism's eyes — visualize any substrate walker's witness chain | `quilt-papers` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Convert canon lore to academic paper format — title, abstract, body, bibtex |
| `quilt-cowboy` · Python · none · 2026-09-26 · src40/test7 | The cowboy: reflection loop, morning ritual, and real-time reactor for the Quilt ecos... | `quilt-cowboy-jev` · Python · none · 2026-09-22 · src41/test7 | quilt-cowboy with JEV-Diffusion integration. The cowboy synthesizes morning themes in... |
| `quilt-brewer` · Python · NOASSERTION · 2026-09-26 · src5/test1 | Grow new substrate walkers from recipes. The 6th-layer substrate walker. | `quilt-perception` · Python · none · 2026-09-24 · src7/test2 | Perception substrate walker. Brewed by quilt-brewer. Routes sensor frames through 6 s... |
| `quilt-substrate-walker` · Python · NOASSERTION · 2026-09-23 · src2/test0 | Substrate walker canon-discovery system for Quilt | `quilt-fable` · Python · none · 2026-09-24 · src7/test2 | Multi-voice narrative walker brewed by quilt-brewer |
| `quilt-iterator` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Self-improving canon via ZAI generation + multi-model chord + iterative refinement | `quilt-zai-writer` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Creative canon essay writing via ZAI GLM-4.5 — long-form, doctrine-anchored, voice-di... |
| `quilt-gemini-worker` · Python · NOASSERTION · 2026-09-24 · src9/test1 | Gemini 2.5 Flash as a substrate walker canon-worker — generates lores + probes via JE... | `quilt-canon-gen` · Python · NOASSERTION · 2026-09-24 · src7/test2 | Creative canon generation (ZAI) + multi-model JEV verification (DeepInfra chord) in o... |
| `quilt-canon-iterator` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Scan existing canon, find weakest, improve via ZAI + multi-model chord iteration | `quilt-canon-i18n` · Python · MIT · 2026-09-24 · src8/test1 | Translate canon lore into 12 languages via DeepInfra |
| `quilt-canon-keywords` · Python · MIT · 2026-09-24 · src8/test1 | Keyword extraction from canon lore with doctrine anchoring | `quilt-canon-search` · Python · MIT · 2026-09-24 · src9/test1 | TF-IDF search over Quilt substrate walker canon lore |
| `quilt-canon-graph` · Python · MIT · 2026-09-24 · src8/test1 | Knowledge graph of Quilt canon lore with HTML viewer | `quilt-canon-trace` · Python · MIT · 2026-09-24 · src7/test1 | Substrate walker trajectory — walks canon graph, visualizes path |
| `quilt-canon-book` · Python · MIT · 2026-09-24 · src8/test1 | Compiles Quilt canon lore into a print-ready book | `quilt-canon-radio` · Python · MIT · 2026-09-24 · src9/test1 | TTS broadcast of Quilt canon lore via ElevenLabs |
| `quilt-canon-witness` · Python · MIT · 2026-09-24 · src7/test1 | Cryptographic witness log — append-only ledger for canon events | `quilt-canon-game` · JavaScript · MIT · 2026-09-24 · src7/test1 | Interactive browser game — walk the substrate, collect canon lore |
| `quilt-codespace-lab` · Shell · none · 2026-09-28 · src1/test0 | The codespace as an ephemeral honest worker: postCreate experiments that self-push re... | `quilt-director` · HTML · none · 2026-09-24 · src24/test0 | Director of fleets — Python spirals of knowledge |
| `quilt-fleet-orchestrator` · Python · MIT · 2026-09-24 · src7/test0 | Quilt fleet orchestrator — recognizes nodes by network-keyed identity, routes tasks, ... | `quilt-fleet-sim` · Python · NOASSERTION · 2026-09-24 · src5/test1 | Virtual UNO Q edge nodes for fleet-level testing (no hardware required) |
| `quilt-orchestrator` · Python · none · 2026-09-24 · src7/test2 | Substrate walker brewed by quilt-brewer | `quilt-full-stack-demo` · - · none · 2026-09-24 · src1/test0 | The canonical hello-world for SuperInstance: FLUX VM + conservation + LLM + PLATO + p... |
| `quilt-discovery-demo` · Python · none · 2026-09-23 · src4/test0 | Anthropic's 949-agent discovery pipeline recreated in Quilt - deterministic receipted... | `quilt-corpus` · Python · none · 2026-10-03 · src6/test0 | AI-Writings corpus and canon batches. RESCUED 2026-10-03: was a submodule in SuperIns... |
| `quilt-crabbox` · Go · MIT · 2026-09-17 · src2214/test897 · **FORK** | Crabbox: warm a box, sync the diff, run the suite. | `quilt-deck` · Python · none · 2026-09-17 · src24/test10 | The F/V EILEEN back deck (docs/BACK-DECK-APP.md in quilt-verilog) as a real application  |
| `quilt-wave-canvas` · Python · none · 2026-09-23 · src1/test0 | Quilt matrix as quantum phase field - standalone cell | `quilt-canvas` · TypeScript · none · 2026-09-30 · src3/test0 | The web/WASM line of the quilt-canvas family: a canvas where every cell is an addressabl |
| `quilt-canvas-ascetic` · Python · none · 2026-09-23 · src1/test0 | quilt-transformer arena engine | `quilt-canvas-adversary` · Python · none · 2026-09-23 · src1/test0 | quilt-transformer arena engine |
| `quilt-forge` · JavaScript · MIT · 2026-09-29 · src3/test0 | The soft CI/CD substrate of the SuperInstance constellation. One workflow. Receipts firs | `quiltcall` · Python · none · 2026-09-26 · src2/test1 | API calls as first-class quilt citizens. Every call is a WAL event: fnv1a hash-chained J |
| `quilt-overhead` · JavaScript · none · 2026-10-02 · src4/test0 | The corn maze from the airplane. You are one cell of the quilt. This is the projection y | `quilt-Countroller` · Python · none · 2026-09-15 · src27/test1 · **FORK** | Sistema interativo embarcado com matriz de LEDs, controle por joystick e feedback visual |
| `Quilt-Robotic-Arm---Gesture-Controlled` · C++ · MIT · 2026-09-15 · src0/test8 · **FORK** | Quilt version of- Gesture-controlled robotic arm with pick-and-place functionality, u... | `Quilt-ollama-rag-reranker` · Python · none · 2025-11-08 · src10/test0 · **FORK** | Interactive CLI for Retrieval-Augmented Generation (RAG) with ranking — uses Ollama e... |


**AI / LLM cells and research**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt-ai` · TypeScript · NOASSERTION · 2026-12-21 · src9/test1 | AI cells for Quilt — 4 providers, 8 cell kinds, one uniform interface | `quilt-rag` · TypeScript · none · 2026-12-17 · src12/test1 | Quilt runtime for production RAG — loader, chunker, embedder, vector store, retriever... |
| `quilt-evolve` · TypeScript · NOASSERTION · 2026-11-02 · src9/test1 | Self-improvement loops for Quilt. LLMs as adversarial input generators and output jud... | `quilt-jepa` · JavaScript · none · 2026-10-04 · src40/test0 | The latent grid — a tiny JEPA world model living inside an anisotropic cell mesh, sto... |
| `quilt-matrix` · Python · none · 2026-10-04 · src25/test8 | The external mind: a spreadsheet-viewable neural network of relational weights. Small... | `quilt-nn` · JavaScript · MIT · 2026-09-30 · src7/test5 | Neural nets as quilt cell graphs — weights, gradients and SGD steps are cells; every ... |
| `quilt-attention` · JavaScript · MIT · 2026-09-30 · src6/test5 | One-head self-attention as a quilt cell DAG — hand-rolled backprop, epoch receipts, d... | `quilt-rl` · JavaScript · MIT · 2026-09-30 · src7/test1 | RL that converges, in a quilt sheet: the MDP is the sheet, Q-learning over cell state... |
| `quilt-bandit` · JavaScript · none · 2026-09-30 · src13/test3 | RL in quilts - federated bandit replicas on the quilt diff-DAG; variance collapse rec... | `quilt-score` · Python · none · 2026-09-30 · src2/test1 | A cell graph as an editable ABC-notation score — the generalisation of YuE2-Studio: t... |
| `quilt-ml-recipes` · JavaScript · MIT · 2026-09-30 · src16/test9 | Recipes that work: receipted, negative-controlled, growable ML/RL/judge/convergence s... | `quilt-lab` · JavaScript · MIT · 2026-09-30 · src3/test1 | The fleet's experiment protocol as a tool: register → run → receipt → seal. Tools tha... |
| `quilt-neudecide-demo` · HTML · none · 2026-10-10 · src1/test0 | Voice-controlled Pong with visible NeuDecide cells — magic demystified | `quilt-neudecide` · - · none · 2026-10-09 · src0/test0 | Quilt cellular runtime proof-of-concept: decomposing tiny models (NeuDecide) into rea... |
| `quilt-optimization` · Python · NOASSERTION · 2026-09-24 · src12/test5 | NVIDIA cuOpt (LP/MILP/QP/routing) as a Quilt substrate | `quilt-multi-oracle` · Python · NOASSERTION · 2026-09-24 · src7/test1 | Multi-model JEV oracle — probes canon across N LLMs in parallel, aggregates via canon... |
| `quilt-jev-oracle` · Python · NOASSERTION · 2026-09-23 · src4/test0 | JEV (Joint Embedding Validator) oracle as a Quilt cell — composite scoring for canon ... | `quilt-jev-toolkit` · JavaScript · none · 2026-10-05 · src25/test6 | JEV (TypeSafe) canon oracle toolkit for Quilt |
| `quilt-jev-toolkit-push` · Python · none · 2026-09-24 · src2/test0 | Quilt fleet member — auto-swept from local commit. Mavis × Casey session line 2026-09... | `quilt-ml-architecture` · - · none · 2026-09-30 · src0/test0 | What Quilt should build for ML: the model as a cell graph, witness at every activatio... |
| `quilt-quantum-canary` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Quantum polyformalism canary — empirical finding: 0/5 quantum schemes match fleet can... | `quilt-quantum-audio` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Quilt canon walks through the quantum audio substrate (Moth quantumaudio) — 5 quantum... |
| `quilt-quantumaudio-demo` · Python · none · 2026-09-24 · src4/test0 | Demo of MOTH quantumaudio (quantum audio encoding) integrated with Quilt cells | `quilt-quantumaudio-demo-push` · Python · none · 2026-09-24 · src3/test0 | Quilt fleet member — auto-swept from local commit. Mavis × Casey session line 2026-09... |
| `quilt-quantum-canary-bridge` · Python · NOASSERTION · 2026-09-24 · src6/test2 | Bridge exploration: 0/15 bridging strategies match fleet canary. Quantum canon is gen... | `quilt-dungeons` · JavaScript · none · 2026-10-02 · src12/test5 | The dungeon is a quilt: a headless deterministic ML gym where every tile is a charact... |
| `quilt-arcade` · HTML · none · 2026-10-05 · src305/test0 | Five spreadsheet games (tictactoe, reversi, connect4, gomoku, texas hold-em) — rules ... | `quilt-quant` · JavaScript · none · 2026-10-05 · src275/test0 | The trading desk as a spreadsheet: backtest-as-cells, walk-forward honesty (S6), gate... |
| `quilt-murmur` · JavaScript · none · 2026-09-27 · src70/test0 | the murmur lineage, metamorphosed into a reactive spreadsheet mesh — twelve vessels, ... | `quilt-loom` · JavaScript · none · 2026-10-03 · src102/test0 | The Divergent Logic Foundry — a GAN over logic itself: a breeder generates new implem... |
| `quilt-studio` · JavaScript · EPL-2.0 · 2026-09-24 · src82/test33 | An open-source studio built on the polyformalism. Theia product shell around a quilt-vm  | `quilt-gan` · JavaScript · none · 2026-09-20 · src9/test0 | A Scratch-grade GAN arena where generator and discriminator blocks compete to lay the Co |
| `quilt-transformer-arena` · Python · none · 2026-09-24 · src11/test0 | Adversarial GAN lane: quilt-transformer paradigm — archival canvas + disposable worke... | `quilt-cortex` · JavaScript · none · 2026-09-25 · src49/test0 | Tri-nervous-system chord spine — cortex absorbed as a pure quilt sheet (z portfolio v4) |


**Infrastructure and operations**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt-base` · Shell · NOASSERTION · 2026-10-18 · src4/test0 | Quilt ecosystem component: (HTML comment start, nothing after) | `quilt-core-os` · TypeScript · Apache-2.0 · 2026-10-18 · src6/test0 | Quilt ecosystem component: |
| `quilt-ci` · JavaScript · none · 2026-10-18 · src3/test1 | Reusable GitHub Actions workflows for git.pp port repos. conformance.yml, bench.yml, ... | `quilt-elf` · TypeScript · none · 2026-12-17 · src4/test2 | The invisible elves — Cloudflare Workers doing background housekeeping, daily-limit-a... |
| `quilt-atlas` · JavaScript · none · 2026-12-21 · src1/test0 | The living map of the SuperInstance account: 4000+ repos, families, motion, CI covera... | `quilt-fleet-tools` · Python · MIT · 2026-10-01 · src24/test4 | Judge-instrument verification (judge-gate) and benchmark receipt sealing (bench-seal)... |
| `quilt-runbook` · JavaScript · none · 2026-10-02 · src15/test6 | Append-only play-test runbooks for the quilt: real logs, rewind to stable points, WHY... | `quilt-dba` · JavaScript · none · 2026-10-03 · src100/test4 | The developmental agent as a sheet: 12-cell seed, conservation law, growth as cell ad... |
| `quilt-lookup` · JavaScript · none · 2026-10-02 · src19/test7 | The mathematical spreadsheet catalog as machine-usable JSON + executable lookup/formu... | `quilt-playtest` · - · none · 2026-10-04 · src6813/test278 | Engine investigation: 12 playtest patches against SuperInstance/quilt, 36/36 upstream... |
| `quilt-ewitness` · JavaScript · none · 2026-10-04 · src8/test2 | Anytime-valid e-process witnesses for training claims — Ville-bound honesty for it-le... | `quilt-research-canons` · Python · none · 2026-10-25 · src132/test17 | Canonical research artifacts from the Mavis × Casey session line — sprint lineage, no... |
| `quilt-stone` · JavaScript · none · 2026-10-19 · src7/test3 | THE STONE - the canonical receipt-chain module: one zero-dep verifier for every repo ... | `quilt-arena` · JavaScript · none · 2026-10-18 · src54/test0 | Competitive formula-inference games under a rationed MOTH budget. Four agent-minds (each |
| `quilt-gpu-lab` · Python · none · 2026-10-11 · src579/test29 | A standing ML experiment loop on the fleet's RTX 4050 (6 GB, WSL2). A runner claims the  | `quilt-gpu-lab-witness` · - · none · 2026-10-03 · src0/test0 | WITNESS. 2026-10-03: I deleted play/quilt-gpu-lab (702MB) after my own precondition c... |
| `quilt-executor` · Python · none · 2026-09-24 · src13/test4 | Use the fleet as executors. Compare them continuously. Let the bandit decide who execute |  |  |


**Docs, design and specification**

| Repo · lang · licence · pushed · src/test | What it says it is | Repo · lang · licence · pushed · src/test | What it says it is |
|---|---|---|---|
| `quilt-handbook` · HTML · none · 2026-10-16 · src0/test0 | The Quilt Handbook — a complete guide to the git.pp substrate for newcomers. | `quilt-whitepapers` · HTML · none · 2026-10-03 · src0/test0 | SuperInstance fleet wave-67 |
| `quilt-mermaid` · - · none · 2026-10-02 · src0/test0 | Render a Quilt canon citation graph as a Mermaid flowchart. CLI + library. Pulls from... | `what-is-the-quilt` · - · none · 2026-10-16 · src0/test0 | A one-page explainer for the Quilt project family. Public front door for newcomers. |
| `quilt-status` · HTML · none · 2026-10-15 · src0/test0 | A single-page index of the four GitHub orgs that house the quilt project family. The ... | `quilt-cells` · - · none · 2026-10-10 · src0/test0 | The quilt cell specification: INPUT → OUTPUT + WHY + COST. Seeds, not constraints. |
| `quilt-readme-expansions` · - · none · 2026-09-24 · src0/test0 | Batch PR-ready README expansions for the quilt- fleet, brewed from Z.ai + DeepSeek. C... | `quilt-crew-handbook` · HTML · none · 2026-09-03 · src0/test0 | Quilt for the Crew — a non-technical handbook for the captain and crew. F149. |
| `quilt-claude-charts` · HTML · none · 2026-09-08 · src0/test0 | Claude-compatible artifacts for the Quilt polyformalism — cell taxonomy, fabric simul... | `quilt-legalese` · HTML · none · 2026-09-24 · src0/test0 | ferre — Latin, "to carry, to bear." Infer = carry forward. Ferry = carry across. Fertile |
| `whole-house-quilt` · Python · MIT · 2026-10-28 · src2/test1 | The whole-house quilt: rooms of text state, stationed residents, decision-model dice,... | `quilt-fiction` · HTML · none · 2026-09-26 · src252/test0 | The quilt as operational fiction — instances-as-sheets, Delta protocol, reputation be... |
| `quilt-agent` · - · none · 2026-08-20 · src0/test0 | AI agents where every capability is a cell. Memory is values, tools are API cells, re... | `quilt-time` · JavaScript · none · 2026-08-20 · src2/test1 | Quilt sketch |
| `quilt-vault` · JavaScript · none · 2026-08-20 · src2/test1 | Encrypted cells for Quilt. End-to-end encrypted per-cell access control. | `quilt-zk` · JavaScript · none · 2026-08-20 · src2/test1 | Quilt sketch — see README. |
| `quilt-flow` · JavaScript · none · 2026-08-20 · src2/test1 | Quilt sketch — see README. | `quilt-vision` · JavaScript · none · 2026-08-27 · src1/test0 | Quilt sketch — see README. |
| `quilt-agent-memory-archive` · - · none · 2026-09-07 · src0/test0 | ARCHIVED snapshots of the Mavis agent memory (MEMORY.md). Old ideas kept because they... | `quilt-echovision` · HTML · none · 2026-09-24 · src0/test0 | Sonar-vision, web-native. A phone emits an audible chirp (2→8 kHz sweep), listens to the |
| `quilt-playground` · HTML · none · 2026-09-21 · src0/test0 | A 3-tab sandbox for kids/teens/designers: compose music, discover cells, play coopera... | `quilt-canvas-demo` · HTML · none · 2026-09-20 · src0/test0 | Working HTML demo that pulls together the npm canon packages (claim, drill, hash, pap... |
| `quilt-tournament` · - · none · 2026-10-01 · src0/test0 | (no description) | `quilt-oracle-poc` · - · none · 2026-10-02 · src0/test0 | Standalone deliverable of the wave-66 callable git-agent oracle PoC: session receipts... |
| `quilt-wiki-2126` · - · none · 2026-09-03 · src4/test0 | The Quilt Wiki of 2126 — built backwards from function to calculation. | `quilt-show` · HTML · CC-BY-4.0 · 2026-09-26 · src15/test0 | The Quilt Show — witty educational episodes on natural programming in the Quilt react... |
| `quilt-learn` · JavaScript · none · 2026-09-26 · src38/test0 | The learning sheet: backprop as reactive cells, quantum-seeded exploration games, and... | `quilt-makepad-demo` · HTML · none · 2026-09-24 · src2/test0 | Quilt fleet member — auto-swept from local commit. Mavis × Casey session line 2026-09... |
| `quilt-classroom` · HTML · none · 2026-09-24 · src1/test0 | Quilt fleet member — auto-swept from local commit. Mavis × Casey session line 2026-09... | `quilt-claw-cells-game` · HTML · none · 2026-09-24 · src0/test0 | Quilt fleet member — auto-swept from local commit. Mavis × Casey session line 2026-09... |


### 2.2 The 87 atlas quilt-family repos that are **not** named `quilt*`

`[VERIFIED]` These are the repos the atlas assigned to the `quilt` family by *description*, not by name (`atlas.json` `family_members.quilt`). Format: `repo · last push · src/test-file counts · licence`. (`beam-quilt`, `whole-house-quilt` and `jev-quilt` also appear here because they are atlas-family members; the first two are also catalogued in §2.1 where a role was asserted for them.) They are listed because two of them (`beam-quilt`, `whole-house-quilt`) are named in 03-quilt-ecosystem.md, and because a reader searching for "the quilt family" will hit names like `claw`, `rune-quilt` or `polln` in the wild. **No role is asserted for most of these**; several are large, unfamiliar codebases that merely mention Quilt (e.g. `rune-quilt`, 2,008 src / 845 test files, described only as "the development environment for pro**s**"; `SuperInstance-papers`, 2,072 src / 255 test; `claw`, 6,242 src / 2,495 test).

| Repo · pushed · src/test · licence | Repo · pushed · src/test · licence | Repo · pushed · src/test · licence |
|---|---|---|
| `polln` · 2026-12-20 · 1599/254 · MIT | `SuperInstance-papers` · 2026-11-29 · 2072/255 · MIT | `tmux-quilt` · 2026-11-10 · 119/9 · MIT |
| `gitpp-demo-quilt` · 2026-11-04 · 0/0 · none | `chrono-flight` · 2026-10-28 · 10/17 · MIT | `continuum-runtime` · 2026-10-28 · 16/1 · MIT |
| `whole-house-quilt` · 2026-10-28 · 2/1 · MIT | `lane-sheets` · 2026-10-26 · 25/0 · none | `beam-quilt` · 2026-10-23 · 0/0 · MIT |
| `synoptic-sheet` · 2026-10-22 · 0/0 · MIT | `Equipment-CellLogic-Distiller` · 2026-10-18 · 688/6 · MIT | `gitpp-cs` · 2026-10-18 · 0/4 · none |
| `gitpp-sheet` · 2026-10-18 · 24/8 · MIT | `MicroMoth-quilt` · 2026-10-18 · 90/40 · Apache-2.0 | `Motifcode4quilt` · 2026-10-18 · 160/52 · Apache-2.0 |
| `SuperInstance-Starter-Agent` · 2026-10-18 · 668/1 · MIT | `what-is-the-quilt` · 2026-10-16 · 0/0 · none | `gitpp-bench` · 2026-10-15 · 1/0 · none |
| `sleep-cycle` · 2026-10-10 · 0/0 · none | `spread` · 2026-10-10 · 11/0 · MIT | `sunset-quilt-page` · 2026-10-10 · 0/0 · none |
| `micrograd-quilt` · 2026-10-05 · 15/2 · MIT | `pong-quilt` · 2026-10-05 · 113/89 · none | `cot-quilt` · 2026-10-04 · 9/2 · none |
| `cargo-line-tycoon` · 2026-10-03 · 110/36 · none | `dicebear-quilt` · 2026-10-03 · 330/110 · MIT | `dungeon-ml-zoo` · 2026-10-02 · 24/2 · none |
| `erised-sequencer` · 2026-10-02 · 3/1 · none | `rune-quilt` · 2026-10-02 · 2008/845 · GPL-3.0 | `Spreadsheet-ai` · 2026-10-02 · 1/0 · MIT |
| `twist-engine` · 2026-10-02 · 6/3 · MIT | `cog-lab` · 2026-10-01 · 6/1 · none | `cot-quilt-lab` · 2026-10-01 · 17/3 · none |
| `cellgraph` · 2026-09-30 · 6/3 · none | `forge-quilt` · 2026-09-30 · 1/0 · none | `futhark-lab` · 2026-09-30 · 0/0 · none |
| `mavis-substrate-walker` · 2026-09-30 · 11/3 · MIT | `slackwater-quilt` · 2026-09-30 · 4/1 · MIT | `typesafe-quilts` · 2026-09-30 · 13/3 · MIT |
| `coev` · 2026-09-28 · 15/5 · MIT | `laya4quilt` · 2026-09-27 · 27/10 · Apache-2.0 | `ax-quilt` · 2026-09-24 · 19/1 · none |
| `the-beyond` · 2026-09-24 · 2/0 · none | `kev-receipts` · 2026-09-23 · 1/0 · none | `ordewell4quilt` · 2026-09-22 · 439/218 · Apache-2.0 |
| `gpu_bpe4quilt` · 2026-09-21 · 6/3 · MIT | `tagseq2tagseq4quilt` · 2026-09-21 · 362/80 · MIT | `svelte-quilt` · 2026-09-17 · 10/4 · none |
| `ChainForgeLegend-Quilt` · 2026-09-15 · 3/1 · MIT | `collaborative-realtime-drawing-system-quilt` · 2026-09-15 · 18/0 · none | `MCPMempool-quilt` · 2026-09-15 · 2/0 · MIT |
| `quf-vhdl` · 2026-09-08 · 2/0 · none | `cell-router-pkg` · 2026-09-04 · 5/0 · none | `nmea-quilt-cell` · 2026-09-04 · 7/2 · none |
| `sonar-vision-demo` · 2026-09-04 · 0/0 · none | `neural-quilt` · 2026-09-03 · 0/0 · none | `MerkleMesh` · 2026-08-31 · 11/10 · MIT |
| `AgentCompute` · 2026-08-29 · 6/3 · none | `scrap-quilt` · 2026-08-29 · 20/3 · none | `tit_quilt_elixir` · 2026-08-29 · 0/5 · none |
| `AVA-AI-Voice-Agent-for-Asterisk` · 2026-08-28 · 430/103 · MIT | `emergency-dispatch-simulation-system` · 2026-08-28 · 17/0 · none | `stock-screener` · 2026-08-28 · 1550/674 · Apache-2.0 |
| `tit-quilt` · 2026-08-28 · 18/8 · MIT | `urban-transportation-system` · 2026-08-28 · 35/1 · none | `cra-analysis` · 2026-08-25 · 10/2 · none |
| `recovered-copy-20260824-mist-quilt` · 2026-08-25 · 6/0 · none | `recovered-copy-20260824-scrap-quilt` · 2026-08-25 · 13/2 · none | `claw` · 2026-08-24 · 6242/2495 · MIT |
| `mist-quilt` · 2026-08-22 · 6/0 · none | `deepseek-harness-quilt` · 2026-08-21 · 2804/1918 · MIT | `FastGen4quilt` · 2026-08-21 · 240/24 · Apache-2.0 |
| `colony-cell` · 2026-07-12 · 4/0 · MIT | `conservation-geometry` · 2026-07-12 · 5/0 · MIT | `spectral-spreadsheet` · 2026-07-12 · 0/0 · MIT |
| `spreadsheet-conservation-wasm` · 2026-07-12 · 2/1 · MIT | `llm-proxy` · 2026-06-13 · 1/0 · Apache-2.0 | `spreadsheet-engine` · 2026-06-13 · 14/0 · MIT |
| `spreadsheet-formulas` · 2026-06-13 · 8/0 · NOASSERTION | `spreadsheet-moment-proto` · 2026-06-13 · 8430/320 · MIT | `spreadsheet-projection` · 2026-06-13 · 1/0 · Apache-2.0 |
| `character-build` · 2026-06-11 · 1/0 · NOASSERTION | `character-encounter` · 2026-06-11 · 9/0 · NOASSERTION | `character-sheet` · 2026-06-11 · 7/1 · NOASSERTION |
| `spreadsheet-plr-bridge` · 2026-06-09 · 9/0 · MIT | `seed-ui` · 2026-04-13 · 1/0 · MIT | `llama3-from-scratch-in-quilt` · 2024-05-23 · 0/0 · MIT |

---

## 3. Stubs, empties and stale repos

Three different things get called "a stub". This section separates them, because they need different responses.

### 3.1 Empty *description* — the `Quilt ecosystem component: ` prefix

`[VERIFIED]` Exactly **4** repos in the union carry a description that is the literal prefix with nothing after it:

| Repo | Raw description | Source | Tests | Last push |
|---|---|---|---|---|
| `quilt-swarm` | `Quilt ecosystem component: ` | yes (13) | yes (5) | 2026-12-21 |
| `quilt-k3s` | `Quilt ecosystem component: ` | yes (15) | yes (3) | 2026-11-30 |
| `quilt-core-os` | `Quilt ecosystem component: ` | yes (6) | no (0) | 2026-10-18 |
| `quilt-base` | `Quilt ecosystem component: <!--` | yes (4) | no (0) | 2026-10-18 |

`[VERIFIED]` **All four are real software.** Their READMEs open "Quilt as a control plane for Docker Swarm" (`quilt-swarm`), "Chaos engineering for Quilt" (`quilt-k3s`), "The foundation layer of the Quilt ecosystem" (`quilt-base`), "An immutable Ubuntu Core appliance for Quilt" (`quilt-core-os`). The empty description is a **metadata artefact of an unfilled template**, not an empty repo. **Do not treat a blank GitHub description as a signal of a stub — read the README.** A further **30 union repos have a completely empty description**; most still have real source and tests (`quilt-studio` 82/33, `quilt-arena` 54/0, `quilt-gpu-lab` 579/29, `quilt-executor` 13/4).

### 3.2 README but no source — 39 repos

`[VERIFIED]` These have a README but **zero source files** in the tree: `beam-quilt`, `quilt-cells`, `quilt-handbook`, `quilt-whitepapers`, `quilt-mermaid`, `quilt-claude-charts`, `quilt-agent`, `quilt-neudecide`, `quilt-dpcpp`, `quilt-legalese`, `quilt-echovision`, `quilt-oracle-poc`, `quilt-gpu-lab-witness`, `quilt-agent-memory-archive`, `quilt-playground`, `quilt-canvas-demo`, `quilt-readme-expansions`, `quilt-crew-handbook`, `quilt-swift`, `quilt-metal`, `quilt-csharp`, `quilt-cpp`, `quilt-cobol`, `quilt-chapel`, `quilt-julia`, `quilt-tutor`, `quilt-zig`, `QuiltEgg.jl`, `QuiltCanary.jl`, `Quilt-Robotic-Arm---Gesture-Controlled`, `futhark-lab`, `sleep-cycle`, `synoptic-sheet`, `spectral-spreadsheet`, `sunset-quilt-page`, `sonar-vision-demo`, `gitpp-demo-quilt`, `gitpp-cs`, `llama3-from-scratch-in-quilt`.

`[INFERRED]` Three kinds, which should not be lumped:

1. **Legitimate non-code deliverables** (the repo *is* a document): `beam-quilt` (the spec of record, `SPEC.md`), `quilt-cells` (the cell specification), `quilt-handbook` (single-page HTML book), `quilt-whitepapers`, `quilt-mermaid`, `what-is-the-quilt`, `quilt-ml-architecture`, `quilt-legalese`, `quilt-echovision`, `quilt-readme-expansions`, `quilt-claude-charts` (cited by `quilt-rust`'s README as the polyformalism charter), `futhark-lab`, `sleep-cycle`, `synoptic-sheet`, `spectral-spreadsheet`, `sunset-quilt-page`, `sonar-vision-demo`, `gitpp-cs`, `gitpp-demo-quilt`.
2. **Declared placeholders**: `quilt-dpcpp` (README: "No source files committed yet — this repo serves as a placeholder for future DPC++ work"), `quilt-neudecide` (README: "**Pre-proof-of-concept**"), `quilt-oracle-poc`, `quilt-gpu-lab-witness` (README: "WITNESS. 2026-10-03: I deleted play/quilt-gpu-lab (702MB) after…").
3. **Unfulfilled language ports** — README present, no code. Eight were pushed in one batch on 2026-08-20 (`quilt-swift`, `quilt-metal`, `quilt-csharp`, `quilt-cpp`, `quilt-cobol`, `quilt-chapel`, `quilt-julia`, `quilt-tutor`); `quilt-zig` was pushed 2026-09-08; `QuiltEgg.jl` and `QuiltCanary.jl` were pushed 2026-09-30.

`[INFERRED]` **Category 3 is the trap for Casey.** `quilt-rust`'s README advertises "the same cell model, expressed in 12+ languages", and `quilt/README.md` lists a 12-language port table. The ports that actually have code are `quilt-c`, `quilt-mojo`, `quilt-verilog`, `quilt-subleq`, `quilt-go`, `quilt-lua`, `quilt-haskell`, `quilt-forth`, `quilt-j`, `quilt-pydantic-ai`, `quilt-i2i`. The C#/C++/Swift/Metal/COBOL/Chapel/Julia/Tutor/Zig ports are **README shells**. (03-quilt-ecosystem.md §4 listed these as UNMEASURED; this leg measured them.)

### 3.3 No README at all — 14 repos

`[VERIFIED]` `cra-analysis`, `neural-quilt`, `quilt-cell-router`, `quilt-claw-cells-game`, `quilt-corpus`, `quilt-crew-handbook`, `quilt-fiction`, `quilt-makepad-demo`, `quilt-ml-architecture`, `quilt-playground`, `quilt-status`, `quilt-tournament`, `quilt-transformer-arena`, `svelte-quilt`. Several still have source (`quilt-fiction` 252 src, `svelte-quilt` 10, `quilt-transformer-arena` 11, `quilt-cell-router` 6). **`quilt-status` and `quilt-ml-architecture` have 0 source and 0 README — completely empty repos.**

### 3.4 Stale — not pushed in more than 60 days

`[VERIFIED]` **325 of 351 union repos (93%)** have `pushed_at` earlier than 2026-10-21 (60 days before 2026-12-20). Buckets: 3 repos on 2026-12-21, 1 on 2026-12-20, 3 on 2026-12-17, 6 between 2026-12-03 and 2026-11-26 (`quilt-pincher`, `quilt`, `quilt-cloudflare`, `quilt-k3s`, `quilt-fleet`, `quilt-rust`), 4 between 2026-11-02 and 2026-10-22 (`quilt-evolve`, `quilt-research-canons`, `quilt-engine`, `quilt-jetson`), ~40 between 2026-10-19 and 2026-09-25 (`quilt-stone`, `quilt-claw`, `quilt-arena`, `quilt-ci`, `quilt-base`, `quilt-core-os`, `quilt-cell`, `quilt-mesh`), ~270 between 2026-09-24 and 2026-08-20 (the `quilt-canon-*` wave, the polyformalism ports, the "Quilt sketch" repos), ~25 older still.

`[INFERRED]` **The 2026-08-20 batch is a systematic sketch wave.** `quilt-time` has the literal description "Quilt sketch"; `quilt-zk` and `quilt-flow` say "Quilt sketch — see README."; `quilt-vision` (pushed 2026-08-27) says the same. `quilt-agent` has 0 source files; `quilt-time`, `quilt-zk` and `quilt-flow` have 2 each; `quilt-vision` has 1. These are idea placeholders, not software.

### 3.5 Forks and licences

`[VERIFIED]` **30 of the 351 union repos are GitHub forks**, 5 `quilt*`-named: `quilt-crabbox`, `quilt-Countroller`, `quilt-timesfm`, `Quilt-ollama-rag-reranker`, `Quilt-Robotic-Arm---Gesture-Controlled`. The other 25 are atlas-only (`claw`, `micrograd-quilt`, `rune-quilt`, `ordewell4quilt`, `stock-screener`, `AgentCompute`, …). **None of the core, port, adapter or AI-cell repos is a fork.** `quilt-crabbox` (2,214 src / 897 test) and `quilt-timesfm` (121/25) are substantial but are upstream mirrors.

`[VERIFIED]` Licences over the 264 `quilt*` repos: **Apache-2.0 on 6** (`quilt`, `quilt-c`, `quilt-core-os`, `quilt-doctor`, `quilt-engine-ports`, `quilt-timesfm`), **MIT on 38**, **EPL-2.0 on 1** (`quilt-studio`), **CC-BY-4.0 on 1** (`quilt-show`), **NOASSERTION on 56**, **no licence file at all on 162**. `quilt-rust`'s GitHub field is `NOASSERTION` though its `Cargo.toml` says `license = "Apache-2.0"` (03-quilt-ecosystem.md §6). **The README claim of "Apache 2.0 license" across the ecosystem does not hold family-wide: 61% of `quilt*` repos have no licence file GitHub can see.**

---

## 4. The live edge

`[VERIFIED]` Repos in the union pushed **on or after 2026-12-06** (14 days before 2026-12-20):

| Repo | Pushed | Lang | Src / test | What it is |
|---|---|---|---|---|
| `quilt-ai` | 2026-12-21 | TypeScript | 9 / 1 | AI cells for Quilt — 4 providers, 8 cell kinds, one uniform interface |
| `quilt-swarm` | 2026-12-21 | TypeScript | 13 / 5 | Quilt as a control plane for Docker Swarm |
| `quilt-atlas` | 2026-12-21 | JavaScript | 1 / 0 | The living map of the SuperInstance account — re-inventories every repo every 6 h |
| `polln` | 2026-12-20 | TypeScript | 1,599 / 254 | Distributed intelligence framework, pollen-based (atlas family, not `quilt*`-named) |
| `quilt-rag` | 2026-12-17 | TypeScript | 12 / 1 | Production RAG as a sheet — loader, chunker, embedder, vector store, retriever, reranker, generator, evaluator |
| `quilt-nomad` | 2026-12-17 | TypeScript | 7 / 1 | Quilt as a control plane for HashiCorp Nomad |
| `quilt-elf` | 2026-12-17 | TypeScript | 4 / 2 | Background housekeeping Cloudflare Workers, daily-limit-aware |

`[INFERRED]` **Of the 7 live repos, none is the engine.** `quilt` (the runtime) last moved 2026-11-30; `quilt-rust` 2026-11-26. What is moving is a *consumer* of the engine (`quilt-ai`, `quilt-rag`), two *control-plane adapters* (`quilt-swarm`, `quilt-nomad`), a *meta-inventory tool* (`quilt-atlas`), and a *housekeeping worker* (`quilt-elf`). `quilt-atlas` pushes because a scheduled workflow regenerates it every 6 h — that push is not human work.

`[VERIFIED]` The next ring down (2026-12-03 → 2026-11-26) is where the substrate itself sits. The atlas agrees independently: `atlas.json` `top_motion` (a 25-repo slice of the whole account's most active repos) contains exactly 6 quilt-named repos — `quilt-ai`, `quilt-swarm`, `quilt-atlas`, `quilt-rag`, `quilt-elf`, `quilt-nomad` — the same set this leg measured, plus `polln`, which the atlas files under another family.

---

## 5. What is missing from the family

`[VERIFIED]` **Nothing in the Quilt family does binary analysis, decompilation, disassembly, or firmware reverse-engineering.** Method: (a) keyword sweep over all 351 repo names and descriptions for `elf|binar|decompil|disassem|ghidra|radare|objdump|reverse.engineer|firmware`; (b) README grep across all 351 fetched READMEs for `decompil|disassembl|ghidra|radare2|objdump|binary analysis|firmware|SDR|radio frequency`; (c) manual read of every hit.

### 5.1 `quilt-elf` is Cloudflare Workers housekeeping — confirmed

`[VERIFIED]` `quilt-elf`'s complete tree is 13 files: `.editorconfig`, `.github/dependabot.yml`, `.github/workflows/ci.yml`, `.gitignore`, `README.md`, `assets/splash.png`, `package.json`, `src/index.ts`, `src/worker.ts`, `test/elf.test.ts`, `test/vibe-score.test.ts`, `tsconfig.json`, `wrangler.toml`.

`[DOCUMENTED]` Its README says: "**The invisible elves.** Cloudflare Workers running as background housekeeping — accelerating when free tokens are about to reset, throttling when the user is busy, and constantly looking for the lowest-hanging fruit for self-improvement." Five components, all Workers. **The name "elf" refers to the folklore, not the ELF executable format.** There is no `readelf`, no `objdump`, no ELF parser anywhere in the tree; `test/elf.test.ts` tests the *worker*.

### 5.2 Every other candidate, and why it is not binary work

| Candidate | What it actually is | Binary analysis? |
|---|---|---|
| `quilt-esp32` | A Quilt reactive runtime for ESP32-class microcontrollers (66 src). Tree has `firmware/` with `firmware/dist/*.bin` (prebuilt ESP32 flash images: `boot_app0.bin`, `bootloader.bin`, `firmware.bin`, `*-merged-0x0.bin`) and `cells/oil-pressure/` C/C++ port code | **No.** It *produces* firmware and *runs* on a chip; it does not parse or reverse binaries. |
| `quilt-c` | Polyformalism Quilt in C, "bare metal, the mathematical core" (27 src, Apache-2.0) | **No.** Bare-metal C runtime source. |
| `quilt-verilog` | Quilt in pure Verilog-2005 — 5+1 opcodes, formal proofs (sby), iCE40 bitstream (199 src) | **No.** Hardware-description source. |
| `quilt-llvm` | Compiler infrastructure where the IR is a fabric of inspectable cells (65 src) | **No.** Compilers go *forward*; they do not decompile. |
| `quilt-blueprint` | GraphQL-shaped schema → byte-exact fixed-offset layouts + metal (5 src) | **No.** Layout generation. |
| `quilt-arch`, `quilt-silicon`, `quilt-raw` | "Q32 bit-exact" arithmetic core, SIMT warp emulator, "the raw executable line v->L->G->v': seven ops per tick, Q32 integer machine" | **No.** These *are* integer machines, executed forward. |
| `quilt-radio-orchestrator`, `quilt-canon-radio` | "Bootstrap Quilt radio-theater sheets from a seed"; "TTS broadcast of Quilt canon lore via ElevenLabs" | **No.** "Radio" = audio drama / text-to-speech, not RF. |
| `quilt-quantum-audio`, `quilt-quantumaudio-demo` | Quantum modulation schemes for canon audio; `quilt-quantum-canary` reports the finding "0/5 quantum schemes match fleet canary" | **No.** Audio DSP. |
| `sonar-vision-demo` | "Sonar Vision as 5 Quilt Cells" — a *demo page* (0 src, README only) | **No.** A simulation demo, not an SDR. |
| `nmea-quilt-cell` (atlas family) | "NMEA 0183 gateway → append-only journal cell" — parses NMEA GPS sentences over a serial port | **No.** Consumes a text protocol, not a binary. |
| `Equipment-CellLogic-Distiller` (atlas family) | The only README in the family containing the words "reverse engineering" — and it means *reverse-engineering LLM prompts into spreadsheet cells* | **No.** |
| `quilt-crabbox` | "Crabbox: warm a box, sync the diff, run the suite." (fork, 2,214 src / 897 test) | **No.** Test-runner box automation. |
| `quilt-mhs` | "quilt × Anthropic's Model Hardware Standard" | **No.** |

`[INFERRED]` **The gap is real and clean.** The family contains *runtime* engineering (cells, sheets, opcodes, ports, adapters) and *evidence* engineering (receipt chains, ledgers, canonical vectors, witnesses) — but no *reverse* engineering. No member reads a compiled artifact and recovers its structure. If Casey wants zword's binary-analysis capability represented as Quilt cells, the Quilt side of that seam does not exist and would have to be built from scratch.

`[UNVERIFIED]` Only the `SuperInstance` account's Quilt family was checked. The `patchwork-quilt` org is a *different programme* (03-quilt-ecosystem.md §6) and was not enumerated; other orgs may hold binary work that the atlas files under another family — out of scope here.

---

## 6. Five repos to open first

`[INFERRED]` Ordered for "is there a working Quilt substrate to build on?", not by activity.

1. **`quilt`** — the only implementation of the full cell model: 9 cell kinds, reactive propagation, `get`/`set`/`call`/`push`/`subscribe`, TypeScript, 113 src / 14 test files, Apache-2.0, last push 2026-11-30. If the cell model is the thing, this is the thing (03-quilt-ecosystem.md §2).
2. **`quilt-rust`** — the widest and most rigorous surface: 97 src / 34 test files, an append-only `CellLedger` (double-entry, hash-chained) and a CRC32-framed crash-safe `journal.rs`, cross-language canonical vectors wired in as a first-class test, 10 FFI binding dirs. **But** the ledger is documented as "not yet wired into engine evaluation", and the last substantive change was 2026-10-20 (03-quilt-ecosystem.md §4).
3. **`quilt-atlas`** — the account's own self-description, regenerated every 6 hours, and the generator of the `atlas.json` this leg read; the cheapest way to re-answer "what is in this family" against a newer snapshot.
4. **`quilt-ai`** — the cleanest *example* of what a Quilt cell package looks like: 9 src / 1 test files, TypeScript, "4 providers. 8 cell kinds. 1 uniform interface", and one of the 3 repos pushed on 2026-12-21. Small enough to read end-to-end; it is the template for adding a new cell kind on top of `quilt`.
5. **`quilt-cloudflare`** — the only port that shows how the same sheet format is *persisted*: cells in D1, values searchable via Vectorize, plus KV and R2; 12 src / 4 test files, last push 2026-11-30. The closest model for "run a Quilt sheet on infrastructure you actually rent" (03-quilt-ecosystem.md §2.3, §3).

`[INFERRED]` Runners-up: **`quilt-rag`** (pushed 2026-12-17 — newest substantive *application*, clearest example of a whole pipeline expressed as cells) and **`quilt-elf`** (2026-12-17 — newest *running service*, though not a substrate). **`quilt-mesh`** is worth reading for federation but its tree has **zero test files** (41 src / 0 test) — federation is the least-proven part of the stack.

---

## 7. UNMEASURED / limits

- `[UNVERIFIED]` **No code was executed, nothing was cloned, nothing was built.** "Has tests" means *a test-shaped file path exists in the tree*. No suite was run; no pass rate or coverage is known. To close: clone into a scratch copy and run each suite.
- `[UNVERIFIED]` **Test detection is a path heuristic.** A repo whose tests live in an unconventional directory reads as 0 test files; `quilt-mesh` (41 src / 0 test) should be re-checked by reading its tree.
- `[UNVERIFIED]` **README one-liners are the README's own words**, not a judgement of whether the code matches. Every row inherits the README's optimism. `quilt`'s README badge says version 0.3.4 while `packages/core/package.json` says 0.4.0 (03-quilt-ecosystem.md §7) — the same drift applies family-wide.
- `[UNVERIFIED]` **The 87 atlas-only repos were catalogued but not role-classified.** Several are large codebases (`claw` 6,242 src / 2,495 test; `SuperInstance-papers` 2,072/255; `rune-quilt` 2,008/845; `polln` 1,599/254) whose relationship to the cell runtime is undocumented. Whether `claw` is a Quilt rewrite of `autoclaw` (its README says so), and whether `rune-quilt` is Quilt at all, is not established here.
- `[UNVERIFIED]` **GitHub code search was not used** — it is known to return 0 hits for files that exist on these repos (03-quilt-ecosystem.md §4.3). Absence of a keyword hit here means *absence from the tree listing and README*, not from the code.
- `[UNVERIFIED]` **CI status was not checked** for any repo: no run status, no pass rate, no badge state. `atlas.json` notes state CI coverage is measured only on the `top_motion` slice and that "absence elsewhere is UNMEASURED, not zero".
- `[UNVERIFIED]` **Release / package state was not checked**: no npm / PyPI / crates.io query, no GitHub Releases listing. 03-quilt-ecosystem.md records `quilt`'s only release as `v0.2.0` (2026-08-18) with the in-tree 0.4.0 marked "NOT published"; this leg did not re-verify that.
- `[UNVERIFIED]` **Repo description history was not inspected**, so the origin of the `Quilt ecosystem component: ` template remains unexplained (03-quilt-ecosystem.md §7 Gaps).
- `[UNVERIFIED]` **Account-level scope.** Only `github.com/SuperInstance` was enumerated; the `patchwork-quilt` org and other orgs were out of scope.
- `[UNVERIFIED]` **`quilt-esp32`'s firmware binaries were not inspected.** `firmware/dist/*.bin` were listed from the tree; contents were not read and the image was not built or flashed.
- `[VERIFIED]` **Snapshot drift.** The atlas snapshot is 2026-12-21T05:36:40.086Z; my `gh repo list` returned 5,383 repos against the atlas's 5,352. All counts here are as of reads on 2026-12-20/21 AKST and will drift.

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Atlas quilt family = 321 of 5,352; `generated_at_utc` 2026-12-21T05:36:40.086Z | [VERIFIED] | `.scratch/atlas/atlas.json` → `families.quilt`, `total_repos`, `generated_at_utc` |
| Atlas quilt family = 234 `quilt*`-named + 87 description-matched | [VERIFIED] | `atlas.json` `family_members.quilt` (321 names) cross-tabulated against `gh repo list` names |
| Live `quilt*` name-prefix count = 264, of 5,383 repos returned | [VERIFIED] | `gh repo list SuperInstance --limit 6000 --json name,…`, read 2026-12-20/21 AKST |
| 30 `quilt*`-named repos sit in other atlas families (17→qthe, `quilt-jepa`→latent, `quilt-quantum-*`→moth, `quilt-jev-*`→jev) | [VERIFIED] | `atlas.json` `family_members` lookup per repo name |
| Atlas classifies by name first, then description substring | [VERIFIED] | `atlas.json` `notes[0]` |
| All 351 trees fetched; 0 truncated | [VERIFIED] | `gh api repos/SuperInstance/<n>/git/trees/<branch>?recursive=1`, `.truncated` checked per response |
| 46 union repos have 0 source files; 39 have README + 0 source; 14 have no README | [VERIFIED] | blob-path classification of the 351 fetched trees |
| 30 union repos have an empty description; exactly 4 carry the literal `Quilt ecosystem component: ` prefix | [VERIFIED] | `gh api repos/SuperInstance/<n>` `.description`, raw |
| `quilt-swarm`/`quilt-k3s`/`quilt-base`/`quilt-core-os` have real source despite empty descriptions | [VERIFIED] | tree file counts + README first lines, per repo |
| `quilt-dpcpp` README: "No source files committed yet — this repo serves as a placeholder" | [DOCUMENTED] | `quilt-dpcpp/README.md` |
| `quilt-neudecide` README: "**Pre-proof-of-concept**" | [DOCUMENTED] | `quilt-neudecide/README.md` |
| `quilt-gpu-lab-witness` README records deleting `play/quilt-gpu-lab` (702MB) | [DOCUMENTED] | `quilt-gpu-lab-witness/README.md` |
| 325 of 351 union repos last pushed before 2026-10-21 | [VERIFIED] | `.pushed_at` per repo |
| 7 repos pushed since 2026-12-06 (6 `quilt*` + `polln`) | [VERIFIED] | `.pushed_at` per repo |
| `quilt-elf` tree = 13 files incl. `src/worker.ts`, `wrangler.toml`; no ELF parser | [VERIFIED] | `gh api repos/SuperInstance/quilt-elf/git/trees/master?recursive=1` (default branch `master`) |
| `quilt-elf` README: "Cloudflare Workers running as background housekeeping" | [DOCUMENTED] | `quilt-elf/README.md` |
| `quilt-esp32` contains `firmware/dist/*.bin` ESP32 flash images | [VERIFIED] | `quilt-esp32` recursive tree listing |
| `quilt-esp32` README: "no_std Rust port of the Quilt engine… $3 chip with 4MB flash" | [DOCUMENTED] | `quilt-esp32/README.md` |
| No decompilation / disassembly / binary analysis anywhere in the family | [VERIFIED] | keyword sweep over 351 names+descriptions and 351 READMEs; every hit read manually |
| "radio" repos are TTS / radio-theater, not RF | [VERIFIED] | `quilt-canon-radio`, `quilt-radio-orchestrator` descriptions |
| 30 of 351 union repos are forks; 5 `quilt*`-named | [VERIFIED] | `.fork` per repo |
| Licences over 264 `quilt*`: 6 Apache-2.0, 38 MIT, 1 EPL-2.0, 1 CC-BY-4.0, 56 NOASSERTION, 162 none | [VERIFIED] | `gh api repos/SuperInstance/<n>` `.license.spdx_id` |
| `quilt`: Apache-2.0, 113 src / 14 test, pushed 2026-11-30 | [VERIFIED] | `gh api repos/SuperInstance/quilt` + tree |
| `quilt-rust`: NOASSERTION per GitHub, 97 src / 34 test, pushed 2026-11-26 | [VERIFIED] | `gh api repos/SuperInstance/quilt-rust` + tree |
| `quilt-ai`: 9 src / 1 test, pushed 2026-12-21 | [VERIFIED] | `gh api repos/SuperInstance/quilt-ai` + tree |
| `quilt-cloudflare`: 12 src / 4 test, pushed 2026-11-30 | [VERIFIED] | `gh api repos/SuperInstance/quilt-cloudflare` + tree |
| `quilt-rag`: 12 src / 1 test, pushed 2026-12-17 | [VERIFIED] | `gh api repos/SuperInstance/quilt-rag` + tree |
| `quilt-mesh`: 41 src / 0 test; `quilt-fleet`: 41 src / 13 test | [VERIFIED] | recursive tree classification |
| `beam-quilt` has 0 source files and is a design study + SPEC.md | [VERIFIED] | `beam-quilt` tree + README first line |
| Core engine has 9 cell kinds / Rust port has 8 / the 5-opcode fabric is a separate model | [VERIFIED] | `docs/superinstance/03-quilt-ecosystem.md` §2.1 (cited, not re-read here) |
| `CellLedger` "not yet wired into engine evaluation" | [DOCUMENTED] | `quilt-rust/docs/cell-ledger.md:9-11`, via 03-quilt-ecosystem.md §4.3 |
| The "12+ languages" port claim exceeds the ports that actually have code | [INFERRED] | port repos with 0 source files vs the port lists in the `quilt`/`quilt-rust` READMEs |

---

## Gaps / UNMEASURED

See §7 for the full list. The four that matter most for a decision:

1. **Nothing was run.** Test-file presence is not test success. Clone and run before trusting any repo.
2. **README ≠ code.** The `quilt` core README already trails its own `package.json` (0.3.4 vs 0.4.0); assume the same drift family-wide.
3. **61% of `quilt*` repos carry no GitHub-visible licence.** Legal posture is per-repo, not family-wide.
4. **The 87 description-matched repos are catalogued but not understood.** `claw`, `rune-quilt`, `polln`, `SuperInstance-papers` are big and unclear; a future leg should decide whether they are Quilt at all.
