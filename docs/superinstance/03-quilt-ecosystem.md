# Quilt ecosystem — conceptual entry point

> Leg: quilt-ecosystem · Model: MiniMax-M3 · Date: 2026-12-20 (AKST) / 2026-12-21 (UTC) · zword SHA: 1d2f55f · Sources: GitHub API (read-only, authenticated as SuperInstance), `.scratch/atlas/atlas.json`, `.scratch/gh-readmes/`, local `/home/proart/fleet-*/quilt-engine` worktrees (read-only), `/home/proart/lm-wt/seedbank/lib-beam-quilt.md`
> Scope: what Quilt *is*, how its pieces relate, and which repo to open next. This leg did **not** inspect zword internals (another leg owns that) and did not run any build or test.

**Reading conventions.** `[VERIFIED]` = read directly from the artifact. `[DOCUMENTED]` = stated by a README/docs file only. `[INFERRED]` = reasoned from evidence. `[UNVERIFIED]` = could not check. Repo short names below (`quilt`, `quilt-rust`, …) all mean `github.com/SuperInstance/<name>`.

**Commit anchors used.** `quilt@main` = HEAD `1eaf45ec` (2026-11-26T02:27:31Z). `quilt-rust@main` = HEAD `01eb6abc` (2026-11-26T02:29:26Z). `quilt-engine@main` = HEAD `5f0a399f` (2026-10-28T23:13:01Z).

---

## TL;DR

- `[VERIFIED]` **Quilt is one idea, many repos**: a reactive, typed, cellular runtime. "A spreadsheet where every cell is a live, addressable capability. **The grid is the runtime**." (`quilt` repo description; identical wording in `quilt-rust` workspace `Cargo.toml:24`)
- `[VERIFIED]` **The runtime that actually runs today is the TypeScript `packages/core`** — `@superinstance/quilt-core`, in-tree version **0.4.0** (`quilt/packages/core/package.json:3`), HEAD `1eaf45ec`. The last *published* npm version per the README is **0.3.3**; the 0.4.0 commit is explicitly labelled "NOT published" (commit `108909de`, 2026-11-23). Only one GitHub release exists: `v0.2.0` (2026-08-18).
- `[VERIFIED]` **"9 cell kinds" and "5 opcodes" are different models, and both are real.** The TS core has a 9-member `CellKind` union (`quilt/packages/core/src/types.ts:150-159`). The Rust port has 8 (`quilt-rust/packages/core/src/types.rs:79-103`). The 5 opcodes (BIND/LINK/EFFECT/VIEW/TICK) are a *separate* smaller "cell fabric" in `quilt-rust/crates/quilt-polyformalism/src/lib.rs`. A design schema adds a **fourth** list of 13 kinds (`quilt/quilt-schema.json:135`).
- `[VERIFIED]` **No cell is a tile.** `tile` appears exactly once in all 15 core source files, as the substring of "volatile" (`quilt/packages/core/src/context.ts:107`). "Tile" belongs to sibling fleet/qthe families (`tile-chain`, `tile-compiler`, `mavis-tile-pipeline` in `atlas.json` `family_members`), not to the Quilt cell model.
- `[VERIFIED]` **Quilt persistence is strongest in Rust, absent in the TS core.** `quilt-rust/packages/core/src/ledger.rs` (50 KB) is an append-only hash-chained double-entry `CellLedger`; `journal.rs` (63 KB) is a CRC32-framed crash-safe journal with a power-yank recovery contract. The TS core has **zero** occurrences of "ledger" or "receipt" across all 15 source files. But `CellLedger` is "**not yet wired into engine evaluation**" (`quilt-rust/docs/cell-ledger.md:9-11`) [DOCUMENTED].
- `[VERIFIED]` **`quilt-engine` (Python) is a different project, not a Quilt runtime.** It implements the `beam-quilt` inter-process seam protocol — transmission envelopes, contracts, bookings, crossings, folds — with a deadband arbitration rule. Its own README names `beam-quilt` as "the spec (source of truth)".
- `[VERIFIED]` **quilt-engine version line is v0 → v0.1 → v0.2 → v0.3 → v0.3.1**, each a dated commit (2026-10-21 → 2026-10-28), ending with 96 passing tests and a CC1 referee audit whose findings F1–F6 were then fixed.
- `[VERIFIED]` **The live edge of the ecosystem is narrow and measurable.** In `atlas.json` (`generated_at_utc` **2026-12-21T05:36:40.086Z**), of 5,352 repos, 321 are quilt-family and only 6 quilt repos appear in the 25-repo `top_motion` slice: `quilt-ai`, `quilt-swarm`, `quilt-atlas`, `quilt-rag`, `quilt-elf`, `quilt-nomad`.
- `[DOCUMENTED]` **The Rust port is the widest surface in the ecosystem**: 55 `.rs` files, 10 binding directories covering 6 host languages (go, julia, lua, node, python, r — four of them ship both a native and a C-ABI variant), a wire protocol crate, WASM, ESP32 firmware, and cross-language canonical vectors.
- `[VERIFIED]` **"Quilt ecosystem component:" is a literal repo-description prefix** on `quilt-swarm`, `quilt-k3s`, `quilt-core-os` (and `quilt-base`, which continues with `<!--`) — the description body is empty.

---

## 1. What Quilt is

Quilt is a **reactive, typed, cellular runtime**: a system is described as a *sheet* of *cells*, each cell holding a value, a formula, a listener, or an outward-facing capability (an API call, an AI call, a sensor, a router, a program, a vector store), wired together by dependencies. One engine evaluates that graph — when a cell changes, every cell that depends on it is marked stale and recomputed lazily; when an effectful cell is called, it records what it did. The same sheet and the same engine are meant to run unchanged in a browser, on a server, on a Cloudflare Worker, on a Raspberry Pi, on a Jetson, and on an ESP32, so that the *description* of a system is portable even though its *execution* is not. Quilt's own framing: "A **cell** is a value, a formula, a listener, an API call, an AI call, a sensor, a router, a program, or a vector store. A **sheet** is a JSON document of cells with dependencies. An **engine** evaluates the sheet reactively" (`quilt/README.md`, "The point") [DOCUMENTED].

### Core concepts and where each is defined

| Concept | Definition as used by Quilt | Source of truth |
|---|---|---|
| **Cell** | A *socket*, not a value: a stable identity (`id`, dot-namespaced, opaque string) with a kind, a definition, a current value, dependency edges, and a per-context cache. "A cell is a SOCKET, not a value." | `quilt/packages/core/src/types.ts:42-45` (design note), `:397-421` (`Cell` interface) [VERIFIED] |
| **Cell kind** | The tagged-union discriminator that alone determines how the engine treats a cell (pull vs push, sync vs async, pure vs effectful). | `quilt/packages/core/src/types.ts:150-159` [VERIFIED] |
| **Sheet** | `SheetDef { id, title?, description?, version?, axes?{rows,cols}, cells: CellDef[] }` — the wiring diagram. Serialized as **YAML** (`yaml` package) and also JSON. | `quilt/packages/core/src/types.ts:455-464`; `parser.ts:1-40` [VERIFIED] |
| **Capability** | What a cell *is* when invoked: `call(id, input, ctx)` — "invoke a cell as a capability". A caller-context `column` is documented as "the 'what' (capability, property, model)". | `quilt/packages/core/src/engine.ts:447,440`; `types.ts:254` [VERIFIED] |
| **Runtime** | `QuiltEngine` — "holds the cell graph, tracks dependencies, propagates changes, and exposes the universal API: `get`, `set`, `call`, `push`, `subscribe`. Everything else (CLI, MCP, TUI, Web) is a view onto this engine." | `quilt/packages/core/src/engine.ts:9-14`; class at `:149` [VERIFIED] |
| **Reactive** | Dependency-graph propagation: on change, mark dependents `stale`, invalidate their caller-aware cache, walk dependents depth-first, check listener conditions, notify subscribers. "Pure cells are not auto-recomputed; they recompute lazily on the next get(). Effectful cells are NEVER auto-recomputed by upstream changes." | `quilt/packages/core/src/engine.ts:65-79` [VERIFIED] |
| **The grid is the runtime** | The repo's one-line thesis. The grid is not a view over the runtime; the grid *is* the runtime data structure, and the runtime is what gives the grid its meaning. | `quilt` repo description; `quilt-rust/Cargo.toml:24` [VERIFIED] |
| **Tile** | **Not a Quilt concept.** See TL;DR bullet 4. | — [VERIFIED] |
| **Addressing** | Cells are addressed by stable `id`, *not* by A1/B2 coordinates — "Coordinates are display-only… inserting/reordering cells never breaks references." `SheetDef.axes` carries optional row/column axes for display. | `quilt/packages/core/src/types.ts:42-45`, `:114`, `:455-464` [VERIFIED] |
| **Caller context** | `CallerContext { row, column, sheet, caller, trace[], identity{id,type,tags}, metadata, timestamp }` — travels with every call; the engine extends it as it descends, so routing and per-context memoization are possible. | `quilt/packages/core/src/types.ts:251-272` [VERIFIED] |

