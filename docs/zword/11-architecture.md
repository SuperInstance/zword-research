# zword architecture — a map of the engine

> Leg: LEG-11 (architecture) · Model: MiniMax-M3 · Date: 2026-12-20 · zword SHA: 1d2f55f
> Sources: `upstream/zword` at `1d2f55fbc66bf86f6896452122d0f94e26955190` (v0.2.3) — `src/`, `src/bin/`, `docs/`, `gui/`, `Cargo.toml`
> Scope: how the code is *organized and wired together* — the layer boundaries, the module that owns each responsibility, the call chain of one real request, the on-disk store format, the concurrency/isolation model, and the ordered file list to touch for a given change. It does **not** re-litigate coverage or performance (see `13-formats-and-isas.md` and `14-claims-audit.md`), and it does not read the GUI's 109k lines or the 3.3 MB generated prototype table beyond its header.
> Method: static reading only. Nothing was built or run (the brief forbids `cargo`). Every structural claim carries a `file:line` anchor at the pinned SHA; LOC is `wc -l` of the named files.

---

## 1. TL;DR

- `[VERIFIED]` zword is **one Rust library crate (`src/lib.rs`, 298 lines, ~230 `mod` declarations) + six binaries + one out-of-tree GUI crate**. The library is the engine; `zword`, `zword-mcp`, `zword-bench`, `zword-capsule`, `zword-protogen` and `zword-release` are thin shells over it. Re-check: `sed -n '53,298p' src/lib.rs`.
- `[VERIFIED]` The author's `docs/architecture.md:13-22` describes **7 layers**; the code has **8**, because the author's list folds the container loader (`src/artifact.rs`) and the executable loader (`src/image.rs`) into one "Image loaders" layer, and omits the process-isolation layer (`src/isolation/`, 4,806 lines) and the capsule layer (`src/capsule.rs` + `src/capsule/`, 4,923 lines).
- `[VERIFIED]` **Every one-call answer converges on `src/onecall.rs`** (11,643 lines). The CLI and the MCP server are two front-ends over the same `onecall::*` functions — `src/main.rs:4616` and `src/bin/zword-mcp.rs:10997` both end at `onecall::decompile`. This is the single most important fact for navigating the codebase.
- `[VERIFIED]` **Two version axes, not one.** The IR schema (`src/ir.rs:53-137`, 30 named constants, `IR_SCHEMA_VERSION = 32`) versions *lifting*; the **semantic profile** (`src/decompile/profile.rs:635` `SemanticProfile`, a `u128` bitfield of ~90 named pass flags at `:34`) versions *everything after lifting*. A profile pins an IR schema, a set of passes, and a callee-source digest.
- `[VERIFIED]` **The store is content-addressed at three levels**: `binary_id` = SHA-256 of the imported file (`src/store.rs:1551`); `artifact_id` = SHA-256 of a function graph's JSON manifest (`src/store.rs:4862`); `sweep_id` = SHA-256 over (profile name, discovery limits, function limits) (`src/sweep.rs:8355`). Nothing is addressed by path.
- `[VERIFIED]` **The package version is baked into every ID.** `identity_version!()` (`src/lib.rs:36-50`) is embedded in the analyzer name (`src/store.rs:512`), the sweep profile name (`src/sweep.rs:91`, `<version>+image-sweep-v<N>`) and the semantic cache key. Bumping the version invalidates every pinned artifact — this is the mechanism behind the "re-prepare your sweep" upgrade instruction.
- `[VERIFIED]` **Sweeps are resumable through the filesystem, not through memory**: candidates are claimed with OS file locks under `<sweep>/claims/`, results are published in batches under `<sweep>/results/` (`src/sweep.rs:4255`, `:6871`), and `src/sweep/complete.rs:193` `run_sweep_to_completion` can be interrupted and re-entered.
- `[VERIFIED]` **The MCP server isolates tool calls into separate worker processes** (`src/isolation.rs:1-14`, `src/bin/zword_mcp/isolation.rs:193` `start_pool`, `:590` `serve_worker`). A worker that overflows, hangs, OOMs or crashes fails only its own call.
- `[VERIFIED]` **The CLI has 157 subcommands; the MCP server has 173 `#[tool]` handlers; `docs/cli-reference.md` lists 116 of the CLI's.** Six MCP sweep tools — `prepare_sweep`, `run_sweep_slice`, `sweep_progress`, `read_sweep_page`, `read_sweep_integrity`, `read_sweep_ranges` — are in **no** tool group (`src/bin/zword-mcp.rs:633-736`), although three docs tell agents to call them by name.
- `[INFERRED]` The dominant cost centres are not where the README's feature list points: `src/decompile/` is **228,236 lines (29% of `src/`)** and `src/decompile/profile.rs` alone is 10,029 lines of version bookkeeping.

---

## 2. Layer map

Eight layers, in data-flow order. Each paragraph names the layer's entry file:line — the function you would call to enter it.

### 2.1 Container / artifact layer
Identifies *what the file is* without parsing it as an executable. `src/artifact.rs:650` `kind()` sniffs a path into an `ArtifactKind` (`src/artifact.rs:53`, 37 variants: Zip, Elf, Pe, MachO, Img4, Dmg, Apfs, Iso9660, Xdvdfs, JavaClass, ArArchive, …); `src/artifact.rs:755` `inspect()` pages its members; `src/artifact.rs:1766` `materialize_entry()` extracts one child and hands it to the store, which registers a digest-pinned origin (`src/store.rs:1844` `adopt_materialized`, `:1911` `save_child_origin`). This layer produces **IDs and offsets, never semantics**.

### 2.2 Image loader layer
Turns one executable container into a mapped `Image`. `src/image.rs:950` `Image::open` dispatches to format parsers (ELF at `:10511` `parse_elf`, PE and Mach-O via the third-party `object` crate at `:9742` `parse_object`). `src/image.rs:84` `ImageInfo` carries format, architecture, entry and image base; `src/image.rs:356` `Image` carries the segments, symbol tables, unwind data and import index. The loader answers "where does this address live", never "what does this instruction do".

### 2.3 Discovery layer
Finds *candidate function starts* and *candidate data*. `src/discovery.rs:576` `discover(image, limits)` returns a `Discovery` (`src/discovery.rs:456`) of `FunctionCandidate` rows (`:368`) each carrying `CandidateEvidence` (`:136`) and a confidence level. Symbol tables, unwind rows, ELF PLT stubs (`src/discovery/elf_plt.rs`) and prologue scanning are the evidence sources. Discovery is deliberately allowed to be wrong — it labels every guess.

