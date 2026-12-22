# zword CLI and MCP reference

> Leg: cli-mcp · Model: MiniMax-M3.1-Flash · Date: 2026-12-20 · zword SHA: 1d2f55f · Sources: `upstream/zword/src/main.rs`, `upstream/zword/src/bin/zword-mcp.rs`, `upstream/zword/src/onecall.rs`, `upstream/zword/src/store/trust.rs`, `upstream/zword/docs/cli-reference.md`, `upstream/zword/src/bin/zword_mcp/setup.rs`, plus the lead's probe captures and my own runs against the release binary.
> Scope: what a script can call, what each call does, what it writes, and what is undocumented. It does not document analysis semantics, output schemas, or the MCP tool reference (see `docs/agent-workflow.md`).

## TL;DR

- [VERIFIED] The CLI is a single Clap program: one flat command list, no subcommand groups except `firmware` (which delegates to its own enum, `src/main.rs:1249`).
- [VERIFIED] **157** commands exist in `src/main.rs:821-2403`; `docs/cli-reference.md` documents **115** of them; **42** are undocumented.
- [VERIFIED] Every command prints one JSON document on stdout; exit 0 = answer produced, 1 = no answer (`status` error/failed/unsupported/read_only/stale), 2 = the argument parser rejected the line (`src/main.rs:2641-2699`, `docs/cli-reference.md:256-266`).
- [VERIFIED] There are **no global flags**: no `global = true` argument exists in `src/main.rs`. `--strict-path-trust` is stripped from argv *before* Clap parses it (`src/main.rs:2573, 2603`).
- [VERIFIED] The MCP server advertises **171** tools over protocol `2025-06-18` (my live `initialize` + `tools/list`), of which 19 + 3 routes are the default `compact` set (22).
- [VERIFIED] The six sweep tools (`prepare_sweep`, `run_sweep_slice`, `sweep_progress`, `read_sweep_page`, `read_sweep_integrity`, `read_sweep_ranges`) are direct `#[tool]` methods, **not** in `TOOL_GROUPS` (`src/bin/zword-mcp.rs:633-731`, definitions at 9929-10084).
- [VERIFIED] CLI and MCP share one analysis path: `src/onecall.rs:6861` defines the 7 one-call tools both surfaces call.
- [VERIFIED] The store is `--store DIR`, default `.zword` **relative to the current directory** (71 default sites in `src/main.rs`). `ZWORD_STATE_DIR` is a *different* thing: the per-user state folder holding the installation key (`src/store/trust.rs:453-465`).
- [VERIFIED] 11 commands write outside the store by default into `.zword/objects` (`src/main.rs:1262-1449`); `sweep-export` and `patch-write` write wherever you point them.
- [VERIFIED] `--replay` is **not** a zword flag at this SHA; it is an opt-in slow step of the benchmark harness only (`benchmarks/scorecard/run.py:535`).

## 1. How the CLI is structured

| Aspect | Fact | Source |
|---|---|---|
| Entry point | `fn main()` | `src/main.rs:2591` |
| Parser | Clap derive; one `Cli` struct with one `#[command(subcommand)] command: Command` field | `src/main.rs:33-49` |
| Command list | `enum Command` (clap `Subcommand`), 157 variants | `src/main.rs:821-2403` |
| Dispatch table | `fn run(command: Command) { match command { ... } }`; per-command arms | `src/main.rs:2886` |
| Store selection | `fn persisted_native_store(command)` decides which commands need a store | `src/main.rs:2857-2883` |
| One-call family | arms call `target.run_shaped(onecall::Tool::…, &detail, …)` | `src/main.rs:4564-4740` |
| Output | exactly one JSON document on stdout; `decompile --text` prints bare pseudocode; sweep commands also print progress lines on stderr | `docs/cli-reference.md:256-258`, `src/main.rs:34-45` |
| Exit codes | 0 = answer produced (may be `partial`/`preparing`); 1 = no answer, JSON `status` is error/failed/unsupported/read_only/stale; 2 = Clap parse error | `src/main.rs:2641-2699`, `docs/cli-reference.md:256-266` |

Structure notes:

- **Flat, not grouped.** Every variant is a top-level command. The only nested set is `firmware`, which forwards to `zword::raw_firmware_cli::FirmwareCommand` (`src/main.rs:1249`, `src/main.rs:2887`). `apple` is *one* command with an `operation` string (`src/main.rs:1405-1443`), not a group.
- **No global flags.** Each command carries its own `--store`, `--offset`, `--limit`. There is no `global = true` argument in the file, so `zword --store X inspect f` is invalid: `--store` belongs to the subcommand (`zword inspect` has no `--store` at all - verified, it errors with exit 2).
- **Per-command `--store` default `.zword`**, i.e. *relative to the current working directory*, not to a home directory (example: `src/main.rs:374`).
- **Hidden pre-parse flag.** `--strict-path-trust` (or `ZWORD_STRICT_PATH_TRUST=1`) is removed from argv before Clap sees it (`src/main.rs:2573, 2603`, `src/main.rs:34-45`).

### How the counts were obtained

- **157 commands** [VERIFIED]: parsed `src/main.rs` lines 821-2403 and matched every variant line of `enum Command` (`^    [A-Z][A-Za-z0-9]*`), then applied clap's kebab-case rule, overriding the two explicit `#[command(name = …)]` renames (`src/main.rs:2101` `search-insns`, `src/main.rs:2119` `search-const`). Cross-check: `zword --help` prints **158** command lines; the set difference against the 157 is exactly clap's built-in `help` subcommand.
- **116 documented** [VERIFIED]: counted lines beginning with `zword ` in `docs/cli-reference.md` (123 such lines, 116 distinct second tokens). One token is the prose `zword is implemented in Rust` (`docs/cli-reference.md:291`) and is not a command, so **115 real commands are documented** and **42 of 157 are not** (listed in section 6).