---

## 2. The cell model as implemented

### 2.1 Four taxonomies, one name

This is the single most important thing to get right before reading any Quilt repo, because "cell kind" means something different in each.

| # | Taxonomy | Where | Members |
|---|---|---|---|
| 1 | **Implemented TS core** (9) | `quilt/packages/core/src/types.ts:150-159` | `value`, `formula`, `api`, `program`, `sensor`, `listener`, `router`, `io`, **`ai`** |
| 2 | **Implemented Rust core** (8) | `quilt-rust/packages/core/src/types.rs:79-103` | same list **minus `ai`** |
| 3 | **Polyformalism "cell fabric"** (5 ops) | `quilt-rust/crates/quilt-polyformalism/src/lib.rs:69-76` | `BIND`, `LINK`, `EFFECT`, `VIEW`, `TICK` |
| 4 | **Design schema v0.6.0** (13) | `quilt/quilt-schema.json:135-150` | `number`, `string`, `boolean`, `array`, `object`, `formula`, `cell`, `sheet`, `elephant`, `steward`, `migratory`, `reading`, `echo` |

Notes, each verified:

- **Taxonomy 1 is the runtime.** `packages/core/src/cells/` contains exactly nine evaluator files — `value.ts`, `formula.ts`, `api.ts`, `program.ts`, `sensor.ts`, `listener.ts`, `router.ts`, `io.ts`, `ai.ts` — matching the union [VERIFIED].
- **Taxonomy 1's own docblock says "eight".** `types.ts:48` says "A cell is a tagged union of eight kinds", and the kind table at `types.ts:129-146` lists 8 rows (no `ai`). The union at `:150-159` has **9**. `quilt/docs/architecture.md` likewise says "Eight cell kinds". `quilt/README.md` says "9 cell kinds". **The union and the evaluator files are the authority; the prose is stale.** [VERIFIED]
- **Taxonomy 4 is a design document, not code.** `quilt-schema.json` declares `"version": "0.6.0"` and describes "the canonical, machine-readable definition of the Quilt cell model", including 8 *primitives* (`Z_in`, `Z_out`, `JEPA`, `DoubleEntry`, `Vibe`, `GC`, `Murmur`, `Graph`), 7 substrate layers, 8 abstraction levels, and 4 "impossibility proofs". **None of these primitives, layers or levels exist in `packages/core`** — the implemented core has 15 source files and no `JEPA`, no `DoubleEntry`, no `Murmur`, no `GC`. Treat taxonomy 4 as the *design target*, taxonomy 1 as the *shipped runtime*. [VERIFIED by full-tree comparison]
- **Taxonomy 3 is a different, smaller model.** It is the "polyformalism charter" protocol: a fabric of cells with *dials* and *neighbors*, canonical serialization `type(1) || id(8 LE) || dials(32 LE) || neighbors(8*N LE)`, FNV-1a 64-bit state hash, and five algebraic laws (BIND idempotence, LINK transitivity, EFFECT associativity, VIEW purity, TICK monotonicity — `quilt-rust/crates/quilt-polyformalism/src/lib.rs:211-245`). The README test cell (id=1, dials=[1..16], neighbors=[2,3,4]) hashes to `0xe435d91d6d92a1d8` (`quilt-rust/README.md`) [DOCUMENTED]. It shares the *word* "cell" with taxonomy 1 but has no `kind`, no `formula`, no `CallerContext`, and no dependency graph.

### 2.2 Kinds, triggers, purity — the table that decides behaviour

`types.ts:129-146` and `docs/architecture.md` agree on the semantics of the 8 core kinds [VERIFIED]:

| Kind | Trigger | Pure? | Async? | Effects? | `CellDef` fields | Evaluator file |
|---|---|---|---|---|---|---|
| `value` | never (static) | yes | no | no | `value` | `cells/value.ts` |
| `formula` | pull (dep changed) | yes | no | no | `expr` | `cells/formula.ts` |
| `api` | call | no | yes | yes (network/model) | `endpoint`, `method`, `headers` | `cells/api.ts` |
| `program` | call | no | yes | yes (any) | `code`, `language` | `cells/program.ts` |
| `sensor` | push (external) | no | no | no (read-only) | `source`, `rate`, `default` | `cells/sensor.ts` |
| `listener` | push (dep changed) | no | yes | yes (action) | `watch`, `condition`, `action` | `cells/listener.ts` |
| `router` | call | no | yes | no (delegates) | `rules` | `cells/router.ts` |
| `io` | push (external) | no | no | yes (bidirectional) | `port`, `direction` | `cells/io.ts` |
| `ai` | — | — | — | — | (not in the table) | `cells/ai.ts` |

The split the code cares about: **pure** (`value`, `formula`) recompute lazily and cache aggressively; **effectful** (everything else) are never auto-recomputed by upstream changes, must be called or pushed explicitly, and declare what they did via `CellValue.effects` — a tagged union of `network | storage | io | model | compute` (`types.ts:225-229`) [VERIFIED].

### 2.3 Addressing, evaluation, propagation, storage

- **Addressing.** `CellId = string` (`types.ts:114`), dot-separated by convention, treated as opaque by the runtime; the parser "does not enforce any particular naming convention". Stable across reordering, sheet splits, refactors. `CellRef` is a separate type, currently the same shape, reserved for range/conditional references. [VERIFIED]
- **Evaluation.** `get(id, ctx)` is **async** and returns a `CellValue` — never the raw value. `CellValue = { data, status, computedAt?, error?, effects? }`, where `status: "idle" | "computing" | "ready" | "error" | "stale"` (`types.ts:177`, `:197-207`). There is no separate "is it ready?" call; the status *is* the answer. [VERIFIED]
- **Propagation.** Depth-first from the changed cell: mark dependents stale → clear their cache → recurse → check each listener condition → notify external subscribers. Formula dependencies are auto-detected by scanning the expression; other kinds use the declared `deps` field. [VERIFIED]
- **Caching.** Per-context memoization keyed by a hash of `(row, column, identity, tags)` — the same cell can hold different cached values per context. `value` cells need no cache; `formula`/`api`/`program`/`router` cache by `contextKey`; `sensor`/`io`/`listener` are not cached (push-based). [VERIFIED]
- **Storage.** **The TS core has no persistence layer.** No ledger, no journal, no file store, no DB adapter; `packages/core/src` is 15 files, none of which mentions "ledger" or "receipt". Persistence is added by *port* repos instead: `quilt-cloudflare` persists cells in D1 ("every cell is persisted in D1, every value is searchable via Vectorize" — `quilt-cloudflare/README.md` [DOCUMENTED]); the Rust port adds `ledger.rs` + `journal.rs` in-core; `quilt-rust/packages/sdk` and the TS `packages/sdk` add a `FederatedArtifactStore` with hot/warm/cold tiers. [VERIFIED / DOCUMENTED]

---

## 3. Component map

All rows verified against the GitHub API on **2026-12-21 UTC** (`gh api repos/SuperInstance/<name>`); `pushed_at` is the repo's own field.