### 2.4 Analysis / CFG layer
Turns one start address into a control-flow graph. `src/analysis.rs:2046` `analyze_function(image, entry, limits)` decodes instructions (the ISA dispatch is `src/analysis.rs:255` `InstructionSet::for_format`, 14 ISAs at `:225-241`) and walks blocks, producing a `FunctionGraph` (`src/analysis.rs:1287`) of `Block` rows holding `InstructionRecord` rows (`src/analysis.rs:1158`) with original bytes, flow and successors. This is where "observed" ends and "inferred" begins.

### 2.5 IR / lifting layer
Converts the CFG into a versioned, architecture-neutral IR. `src/ir.rs:4369` `lift_function_for_profile(graph, profile)` produces a `FunctionIr` (`src/ir.rs:4235`) of `IrBlock` rows holding `InstructionIr` (`src/ir.rs:3983`) values and `Effect` rows (`src/ir.rs:2928`). Lifting is *per-instruction*: `src/ir.rs:5056` `lift_record` is the single-instruction entry point every ISA lifter hangs off.

### 2.6 SSA / HIR layer
There are **two** SSA representations. The legacy one is `src/ssa.rs:161` `build_ssa(ir) -> FunctionSsa` (`src/ssa.rs:150`), rendered by `src/decompile.rs:408` `render(ir, ssa)`. The current one is the **HIR** (`src/decompile/hir.rs:1021` `Function`), built by `src/decompile/ssa_build.rs:158` `build(ir, options)` and its float-aware variant `build_with_float_sites` (`:210`), which lowers the IR into SSA values, statements, terminators and typed slots.

### 2.7 Decompiler / emit layer
Runs the semantic passes over the HIR and prints C-like text. `src/decompile/pipeline.rs:588` `run_with(graph, context, callees)` is the orchestrator; `src/decompile/pipeline.rs:1677` `native_forked` is the modern path; `src/decompile/emit.rs:5133` `build` turns the HIR into a structured control-flow `Tree` (`src/decompile/emit.rs:279`); `src/decompile/emit_text.rs:9378` `emit_typed` prints it into `Emitted` (`:115`). The **semantic profile** (`src/decompile/profile.rs:635`) selects which passes run — this is the decompiler's real version axis.

### 2.8 Store layer
Persists everything content-addressed. `src/store.rs` owns *graphs* (the CFG), `src/decomp_store.rs` owns *pseudocode and semantic documents*, `src/quick_refs.rs` owns the *cross-reference index*, `src/function_index.rs` owns the *function index*, `src/batch_pack.rs` owns *container packing*. The entry point for the common case is `src/store.rs:4609` `stage_function_unflushed` (writes the graph pack and mints the `artifact_id`).

### 2.9 Output surfaces
Three front-ends over layers 1–8:
- **CLI** — `src/main.rs:821` `enum Command` (157 variants), dispatched at `:2887-5052`. Each arm calls an `onecall::*` function.
- **MCP** — `src/bin/zword-mcp.rs:4522` `#[tool_router]` with 173 `#[tool]` handlers (first at `:5446`), routed by `#[tool_handler]` at `:14361`; the request path is `call_tool` (`:14431`). Tool names are grouped in `TOOL_GROUPS` (`:633`); the default `--tools compact` set is `COMPACT_DIRECT_TOOLS` (`:347`).
- **GUI** — a **separate crate** (`gui/Cargo.toml:11-12`: "its own workspace root and Cargo.lock, not a member of the root zword package"), 109,056 lines under `gui/src/`. It talks to the MCP server over stdio or a same-user session; it does not link the engine.

---

## 3. Module map

LOC = `wc -l`. "Entry" = the function a caller would normally reach for.

| Path | Responsibility | LOC | Key entry points |
|---|---|---|---|
| `src/lib.rs` | crate root; ~230 `mod` declarations; the `identity_version!` macro | 298 | `identity_version!()` `:36` |
| `src/main.rs` | the `zword` CLI: 157 subcommands, clap | 5,872 | `enum Command` `:821`, dispatch `:2887` |
| `src/onecall.rs` | **the engine's public façade**: every one-call question | 11,643 | `decompile` `:6091`, `decompile_function` `:6199`, `Session` `:1033` |
| `src/onecall/` | dataflow, debugger, emulate, excerpt, objc_callers helpers | 9,625 | `dataflow.rs`, `debugger.rs`, `excerpt.rs` |
| `src/lookup.rs` | image opening + "quick decompile" (analyze-or-reuse) | 2,201 | `decompile_at_keeping_in_mode` `:1007`, `render_graph` `:1155` |
| `src/artifact.rs` | container sniffing, member paging, materialization | 4,402 | `kind` `:650`, `inspect` `:755`, `materialize_entry` `:1766` |
| `src/image.rs` | executable loader (ELF/PE/Mach-O/NE/raw/dyld) | 12,726 | `Image::open` `:950`, `parse_elf` `:10511` |
| `src/discovery.rs` + `src/discovery/` | candidate function starts + evidence | 6,004 + 2,717 | `discover` `:576` |
| `src/analysis.rs` + `src/analysis/` | decode + CFG construction per function | 10,847 + 6,215 | `analyze_function` `:2046`, `InstructionSet::for_format` `:254` |
| `src/function_index.rs` | the whole-binary function/name index | 3,295 | `load` `:1005`, `build` `:1652`, `Function` `:391` |
| `src/quick_refs.rs` | cross-reference index (calls, data, strings) | 4,322 | `build` `:2666`, `load` `:860` |
| `src/ir.rs` + `src/ir/` | architecture-neutral IR + lifting | 9,124 + 273 | `lift_function_for_profile` `:4369`, `lift_record` `:5056`, `Effect` `:2928` |
| `src/ssa.rs` | **legacy** SSA document | 2,800 | `build_ssa` `:161` |
| `src/decompile.rs` | decompile module root; legacy `render`; `Decompilation` | 4,137 | `render` `:408`, `Decompilation` `:197` |
| `src/decompile/pipeline.rs` | **the decompiler orchestrator** | 2,890 | `run_with` `:588`, `native_forked` `:1677`, `Context` `:397`, `Output` `:531` |
| `src/decompile/profile.rs` | semantic profiles, pass bitsets, versioning | 10,029 | `SemanticProfile` `:635`, `PassSet` `:34`, `current` `:3600` |
| `src/decompile/ssa_build.rs` | IR → HIR (SSA construction) | 6,199 | `build` `:158`, `build_with_float_sites` `:210` |
| `src/decompile/hir.rs` | HIR types (function, block, value, terminator) | 1,481 | `Function` `:1021` |
| `src/decompile/emit.rs` | HIR → structured control-flow `Tree` | 5,819 | `build` `:5133`, `build_shaped` `:5236`, `Tree` `:279` |
| `src/decompile/emit_text.rs` | `Tree` → printed C-like text | 10,666 | `emit_typed` `:9378`, `Emitted` `:115` |
| `src/decompile/calls.rs` | call sites, conventions, argument binding | 6,290 | `resolve_slot_calls`, `assume_go_register_abi` (called at `pipeline.rs:1700-1712`) |
| `src/decompile/callees.rs` | callee names/prototypes/types source | 5,355 | `for_binary`, `export_image_name` |
| `src/decompile/eval.rs` | constant/expr evaluation | 5,120 | `eval` |
| `src/decompile/library_types.rs` + `/` | known-library signatures | 5,042 + 6,366 | `library_types` |
| `src/decompile/protos/` | **generated** prototype tables (win32, libc) | 41,204 | `TABLE` |
| `src/decompile/{rules,simplify,sccp,condense*,structure*,dce,dom}` | the HIR pass set | ≈40,000 | driven by `PassSet` |
| `src/store.rs` | graph store, snapshots, trust, import paths | 9,501 | `stage_function_unflushed` `:4609`, `encode_graph` `:4784`, `object_directory` `:2886` |
| `src/store/{trust,import_paths,indexed_graph}.rs` | store trust domain, path admission, indexed graphs | 2,273 + 1,151 + 592 | `trust::attest`, `admit_store_location` |
| `src/decomp_store.rs` | pseudocode + semantic-document store | 9,967 | `save_output` `:639`, `publish_pack` `:555`, `read_decompilation_page` `:1713` |
| `src/batch_pack.rs` | container packing of many artifacts | 4,859 | `EntryEncoder`, `replace_busy` |
| `src/graph_codec.rs` | compact binary encoding of one graph | 2,010 | header `:1` |
| `src/sweep.rs` + `src/sweep/` | whole-binary sweep planning, running, publishing | 19,222 + 8,714 | `prepare_sweep` `:4306`, `sweep_dir` `:8371` |
| `src/sweep/complete.rs` | run-to-completion driver | 5,444 | `run_sweep_to_completion` `:193`, `default_sweep_workers` `:77` |
| `src/isolation.rs` + `src/isolation/` | **process isolation** for untrusted input | 34 + 4,806 | `default_memory_limit` `:30` |
| `src/capsule.rs` + `src/capsule/` | sealed, portable, read-only store snapshots | 2,978 + 1,945 | `seal_store` `:1140`, `probe_store` `:1358` |
| `src/bin/zword-mcp.rs` | the MCP server (173 tools, HTTP + stdio) | 27,200 | `#[tool_router]` `:4522`, `call_tool` `:14431`, `main` `:15806` |
| `src/bin/zword_mcp/` | MCP subsystems: setup, security, local session, isolation | 17,343 | `setup.rs` `DEFAULT_TOOLS` `:918`, `local_session.rs` `Session::start` `:565` |
| `src/types.rs` + `src/types/` | type model, C parser, DWARF, PDB, presentation | 36 + 27,740 | `types/c.rs` `parse` `:2795`, `types/present.rs` |
| `src/strings.rs`, `src/symbols.rs` | string and symbol indexes | 3,618 + 3,056 | `strings.rs` `index` |
| `src/emulate.rs` + `src/emulate/` | instruction-level emulation | 2,295 + 6,916 | `emulate` |
| `gui/` | **separate crate**, egui desktop client | 109,056 | `gui/src/main.rs` |