## 2. Subcommand inventory (157)

All rows: command name, the `src/main.rs` line of its variant, and its one-line purpose (the variant's own doc comment).

# Native, one-call questions (path or binary ID, no sweep needed)
| command | src/main.rs | purpose |
|---|---|---|
| `find-function` | 1818 | Find a function, import, or named address by name. One call from a path. |
| `function-at` | 1871 | Find the function that contains an address. One call from a path. |
| `function-coverage` | 1880 | Report executable bytes attributed to the bounded function index. |
| `decompile` | 1885 | Decompile a whole function by name or address. One call from a path. |
| `decompile-at` | 1779 | Analyze, decompile, and print the first pseudocode page of one function. |
| `xrefs` | 1917 | List references to a function, import, or address. One call from a path. |
| `callers` | 1930 | List the functions that call a function, jump to it, or branch into it (via: call, tail_jump, conditional_branch, or through a named pointer slot). One call from a path. |
| `callees` | 1942 | List the functions and imports a function calls, jumps to, or branches into (via says which). One call from a path. |
| `find-string` | 1953 | Find strings and the functions that reference them. One call from a path. |
| `metadata` | 1850 | Objective-C and Swift metadata of a Mach-O image (classes, methods, selectors, protocols, Swift types). One call from a path. |
| `value-origin` | 2029 | Where a value comes from inside one function (backward data flow). One call from a path. |
| `value-uses` | 2044 | Where a parameter or a call result goes inside one function (forward data flow). One call from a path. |
| `caller-args` | 2064 | What each direct caller passes as argument N of a function. One call from a path. |
| `search-bytes` | 2081 | Find a byte pattern: hex bytes, ?? any byte, ? any nibble. One call from a path. |
| `search-insns` | 2102 | Find an instruction sequence, for example "mov r64, imm; call ->malloc". |
| `search-const` | 2120 | Find a constant in code (immediates, addresses, built values) and data. |
| `preview-native-functions` | 1791 | Preview known function starts from one private copy of a native image. |
| `preview-function-inventory` | 1834 | List discovered functions using a private copy without publishing a snapshot or index. |
| `prepare` | 1975 | Build the function, reference, and string indexes of a binary ahead of use. |
| `diff` | 2203 | Compare two builds of one binary: matched, changed, added and removed functions, and what differs inside a matched pair. One call from two paths or binary IDs; repeat the same call while it answers preparing. |
| `emulate` | 2207 | Run a function in zword's emulator (its lifted IR, never the host processor) with arguments; report why it stopped, the return value, the calls made and the memory written. One call from a path. |
| `emulate-until` | 2220 | Run a function in zword's emulator until an address is reached (the Nth time) and show the registers and memory there. One call from a path. |
| `assemble` | 2312 | Assemble x86-64 or AArch64 instructions at an address, checked by decoding them again. The target is a binary (its architecture and names) or the word x86_64 or aarch64. Saves nothing. |
| `classes` | 2352 | List the C++ classes the image's RTTI names (MSVC or Itanium), with bases and vtable counts, and tables found only from constructors' stores (inferred). Paged. One call from a path. |
| `class` | 2370 | Read one C++ class: bases, derived classes, vtables with the function in each slot, constructors, destructors, methods, and where each fact came from. One call from a path. |
| `kernel` | 1988 | Query an Apple kernelcache (IM4P, raw, or kernel collection): kexts, system calls, Mach traps, MIG routines, IOKit classes and vtables, inferred names, fixed-up pointers, and callers across kexts. |
| `kernel-sweep` | 2011 | Sweep every kext of a kernelcache (or the --kext ones) as durable, resumable per-image sweeps and report per-kext status. |
# Store, import and persisted reads
| command | src/main.rs | purpose |
|---|---|---|
| `import` | 1455 | Capture an immutable input once and return its content ID. |
| `analyze` | 1463 | Analyze one x86-64 or AArch64 function and persist its disassembly graph. |
| `analyze-id` | 1477 | Analyze an already imported binary without copying it again. |
| `decompile-id` | 1489 | Lift a stored graph, build SSA, render pseudocode, and persist every stage. |
| `read` | 1540 | Read a stored function graph, paging blocks and call targets independently. |
| `read-decompilation` | 1499 | Read a bounded pseudocode page from one immutable decompilation. |
| `read-decompilation-diagnostics` | 1512 | Read a bounded page of unresolved effects from a pinned decompilation. |
| `read-semantic-document` | 1525 | Read and verify a byte range of a pinned semantic JSON document. |
| `read-native-bytes` | 1664 | Read original file-backed bytes at a preferred native virtual address. |
| `instructions-at` | 1677 | Decode a bounded sequence of instructions with their original bytes. |
| `catalog` | 1767 | List the binaries, views, sweeps, and indexes present in a store. |
| `strings-build` | 1689 | Scan a stored ELF, PE, or Mach-O image and persist its string index. |
| `strings` | 1695 | Page or search ASCII, UTF-8, and UTF-16LE strings of a native image. |
| `strings-xrefs` | 1702 | List the functions whose instructions address matching strings. |
| `symbols` | 1749 | Page ELF or Mach-O symbol tables, imports, or exports with file offsets. |
| `functions` | 1716 | Find sweep functions by name, start address, containing address, or status. |
| `xref-build` | 1628 | Capture published sweep graphs and persist a reference index. |
| `xref-to` | 1638 | Read direct and inferred references to a target in a pinned index. |
| `xref-from` | 1651 | Read supported static data references from a pinned function graph. |
| `i64-inspect` | 826 | Inspect read-only IDA database functions, names, types, records, ranges, or flags. |
# Native sweeps
| command | src/main.rs | purpose |
|---|---|---|
| `sweep-prepare` | 1557 | Discover function candidates and create a durable whole-image sweep. |
| `sweep-run` | 1571 | Analyze and decompile discovered candidates: a bounded slice, or with --all every pending candidate in this one process. |
| `sweep-export` | 1573 | Run a durable whole-image sweep and write a TSV of pinned pseudocode. |
| `sweep-progress` | 1575 | Read the durable progress of a whole-image sweep. |
| `sweep-page` | 1582 | Page through discovered candidates and their stored results. |
| `sweep-integrity` | 1593 | Verify a page of saved sweep result records. |
| `sweep-ranges` | 1606 | Page through executable bytes that discovery did not decode. |
| `sweep-inline-data` | 1617 | Page through Mach-O function-start records classified as inline data. |
# PE and resources
| command | src/main.rs | purpose |
|---|---|---|
| `inspect` | 824 | Inspect an artifact or list archive members without extracting them. |
| `pe-imports` | 904 | Page the ordinary import records of an imported PE. |
| `pe-delay-imports` | 914 | Page the delay-load import records of an imported PE. |
| `pe-exports` | 924 | Page named, ordinal-only, and forwarded PE export records. |
| `resources` | 937 | Page the resources of a PE file (.exe, .dll, .sys, .mui, ...): the type/name/language tree, decoded string and message tables, version info, manifests, dialogs, menus, the MUI configuration, and string or message IDs resolved across a base image and its .mui files. |
# Managed CIL (.NET)
| command | src/main.rs | purpose |
|---|---|---|
| `cil-instructions` | 977 | Page structural CIL instructions for one managed PE MethodDef token. |
| `cil-control-flow` | 989 | Page CIL transfer edges and verified instruction targets for a MethodDef. |
| `cil-persist` | 1001 | Persist the validated CIL transfer rows for an imported method. |
| `cil-read` | 1009 | Read saved CIL control-flow rows by pinned artifact ID. |
| `cil-decompile` | 1022 | Decompile an imported CIL method and save the result by digest. |
| `cil-read-decompilation` | 1024 | Read byte-backed pseudocode from a pinned CIL decompilation. |
| `cil-sweep-prepare` | 1026 | Prepare a shared sweep of all MethodDef entries in a managed PE. |
| `cil-sweep-run` | 1028 | Decompile a bounded slice of managed methods and publish the results. |
| `cil-sweep-progress` | 1030 | Read durable progress for a managed assembly sweep. |
| `cil-sweep-page` | 1032 | Page MethodDef tokens and their pinned pseudocode IDs. |
# Android DEX
| command | src/main.rs | purpose |
|---|---|---|
| `dex-class-methods` | 1034 | Page the methods defined in one class of an imported DEX. |
| `dex-method-code` | 1045 | Read exact 16-bit code units from a method defined in an imported DEX. |
| `dex-method-instructions` | 1057 | Page Dalvik instruction and payload boundaries with encoded references. |
| `dex-persist` | 1069 | Persist the decoded instruction layout of a DEX method. |
| `dex-read` | 1077 | Read a pinned Dalvik instruction page. The offset is a row ordinal. |
| `dex-decompile` | 1090 | Decompile a defined DEX method and save the result by digest. |
| `dex-read-decompilation` | 1092 | Read verified pseudocode from a pinned Dalvik decompilation. |
| `android-jni-binding` | 1094 | Match a DEX native declaration to a named ELF export in the same APK. |
| `read-android-jni-binding` | 1109 | Read a saved Android JNI declaration and native export match. |
| `android-jni-render` | 1115 | Render saved native pseudocode using a verified Android JNI signature. |
| `dex-sweep-prepare` | 1123 | Prepare a shared sweep of all methods defined in a DEX. |
| `dex-sweep-run` | 1125 | Decompile a bounded slice or run a full DEX sweep and publish the results. |
| `dex-sweep-progress` | 1127 | Read durable progress for a DEX sweep. |
| `dex-sweep-page` | 1129 | Page DEX method selectors and pinned pseudocode IDs. |
# JVM / Java
| command | src/main.rs | purpose |
|---|---|---|
| `jvm-method` | 1131 | Page structural instructions in a Java method's Code array. |
| `jvm-decompile` | 1142 | Decompile one JVM method and save the result by digest. |
| `jvm-read-decompilation` | 1144 | Page a pinned JVM decompilation after restart. |
| `jvm-sweep-prepare` | 1146 | Prepare a resumable sweep of the methods in a JVM class or archive. |
| `jvm-sweep-run` | 1148 | Run one bounded slice of a JVM sweep. |
| `jvm-sweep-progress` | 1150 | Read saved JVM sweep progress. |
| `jvm-sweep-page` | 1152 | Page JVM sweep method results and artifact pins. |
| `jvm-sweep-classes` | 1154 | Page class inputs and archive member evidence from a JVM sweep. |
# WebAssembly
| command | src/main.rs | purpose |
|---|---|---|
| `wasm-function` | 1156 | Page through validated operators and stack previews of a core WebAssembly function. |
| `wasm-persist` | 1167 | Persist validated operator and stack state for a core WebAssembly function. |
| `wasm-read` | 1174 | Read operators from an immutable WebAssembly function artifact. |
| `wasm-decompile` | 1186 | Validate and persist structured pseudocode for a WebAssembly function. |
| `wasm-read-decompilation` | 1188 | Read a verified page of pinned WebAssembly pseudocode. |
| `wasm-sweep-prepare` | 1190 | Prepare a resumable pseudocode sweep of a core WebAssembly module. |
| `wasm-sweep-run` | 1192 | Process a bounded slice of a prepared WebAssembly sweep. |
| `wasm-sweep-progress` | 1194 | Read durable WebAssembly sweep progress and coverage counts. |
| `wasm-sweep-page` | 1196 | Page through WebAssembly function results and their pinned artifacts. |
# Source snapshots
| command | src/main.rs | purpose |
|---|---|---|
| `source-import` | 1198 | Capture an immutable snapshot of the regular files in a directory. |
| `source-inventory` | 1204 | List files and content digests in a captured source snapshot. |
| `source-search` | 1214 | Find literal UTF-8 matches in a captured source snapshot. |
| `source-read` | 1225 | Read an exact base64 byte range from a captured source file. |
| `source-build-symbols` | 1236 | Build an immutable Rust syntax index for a captured source snapshot. |
| `source-symbols` | 1238 | Page through Rust declarations and reference sites for an exact name. |
# Apple platform, containers and images
| command | src/main.rs | purpose |
|---|---|---|
| `dyld-image` | 842 | Inspect Mach-O metadata at one dyld cache image index. |
| `dyld-select` | 844 | Pin a dyld cache image and its verified companions for native analysis. |
| `dyld-cache` | 848 | Ask about a dyld shared cache by path: images, names, exports, pointers, stubs, callers, callees, strings, ObjC; `select` pins an image for decompile, xrefs, and sweeps. |
| `macho-slice-select` | 861 | Pin a universal Mach-O slice for native analysis. |
| `macho-slice-bytes` | 868 | Read a page of original bytes through a universal Mach-O slice view. |
| `fileset-image` | 878 | Inspect an embedded Mach-O image in an imported fileset. |
| `fileset-select` | 885 | Pin an embedded Mach-O image for analysis without copying its parent. |
| `fileset-bytes` | 892 | Read original file-backed bytes from one embedded fileset segment. |
| `apple` | 1405 | Apple platform operations: IPSW/OTA components, AEA/pbzx/Apple Archive, RTKit firmware, APFS volumes, snapshots, paths and file reads. |
| `firmware` | 1249 | Apple boot-chain, SEP and platform firmware: inspect, components, sep-apps, iboot-symbols, devicetree, trustcache, im4m, decrypt, select. |
| `ipsw-inventory` | 1240 | Page through the outer firmware components of an IPSW package. |
| `img4-inspect` | 1251 | Inspect bounded IMG4/IM4P wrapper metadata without reading its payload. |
| `materialize` | 1259 | Materialize an archive, disc, or visible PS4 CNT metadata member by index. |
| `materialize-slice` | 1268 | Materialize one architecture slice of a universal Mach-O image. |
| `materialize-img4-payload` | 1277 | Materialize the exact payload bytes of an IMG4 or IM4P wrapper. |
| `decode-img4-payload` | 1285 | Expand a supported compressed plaintext IM4P payload. |
| `hfs-catalog` | 1364 | Read a page from an HFS Plus or HFSX catalog. |
| `apfs-directory` | 1373 | Page entries in an APFS directory in the selected live checkpoint. |
| `apfs-file-extents` | 1384 | Page verified physical mappings for a regular APFS data fork. |
| `materialize-apfs-file` | 1394 | Copy the supported APFS data fork of a regular file selected by inode. |
| `materialize-hfs-file` | 1444 | Copy the data fork of a selected HFS Plus or HFSX catalog file. |
| `materialize-dmg-volume` | 1355 | Materialize one UDIF disk image block map by index. |
| `child-origin` | 1349 | Reopen a child source record by its origin ID. |
# Console media and textures
| command | src/main.rs | purpose |
|---|---|---|
| `inspect-xa-audio` | 1293 | List encoded CD-XA audio file numbers and channels in a raw sector-body stream. |
| `scan-ps-tim` | 1295 | Find structurally valid PlayStation TIM textures in a standalone or embedded file. |
| `decode-ps-tim` | 1305 | Decode a PlayStation TIM texture at an original byte offset to an RGBA8 PNG. |
| `scan-ps-vag` | 1317 | Find structurally valid PlayStation VAG audio in a standalone or embedded file. |
| `decode-ps-vag` | 1327 | Decode one PlayStation VAG record to a linear native-rate PCM WAV. |
| `decode-xa-audio` | 1337 | Decode one encoded CD-XA audio channel into a signed PCM WAV child. |
# Annotations, types, patches and signatures
| command | src/main.rs | purpose |
|---|---|---|
| `annotate` | 2157 | Save names, comments, variable names, notes and tags about a binary (one edit from flags, or a batch with --edits), applied atomically. Later one-call answers show them beside the observed names. |
| `define-function` | 2166 | Define function starts you know (from a trusted symbol list, say) so the function index, function-at, decompile and new sweeps treat them as functions. Saved with the binary's annotations, labelled user. |
| `remove-function-definition` | 2173 | Delete function starts saved by define-function. |
| `annotations` | 2180 | List or search a binary's saved annotations, or the history of one. |
| `annotations-export` | 2187 | Export a binary's saved annotations as one JSON document. |
| `annotations-import` | 2194 | Import a document written by annotations-export, as one revision. |
| `types-define` | 2259 | Define C types (struct, union, enum, typedef) for a binary; reports each field's offset under the binary's ABI. |
| `types` | 2267 | List, search and read a binary's types, signatures and applied types, or the built-in library. |
| `types-apply` | 2274 | Apply a function signature, a variable type or a global type. |
| `types-load` | 2282 | Load DWARF (from the ELF or a separate debug file) or a PDB by path, check that it matches the binary, and import it. |
| `types-remove` | 2289 | Remove types, signatures, applied types or a debug import. |
| `patch` | 2321 | Change a named patch set of a binary: replace bytes, assemble instructions or fill at an address, remove an operation, or drop the set. One call is one new version; nothing is written to the file. |
| `patches` | 2328 | List a binary's patch sets, or one set's operations. |
| `patch-preview` | 2335 | Disassembly and pseudocode diff of every function a patch set touches. |
| `patch-write` | 2343 | Write a patched copy of the binary to a new path and report every changed file offset. |
| `libsig-build` | 2387 | Build library signature sets from static libraries or object files (or --system: the libraries installed here) into the store. |
| `libsig-apply` | 2390 | Match the store's library signature sets against a binary and show the names found in later answers. |
| `libsig-matches` | 2397 | List the library signature matches of a binary. |
# Interop with IDA and Ghidra
| command | src/main.rs | purpose |
|---|---|---|
| `interop-import` | 2243 | Import names, comments, functions and types from an IDA .idc or .map file, a Ghidra XML export, an nm-style symbol list or CSV into the binary's annotations, as one revision (--dry-run reports first). |
| `interop-export` | 2251 | Export the binary's annotations as an IDAPython or Ghidra script, a MAP file, an nm-style symbol list or CSV. |
# Debugging
| command | src/main.rs | purpose |
|---|---|---|
| `debug` | 2301 | Connect to a live debug server you started (gdbserver, lldb-server gdbserver, QEMU's gdbstub) over a Unix socket path or the standard input and output of a command after `--`, run the --do actions in order (breakpoints, continue, step, registers, memory), and report each stop with zword's function and pseudocode line at the pc. zword makes no network connection and does not start the program itself. |

## 3. The six sweep tools (MCP)

[VERIFIED] These are the *native whole-image sweep* tools. They are defined as `#[tool]` methods on the `Zword` service:

| Tool | Definition | Effect | Store |
|---|---|---|---|
| `prepare_sweep` | `src/bin/zword-mcp.rs:9929` | Discover whole-image function candidates once; persist evidence, coverage gaps and a resumable `sweep_id` (`read_only_hint = false`) | writes |
| `run_sweep_slice` | `src/bin/zword-mcp.rs:9977` | Process a bounded slice of the prepared sweep; candidate claims are shared across processes (`read_only_hint = false`) | writes |
| `sweep_progress` | `src/bin/zword-mcp.rs:10011` | Read durable progress and coverage counts, including pending/partial | read-only |
| `read_sweep_page` | `src/bin/zword-mcp.rs:10029` | Page discovered candidates, their evidence and their graph/decompilation pins | read-only |
| `read_sweep_integrity` | `src/bin/zword-mcp.rs:10051` | Verify a page of saved result records; reports damaged rows and their recorded status, "without changing the store" | read-only |
| `read_sweep_ranges` | `src/bin/zword-mcp.rs:10084` | Page the executable bytes discovery did not decode | read-only |

**Where they are registered** [VERIFIED]: `#[tool_router] impl Zword { … }` at `src/bin/zword-mcp.rs:4522` collects every `#[tool]` method into the router, so all six are always registered as direct tools. They are **not** listed in `TOOL_GROUPS` (`src/bin/zword-mcp.rs:633-731`) - grep for `prepare_sweep` inside that range returns nothing; the only group member with a similar name is `start_sweep` (`src/bin/zword-mcp.rs:655`), a *different* tool that runs a whole-binary background job. Consequence: `--tools core` (or any group) does **not** include the six; only `--tools all` or naming them explicitly does (`src/bin/zword-mcp.rs:4708-4762`).

A second registration list exists: `CAPSULE_READ_TOOLS` (`src/bin/zword-mcp.rs:735-751`). It contains `sweep_progress`, `read_sweep_page`, `read_sweep_integrity`, `read_sweep_ranges` - but **not** `prepare_sweep` or `run_sweep_slice`, which therefore do not exist in a read-only capsule session (`src/bin/zword-mcp.rs:4726-4728`, 4754-4757).

**Intended call sequence** [INFERRED from the tool descriptions at 9924-9927, 9972-9975, 10006-10010, 10024-10027]:

```text
prepare_sweep(binary_id)            -> sweep_id
run_sweep_slice(binary_id, sweep_id, max_candidates=8)   # repeat until pending == 0
sweep_progress(binary_id, sweep_id) # durable counts, pending/partial
read_sweep_page(binary_id, sweep_id, offset, limit)      # rows + artifact pins
read_sweep_integrity(binary_id, sweep_id)                # optional verification
read_sweep_ranges(binary_id, sweep_id)                   # optional gap report
```

CLI equivalents (same store, same records): `sweep-prepare`, `sweep-run`, `sweep-progress`, `sweep-page`, `sweep-integrity`, `sweep-ranges` (`src/main.rs:1557-1616`), plus `sweep-export` (1573) and `sweep-inline-data` (1617).

## 4. MCP surface

| Aspect | Fact | Source |
|---|---|---|
| Binary / entry | `src/bin/zword-mcp.rs`; `struct Cli` with one optional subcommand `setup` | `src/bin/zword-mcp.rs:816-978`, 981-988 |
| Transport | stdio by default; `--listen ADDR` serves Streamable HTTP at `/mcp` | `src/bin/zword-mcp.rs:820`, 823-828, 16131 |
| Loopback only | the server refuses a non-loopback `--listen` address | `src/bin/zword-mcp.rs:15853-15855` |
| Auth | every HTTP request needs `Authorization: Bearer <token>`; token = `ZWORD_MCP_HTTP_TOKEN`, else `--http-token-file`, else one generated and printed once to stderr | `src/bin/zword-mcp.rs:824-833`, 16066-16069 |
| Protocol version | `2025-06-18` (measured live; the server's own test bodies use `2025-03-26`) | my run; `src/bin/zword-mcp.rs:16412` |
| Server identity | `zword-mcp`, version `0.2.3 (commit 1d2f55fbc66b, x86_64-unknown-linux-gnu)` | my run (matches `src/bin/zword-mcp.rs:336-341`) |
| Tool count | **171** | measured live via `tools/list`; `zword-mcp setup --print` also prints "171 tools, 336 KB" (`.scratch/setup-print.out`) |
| Compact set | 19 direct tools (`COMPACT_DIRECT_TOOLS`, `src/bin/zword-mcp.rs:347-367`) + `discover_tools` + `invoke_tool` + `invoke_read_tool` = **22** | `src/bin/zword-mcp.rs:4703-4705`; `.scratch/setup-print.out` |
| Selection | `--tools all` (default) or groups or bare names; unknown name is rejected with the group list | `src/bin/zword-mcp.rs:968-972`, 4693-4762 |

**Tool groups** (`TOOL_GROUPS`, `src/bin/zword-mcp.rs:633-731`) - sizes counted from the literal:

| Group | Tools | Members |
|---|---|---|
| `core` | 36 | find_function, function_at, function_coverage, instructions_at, list_functions, preview_function_inventory, decompile, read_decompilation, xrefs, callers, callees, find_string, metadata, list_store, import_artifact, inspect_artifact, prepare_binary, preparation_status, start_sweep, sweep_job_status, cancel_sweep, find_functions, value_origin, value_uses, caller_args, search_bytes, search_instructions, search_constants, annotate, define_function, annotations, export_annotations, import_annotations, session_info, show_in_gui, set_session_focus |
| `types` | 7 | find_function, decompile, define_types, types, apply_type, load_debug_info, remove_types |
| `apple` | 15 | kernelcache, kernelcache_select_kext, dyld_cache, select_dyld_image, inspect_dyld_image, apple_firmware, apple_platform, select_fileset_image, inspect_fileset_image, select_macho_slice, materialize_member, inspect_xa_audio, decode_xa_audio, decode_img4_payload, materialize_img4_payload |
| `console` | 11 | import_artifact, inspect_artifact, materialize_member, read_artifact_bytes, read_child_origin, scan_ps_tim, decode_ps_tim, scan_ps_vag, decode_ps_vag, inspect_xa_audio, decode_xa_audio |
| `debug` | 6 | debug_open, debug_read, debug_breakpoint, debug_run, debug_close, debug_write |

Plus a computed pseudo-group `bytecode` = every tool whose name contains cil/dex/jvm/wasm (`src/bin/zword-mcp.rs:4717-4727`). `core`/`types`/`apple`/`console` name 68 distinct tools in total; the remaining 103 of the 171 are reachable only through `--tools all`, `--tools bytecode`, or by name.

**How tools map onto the one-call path** [VERIFIED]: both surfaces answer through `src/onecall.rs`. Its `pub enum Tool` (`src/onecall.rs:6861-6869`) holds exactly the seven brief-shaped questions - FindFunction, FunctionAt, Decompile, Xrefs, Callers, Callees, FindString.

- CLI arms: `src/main.rs:4573` (FindFunction), 4612 (FunctionAt), 4684 (Xrefs), 4698 (Callers), 4712 (Callees), 4727 (FindString), 4616-4683 (Decompile).
- MCP call sites, all through the shared helper `fn one_call` (`src/bin/zword-mcp.rs:5084-5095`): 10782 (FindFunction), 10930 (FunctionAt), 11114 (Decompile), 11227 (Xrefs), 11315-11317 (Callees/Callers), 11405 (FindString).

**Trust model** [VERIFIED]: one store is one trust domain - every client of it can read and change every saved binary, annotation, type and patch set; the `by`/`author` of an annotation are caller-chosen labels, not identities; records received from elsewhere are integrity-checked, not authenticated (`src/bin/zword-mcp.rs:763-771` `SERVER_INSTRUCTIONS`, and the `after_help` at 820). The stdio client is by default an *agent*; only a client named `zword-gui` counts as a standalone GUI (`src/bin/zword-mcp.rs:840-847`).

## 5. State and side effects

| What | Where it lands | Source |
|---|---|---|
| Imported binaries, function index, graphs, pseudocode, sweeps, annotations, types, patches | the **store**, `--store DIR`, default `.zword` **relative to CWD** | `src/main.rs:374` and 70 other defaults |
| Zword's own per-user state (installation key, session registry) | `ZWORD_STATE_DIR`, else `$XDG_STATE_HOME/zword` / `$HOME/.local/state/zword` on Linux, `~/Library/Application Support/zword` on macOS, `%LOCALAPPDATA%\zword` on Windows | `src/store/trust.rs:448-465`, `src/bin/zword-mcp.rs:15981` |
| Extracted copies (archives, images, slices, APFS/HFS forks) | `--output-dir`, default **`.zword/objects`** - outside `--store` - in 11 commands | `src/main.rs:1262, 1271, 1279, 1287, 1311, 1331, 1343, 1358, 1398, 1435, 1449` |
| Sweep TSV export | `--output` path: must be a **new** file in an existing directory on a filesystem with hard links | `src/main.rs:1573`, `docs/cli-reference.md:240` |
| Patched binary | a new path given to `patch-write` | `src/main.rs:2343` |
| MCP patch output | `--patch-output-dir`, "an existing directory outside the store"; off by default | `src/bin/zword-mcp.rs:932-940` |

**`zword-mcp setup --print`** [VERIFIED]: prints a dry-run report and **creates nothing** - no store, no import root, no client config file (`src/bin/zword_mcp/setup.rs:30-32`; the report labels every path "would be created", `setup.rs:966`). My capture (`.scratch/setup-print.out`) shows the server path, the store and import root it *would* create, the compact/all tool counts, and the exact `claude mcp add` and Pi config lines it *would* write. Without `--print`, setup creates the store and the import root and adds an entry named `zword` to the detected clients' configs, never replacing an existing entry unless `--force` (`src/bin/zword_mcp/setup.rs:33-45`). `setup` exists only in `zword-mcp`; the `zword` CLI has no `setup` command.

## 6. Traps and gaps

1. **42 commands are undocumented** in `docs/cli-reference.md` [VERIFIED]. They are, with their `src/main.rs` lines:
   `android-jni-binding` 1094 · `read-android-jni-binding` 1109 · `android-jni-render` 1115 · `inspect-xa-audio` 1293 · `scan-ps-tim` 1295 · `decode-ps-tim` 1305 · `scan-ps-vag` 1317 · `decode-ps-vag` 1327 · `decode-xa-audio` 1337 · `child-origin` 1349 · `preview-native-functions` 1791 · `preview-function-inventory` 1834 · `metadata` 1850 · `value-origin` 2029 · `value-uses` 2044 · `caller-args` 2064 · `search-bytes` 2081 · `search-insns` 2102 · `search-const` 2120 · `annotate` 2157 · `annotations` 2180 · `annotations-export` 2187 · `annotations-import` 2194 · `diff` 2203 · `emulate` 2207 · `emulate-until` 2220 · `types-define` 2259 · `types` 2267 · `types-apply` 2274 · `types-load` 2282 · `types-remove` 2289 · `debug` 2301 · `assemble` 2312 · `patch` 2321 · `patches` 2328 · `patch-preview` 2335 · `patch-write` 2343 · `classes` 2352 · `class` 2370 · `libsig-build` 2387 · `libsig-apply` 2390 · `libsig-matches` 2397.
   Method: set difference between the 157 parsed command names and the 115 names appearing as `zword <name> …` usage lines in `docs/cli-reference.md`.
2. **Docs/behaviour mismatch**: the doc's "One-call questions" section (`docs/cli-reference.md:207-224`) lists **9** commands, while 27 commands accept a bare path or binary ID. The doc also never mentions the real names `search-insns` and `search-const` (`src/main.rs:2101`, 2119).
3. **Store-mutating commands** (writes to `--store`, not read-only): `import`, `analyze`, `analyze-id`, `decompile-id`, `sweep-prepare/run/export`, `strings-build`, `xref-build`, `prepare`, `annotate`, `define-function`, `remove-function-definition`, `annotations-import`, `types-define/apply/load/remove`, `patch`, `patch-write`, `libsig-build`, `interop-import`, and every `*-persist` / `*-decompile` command of the bytecode families.
4. **Writes outside the store**: the 11 `--output-dir` commands (section 5), `sweep-export --output`, `patch-write <path>`, and MCP `patch_write` (needs `--patch-output-dir`).
5. **Opt-in and off by default**: MCP `debug_open/read/breakpoint/run/close/write` need `--enable-debugger` (`src/bin/zword-mcp.rs:885-889`); MCP `patch_write` needs `--patch-output-dir` (932-940); any tool that opens a file *by path* needs `--import-root` (855-864) - without it, only binary IDs already in the store work. The CLI `debug` command (`src/main.rs:2301`) is not flag-gated but only connects to a debug server the user started themselves.
6. **Slow**: on a 1.3 MB ELF my `sweep-prepare` produced **23 191** candidates after decoding **1 313 931** instructions, with `discovery_status: "partial"` and 5 warnings. `sweep-run --all` runs the whole sweep in one process (`--workers`, `--time-budget`, `--candidate-deadline-ms`; `src/main.rs:66-108`). The one-call commands stop after `--budget-ms` (default 2000) and answer `status: "preparing"`, which means *run the same command again* (`src/main.rs:370-373`).
7. **`--replay` does not exist here**: it is an opt-in slow step of the benchmark harness (`benchmarks/scorecard/run.py:535`, `benchmarks/scorecard/README.md:81`), not a `zword` or `zword-mcp` flag.
8. **`inspect` imports nothing** and takes no `--store`; it is the cheap first call. Passing `--store` to it is a parse error (exit 2, verified).
9. **Group selection hides tools**: `--tools core` (36 of 171) omits the six sweep tools, the console/Apple tools and `discover_tools`; use `--tools all` for the full 171.
10. **Name asymmetry between the two surfaces**: the CLI has `search-insns`/`search-const`; MCP has `search_instructions`/`search_constants`; the CLI's `metadata` is MCP's `metadata`, but the CLI's `find-function` is MCP's `find_function`. Script against the exact names.

## 7. Minimal working recipes

All of these were run by me against `/home/proart/projects/zword/.scratch/zword-target/release/zword` on the scratch sample `zword-samples/ls`, with `ZWORD_STATE_DIR=/home/proart/projects/zword/.scratch/zword-state-z2` and an explicit `--store`, so nothing touched the real home state. `BID` below is the sample's content ID (`48893b0fb21436b54619db80486e83ef39dfccaf1aefe83dfa00c02d6146e8c0`) and `SID` the sweep ID it produced (`5bdd57d4d4d1b24f97748c77368438b8a1ad4c81c488d456061bef57690434a3`).

```bash
# 0. where am I writing? always set both variables explicitly.
export ZWORD_STATE_DIR=/home/proart/projects/zword/.scratch/zword-state-z2
export STORE=$ZWORD_STATE_DIR/store
BIN=/home/proart/projects/zword/.scratch/zword-target/release/zword

# 1. version and the full command list (158 lines: 157 commands + clap's help)   [VERIFIED]
$BIN --version
$BIN --help

# 2. cheapest first look: no store, no import                               [VERIFIED]
$BIN inspect zword-samples/ls

# 3. one-call question straight from a path                                  [VERIFIED]
$BIN find-function zword-samples/ls main --store $STORE

# 4. decompile from the stored binary id, pseudocode only                    [VERIFIED]
$BIN decompile $BID main --text --store $STORE

# 5. sweep: prepare, run one slice, then read progress / page / integrity    [VERIFIED]
$BIN sweep-prepare zword-samples/ls --store $STORE                    # -> sweep_id
$BIN sweep-run    $BID $SID --store $STORE --max-candidates 4
$BIN sweep-progress $BID $SID --store $STORE
$BIN sweep-page     $BID $SID --store $STORE --limit 2
$BIN sweep-integrity $BID $SID --store $STORE --limit 2

# 6. MCP server over stdio (one JSON-RPC object per line)                    [VERIFIED]
/home/proart/projects/zword/.scratch/zword-target/release/zword-mcp \
  --store $ZWORD_STATE_DIR/mcpstore --import-root /home/proart/projects/zword/.scratch/zword-samples
#   then, on stdin:
#   {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"probe","version":"1"}}}
#   {"jsonrpc":"2.0","method":"notifications/initialized"}
#   {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}
#   -> protocolVersion 2025-06-18, 171 tools

# 7. what the MCP client config would look like, without writing anything    [VERIFIED]
/home/proart/projects/zword/.scratch/zword-target/release/zword-mcp setup --print

# 8. shared HTTP server on loopback, token printed once to stderr            [UNVERIFIED - not run]
#   zword-mcp --listen 127.0.0.1:8765 --store $STORE --import-root <samples-dir>
#   clients POST http://127.0.0.1:8765/mcp with "Authorization: Bearer <token>"
```

Notes for a scripting agent [VERIFIED]:

- Prefer `find-function`/`decompile`/`callers`/`xrefs` over a sweep: they prepare what they need inside one call.
- A `status: "preparing"` answer is not an error - repeat the identical command.
- `--store` must come *after* the subcommand; it is not global.
- Every reply is one JSON document on stdout; parse it, do not scrape stdout for prose.

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 157 CLI commands | [VERIFIED] | parsed `src/main.rs:821-2403`; `zword --help` shows 158 = 157 + `help` |
| 115 of them documented, 42 not | [VERIFIED] | 116 `zword `-prefixed tokens in `docs/cli-reference.md`, minus the prose at line 291 |
| CLI dispatch table | [VERIFIED] | `src/main.rs:2886` (`fn run(command: Command)`), variants `src/main.rs:821-2403` |
| Exit codes 0/1/2 | [VERIFIED] | `src/main.rs:2641-2699`; `docs/cli-reference.md:256-266`; my runs (`2` for a parse error) |
| No global flags | [VERIFIED] | no `global = true` in `src/main.rs`; `--strict-path-trust` pre-parsed at `src/main.rs:2573, 2603` |
| Store default `.zword` (CWD-relative) | [VERIFIED] | `src/main.rs:374` + 70 identical defaults |
| Per-user state dir rules | [VERIFIED] | `src/store/trust.rs:448-465` |
| MCP tool count 171 | [VERIFIED] | my live `tools/list`; `.scratch/setup-print.out` |
| MCP protocol 2025-06-18 | [VERIFIED] | my live `initialize` |
| 5 tool groups + `bytecode` pseudo-group | [VERIFIED] | `src/bin/zword-mcp.rs:633-731`, 4717-4727 |
| compact = 22 tools | [VERIFIED] | `src/bin/zword-mcp.rs:347-367` (19) + 4703-4705 (3); `.scratch/setup-print.out` |
| Six sweep tools are `#[tool]` methods, not in `TOOL_GROUPS` | [VERIFIED] | definitions 9929/9977/10011/10029/10051/10084; `TOOL_GROUPS` 633-731 has no match |
| Only 4 of the 6 work on a read-only capsule | [VERIFIED] | `CAPSULE_READ_TOOLS` `src/bin/zword-mcp.rs:735-751` |
| HTTP is loopback-only and needs a bearer token | [VERIFIED] | `src/bin/zword-mcp.rs:15853-15855`, 16066-16069 |
| CLI and MCP share `src/onecall.rs` | [VERIFIED] | `src/onecall.rs:6861`; CLI `src/main.rs:4573-4727`; MCP `src/bin/zword-mcp.rs:10782-11405` |
| `setup --print` writes nothing | [VERIFIED] | `src/bin/zword_mcp/setup.rs:30-32`, 966; `.scratch/setup-print.out` |
| 11 commands write to `.zword/objects` | [VERIFIED] | `src/main.rs:1262-1449` (11 default sites) |
| `--replay` is not a zword flag | [VERIFIED] | grep over `src/`: no such argument; only `benchmarks/scorecard/run.py:535` |
| sweep-prepare cost (23 191 candidates, 1.31M instructions) | [VERIFIED] | my run on `zword-samples/ls` |

## Gaps / UNMEASURED

- **UNMEASURED**: the argument list and the JSON reply schema of each of the 157 commands. They are in the source and in `zword <cmd> --help`, not in this document; `docs/cli-reference.md` covers 115 of them.
- **UNMEASURED**: every command's runtime on inputs other than one small x86-64 ELF. The bytecode, Apple and console paths were not executed. The capsule path has since been run for `seal`, `replay` and `restore-scratch` on a 14-candidate sample (`docs/strategy/29-verification-conformance.md` §8.1); the `cold*` authoring route was not — it requires a thin ARM64 Mach-O.
- **UNMEASURED**: the HTTP transport end to end (the loopback check and the token check were read, not run). The stdio transport was run.
- **UNMEASURED**: whether the 42 undocumented commands behave correctly; they were read, and only `find-function`, `decompile` and the sweep commands were executed.
- **NOT CHECKED**: Windows-specific behaviour (`--strict-path-trust`, SID trust, `%LOCALAPPDATA%\`), and the macOS state directory.
- **CHANGED?** The clone is pinned at `1d2f55f`; counts here describe that commit only.