| Repo | Lang | pushed_at | Size | Role | What it is |
|---|---|---|---|---|---|
| `quilt` | TypeScript (repo lang: HTML) | 2026-11-30 | 15.4 MB | **Core runtime** | The engine. `packages/{core,cli,mcp,sdk,tui}`; 9 cell kinds; reactive evaluation. |
| `quilt-rust` | Rust | 2026-11-26 | 1.3 MB | **Core runtime (port)** | Rust port of the same engine + wire protocol + polyformalism fabric + FFI bindings + ESP32 firmware + WASM. |
| `quilt-cloudflare` | TypeScript | 2026-11-30 | 3.5 MB | **Port** | The runtime on Cloudflare Workers + D1 + Vectorize + KV + R2. |
| `quilt-jetson` | Rust | 2026-10-22 | 3.2 MB | **Port** | Runtime for NVIDIA Jetson: 8 cell kinds + vision, ROS2 bridge, axum+WS UI, SQLite history, federation via `quilt://` URIs. |
| `quilt-esp32` | Rust | not re-fetched | — | **Port** | `no_std` Rust for ESP32 (listed in `quilt/README.md`; this leg did not independently re-fetch it). |
| `quilt-codespace` | JavaScript | 2026-10-04 | 5.1 MB | **Port** | GitHub Codespace template running Quilt as a live federated runtime. |
| `quilt-fleet` | TypeScript | 2026-11-26 | 3.1 MB | **Control plane** | Orchestration across tiers: discovery, health, quorum, migration, auto-scaling. |
| `quilt-swarm` | TypeScript | **2026-12-21** | 3.4 MB | **Adapter / control plane** | Quilt sheet → Docker Swarm cluster. |
| `quilt-nomad` | TypeScript | 2026-12-17 | 2.9 MB | **Adapter / control plane** | Quilt sheet → HashiCorp Nomad job specs. |
| `quilt-k3s` | TypeScript | 2026-11-30 | 2.4 MB | **Adapter / control plane** | Chaos engineering on a 3-node K3s cluster in CI (5 failure scenarios). |
| `quilt-ai` | TypeScript | **2026-12-21** | 119 KB | **Specialized cells** | "4 providers. 8 cell kinds. 1 uniform interface." LLM/embedding/image/translation/sentiment/code cells. |
| `quilt-rag` | TypeScript | 2026-12-17 | 7.2 MB | **Specialized cells** | Production RAG as a sheet: loader, chunker, embedder, vector store, retriever, reranker, generator, evaluator. |
| `quilt-evolve` | TypeScript | 2026-11-02 | 6.2 MB | **Specialized cells** | Self-improvement loops: Generator → System → Judge → Mutator, at any scope. |
| `quilt-pincher` | TypeScript | 2026-12-03 | 3.0 MB | **Tool / product** | A reflex engine where every layer is a Quilt cell; three tiers (cloud/workstation/ESP32). |
| `quilt-claw` | TypeScript | 2026-10-18 | 259 KB | **Tool / product** | Quilt-native knowledge crew; agents, bus and store are all cells. |
| `quilt-elf` | TypeScript | 2026-12-17 | 2.9 MB | **Tool** | 5 background "elves" on Cloudflare Workers (context manager, resource tracker, backlog, dispatcher, audit loop). |
| `quilt-atlas` | JavaScript | **2026-12-21** | 2.3 MB | **Tool (meta)** | Re-inventories the whole SuperInstance account every 6 h and commits the diff. **This is the generator of `atlas.json`.** |
| `quilt-base` | Shell | 2026-10-18 | 2.3 MB | **Infrastructure** | Minimal, hardened, auto-rebuilding container base images. |
| `quilt-core-os` | TypeScript | 2026-10-18 | 6.8 MB | **Infrastructure** | Immutable Ubuntu Core appliance (snap, strict confinement). |
| `quilt-stone` | JavaScript | 2026-10-19 | 434 KB | **Infrastructure** | "THE STONE" — canonical receipt-chain verifier, zero deps, 42/42 sibling chains, 6 dialects. |
| `quilt-ci` | JavaScript | 2026-10-18 | 34 KB | **Tooling** | Reusable GitHub Actions workflows: `conformance.yml`, `bench.yml`, `release.yml`, `publish-guard.yml`. |
| `quilt-arena` | JavaScript | 2026-10-18 | 833 KB | **Experiment** | "E12 — THE PERCEPTION ARENA": competitive formula-inference games, 23/23 harness checks. |
| `quilt-engine` | Python | 2026-10-28 | 209 KB | **Different programme** | Reference implementation of `beam-quilt` seam protocol (see §5). |
| `beam-quilt` | (no primary lang) | 2026-10-23 | 571 KB | **Spec of record** | The design study + `SPEC.md` that `quilt-engine` implements. |
| `jev-quilt` | Python | 2026-10-25 | 10.8 MB | **Sibling programme** | "JEV for quilt as understood output": typed decision surfaces, hook-on-delta, bookkeeper WAL, last-mile projection. |
| `whole-house-quilt` | Python | 2026-10-28 | 110 KB | **Design corpus** | House-scale rooms of text state, stationed residents, decision-model dice, append-only ledger. **DESIGN PHASE.** |

### How they fit together

The architecture the `quilt` README draws is **six layers** (L1 hygiene → L8 ecosystem), with the first three as foundation [DOCUMENTED, `quilt/README.md` "The architecture"]. Mapping the fetched repos onto that:

1. **One engine, many surfaces.** `packages/core` holds the cell graph and the verbs; `packages/cli`, `packages/mcp`, `packages/sdk`, `packages/tui` are views onto it. `quilt/docs/architecture.md` says the same for the MCP server: "one per named cell — `cell__compass_heading`, `cell__model_router`" [DOCUMENTED]. Every port repo (`quilt-cloudflare`, `quilt-jetson`, `quilt-esp32`, `quilt-codespace`) re-hosts the *same sheet format* on different hardware.
2. **Specialized cells are separate packages, not engine features** — `quilt-ai` (AI kinds), `quilt-rag` (pipeline kinds), `quilt-evolve` (the loop). The core does not know about them.
3. **Control planes sit above the cell graph.** `quilt-swarm` and `quilt-nomad` are *sibling* adapters — "Both repos share the same Quilt cell mapping convention. Switching between them is a one-line change in your code" (`quilt-swarm/README.md` [DOCUMENTED]).
4. **Federation is a separate plane**: `quilt-fleet` orchestrates instances (discovery, quorum, migration); `quilt-mesh` is the broker-less CRDT mesh protocol; `quilt-jetson` reaches peers via `quilt://` URIs.
5. **Receipts and ledger live at the fleet level, not the cell level.** `quilt-stone` is a *repo-chain* receipt verifier (42 sibling chains), and `quilt-rust` `CellLedger` is a *per-cell* double-entry chain. The TS core has neither.
6. **The account is self-describing.** `quilt-atlas` regenerates the family/motion/CI map of all 5,352 repos every 6 hours and commits it — which is why `atlas.json` is a first-class artifact for any agent reading this account.

---

## 4. `quilt-rust` — the Rust port

**README one-liner**: "The Quilt cell-fabric runtime in Rust… the same cell model, expressed in 12+ languages, byte-exact compatible" (`quilt-rust/README.md`) [DOCUMENTED]. **Repo description**: "Rust port of Quilt — a reactive, typed, cellular runtime."

### 4.1 What is in it

Workspace `Cargo.toml` (`quilt-rust@main`) declares `version = "0.1.0"` (`:19`), `edition = "2021"`, `license = "Apache-2.0"`, and **12 members** (`:3-16`) [VERIFIED]:

| Directory | Contents | Notes |
|---|---|---|
| `packages/core` | `engine.rs` (36 KB), `journal.rs` (63 KB), `ledger.rs` (50 KB), `types.rs` (31 KB), `context.rs` (15 KB), `parser.rs` (12 KB), `error.rs` (5 KB), `lib.rs`, `cells/` (8 evaluators: api, formula, io, listener, program, router, sensor, value) | The real Rust engine. Exposes `get`/`set`/`call`/`push`/`subscribe`/`loadSheet`/`register`/`traces` (`engine.rs:146-532`) [VERIFIED]. |
| `packages/{cli,mcp,tui,web}` | Rust CLI, MCP server, TUI, web surface | Workspace members [VERIFIED] |
| `crates/quilt-wire` | `frame.rs`, `link.rs`, `peer.rs`, `seq.rs`, `tlv.rs`, `walks.rs` + `tests/{pty_loopback,roundtrip}.rs` | The wire protocol (frames, TLV, sequencing, peers) [VERIFIED] |
| `crates/quilt-polyformalism` | `src/lib.rs` (44 KB) + `tests/polyformalism.rs` | The **5-opcode fabric**: `BIND`/`LINK`/`EFFECT`/`VIEW`/`TICK`, FNV-1a 64 hash, 5 algebraic laws (`quilt-rust/crates/quilt-polyformalism/src/lib.rs:19-23, 69-76, 211-245`) [VERIFIED] |
| `crates/quilt-core-wasm` | `src/` + `tests/wasm_conformance.rs` | WASM build of the core [VERIFIED] |
| `crates/quilt-cabi` | `tests/abi_smoke.rs` | The C ABI surface [VERIFIED] |
| `crates/{federated-tinyml,field-edge-bridge,live-canon}` | — | Adjacent crates (fed-tinyml, field-edge bridge, live canon) [VERIFIED by tree] |
| `bindings/` | `go`, `go-cabi`, `julia`, `julia-cabi`, `lua`, `node`, `python`, `python-cabi`, `r`, `r-cabi` — 10 dirs covering **6** host languages (go, julia, lua, node, python, r; four of them ship both a native and a C-ABI variant) | Node uses `quilt-ffi.mjs`; each has a compat test (`golden_test.go`, `test_compat.py`, `test_compat.R`, `test_ffi.lua`, `test_compat.jl`) [VERIFIED] |
| `compat/` | `canonical-vectors.json` (13 KB), `golden.json` (4.8 KB), `canonical_vectors_test.rs`, `conformance_test.rs` (17 KB), `ports/canonical_vectors_test.py` | The **cross-language conformance** mechanism: shared canonical vectors every port must reproduce [VERIFIED] |
| `firmware/esp32-cell` | `test_quiltwire.c` | no_std ESP32 firmware [VERIFIED] |
| `experiments/selfimprove` | — | Self-improvement experiment [VERIFIED by tree] |
| `cortex/` | `agenda.md` only (1.3 KB) | Effectively a stub [VERIFIED] |
| `docs/` | 15 files incl. `cell-ledger.md` (14 KB), `bridge-cell-ledger.md`, `quilt-compat-contract.md` (17 KB), `ports-and-connections.md`, `c-abi.md`, `wasm-target.md`, `JOURNAL.md` | The design/contract documentation [VERIFIED] |
| `examples/` | 9 example sheets: `ab-test-router`, `agent-dashboard`, `boat-autopilot`, `chat-router`, `iot-dashboard`, `model-router`, `rate-limiter`, `sensor-anomaly`, `task-scheduler` | Each is a `sheet.yaml` [VERIFIED] |