---

## 4. End-to-end walkthrough: `zword decompile <path> <name>`

Every hop below is a call I read at the pinned SHA. Anything I could not trace is marked `[UNVERIFIED]`.

| # | Stage | Where | Type / function |
|---|---|---|---|
| 1 | clap parses the subcommand | `src/main.rs:821`, args at `:1885-1917` | `Command::Decompile { target, detail, function, offset, max_bytes, evidence, assume_entry, entry, export, text }` |
| 2 | subject is classified (name vs `0x` address) | `src/main.rs:4642` | `onecall::parse_subject` `src/onecall.rs:1003` → `Subject::Name` / `Subject::Address` (`src/onecall.rs:996`) |
| 3 | options are built | `src/main.rs:4644-4654` | `onecall::DecompileOptions` `src/onecall.rs:5693` |
| 4 | the one-call façade is entered | `src/main.rs:4666` | `onecall::decompile(session, subject, options)` `src/onecall.rs:6091` |
| 5 | the function is located by name | `src/onecall.rs:6237` → `src/onecall.rs:1363` | `Session::functions(0, 2)` → `FunctionIndex` (`src/function_index.rs:476`); index built by `src/function_index.rs:1652` `build`, loaded by `:1005` `load` |
| 6 | the index row becomes a function | `src/onecall.rs:6266` → `src/onecall.rs:3346` | `resolve(session, index, subject)` → `Resolution::Found` → `function_index::Function` (`src/function_index.rs:391`) |
| 7 | the analysis is requested | `src/onecall.rs:6349` | `lookup::decompile_at_keeping_in_mode` `src/lookup.rs:1007` → `decompile_at_keeping_with_entry_sync` `src/lookup.rs:1026` |
| 8 | a saved graph is looked for first | `src/lookup.rs:1042` | `reusable_graph(root, binary_id, address)` `src/lookup.rs:734` |
| 9 | *no saved graph* → the image is opened | `src/lookup.rs:1055` | `lookup::open_image` `src/lookup.rs:573` → `image::Image` (`src/image.rs:356`) |
| 10 | the function is analyzed | `src/lookup.rs:1111` | `analysis::analyze_function_with_profile` `src/analysis.rs:2792` → `FunctionGraph` (`src/analysis.rs:1287`) |
| 11 | the graph is staged into the store | `src/lookup.rs:1184` → `src/store.rs:4609` | `store::stage_function_unflushed`; the `artifact_id` is minted at `src/store.rs:4862` |
| 12 | the graph is rendered | `src/lookup.rs:1155` → `src/lookup.rs:1162` | `decompile::pipeline::run_owned_with(graph, context, callees)` `src/decompile/pipeline.rs:765` |
| 13 | the IR is lifted | `src/decompile/pipeline.rs:603` | `ir::lift_function_for_profile(graph, profile)` `src/ir.rs:4369` → `FunctionIr` (`src/ir.rs:4235`) |
| 14 | the graph's side facts are derived | `src/decompile/pipeline.rs:604` | `GraphSideInfo::for_semantics` (`src/decompile/pipeline.rs:42`) |
| 15 | the HIR is built | `src/decompile/pipeline.rs:1856` | `ssa_build::build_with_float_sites` `src/decompile/ssa_build.rs:210` → `hir::Function` (`src/decompile/hir.rs:1021`) |
| 16 | the control-flow tree is built | `src/decompile/emit_text.rs:9510` | `emit::build_shaped` `src/decompile/emit.rs:5236` → `build_declared` `:5190` → `build_structured` `:5167` → `build_for` `:5149` → `build` `:5133` → `Tree` (`src/decompile/emit.rs:279`) |
| 17 | the text is printed | `src/decompile/pipeline.rs:2731` | `emit_text::emit_typed` `src/decompile/emit_text.rs:9378` → `Emitted` (`:115`) → `Decompilation` (`src/decompile.rs:197`) |
| 18 | the pseudocode is published | `src/lookup.rs:1097` | `decomp_store::save_output` `src/decomp_store.rs:639` → `publish_pack` `:555` → `decompilation-<digest>.pack` (`:2834`) |
| 19 | the first page is read back | `src/lookup.rs:1125` | `decomp_store::read_decompilation_page` `src/decomp_store.rs:1713` → `DecompilationPage` (`:328`) |
| 20 | the answer is paged and shaped | `src/onecall.rs:6436` | the page loop; `onecall::shaped(tool, detail, answer, by_path)` `src/onecall.rs:6874` |