### 4.2 Tests and conformance

- 55 `.rs` files (excluding `bindings/go`) [VERIFIED]. `LEGIBILITY.md` (2026-09-29) records "It ships 23 test file(s)" [DOCUMENTED].
- Test suites present: `packages/core/tests/{engine_integration.rs, examples.rs, journal_power_yank.rs}`, `compat/{canonical_vectors_test.rs, conformance_test.rs}`, `crates/quilt-wire/tests/{pty_loopback.rs, roundtrip.rs}`, `crates/quilt-polyformalism/tests/polyformalism.rs`, `crates/quilt-core-wasm/tests/wasm_conformance.rs`, `crates/quilt-cabi/tests/abi_smoke.rs` [VERIFIED].
- `packages/core/Cargo.toml` registers `[[test]] name = "quilt_compat_conformance" path = "../../compat/conformance_test.rs"` — i.e. the Rust core **runs the shared conformance suite** as its own test [VERIFIED].
- `journal_power_yank.rs` "truncates a journal at *every* byte offset and replays each prefix" — the recovery contract is pinned by test, not by assertion [DOCUMENTED, `journal.rs` header].

### 4.3 What is *not* done

- **`CellLedger` is not wired into the engine.** `quilt-rust/docs/cell-ledger.md:9-11`: "Status: working prototype (pure data structure + serde, 16 unit tests, `cargo test -p quilt-core`). **Not yet wired into engine evaluation**." [DOCUMENTED]
- **The Rust core has no `ai` cell kind** (`quilt-rust/packages/core/src/types.rs:79-103`) and `packages/core/src/cells/` has 8 evaluators, not 9 — the Rust port lags the TS core by one kind. [VERIFIED]
- **`packages/core/src/lib.rs`'s own status block is stale.** It says "🚧 Engine (`engine.rs`) — the runtime… This is the most important missing piece" and lists only 4 of 8 evaluators as done. The actual `engine.rs` is 851 lines with all five verbs implemented. **Do not trust `quilt-rust/packages/core/src/lib.rs:28-56` as a status report.** [VERIFIED]
- **The README describes only the 5-opcode fabric**, not the 8-kind engine — so the README and the crate contents describe two different products. [VERIFIED]
- GitHub code search for `todo!`/`unimplemented!`/`TODO` returns 0 — but **GitHub code search proved unreliable for these repos** (it also returns 0 for `ledger` in a repo that demonstrably has `ledger.rs`, and 0 for `CellKind` in the Rust source). Absence-of-hit is therefore **not** evidence of absence; only the file tree is. [VERIFIED methodology]

### 4.4 Relation to the TypeScript / Python sides, and last activity

- **To TypeScript**: a line-for-line port. The Rust `types.rs` mirrors the TS `types.ts` field-for-field; `engine.rs` mirrors `engine.ts` (same 5 verbs, same per-context caching, same `IndexMap<CellId, Cell>` / `RwLock` / `crossbeam-channel` design notes). The Rust engine is **synchronous at its core** — "The async boundary lives at the MCP server" (`engine.rs:34-38`) — whereas the TS `get`/`set`/`call` are `async`. [VERIFIED]
- **To Python**: no shared code. `quilt-engine` (Python) implements the *beam-quilt seam protocol*; `quilt-rust` implements the *cell runtime*. They share the word "cell" and nothing else. [VERIFIED]
- **Last activity**: HEAD `01eb6abc` (2026-11-26, a Dependabot bump of `parking_lot` 0.12→0.13). The last *substantive* commits are 2026-10-20 (`a9d78dde` "test: the shared canonical vectors, regenerated FROM THE NORMATIVE port") and 2026-09-27 (`f8c605f5` "ci: un-red main — rustfmt + clippy clean under -D warnings"). The last feature merge was 2026-09-16 (`bf17db20`, PR #10: "quilt-polyformalism 5+1+1+1+1 opcodes in Rust"). **Roughly 3 months of dependency-only churn since the last real change, as of 2026-12-21 UTC.** [VERIFIED]
- One GitHub release exists: `v0.2.0` (2026-08-18), same day as `quilt` one.

---

## 5. `quilt-engine` (Python) — a different programme

> **Do not conflate this with the cell runtime.** `quilt-engine` has nothing to do with `quilt@main` cell graph. It is the reference implementation of `beam-quilt` **spec of record** for coordinating sovereign peer processes.

**What it is** [VERIFIED from `quilt-engine@main` README + local worktree]: "A Python library implementing beam-quilt transmission envelope and Jev-pair seam arbitration: two processes, no shared memory, proposals evaluated comparatively with a deadband." Spec of record: `beam-quilt/SPEC.md` (v1.2, 2026-10-21). Companion repos named by the README: `beam-quilt` (design + spec), `continuum-runtime` (process supervision, out of scope), `chrono-tensor` (time/logging/flight-recorder, out of scope).

### 5.1 Vocabulary

From `beam-quilt/SPEC.md` and the code (`quilt_engine/`) [VERIFIED where code, DOCUMENTED where SPEC]:

| Term | Meaning | Where |
|---|---|---|
| **Patch** | A unit satisfying P1–P6: fixed envelope; contract `OUTPUT + WHY + COST`; standalone worth; **active log** (its own dated readings, never readable by another patch); **active ledger**; haltable. | SPEC §1; `quilt_engine/core/state.py:333` (`StateStore` — "One patch's active log + active ledger. Nobody else's (P4).") |
| **Transmission** | Tuple `{ payload, type, sender-profile, ending, cost-budget }`. Exactly one ending per transmission: MUTATE / MOVE / COPY / PROJECT; "COPY MUST never be a default". | SPEC §2; `quilt_engine/core/envelope.py:105` (`TransmissionEnvelope`) |
| **Crossing** | One transmission between two patches, crossed at a **seam**. A crossing is *booked by both sides* — a SEND by the sender, a RECEIVE by the receiver. | SPEC §3, P5; `quilt_engine/core/versioning.py:217,242` (`book_seam_send`, `book_seam_receive`) |
| **Booking** | The act of writing a `LedgerEntry` into a patch's own ledger. `StateStore.book(side, …)` is the single write path (append-only file, JSON lines). | `quilt_engine/core/state.py:399` |
| **Fold** | A derived view over the ledger, and nothing else: "The settled-payloads view: a fold of the ledger, nothing else. Only SETTLE entries contribute; open offers and disputes do not appear here." Positions are booked, never edited — the fold reads the latest record per version. | `quilt_engine/core/payload.py:425`; `state.py:247,264`; `versioning.py:24,32` |
| **Contract** | `(contract_id, contract_version)` where version is the **SHA-256 of the canonical statement** — computed, never typed. "a hand-typed version is unrepresentable". | `quilt_engine/core/contract.py`; V03-REPORT.md |
| **Deadband** | A pair of receiver parameters **(band, yaw-time)** around the receiver's expected course. Outcomes: `Hold` / `HoldWatch` / `Act(response)`. "There is **no `Abstain` outcome**." | SPEC §3 (Casey's ruling, 2026-10-21) |
| **Jev pair** | `SenderJev.project(envelope) -> profile` (describes; does not decide) and `ReceiverJev.evaluate(payload, profile, pool) -> decision` (decides *comparatively against the pool*, never by absolute threshold). | `quilt_engine/seams/{jev,pair}.py`; `pair.py:90` (`CrossingResult`), `:133` (`cross`) |
| **Versioning / revision** | v0.3 feature: revision-as-crossing, adoption across sovereign timing, superseded citations honoured under the cited version and flagged, revoked/unknown citations refused, per-book folds that never re-fold history. | `quilt_engine/core/versioning.py` |