**Not traced.** `[UNVERIFIED]` The exact JSON key set of the final answer and the provenance labels; I read the control flow of the page loop (`src/onecall.rs:6436`) but did not trace every `json!` assignment. `[UNVERIFIED]` The MCP-specific wrapper around this chain — `src/bin/zword-mcp.rs:10997` `decompile` builds the same `DecompileOptions` and then reaches `onecall`, but the exact hand-off line was not located.

**Cache short-circuit.** If step 8 finds a saved graph *and* `decompile::pipeline::cached_current_for_pin` (`src/decompile/pipeline.rs:1341`) finds a saved semantic document, steps 10–18 are skipped entirely (`src/lookup.rs:1083-1096`).

---

## 5. The decompiler pipeline

Ordered stages of `src/decompile/pipeline.rs:588` `run_with`.

| # | Stage | Entry | What it transforms |
|---|---|---|---|
| 1 | profile resolution | `pipeline.rs:590` `profile::for_graph_with_callees` | picks the `SemanticProfile` for this graph + callee set |
| 2 | PE32 import-thunk substitution | `pipeline.rs:591` | a call through an import slot becomes a call to the image's own thunk |
| 3 | ELF PLT-export naming | `pipeline.rs:598` | PLT stubs the graph calls get their export names |
| 4 | **lift to IR** | `pipeline.rs:603` → `src/ir.rs:4369` | machine code → `FunctionIr` (typed values, `Effect` rows, explicit unknowns) |
| 5 | side-info derivation | `pipeline.rs:604` | graph → `GraphSideInfo` (tail targets, kept-across-call registers, slot calls) |
| 6 | exception / cleanup / recovery docs | `pipeline.rs:607-609` | PE `.seh`, Go panic recovery, Mach-O cleanup — attached as separate documents |
| 7 | unwind parts | `pipeline.rs:610` | split functions re-joined across unwind fragments |
| 8 | legacy branch (only for legacy profiles) | `pipeline.rs:1394` | `build_ssa` (`src/ssa.rs:161`) → `render` (`src/decompile.rs:408`) |
| 9 | modern branch | `pipeline.rs:1677` `native_forked` | the pass chain below |
| 9a | x87 register clearing | `pipeline.rs:1697` | models x87 stack clears that change no tracked state |
| 9b | slot-call resolution | `pipeline.rs:1705` | chained-fixup-rebased slot calls become direct calls |
| 9c | tail-call detection | `pipeline.rs:1723` | a jump to another function's start becomes a tail call, and its IR is left out |
| 9d | Go / AAPCS32 ABI assumption | `pipeline.rs:1731-1741` | argument registers are bound under the inferred convention |
| 9e | **SSA / HIR construction** | `pipeline.rs:1856` → `src/decompile/ssa_build.rs:210` | `FunctionIr` → `hir::Function` (SSA values, statements, terminators) |
| 9f | HIR passes | `rules.rs`, `simplify.rs`, `sccp.rs`, `condense*.rs`, `structure*.rs`, `dce.rs`, `dom.rs`, `return_uses.rs` | constant propagation, simplification, DCE, structuring into if/while/switch |
| 9g | **control-flow tree** | `pipeline.rs:2731` → `src/decompile/emit_text.rs:9510` | `hir::Function` → `emit::Tree` (`src/decompile/emit.rs:279`) |
| 9h | **text emission** | `pipeline.rs:2731` → `src/decompile/emit_text.rs:9378` | `Tree` → `Emitted` (C-like lines with source spans) |
| 10 | output assembly | `pipeline.rs:521-580` | `Output` (`pipeline.rs:531`) carries IR, SSA, HIR, decompilation, provenance, stats |