### 5.2 Version history v0 → v0.3.1

Measured from the local worktree `/home/proart/fleet-cc2/quilt-engine` (branch `main`) and the published repo history [VERIFIED]:

| Version | Commit | Date | What it added | Tests |
|---|---|---|---|---|
| **v0** | `b36d67c` | 2026-10-21 | `TransmissionEnvelope` + `JevPair` with SPEC v1.1 deadband; sovereign log/ledger state; two-process demo. Ruling recorded by Casey: deadband = `(band, yaw-time)` pair, `Hold/HoldWatch/Act`, "abstain is inside-band behaviour, not an outcome". | 28 |
| **v0.1** | `9752895` | 2026-10-21 | Readings carry a **vector**: `trend` derived from the previous reading of the same cell; capped-horizon projection into the fog; projection use recorded in the seam log (or refused). | 42 |
| **v0.2** | `14842ca` | 2026-10-22 | **Payload-transfer agreement**: `payload` transmission kind with declared size + governing contract; two-phase OFFER/SETTLE booking (settle only on a matched pair; settled payloads become a ledger fold); `RECEIVE-DISPUTED` with computed hash and verbatim dispute crossing back; a corrected payload travels under a new id. | 60 |
| **v0.3** | `a54bb51` | 2026-10-22/23 | **Contract versioning**: version = sha256 of the pinned canonical statement; citation travels in the envelope and both books stamp what they applied; revision-as-crossing with a three-booking adoption cycle across sovereign timing; superseded citations honoured under the cited version and flagged; revoked/unknown citations refused; version-aware `agreed_crossings` with a distinct *skewed* category; per-book folds that never re-fold history. | 85 |
| **v0.3.1** | `f5a4cc5`/`5f0a399` | 2026-10-27/28 | Closes CC1 findings F1–F6 (§5.3). Also adds the DESIGN-V04 fog-prediction note (expectation-with-width readings, conformal calibration pools, bookable falsifiable predictions). | **96** |

Test counts are the numbers the commits themselves claim; the 96 is independently confirmed by counting `def test_` across `quilt-engine/tests/*.py` in the local worktree (11+5+9+7+17+14+8+25 = 96) [VERIFIED].

### 5.3 The CC1 audit and its F1–F6 findings

**Setup.** `CC1-AUDIT.md` is a referee audit by an independent read-only seat (`91a1b41`, 2026-10-23) of `quilt-engine` v0.3 (`a54bb51`), asking "were any §8 rulings smuggled in?". It ran its own probe (`cc1_probe.py`, scratch file at repo root) and reported **85 tests OK** — and then found defects that pass a green suite, "because no test covers concurrent proposals, refused-then-cited versions, multi-family or multi-peer books, or revoking a middle link."

Verdicts on §8: Q3 (label in identity) **CLEAN**, Q4 (revisability) **CLEAN**, Q1/Q6 **UNCLEAR**, Q2/Q5 **SMUGGLED**.

| Finding | One-line statement | Where fixed in v0.3.1 | Regression test |
|---|---|---|---|
| **F1** | A refused version still governs crossings | §2.4/§3.1 — `contract_state` exposes `refused`; `resolve_citation` refuses citations of versions this book refused (`citation_refusal="refused"`, divergence). A held-but-pending citation is still honoured under the cited version but now carries `divergence=True` — flagged, never silent. | `test_audit_f1_refused_version_never_governs`, `test_audit_f1_pending_citation_honoured_but_flagged` |
| **F2** | A concurrent fork resolves itself by order of arrival and stays hidden | §5.2 (vs §5.1) — `adopt_revision` refuses on an outstanding cross-proposer pending claim (`PendingSiblingError`); `receive_proposal` books a §5.2 **stand-off** (the peer's proposal held pending, answered `position="proposed"`); `receive_ack` never raises — refusals are booked, stand-offs complete nothing; the fold surfaces forks among *pending* claims and falls back to the **common predecessor of the tips**. | `test_audit_f2_concurrent_proposals_do_not_self_resolve`, `test_audit_f2_receive_ack_books_refusal_instead_of_raising` |
| **F3** | Revision state is per book, not per seam; adoption completes on an ack from any one peer | §2.2/§5.5 — `RevisionEntry.peer` (seam counterparty); state scoped by `contract_id` (strict) and `peer` (lenient); the ack peer must match the proposal SEND peer (mismatch → books the crossing, completes nothing, logs `ack_from_non_party`); a proposal from a peer outside the party set is refused — "no standing". | `test_audit_f3_unrelated_family_does_not_fork_the_seam`, `test_audit_f3_ack_from_non_party_completes_nothing`, `test_audit_f3_proposal_from_non_party_refused` |
| **F4** | A revocation record drops `supersedes` and breaks the chain walk | §3.1/§5.4 — `revoke_version` preserves `supersedes` (and label/seam peer) from the prior record, so a chain through a revoked middle link keeps the root superseded and its citations flagged. | `test_audit_f4_revocation_preserves_the_chain` |
| **F5** | Re-adopting a revoked version erases the revocation from the fold | §5.4 ("the scar") — `adopt_revision` refuses a revoked hash ("a re-proposal after a revocation is a new statement, not a restoration"); the fold counts a version with *any* revocation record as revoked. | `test_audit_f5_revocation_not_erasable_by_readoption` |
| **F6** | Revocation is unilateral in code | §5.4 — `send_revocation`/`receive_revocation` book the `contract/revocation` crossing and the record on **both** books; `revoke_version` is marked local-only with the bilateral path named as the seam-level API. | `test_audit_f6_revocation_is_bilateral` |

`FIX-REPORT.md` maps *finding → spec section → fix → test* and **flags the §5.1/§5.2 conflict for the author** rather than resolving it unilaterally [VERIFIED].

### 5.4 Where this lives

The local worktrees are the same repo at different commits: `fleet-cc1` @ `a54bb51` (v0.3), `fleet-cc2` @ `5f0a399` (v0.3.1, most advanced), `fleet-f1` @ `14842ca` (v0.2), `fleet-f3` @ `9752895` (v0.1), `fleet-f6` @ `1336adf` (design note only), `fleet-f10` @ `91a1b41` (post-audit), plus `fleet-f12` and `fleet-m1` [VERIFIED via `git log --oneline` / `git rev-parse`]. The published repo `SuperInstance/quilt-engine` carries `CC1-AUDIT.md`, `FIX-REPORT.md`, `DESIGN-V03-contract-versioning.md` (46 KB) and `DESIGN-V04-fog-prediction.md` (71 KB), last pushed 2026-10-28T23:13:18Z [VERIFIED].

---

## 6. Naming and organisation conventions

| Convention | Evidence |
|---|---|
| **Repo name = `quilt-<role>`** | `quilt-core-os`, `quilt-base`, `quilt-cloudflare`, `quilt-jetson`, `quilt-swarm`, `quilt-nomad`, `quilt-k3s`, `quilt-ai`, `quilt-rag`, `quilt-evolve`, `quilt-elf`, `quilt-claw`, `quilt-pincher`, `quilt-fleet`, `quilt-atlas`, `quilt-stone`, `quilt-ci`, `quilt-arena`. [VERIFIED] |
| **"Quilt ecosystem component: " as a literal description** | `quilt-swarm`, `quilt-k3s`, `quilt-core-os` have the description `"Quilt ecosystem component: "` (trailing space, empty body); `quilt-base` has `"Quilt ecosystem component: <!--"`. [VERIFIED] |
| **README house style** | ASCII banner + one-line blockquote thesis + badge row (`license`, `version`, `tests`, `node`, `typescript`), then "✦ Why this exists", "✦ The philosophy", "✦ Concrete proof", "✦ How it fits in the ecosystem", "✦ License". Verified across `quilt`, `quilt-swarm`, `quilt-nomad`, `quilt-k3s`, `quilt-base`, `quilt-core-os`, `quilt-elf`, `quilt-rag`, `quilt-fleet`, `quilt-pincher`. [VERIFIED] |
| **Apache 2.0, one LICENSE per repo** | Badges claim Apache-2.0; `quilt/LICENSE` is 11,951 bytes (full text, not a short notice — fixed in `4f2f30cc`). `quilt-rust` GitHub license field is `NOASSERTION`, i.e. GitHub could not classify it, though the tree has an 11,841-byte `LICENSE` and `Cargo.toml` says `license = "Apache-2.0"`. [VERIFIED] |
| **CI: one `ci.yml` per repo** | `quilt` (+`publish-rubygems.yml`), `quilt-rust`, `quilt-ai`, `quilt-swarm`, `quilt-elf`, `quilt-nomad`, `quilt-rag`, `quilt-fleet` (+ `release.yml`), `quilt-cloudflare`, `quilt-evolve`, `quilt-pincher` (+ `publish.yml`), `quilt-jetson` (+ `release.yml`, `ci-trigger-guard.yml`); `quilt-k3s` instead uses `chaos-ci.yml`. [VERIFIED] |
| **Reusable workflows live in `quilt-ci`** | `conformance.yml` (3,925 B), `bench.yml`, `release.yml`, `publish-guard.yml`, plus `guard/`, `test/`, `examples/` and `check-workflow-paths.py`. Description: "Drop them in .github/workflows/". [VERIFIED] |
| **Same engineering bar** | "Every repo at every layer cross-references the others. Every repo has the same engineering bar: Apache 2.0 license, GitHub Actions CI, CODEOWNERS, SECURITY.md, Dependabot, ESLint." (`quilt/README.md`) [DOCUMENTED — verified for LICENSE/CODEOWNERS/SECURITY.md/`.github` on `quilt` and `quilt-rust`] |
| **Versions are in-tree, not just on npm** | `quilt/packages/core/package.json` = 0.4.0; a single commit (`108909de`) "version: unified 0.4.0 across all five packages (NOT published)". Each package carries its own `LICENSE` + `README.md` (`packages/{cli,mcp,tui}` each have a 720–3,164 B README). [VERIFIED] |
| **The `patchwork-quilt` org is a *different* programme** | Created 2026-10-03; 9 public repos per the API, 11 returned by `gh repo list --limit 100`; content is `git.pp` / `stitch` — "A tiny ledger primitive for accountable agent state: 11 stitches, a per-tenant surprise budget…". It shares the "patchwork" *name* with `beam-quilt`, not the cell runtime. [VERIFIED] |

---

## 7. Current motion

**Measurement date: 2026-12-21 UTC.** Two independent sources: `atlas.json` (`generated_at_utc` **2026-12-21T05:36:40.086Z**, 5,352 repos, 54 pages, pagination cap *not* hit) and direct `gh api repos/...` `pushed_at` queries on the same day.

**Account shape** (`atlas.json`, `generated_at_utc` 2026-12-21T05:36:40.086Z) [VERIFIED]:

| Family | Repos |
|---|---|
| other | 2,839 |
| fleet | 1,622 |
| qthe | 466 |
| **quilt** | **321** |
| jev | 60 |
| moth | 25 |
| latent | 19 |

Of the 321 quilt-family repos, 266 are classified by *name* and 55 by *description* only. The atlas is explicit that CI coverage "is measured only on the top_motion slice… absence elsewhere is UNMEASURED, not zero".

**Most-recently-pushed quilt repos** (from `atlas.json` `top_motion` — only 6 of the 25 entries are quilt-named, so this slice is a *sample of the most active 25 repos*, not of the quilt family):

| Repo | pushed_at (atlas) | size | CI |
|---|---|---|---|
| `quilt-ai` | 2026-12-21T04:44:29Z | 119 KB | `ci.yml` |
| `quilt-swarm` | 2026-12-21T04:11:38Z | 3,412 KB | `ci.yml` |
| `quilt-atlas` | 2026-12-20T21:34:47Z | 2,327 KB | `atlas.yml` |
| `quilt-rag` | 2026-12-17T16:23:55Z | 7,150 KB | `ci.yml` |
| `quilt-elf` | 2026-12-17T04:33:41Z | 2,870 KB | `ci.yml` |
| `quilt-nomad` | 2026-12-17T01:33:39Z | 2,941 KB | `ci.yml` |

**Dormant-looking, with dates** (direct `gh api` `pushed_at`, 2026-12-21 UTC):

| Repo | pushed_at | Idle approx. |
|---|---|---|
| `quilt` (core) | 2026-11-30 | 3 weeks |
| `quilt-cloudflare` | 2026-11-30 | 3 weeks |
| `quilt-k3s` | 2026-11-30 | 3 weeks |
| `quilt-fleet` | 2026-11-26 | 4 weeks |
| `quilt-rust` | 2026-11-26 | 4 weeks |
| `quilt-pincher` | 2026-12-03 | 2.5 weeks |
| `quilt-evolve` | 2026-11-02 | 7 weeks |
| `quilt-jetson` | 2026-10-22 | 8 weeks |
| `quilt-engine` | 2026-10-28 | 8 weeks |
| `jev-quilt` | 2026-10-25 | 8 weeks |
| `beam-quilt` | 2026-10-23 | 8 weeks |
| `whole-house-quilt` | 2026-10-28 | 8 weeks |
| `quilt-claw` | 2026-10-18 | 9 weeks |
| `quilt-base` | 2026-10-18 | 9 weeks |
| `quilt-core-os` | 2026-10-18 | 9 weeks |
| `quilt-ci` | 2026-10-18 | 9 weeks |
| `quilt-arena` | 2026-10-18 | 9 weeks |
| `quilt-stone` | 2026-10-19 | 9 weeks |
| `quilt-mesh` | 2026-09-25 | 11 weeks |
| `quilt-vision` | 2026-08-27 | 15 weeks |
| `quilt-live`, `quilt-agent`, `quilt-time`, `quilt-vault`, `quilt-zk`, `quilt-flow` | 2026-08-20 | 4 months |

**Reading of this.** The core engine (`quilt`) and its Rust port have been **quiet for about a month while the leaf/control-plane repos moved in the last 4 days**. Two independent signals point the same way: the README badge says `version-0.3.4` while `package.json` says `0.4.0`; and the README says "the latest published release (0.3.3). The repository carries 0.3.4, which will be the next publish" while a later commit set all five packages to `0.4.0` and marked it "NOT published". **The core's own docs trail its code.** [VERIFIED]

---

## 8. What Quilt offers that a tool like zword lacks

**This section states Quilt capabilities with citations. It does not evaluate zword** — zword internals were not inspected by this leg, and the gap-mapping below is explicitly `[INFERRED]`.

| Capability | Quilt concrete mechanism | Source |
|---|---|---|
| **Persistence as a substrate** | `CellLedger`: per-cell, append-only, hash-chained, **double-entry** record of every input→output transaction, with **imbalance (surprise / prediction-error) recorded as a first-class value**. The journal adds CRC32-framed, SHA-256-linked crash-safe storage whose recovery contract is "either replays clean to the last complete frame or reports the tear honestly — no case produces a silent wrong state". | `quilt-rust/packages/core/src/{ledger.rs,journal.rs}` [VERIFIED] |
| **Reactive recompute** | Dependency graph + depth-first propagation + per-context memoization; effectful cells never auto-recompute. Formula dependencies are auto-detected from the expression. | `quilt/packages/core/src/engine.ts:65-90`; `docs/architecture.md` [VERIFIED] |
| **Addressing** | Stable opaque `CellId` over a `SheetDef` with optional row/column `axes`; survives reordering and sheet splits. | `quilt/packages/core/src/types.ts:114,455-464` [VERIFIED] |
| **Ledger / receipts** | Two distinct, non-overlapping layers: **cell-level** (`CellLedger`) and **repo-chain level** (`quilt-stone`: "one zero-dep verifier for every repo chain", 42/42 sibling chains, 6 dialects, "stone-v1 forward format, tamper-evidence proven"). Plus the `quilt-evolve` and `quilt-elf` audit loops. | `quilt-stone` repo description + README; `quilt-rust/docs/cell-ledger.md` [VERIFIED / DOCUMENTED] |
| **A visual grid** | `SheetDef.axes` (rows/cols) is the data model of the grid; `quilt-ide-playground.html` (32 KB) and the `demo/`, `landing/` pages render sheets; the README gallery shows the sheet as a grid of lit addresses. | `quilt/packages/core/src/types.ts:460-463`; `quilt/` tree [VERIFIED / DOCUMENTED] |
| **One description, many substrates** | Same sheet format on Workers/D1/Vectorize, Jetson/ROS2/TensorRT, ESP32 (`no_std`), Codespaces, Raspberry Pi; `quilt-mesh` for broker-less CRDT federation; `quilt-fleet` for discovery/quorum/migration. | `quilt-cloudflare`, `quilt-jetson`, `quilt-esp32`, `quilt-codespace`, `quilt-mesh`, `quilt-fleet` READMEs [DOCUMENTED] |
| **Cross-language byte-exact conformance** | `compat/canonical-vectors.json` + `compat/golden.json`, a shared conformance suite wired as a first-class Rust test, and FFI bindings for 6 host languages. | `quilt-rust/compat/`, `quilt-rust/packages/core/Cargo.toml` `[[test]]` [VERIFIED] |

**Where the "missing substrate" thesis bites** `[INFERRED]`, and flagged as such: the pattern Quilt offers and a reverse-engineering tool does not obviously have is *a persisted, replayable, double-entry account of what a component observed and did* — a `CellLedger` per artifact, a hash chain across artifacts (`quilt-stone`), and a declarative sheet that can be re-evaluated rather than re-derived. **The comparison against zword was not performed here**; the claim is only that Quilt provides these mechanisms, cited above.

**Counter-weights a reader should carry** [VERIFIED]: the TS core has **no** ledger or persistence at all; `CellLedger` is "not yet wired into engine evaluation"; the Rust port lacks the `ai` cell kind; and the design schema (`quilt-schema.json` v0.6.0 — 13 kinds, 8 primitives, 51 bridges) describes a system that is **not** what `packages/core` implements. Quilt's substrate is a strong idea with a partially-built body.

---

## 9. Glossary

| Term | Meaning | Source |
|---|---|---|
| **Cell** | The unit: a stable id + kind + definition + current value + dependency edges. A *socket*, not a value. | `quilt/packages/core/src/types.ts:397-421` |
| **Cell kind** | The discriminator deciding evaluation semantics (9 in TS, 8 in Rust). | `types.ts:150`; `quilt-rust/.../types.rs:79` |
| **Sheet** | `SheetDef`: id + optional axes + `cells: CellDef[]`. The wiring diagram; YAML or JSON on disk. | `types.ts:455-464`; `parser.ts` |
| **Capability** | A cell invoked via `call()`; also what `CallerContext.column` names. | `engine.ts:447`; `types.ts:254` |
| **Runtime** | `QuiltEngine`: the cell graph + propagation + the verbs `get`/`set`/`call`/`push`/`subscribe`. | `engine.ts:9-14,149` |
| **Reactive / propagation** | Mark dependents stale → invalidate cache → recurse → fire listeners → notify subscribers. | `engine.ts:65-79` |
| **The grid is the runtime** | The thesis: the grid (sheet) is not a picture of the runtime, it *is* the runtime substrate. | repo descriptions |
| **Caller context** | `{row, column, sheet, caller, trace, identity, metadata, timestamp}` — propagated, extended, and hashed for caching. | `types.ts:251-272` |
| **Per-context memoization** | Same cell + different context ⇒ different cached value; key = hash of (row, column, identity, tags). | `engine.ts:81-90`; `types.ts:407-411` |
| **Effect** | A tagged union `network\|storage\|io\|model\|compute` declared by effectful cells on the resulting `CellValue`. | `types.ts:225-229` |
| **Status** | `idle\|computing\|ready\|error\|stale` — carried by the value; no separate readiness call. | `types.ts:177` |
| **Pure vs effectful** | Pure (`value`, `formula`) recompute lazily and cache hard; effectful never auto-recompute. | `types.ts:48-55,129-146` |
| **Router rule** | `{when, route}`; first match wins; route may be a cell id, `{cell, with}`, `{model}`, or `{value}`. | `types.ts:301-306` |
| **Polyformalism** | The effort to express the *same* cell model in many languages, with byte-exact canonical vectors proving equivalence. | `quilt-rust/README.md`; `quilt-schema.json` `polyformalism` |
| **BIND / LINK / EFFECT / VIEW / TICK** | The 5-opcode fabric: set dials (idempotent) / add an undirected edge / propagate dial[0] to neighbours / read dials / advance all dials by 1. | `quilt-rust/crates/quilt-polyformalism/src/lib.rs:69-76` |
| **Patch** | (beam-quilt programme) a unit with a fixed envelope, an `OUTPUT+WHY+COST` contract, its own log and ledger, and the ability to be halted. | SPEC §1 |
| **Transmission** | `{payload, type, sender-profile, ending, cost-budget}`; one ending per transmission (MUTATE/MOVE/COPY/PROJECT). | SPEC §2 |
| **Seam / crossing** | The boundary between two patches; one crossing = one transmission; booked by both sides (SEND + RECEIVE). | SPEC §3, P5 |
| **Booking** | Writing a `LedgerEntry` into a patch's own append-only ledger. | `quilt_engine/core/state.py:399` |
| **Fold** | A derived view over a ledger — nothing else. Never re-folds history; shows forks rather than hiding them. | `quilt_engine/core/payload.py:425`; `versioning.py:914-932` |
| **Deadband (band, yaw-time)** | Receiver tolerance around its expected course; outcomes `Hold`/`HoldWatch`/`Act`. No `Abstain`. | SPEC §3 |
| **Jev pair** | `SenderJev` (projects a profile) + `ReceiverJev` (decides comparatively against the pool). | `quilt_engine/seams/` |
| **Double entry** | Every ledger entry pairs an input posting with an output posting. | `quilt-rust/.../ledger.rs` |
| **Imbalance** | Surprise / prediction-error, recorded as a first-class value. | `quilt-rust/.../ledger.rs` |
| **Stone / receipt chain** | Fleet-level hash-chained record of what a repo did, verifiable across 6 dialects. | `quilt-stone` README |
| **Atlas / family / motion** | `quilt-atlas` generated map of the account: family classification, top-motion slice, CI coverage. | `atlas.json` |
| **Control plane** | A Quilt sheet that compiles to an orchestrator desired state (Swarm, Nomad). | `quilt-swarm`, `quilt-nomad` |

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Quilt = "A spreadsheet where every cell is a live, addressable capability. The grid is the runtime." | [VERIFIED] | `gh api repos/SuperInstance/quilt` `.description` (2026-12-21 UTC) |
| Core runtime is TS `packages/core`, version 0.4.0 in-tree | [VERIFIED] | `quilt/packages/core/package.json:3` @ `1eaf45ec` |
| 0.4.0 not published; 0.3.3 is last published; only release is v0.2.0 | [VERIFIED] | commit `108909de`; `quilt/README.md`; `gh api repos/SuperInstance/quilt/releases` |
| TS core has 9 cell kinds (`types.ts:150-159`); 9 evaluator files | [VERIFIED] | `quilt/packages/core/src/types.ts:150-159`; `.../src/cells/` listing |
| Docs say "eight" / "Eight cell kinds" — stale vs the union | [VERIFIED] | `types.ts:48,129-146`; `quilt/docs/architecture.md` |
| Rust core has 8 kinds (no `ai`); 8 evaluators | [VERIFIED] | `quilt-rust/packages/core/src/types.rs:79-103`; `.../src/cells/` listing |
| 5-opcode fabric is a separate model with 5 algebraic laws | [VERIFIED] | `quilt-rust/crates/quilt-polyformalism/src/lib.rs:19-23,69-76,211-245` |
| Design schema declares 13 kinds, 8 primitives, 51 bridges, v0.6.0 | [VERIFIED] | `quilt/quilt-schema.json:7,135-150,160-170` |
| Schema primitives/layers do not exist in `packages/core` | [VERIFIED] | full comparison of all 15 files in `quilt/packages/core/src` |
| "tile" is not a Quilt concept (1 hit, in "volatile") | [VERIFIED] | `quilt/packages/core/src/context.ts:107`; full-tree grep of 15 core files |
| No "ledger"/"receipt" anywhere in the TS core | [VERIFIED] | full-tree grep of all 15 files in `quilt/packages/core/src` |
| Propagation algorithm, caching strategy, lifecycle | [VERIFIED] | `quilt/packages/core/src/engine.ts:41-90` |
| `CellValue` = {data, status, computedAt?, error?, effects?}; 5 status values | [VERIFIED] | `types.ts:177,197-207` |
| `CallerContext` fields; `column` = "the 'what' (capability, property, model)" | [VERIFIED] | `types.ts:251-272` |
| Cells addressed by stable id, not coordinates | [VERIFIED] | `types.ts:42-45,114` |
| Rust engine implements the full verb surface (`load_sheet`, `register`, `get`, `set`, `call`, `push`, `subscribe`, `subscribe_all`, `unsubscribe`, `get_cell`, `list_cells`, `traces`) | [VERIFIED] | `quilt-rust/packages/core/src/engine.rs:146-532` |
| Rust `lib.rs` status block is stale (says engine missing) | [VERIFIED] | `quilt-rust/packages/core/src/lib.rs` vs `engine.rs` (851 lines) |
| `CellLedger` not wired into engine evaluation | [DOCUMENTED] | `quilt-rust/docs/cell-ledger.md:9-11` |
| Journal recovery contract pinned by power-yank test | [DOCUMENTED] | `quilt-rust/packages/core/src/journal.rs` header; `tests/journal_power_yank.rs` |
| Rust workspace: 12 members, version 0.1.0 | [VERIFIED] | `quilt-rust/Cargo.toml:3-19` |
| 55 `.rs` files; 10 binding dirs covering 6 host languages; 15 docs | [VERIFIED] | `gh api repos/SuperInstance/quilt-rust/git/trees/main?recursive=1`; `contents/bindings` |
| Shared canonical vectors run as a Rust test | [VERIFIED] | `quilt-rust/packages/core/Cargo.toml` `[[test]]`; `compat/` |
| quilt-rust last substantive change 2026-10-20; HEAD 2026-11-26 | [VERIFIED] | `gh api repos/SuperInstance/quilt-rust/commits` |
| quilt-engine implements beam-quilt SPEC; beam-quilt is source of truth | [VERIFIED] | `quilt-engine@main` README; `quilt_engine/` tree |
| Version line v0→v0.1→v0.2→v0.3→v0.3.1 with dates | [VERIFIED] | `git log --pretty=%ad` in `/home/proart/fleet-cc2/quilt-engine`; GH commit history |
| 96 tests in v0.3.1 | [VERIFIED] | count of `def test_` in `quilt-engine/tests/*.py` (11+5+9+7+17+14+8+25) |
| CC1 audit findings F1–F6 + fix map + regression test names | [VERIFIED] | `CC1-AUDIT.md`, `FIX-REPORT.md` @ `5f0a399` |
| Audit passed a green 85-test suite while 4+ defects survived | [DOCUMENTED] | `CC1-AUDIT.md` "Summary" |
| Deadband = (band, yaw-time); Hold/HoldWatch/Act; no Abstain | [DOCUMENTED] | `beam-quilt/SPEC.md` §3, via `/home/proart/lm-wt/seedbank/lib-beam-quilt.md` (byte-identical copy at `/home/proart/lm-ops/aider-desk/lib-beam-quilt.md`, md5 `d5894a899959fae35778d8cfba26f874`) |
| `StateStore` = "One patch's active log + active ledger. Nobody else's (P4)." | [VERIFIED] | `quilt_engine/core/state.py:333` |
| Fold = "a fold of the ledger, nothing else" | [VERIFIED] | `quilt_engine/core/payload.py:425` |
| 321 quilt-family repos of 5,352; family counts | [VERIFIED] | `atlas.json` `families`, `generated_at_utc` 2026-12-21T05:36:40.086Z |
| 6 quilt repos in the 25-repo `top_motion` slice | [VERIFIED] | `atlas.json` `top_motion` |
| `quilt-atlas` pushes 2026-12-21T05:36:41Z, ~atlas generation time | [VERIFIED] | `gh api repos/SuperInstance/quilt-atlas`; `atlas.json` `generated_at_utc` |
| "Quilt ecosystem component: " literal description on 4 repos | [VERIFIED] | `gh api repos/SuperInstance/{quilt-swarm,quilt-k3s,quilt-base,quilt-core-os}` `.description` (raw) |
| `patchwork-quilt` org created 2026-10-03; git.pp/`stitch` programme, not the cell runtime | [VERIFIED] | `gh api orgs/patchwork-quilt`; `gh repo list patchwork-quilt` |
| CI: `ci.yml` per repo; reusable workflows in `quilt-ci` | [VERIFIED] | `.github/workflows` listings |
| `quilt-stone` = canonical receipt-chain verifier, 42/42 chains, 6 dialects | [DOCUMENTED] | `quilt-stone` repo description + README |
| GitHub code search is unreliable on these repos (0 hits for existing files) | [VERIFIED] | probe: `search/code` for `ledger`/`CellKind` in `quilt-rust` → 0, vs tree listing showing `ledger.rs` |
| Core README trails core code (0.3.4 vs 0.4.0) | [VERIFIED] | `quilt/README.md` badge vs `packages/core/package.json:3` |
| `quilt-engine` v0.3.1 is published, not just local | [VERIFIED] | `gh api repos/SuperInstance/quilt-engine/contents` lists `CC1-AUDIT.md`, `FIX-REPORT.md`; HEAD `5f0a399f` 2026-10-28 |

---

## Gaps / UNMEASURED

- **zword internals were not read.** This leg deliberately did not inspect `upstream/zword`; the comparison in §8 is Quilt-only and the gap-mapping is tagged `[INFERRED]`. To close it: have the zword leg report which of the capabilities in §8 zword already has, with `upstream/zword/src/<path>:<line>` citations.
- **The `quilt` repo `packages/` sub-packages were not read** (`cli`, `mcp`, `sdk`, `tui` source). Only their file listings and README sizes were checked. To close: `gh api repos/SuperInstance/quilt/contents/packages/{cli,mcp,sdk,tui}/src`.
- **`quilt-esp32`, `quilt-mesh`, `quilt-live`, `quilt-agent`, `quilt-time`, `quilt-vault`, `quilt-vision`, `quilt-zk`, `quilt-flow`, `quilt-codespace` READMEs were not read** — their rows come from repo descriptions and the `quilt/README.md` table. Several descriptions are literally "Quilt sketch" or "-". To close: read each README; several may be stubs.
- **No test suite was executed.** No `cargo test`, no `vitest`, no `unittest` run. All test counts (96, 85, 28/42/60) come from commit messages, docs, or a static count of `def test_` functions. To close: `python3 -m unittest discover -s tests` in a **copy** of `/home/proart/fleet-cc2/quilt-engine` (the worktrees are read-only).
- **The Rust port's real build status is UNMEASURED.** `Cargo.toml` lists 12 members; whether all 12 compile on a 2026-12 toolchain is unknown. `lib.rs` status block is stale, and GitHub code search could not be used to find `todo!` markers. To close: `cargo metadata` / `cargo check --workspace` in a **copy** of the repo (the worktrees are read-only).
- **npm registry state is UNMEASURED.** The README says 0.3.3 is the latest published `@superinstance/quilt-core`; the commit says 0.4.0 is "NOT published". The registry was not queried. To close: `npm view @superinstance/quilt-core versions --json`.
- **The 12 polyformalism language ports listed in `quilt/README.md`** (quilt-mojo, -julia, -chapel, -cobol, -c, -cpp, -csharp, -metal, -swift, -tutor, -pydantic-ai) were **not** fetched or read; their status is UNMEASURED. The schema claims "the other 9 should be GENERATED from this schema, not hand-maintained" — unverified.
- **CI coverage beyond the `top_motion` slice is UNMEASURED** — the atlas says so explicitly ("absence elsewhere is UNMEASURED, not zero"). The workflow names in §6 were read from the API per repo, but no run status, badge state, or pass rate was checked.
- **The origin and intent of the 5-element "Quilt ecosystem component:" pattern is UNMEASURED.** The description body is empty for all four repos; nothing in the tree explains whether it is a template, a bug, or a deliberate marker. To close: inspect the repo description history, or check `quilt-research-canons` (referenced from `quilt-rust/LEGIBILITY.md`).
- **The relationship between the *cell runtime* (`quilt`) and the *seam protocol* (`beam-quilt`/`quilt-engine`/`jev-quilt`) is not documented anywhere this leg could find.** Both use "cell"; the repo families are separate; no cross-reference was found in either direction. This is a gap in the ecosystem's own documentation, not just in this leg's reading.
- **`quilt-research-canons` and the "fleet-legend" grading** (referenced by `quilt-rust/LEGIBILITY.md`) were not explored; they may document the naming/CI conventions more authoritatively than the READMEs do.
- **`/home/proart/agent-inbox/done/016-tangermeme-quilt-thesis.md` does not exist** on this machine (the brief listed it as optional). The two `lib-beam-quilt.md` copies that do exist are byte-identical (md5 `d5894a899959fae35778d8cfba26f874`) and were used as the SPEC source for §5.1.