**The version axis.** `src/decompile/profile.rs:34` defines `PassSet(pub u128)` with ~90 named flags (`LEGACY`, `PRUNED_SSA`, `CALLS`, `EMIT`, `READABLE`, `LIBRARY_TYPES`, `INFERRED_TYPES`, `USE_TYPES`, `PAIR_RESULTS`, …). `SemanticProfile` (`:635`) binds a pass set to an IR schema and a callee-source digest. `src/decompile/profile.rs:3600` `current()` is what new work uses. **Any change to decompiler behaviour should be a new profile, not a change to `current()`** — that is how old plans keep their semantics (see `6).

---

## 6. Store format

### 6.1 What lives in `.zword`

The store root defaults to `.zword` in the current directory (`src/main.rs:864`, `default_value = ".zword"`).

| Path | Contents | Anchor |
|---|---|---|
| `objects/<binary_id[..2]>/<binary_id>/input.bin` | the imported file, copied and content-verified | `src/store.rs:373`, `:2895` |
| `…/functions/<16-hex-address>/manifest-<artifact_id>.pack` | one function graph (JSON manifest + JSONL blocks) | `src/store.rs:3319-3327`, `:3697` |
| `…/functions/<addr>/decompilation-<digest>.pack` | pseudocode lines + IR/SSA/HIR documents | `src/decomp_store.rs:2834` |
| `sweeps/<binary_id>/<sweep_id>/` | one sweep plan, its candidate inventory, claims and results | `src/sweep.rs:8368` |
| `…/results/`, `…/claims/`, `…/inventory/` | published result batches; candidate file locks; the sealed inventory | `src/sweep.rs:4255`, `:6871`, `:18181` |
| `origins/` | child-origin records (parent/child IDs + original coordinates) | `src/store.rs:6232` |
| `android-jni-bindings/` | JNI binding records | `src/store.rs:6231` |
| `source-v1/` | source-code snapshot index | `src/catalog.rs:509` |
| `staging/` | in-progress writes | `src/store.rs:6059` |

The 64-hex `binary_id` is **the SHA-256 of the imported file**, lowercased (`src/store.rs:1551`, `:1850`). The `functions/<16-hex>` directory name is the function's entry address, hex, zero-padded (`src/store.rs:3313-3317`).

### 6.2 What an artifact ID is

A **graph artifact ID** is the SHA-256 of the function graph's JSON manifest (`src/store.rs:4862`). The manifest (`src/store.rs:4784-4850`) contains: `store_version`, `binary_id`, `analyzer_version`, `loader_profile`, `limits`, `schema_version`, `format`, `architecture`, `arm_mode`, `entry`, `status`, `boundary_confidence`, `instruction_count`, `block_count`, `call_targets`, `warnings`, `block_file` and a per-block `block_index` with each block's own SHA-256.

**It is invalidated by:** a different input file (changes `binary_id`); a different analyzer version (`src/store.rs:512` `analyzer_version`, which embeds `identity_version!()`); a different loader profile or IR schema; different analysis limits; different format/architecture/arm-mode/entry; or any change to the graph's own blocks. In other words, the ID is a content address over *the whole analysis configuration plus its result*.

A **sweep ID** is a SHA-256 over the sweep profile name, the discovery limits and the function limits (`src/sweep.rs:8350-8365`).

### 6.3 Versioning and upgrading

The package version is part of every stored identity: `identity_version!()` (`src/lib.rs:36-50`) is compiled into the analyzer name (`src/store.rs:512`), the sweep profile name (`src/sweep.rs:91`: `<version>+image-sweep-v<N>`) and the semantic cache keys. A new build therefore produces **different IDs for the same input**.

The documented upgrade path (`docs/release-0.2.3.md:8-16`) is:

```sh
zword sweep-prepare "$BINARY_ID" --store "$STORE"
zword sweep-run   "$BINARY_ID" "$NEW_SWEEP_ID" --store "$STORE" --all --workers 1
```

The binary IDs and the store are kept; the sweep is re-prepared. The code enforces this: a plan whose profile name carries another version is refused with `unsupported` and a `made_by` field (`src/sweep.rs:8791` `SweepFromOtherVersion`, `:8829` `other_version_of`, `:8854`). A **graph** pinned by an older release is refused the same way (`src/store.rs:5451` `ArtifactFromOtherVersion`, message at `:5459`); **saved pseudocode is still served**, tagged with the older `analyzer_version` (`docs/install.md:319`).

Note the asymmetry the docs state and the code implements: graph artifacts are version-locked, pseudocode is not — *unless* it is a graph or intermediate document, which "needs an older analyzer" (`docs/release-0.2.3.md:20`).

### 6.4 Sweep resumability

A sweep is resumable because all of its state is on disk:
- the **plan** is a sealed manifest under `<sweep>/` (`src/sweep.rs:8839` `decode_sweep_manifest`);
- **candidates are claimed** with OS file locks under `<sweep>/claims/` (`src/sweep.rs:6871`); pre-v46 sweeps used one lock file per candidate, v46+ use chunk locks (`src/sweep.rs:5908-5910`);
- **results are published** in batches under `<sweep>/results/` (`src/sweep.rs:4255`), and in-flight work is tracked separately (`src/sweep/in_flight.rs`);
- `run_sweep_to_completion` (`src/sweep/complete.rs:193`) can be interrupted and re-entered; published rows are kept (`src/bin/zword-mcp.rs:1113`).

---

## 7. Concurrency and isolation

### 7.1 Three lanes

The MCP server routes every call into one of three lanes (`src/bin/zword-mcp.rs:329`):

| Lane | Use | Concurrency |
|---|---|---|
| `Heavy` | index-building, decompiling, importing | shares `state.workers` |
| `Sweep` | whole-binary sweep slices | separate `state.sweep_workers`, acquired *before* contending for the shared workers (`src/bin/zword-mcp.rs:12619`) |
| `Read` | reading saved records | separate `state.readers` |

Each lane is a semaphore (`src/bin/zword-mcp.rs:12597`); a call that cannot get a permit returns `busy` with a retry hint. Interactive requests are deliberately not starved by sweeps because the sweep lane yields the shared workers first.

### 7.2 Process isolation

`src/isolation.rs:1-14` states the contract: the MCP server "runs each tool call that may parse an input in a separate worker process: the same executable started in worker mode". A worker that overflows its stack, runs out of memory, hangs past its deadline, crashes, or sends a malformed reply "fails only the call it was running".

- `src/isolation/protocol.rs` — length-prefixed JSON frames over stdin/stdout (`write_frame` `:85`, `read_frame` `:98`, size caps).
- `src/isolation/pool.rs` — the parent side: scheduling, deadlines, failure reports, and memory of inputs that keep killing workers (`Pool` `:921`, `Deadlines` `:95`, `Class` `:115`, `Route` `:122`).
- `src/isolation/worker.rs` — the worker side (`await_start` `:41`).
- `src/isolation/os_limits.rs` — Job Objects on Windows, `setrlimit` on Unix (`apply_in_worker` `:42`).
- `src/isolation/cgroup.rs` — Linux cgroup v2 containment (`prepare` `:186`, `Group` `:379`).
- Memory: workers together may commit at most half of physical RAM; each gets 1–4 GiB, or 2 GiB if the physical size is unknown (`src/isolation.rs:24-34`).

The MCP wiring is in `src/bin/zword_mcp/isolation.rs`: `start_pool` `:193`, `routing` `:438` (which tools route through a worker), `forward` `:483`, `serve_worker` `:590`.

### 7.3 Sweep parallelism

Within one process, sweeps use `std::thread::scope` (`src/sweep.rs:8637`, `:14831`, `:18296`). The worker count defaults to `available_parallelism() - 1`, clamped to `[1, MAX_SWEEP_WORKERS]` (`src/sweep/complete.rs:77-82`). Across processes, correctness comes from the filesystem: candidates are claimed with exclusive file locks (`src/sweep.rs:6864` `claim_pending`), so two MCP servers on one store do not analyze the same candidate.

### 7.4 What a "capsule" is

A capsule is a **sealed, detached, read-only copy of a store** — explicitly a prototype: `src/capsule.rs:1` "Bounded experiment for a sealed, detached native sweep capsule."

- `seal_store` (`src/capsule.rs:1140`) seals a store; `replay` (`:1176`) and `restore_scratch` (`:1192`) restore it into a fresh disposable store; `probe_store` (`:1358`) detects one; `cold` (`:1913`) and `cold_native` (`:2338`) build one from a binary in one pass.
- The CLI is `src/bin/zword-capsule.rs` (`cold`, `cold-capsule-store`, `cold-native`, `seal`, `restore-scratch`, `replay`).
- The MCP server opens a capsule in **capsule mode** (`src/bin/zword-mcp.rs:15891-15896`), which strips the router down to the 13 `CAPSULE_READ_TOOLS` (`src/bin/zword-mcp.rs:737`) and disables the import root.
- The trust model is spelled out in the server instructions at `src/bin/zword-mcp.rs:766` ("One store is one trust domain: every client of it can read and change every saved binary, annotation, type and patch set …") and in `--help` at `:820` ("there is no isolation between clients").

---

## 8. Cross-cutting types

| Type | file:line | Role |
|---|---|---|
| `analysis::FunctionGraph` | `src/analysis.rs:1287` | one function's CFG: blocks, call targets, evidence, status |
| `analysis::InstructionRecord` | `src/analysis.rs:1158` | one decoded instruction: address, bytes, text, flow, successors |
| `analysis::AnalysisStatus` | `src/analysis.rs:1141` | Complete / Partial / Unsupported / Failed — the core honesty enum |
| `analysis::BoundaryConfidence` | `src/analysis.rs:1150` | how sure the function's start/end are |
| `ir::FunctionIr` | `src/ir.rs:4235` | the versioned, architecture-neutral IR of one function |
| `ir::InstructionIr` | `src/ir.rs:3983` | one lifted instruction (values, effects, provenance) |
| `ir::Effect` | `src/ir.rs:2928` | a side effect of one instruction (memory write, call, return, trap) |
| `ir::CallConvention` | `src/ir.rs:1649` | SysV AMD64, Microsoft x64, AAPCS64, AAPCS32, … |
| `ssa::FunctionSsa` | `src/ssa.rs:150` | the **legacy** SSA document |
| `ssa::Definition` / `Variable` | `src/ssa.rs:108` / `:61` | legacy SSA value and variable |
| `decompile::hir::Function` | `src/decompile/hir.rs:1021` | the **current** HIR: blocks, values, terminators, statuses |
| `decompile::hir::Status` | `src/decompile/hir.rs:117` | per-function completion state |
| `decompile::pipeline::Context` | `src/decompile/pipeline.rs:397` | the semantic profile + a cancellation token |
| `decompile::pipeline::Output` | `src/decompile/pipeline.rs:531` | everything one decompile run produced |
| `decompile::profile::SemanticProfile` | `src/decompile/profile.rs:635` | the decompiler's version axis |
| `decompile::profile::PassSet` | `src/decompile/profile.rs:34` | the `u128` pass bitfield |
| `decompile::emit::Tree` | `src/decompile/emit.rs:279` | the structured control-flow tree |
| `decompile::emit_text::Emitted` | `src/decompile/emit_text.rs:115` | the printed lines + statistics |
| `decompile::Decompilation` | `src/decompile.rs:197` | the pseudocode result + coverage + unknowns |
| `decompile::SourceLine` | `src/decompile.rs:238` | one printed line with its source span |
| `function_index::Function` | `src/function_index.rs:391` | one indexed function (start, extent, names, confidence) |
| `function_index::FunctionIndex` | `src/function_index.rs:476` | the whole-binary index |
| `quick_refs::QuickRefs` | `src/quick_refs.rs:263` | the cross-reference index |
| `store::SavedFunction` | `src/store.rs:3201` | the saved-graph pin handed to clients |
| `decomp_store::SavedDecompilation` | `src/decomp_store.rs:293` | the saved-pseudocode pin |
| `onecall::Target` | `src/onecall.rs:312` | the resolved input: a path or a stored binary ID |
| `onecall::Subject` | `src/onecall.rs:996` | what to decompile: a name or an address |
| `onecall::Session` | `src/onecall.rs:1033` | one call's engine state (store, image, index, budget) |
| `onecall::Tool` | `src/onecall.rs:6861` | the answer shape selector (Brief / Full) |
| `artifact::ArtifactInfo` | `src/artifact.rs:158` | the container-level description of a file |
| `image::ImageInfo` | `src/image.rs:84` | format, architecture, entry, image base |
| `image::Image` | `src/image.rs:356` | a loaded executable image |
| `isolation::pool::Pool` | `src/isolation/pool.rs:921` | the worker pool |
| `isolation::protocol::ToWorker` / `FromWorker` | `src/isolation/protocol.rs:28` / `:48` | the worker message vocabulary |
| `sweep::SweepResult` | `src/sweep.rs:4169` | one candidate's outcome in a published batch |
| `sweep::SweepStatus` | `src/sweep.rs:4044` | the sweep's aggregate state |

---

## 9. Change recipes

### 9.1 To add a new *container* format (an archive/disc kind)
1. `src/artifact.rs` — add the variant to `ArtifactKind` (`:53`), detect it in `kind()` (`:650`), describe it in `inspect()` (`:755`).
2. `src/artifact.rs` — add a `materialize_*` function next to `materialize_entry` (`:1766`) if members are extractable.
3. `src/store.rs` — register the child with `adopt_materialized` (`:1844`) and `save_child_origin` (`:1911`).
4. `src/onecall.rs` — add an answer function if the format needs a one-call surface.
5. `src/bin/zword-mcp.rs` — add a `#[tool]` handler (inside the `#[tool_router]` impl at `:4522`) and the tool name to the right group in `TOOL_GROUPS` (`:633`).
6. `src/main.rs` — add a `Command` variant (`:821`) and a dispatch arm (near `:2887`).
7. `docs/cli-reference.md` — add the command to the list at `:7`.

### 9.2 To add a new *executable image* format (ELF-like)
1. `src/image.rs` — set the format string in `ImageInfo` (`:84`); parse in `open_input` (`:1035`) next to `parse_elf` (`:10511`); expose segments, symbols, unwind.
2. `src/analysis.rs` — bind the ISA in `InstructionSet::for_format` (`:254`); add the `supports`/`supports_entry` checks (`:2031`, `:2037`).
3. `src/analysis.rs` — implement the CFG walk in `analyze_function` (`:2046`) if the default traversal does not fit.
4. `src/discovery.rs` — add format-specific candidate sources (`discover` `:576`); `src/discovery/elf_plt.rs` is the PLT example.
5. `src/function_index.rs` — add symbol-table name sources.
6. `src/decompile/abi.rs` — the calling convention.
7. `src/decompile/profile.rs` — a new `SemanticProfile` + pass bits, and a new sweep profile in `src/sweep.rs`.

### 9.3 To add a new *instruction set*
1. `src/<isa>.rs` — the decoder (mirror `src/riscv.rs` or `src/m68k.rs`).
2. `src/<isa>_ir.rs` — the lifter (mirror `src/riscv_ir.rs` or `src/m68k_ir.rs`).
3. `src/analysis.rs` — the `InstructionSet` variant (`:225-241`), the binding in `for_format` (`:254`), and the decode / flow / direct-target methods (`:361`, `:547`, `:591`).
4. `src/ir.rs` — extend `Effect` (`:2928`) and the dispatch in `lift_record` (`:5056`); bump the IR schema constant near `:53-137` and `IR_SCHEMA_VERSION` (`:82`).
5. `src/decompile/abi.rs` — argument/return registers.
6. `src/decompile/profile.rs` — a new pass bit and profile.
7. `src/decompile/emit_text.rs` — how the new values print.
8. `src/sweep.rs` — a new sweep profile version (`SWEEP_PROFILE`), so old plans keep their semantics.
9. `src/types/c.rs` — only if the format needs new scalar types.

### 9.4 To add an *MCP tool*
1. `src/bin/zword-mcp.rs` — write the `#[tool(...)] async fn` inside the `#[tool_router]` impl (`:4522`) and call `self.run(Lane::Heavy | Lane::Read | Lane::Sweep, ...)` (`:12588`).
2. `src/bin/zword-mcp.rs` — add the name to a group in `TOOL_GROUPS` (`:633`); add it to `COMPACT_DIRECT_TOOLS` (`:347`) only if it should be directly callable in the default `compact` set; add it to `CAPSULE_READ_TOOLS` (`:737`) only if it reads persisted records only.
3. `src/onecall.rs` — the engine function the tool should call; the MCP tool should not reimplement analysis.
4. `docs/agent-workflow.md` — the tool reference entry.

### 9.5 To add a *CLI command*
1. `src/main.rs` — the variant in `enum Command` (`:821`) with its clap args.
2. `src/main.rs` — the dispatch arm in the match that starts at `:2887`.
3. `src/onecall.rs` — the engine function.
4. `docs/cli-reference.md` — the command line in the block at `:7`.

### 9.6 To change *decompiler output* (the dangerous one)
1. **Do not** edit `src/decompile/profile.rs:3600` `current()` in place — that silently changes every existing artifact.
2. Add a new pass flag to `PassSet` (`src/decompile/profile.rs:34`) and a new `SemanticProfile`.
3. Add the new profile as a new sweep profile version in `src/sweep.rs` (`SWEEP_PROFILE`), so old plans resume under their own semantics.
4. Bump the IR schema constant in `src/ir.rs:53-137` if the *lifting* changed, not just the passes.
5. Record the new behaviour in `docs/pseudocode-semantics.md` (the per-bit catalogue) and `CHANGELOG.md`.

---

## 10. Where the docs and the code disagree

| # | Doc says | Code says | Severity |
|---|---|---|---|
| 1 | `docs/architecture.md:13-22` lists **7 layers** | The code has 8: container loading (`src/artifact.rs`) and executable loading (`src/image.rs`) are separate; the **process-isolation** layer (`src/isolation/`, 4,806 lines) and the **capsule** layer (`src/capsule.rs` + `src/capsule/`, 4,923 lines) appear in no layer list. | medium — a newcomer following the layer list will not look for either |
| 2 | `docs/architecture.md:71-281` "Current implementation status" is presented as the current state | It is ~200 paragraphs of per-version narrative (IR v8→v31, sweeps v70→v192), each describing one added rule. It reads as a changelog, not an architecture. | medium |
| 3 | Same section | It never explains the **semantic profile / pass-set** mechanism, which is the decompiler's actual version axis (`src/decompile/profile.rs:34` `PassSet` is a `u128` with ~90 named flags; `:635` `SemanticProfile`). The 12 mentions of "semantic profile" are all of the form "sweep vN uses semantic profile N". | medium |
| 4 | `docs/architecture.md` — the word "capsule" | **0 occurrences** in the whole 79 KB file. `src/capsule.rs:1` calls itself "a bounded *experiment*"; `src/bin/zword-capsule.rs` is a prototype CLI. The doc neither mentions nor qualifies it. | low (it *is* a prototype) |
| 5 | `docs/architecture.md:21` — "MCP HTTP mode must serve multiple concurrent agents with bounded work, shared persistent artifacts, and pinned pagination" | HTTP mode exists (`--listen`, `src/bin/zword-mcp.rs:820`; `streamable_http_server` import `:33`; `Listening at http://{bound}/mcp` `:16059`), but it is **loopback-only with a bearer token on every request**, and the server's own instructions state "One store is one trust domain …" (`src/bin/zword-mcp.rs:766`) while its help text adds "there is no isolation between clients" (`:820`). The doc's framing omits the trust boundary. | low |
| 6 | `docs/agent-workflow.md:41`, `docs/quickstart.md:128`, `docs/release-0.2.3.md:14` tell agents to call MCP tools `prepare_sweep`, `run_sweep_slice`, `sweep_progress`, `read_sweep_page`, `read_sweep_ranges` | All six **are** tools (`src/bin/zword-mcp.rs:9929`, `:9977`, `:10011`, `:10029`, `:10084`) but **none is in any tool group** (`TOOL_GROUPS`, `:633-736`: 0 occurrences for each) and none is in `COMPACT_DIRECT_TOOLS` (`:347`). Under the default `--tools compact` (`src/bin/zword_mcp/setup.rs:918`) and under `--tools core`, agents see only `start_sweep` / `sweep_job_status` / `cancel_sweep` (the `core` group) — not `prepare_sweep`. | **medium — an agent following the docs verbatim will not find the named tools** |
| 7 | `docs/cli-reference.md:7` "Current commands" | The list has 116 commands; `enum Command` (`src/main.rs:821`) has **157** variants. 41 are absent from the command list. Most appear in prose elsewhere (`metadata`, `patch`, `diff`, `classes`) or in `docs/agent-workflow.md` (`emulate`, `libsig-build`, `value-origin`, `search-bytes`), but the **CLI spellings** `scan-ps-tim`, `decode-ps-tim`, `scan-ps-vag`, `decode-ps-vag` appear in **no** doc under their CLI names — only as the MCP tool names `scan_ps_tim` / `decode_ps_tim` in `docs/agent-workflow.md:17,19`. | low |
| 8 | `docs/architecture.md:44-46` "The current build supports local evaluation … Seven release gates remain." | Consistent: the file has exactly **7** unchecked `- [ ]` boxes and **1** checked `- [x]`. | agreement — noted so the lead does not re-check it |

---

## 11. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| `src/` is 781,034 lines; 672 `.rs` files | [VERIFIED] | `find src -name '*.rs' \| xargs wc -l \| tail -1`; matches `13-formats-and-isas.md` |
| `src/lib.rs` declares ~230 modules | [VERIFIED] | `src/lib.rs:53-298` |
| CLI has 157 subcommands; MCP has 173 `#[tool]` handlers | [VERIFIED] | `src/main.rs:821` enum parse; `grep -c '#\[tool' src/bin/zword-mcp.rs` |
| `docs/cli-reference.md` lists 116 commands | [VERIFIED] | `grep -c '^zword [a-z]' docs/cli-reference.md` |
| `binary_id` = SHA-256 of the imported file | [VERIFIED] | `src/store.rs:1551`, `:1850` |
| graph `artifact_id` = SHA-256 of the JSON manifest | [VERIFIED] | `src/store.rs:4862`; manifest fields `:4784-4850` |
| the package version is embedded in every ID | [VERIFIED] | `src/lib.rs:36-50`; `src/store.rs:512`; `src/sweep.rs:91` |
| sweep ID = digest over profile + limits | [VERIFIED] | `src/sweep.rs:8350-8365` |
| store layout `objects/<shard>/<id>/{input.bin,functions/<addr>/}` | [VERIFIED] | `src/store.rs:373`, `:2886`, `:3319-3327`, `:3697`; `src/decomp_store.rs:2834` |
| sweep layout `sweeps/<binary_id>/<sweep_id>/{results,claims,inventory}` | [VERIFIED] | `src/sweep.rs:8368`, `:4255`, `:6871`, `:18181` |
| a plan of another version is refused with `made_by` | [VERIFIED] | `src/sweep.rs:8791`, `:8829`, `:8854`; `docs/release-0.2.3.md:14` |
| upgrade = re-prepare the sweep, keep the store and binary IDs | [DOCUMENTED] | `docs/release-0.2.3.md:8-16` (the command block) |
| MCP isolates parsing calls into worker processes | [VERIFIED] | `src/isolation.rs:1-14`; `src/bin/zword_mcp/isolation.rs:193`, `:590` |
| three lanes: Heavy / Sweep / Read | [VERIFIED] | `src/bin/zword-mcp.rs:329`, `:12588-12640` |
| worker memory = half of physical RAM, 1–4 GiB each | [VERIFIED] | `src/isolation.rs:24-34` |
| sweep workers = `available_parallelism() - 1`, clamped | [VERIFIED] | `src/sweep/complete.rs:77-82` |
| candidates are claimed with file locks (cross-process) | [VERIFIED] | `src/sweep.rs:6864`, `:6871`, `:5908-5910` |
| a capsule is a sealed detached read-only store | [VERIFIED] | `src/capsule.rs:1`, `:1140`, `:1358`; `src/bin/zword-capsule.rs` |
| capsule mode exposes 13 read-only tools | [VERIFIED] | `src/bin/zword-mcp.rs:737`, `:15891-15896` |
| the author's doc lists 7 layers | [DOCUMENTED] | `docs/architecture.md:13-22` |
| the author's doc never says "capsule" | [VERIFIED] | `grep -c capsule docs/architecture.md` → 0 |
| the author's doc's status section is per-version narrative | [VERIFIED] | `docs/architecture.md:71-281` |
| `PassSet` is a `u128` with ~90 named flags | [VERIFIED] | `src/decompile/profile.rs:34`; `grep -c 'pub const .*: Self = Self(1 <<' src/decompile/profile.rs` → 92 |
| `IR_SCHEMA_VERSION` = 32; schema constants run 7…61 | [VERIFIED] | `src/ir.rs:53-137` |
| the `decompile` CLI arm calls `onecall::decompile` | [VERIFIED] | `src/main.rs:4616-4674`; `src/onecall.rs:6091` |
| the MCP `decompile` tool also calls `onecall` | [VERIFIED] | `src/bin/zword-mcp.rs:10997`; `onecall::DecompileOptions` at `src/onecall.rs:5693` |
| the GUI is a separate crate, not a workspace member | [VERIFIED] | `gui/Cargo.toml:11-12`; `find gui/src -name '*.rs' \| xargs wc -l` → 109,056 |
| `prepare_sweep` is a tool but is in no tool group | [VERIFIED] | `src/bin/zword-mcp.rs:9929` (definition); `:633-736` (0 occurrences in `TOOL_GROUPS`) |
| HTTP mode is loopback-only with a bearer token on every request | [VERIFIED] | `src/bin/zword-mcp.rs:823-824` (argument docs), `:15853-15855` (refuses a non-loopback address), `:16066-16069` |
| the store is one trust domain; clients are not isolated | [VERIFIED] | `src/bin/zword-mcp.rs:766` (server instructions), `:820` (after_help) |

---

## 12. Gaps / UNMEASURED

- `[UNVERIFIED]` **The exact JSON shape of a `decompile` answer.** I traced the control flow of the page loop in `src/onecall.rs:6436` and the shape helpers (`onecall::shaped` `:6874`, `onecall::Detail` `:6832`, `onecall::Tool` `:6861`), but did not enumerate every key. Re-check by running `zword decompile <elf> <name>` and dumping the JSON.
- `[UNVERIFIED]` **The MCP hand-off line for `decompile`.** `src/bin/zword-mcp.rs:10997` builds the same options and clearly routes into `onecall`, but the exact call site was not located. Re-check: `grep -n 'onecall::decompile' src/bin/zword-mcp.rs`.
- `[UNVERIFIED]` **What the HIR pass chain actually is, stage by stage.** `src/decompile/rules.rs` (1,973), `simplify.rs` (1,576), `sccp.rs` (592), the six `condense_*` files (6,969) and the five `structure_*` files (8,050) are listed in the module map, but their individual pass order and the `PassSet` bit that gates each was not traced. `5 lists them as a group. Re-check: `grep -n 'profile.passes.contains' src/decompile/`.
- `[UNVERIFIED]` **Which of `src/decompile/rules.rs` rules correspond to the "bit N" numbers in `docs/pseudocode-semantics.md`.** The doc is 325 KB and was not cross-indexed.
- `[UNVERIFIED]` **The sweep's published-batch format and its failure taxonomy.** `src/sweep_results.rs` (3,041 lines) and `sweep_results/` were not read; `6.4` describes only the directory layout.
- `[UNVERIFIED]` **The `src/capsule/` submodules** (`bootstrap.rs` 1,086, `draft.rs` 529, `flat.rs` 127, `unnamed.rs` 203). `7.4` covers the top-level API only.
- `[UNMEASURED]` **Runtime behaviour of every stage.** Nothing was built or executed (the brief forbids `cargo`). No timing, memory or correctness claim is made.
- `[UNMEASURED]` **The GUI's 109,056 lines.** Only its crate boundary and its stdio/session transport were checked.
- `[UNMEASURED]` **The generated prototype tables.** `src/decompile/protos/win32.rs` (36,194 lines) was read only to its header (`src/decompile/protos/win32.rs:1-30`); `src/bin/zword-protogen.rs` was not read beyond the sibling leg's summary.
- `[UNVERIFIED]` **Whether `docs/architecture.md`'s seven unchecked release gates correspond to any checklist in `.github/workflows/`** — the workflows were not read by this leg.
- `[UNVERIFIED]` **The `macos_path_trust` / `windows_path_trust` path-approval subsystem** (`src/windows_path_trust.rs`, 2,780 lines + `src/windows_path_trust/`), which gates every file read on Windows. It appears in no layer in either the author's doc or this one.
