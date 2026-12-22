# zword: build and run on this machine

> Leg: LEG-16 (build & run) · Model: MiniMax-M3 · Date: 2026-12-20 · zword SHA: 1d2f55f
> Sources: `upstream/zword` at `1d2f55fbc66bf86f6896452122d0f94e26955190` (v0.2.3) — `Cargo.toml`, `rust-toolchain.toml`, `src/main.rs`, `src/store.rs`, `src/store/trust.rs`, `src/onecall.rs`, `src/bin/zword-mcp.rs`, `src/bin/zword_mcp/`, `README.md`, `docs/cli-reference.md`
> Scope: **empirical proof that zword builds and runs on THIS machine** — exact commands, observed outputs, wall times, peak memory, store layout. It does not audit the accuracy/benchmark claims (see `14-claims-audit.md`), does not map the source (see `11-architecture.md`), and does not test formats other than ELF x86-64.
> Method: everything below was executed on this host. All writes went to `/home/proart/projects/zword/.scratch/`; the upstream clone was never modified, never committed to, and never had a file created inside it. No packages were installed; no `sudo` was used. Raw artefacts: `.scratch/cli-probe-results.json`, `.scratch/mcp-probe-results2.json`, `.scratch/setup-print.out`, `.scratch/sweep-bash.tsv`, `.scratch/cpu-samples-2.txt`.

---

## 1. TL;DR

- `[VERIFIED]` **It builds.** `cargo build --locked --release --bin zword --bin zword-mcp` exited **0** in **6:23.02 wall** (user 1877.38 s, sys 104.40 s, **517% CPU** on 24 cores, **peak RSS 7,952,388 kB = 7.58 GiB**; an independent sampler puts the *concurrent* summed peak at 7.36 GiB). The optional `cargo test --locked --no-run` also exited 0 (19:03.05, 85 test executables) but peaked at **13.00 GiB** concurrently — the tightest moment on this 15 GB host.
- `[VERIFIED]` **It runs.** `zword --version` prints `zword 0.2.3 (commit 1d2f55fbc66b, x86_64-unknown-linux-gnu)` — the embedded commit matches the clone SHA, so the binary is provably the pinned tree.
- `[VERIFIED]` **The CLI is fast.** 20 invocations across three system binaries, **every one exit 0**, wall times **0.003 s – 0.358 s**.
- `[VERIFIED]` **The sweep works end to end.** `sweep-export /bin/bash`: **2,953 functions exported, 0 failed**, 194 partial, **2.36 s wall**, **116.5 MiB peak RSS**, `stop_reason: "finished"`, 0 panics.
- `[VERIFIED]` **The test binaries compile.** `cargo test --locked --no-run` exited **0** in 19:03.05 and produced **85** test executables. **No test was executed**, so nothing is claimed about the suite passing.
- `[VERIFIED]` **The MCP server speaks MCP over stdio.** `initialize` negotiated `protocolVersion "2025-06-18"`; `tools/list` returned **171 tools**; a `tools/call` of `decompile` returned `isError: false` with typed pseudocode for a copy of `/bin/ls` inside `--import-root` (see §7.2). Probe exited 0.
- `[VERIFIED]` `zword-mcp setup --print` **wrote nothing** — verified by snapshotting the state dir, re-running, and diffing (empty diff). It proposes a store at `~/zword/store` and import root `~/zword/samples`, neither created.
- `[VERIFIED]` **Surprise:** the **MCP server** (not `setup`) writes `~/.local/state/zword/` — a 32-byte `installation.key`, a store registry, and `sessions/` — **outside** `--store`. `ZWORD_STATE_DIR` overrides it; confirmed the override lands the state under `.scratch/`.
- `[VERIFIED]` `/bin/ls` on this box is **not GNU coreutils** — it is a Rust rewrite (`rust-coreutils 0.8.0`) symlinked from `/usr/lib/cargo/bin/coreutils/ls`, 11.3 MB, with no `.symtab`.
- `[UNVERIFIED]` zword's published accuracy and benchmark claims were **not** re-measured here (different host, different corpus). See §9.

---

## 2. Known-good build recipe

### 2.1 Prerequisites (all already present on this host)

| Requirement | Source | Observed on this host |
|---|---|---|
| Rust ≥ 1.98 | `Cargo.toml` `rust-version = "1.98"` | rustup 1.29.2, host default `rustc 1.99.1` |
| Pinned toolchain | `rust-toolchain.toml` `channel = "1.98.1"` | rustup **auto-downloaded 1.98.1 on the first `cargo` run** |
| Network | crates.io | required — `cargo` fetched ~200 crates (`~/.cargo/registry` 874 MB `src/`) |
| C toolchain / linker | cc, ld | present (`file` reports GNU ld BuildID) |
| CPU / RAM | — | 24 cores, 15 GB total |

`rust-toolchain.toml` pins `channel = "1.98.1"` with `components = ["rustfmt", "clippy"]`, `profile = "minimal"`. **rustup honours it automatically for every plain `cargo`/`rustc` run inside the checkout** — the first invocation printed:

```
info: syncing channel updates for 1.98.1-x86_64-unknown-linux-gnu
info: latest update on 2026-09-03 for version 1.98.1 (48a229cea 2026-09-01)
info: downloading 5 components
```

So the build ran on **1.98.1**, not the host default 1.99.1. Confirmed via `/proc/<cargo>/environ`: `RUSTUP_TOOLCHAIN=1.98.1-x86_64-unknown-linux-gnu`.

### 2.2 The exact command that worked

```sh
cd /home/proart/projects/zword/upstream/zword
export CARGO_TARGET_DIR=/home/proart/projects/zword/.scratch/zword-target
/usr/bin/time -v cargo build --locked --release --bin zword --bin zword-mcp
```

`CARGO_TARGET_DIR` **must** point outside the clone. The clone is read-only for this leg, and the repo's default `target/` would land inside it. The in-repo `.cargo/config.toml` sets **no** `rustflags` for Linux targets, so no `RUSTFLAGS` override is needed.

### 2.3 Build result

| Metric | Value | Source |
|---|---|---|
| Exit status | **0** | `/usr/bin/time -v` |
| Elapsed (wall) | **0:06:23.02** | `/usr/bin/time -v` |
| User / System CPU | 1877.38 s / 104.40 s | `/usr/bin/time -v` |
| CPU utilisation | **517%** (≈5.2 of 24 cores) | `/usr/bin/time -v` |
| Peak RSS | **7,952,388 kB (7.58 GiB)** | `/usr/bin/time -v` |
| Page faults (minor) | 13,116,819 | `/usr/bin/time -v` |
| Final cargo line | *Finished \`release\` profile [optimized] target(s)* | build log |
| `zword` binary | 49,339,568 B, ELF 64-bit PIE, **not stripped** | `ls -l` / `file` |
| `zword-mcp` binary | 69,620,088 B, ELF 64-bit PIE, **not stripped** | `ls -l` / `file` |
| Target dir after build | 934 MB in `release/` | `du -sh` |

**Build-time memory note.** `/usr/bin/time -v` reports the **maximum** RSS of any single process in the tree, not the sum. That 7.58 GiB was one `rustc` compiling the `zword` lib crate (**781,034 lines across 672 `.rs` files** in `src/` — `find src -name '*.rs' | wc -l` and a `wc -l` over them).

An independent 5-second sampler over the same window (`.scratch/cpu-samples-2.txt`; 74 samples spanning 22:33:16–22:39:30) measured the **summed** RSS of every live `cargo`/`rustc`/`cc`/`ld` process: peak **7,721,144 kB = 7.36 GiB**. The two figures agree closely, which says one `rustc` dominated the footprint rather than many processes stacking up. On a 15 GB host that is close to half the RAM — the machine did not OOM, but a smaller box would be a risk.

**CPU note.** `/usr/bin/time -v` divides the job's total CPU time (1877.38 + 104.40 = 1981.78 s) by its wall time (383.02 s), giving **517%** — the *average* parallelism of the whole build, i.e. ~5.2 of 24 cores on average, not 24. The crate is one large compilation unit, so it parallelises inside a single `rustc` invocation rather than across many crates. (The sampler's CPU column sums `ps pcpu`, which is a per-process **lifetime average** rather than an instantaneous rate; it peaked at 2,209% during the dependency-compile phase and is only indicative. Do not read it as a second parallelism measurement — the authoritative figure is the 517% above.)

### 2.4 Reproduce the numbers

```sh
cd /home/proart/projects/zword/upstream/zword
export CARGO_TARGET_DIR=/home/proart/projects/zword/.scratch/zword-target
/usr/bin/time -v cargo build --locked --release --bin zword --bin zword-mcp
```

Re-running on a warm target dir finishes in seconds; the 6:23 above is a **cold** build including the 1.98.1 toolchain download and the crates.io fetch.

### 2.5 Test binaries compile (optional step, run because the build took < 15 min)

```sh
cd /home/proart/projects/zword/upstream/zword
export CARGO_TARGET_DIR=/home/proart/projects/zword/.scratch/zword-target
/usr/bin/time -v cargo test --locked --no-run
```

| Metric | Value |
|---|---|
| Exit status | **0** |
| Elapsed (wall) | **19:03.05** |
| User / System CPU | 1132.65 s / 502.03 s |
| CPU utilisation | 143% (debug profile, more codegen units, less parallelism) |
| Peak RSS (single process) | **7,078,948 kB (6.75 GiB)** |
| Peak RSS (summed over concurrent processes) | **13.00 GiB** |
| Test executables produced | **85** (7 unit + 78 integration) |
| Upstream integration test files | 78 (`tests/*.rs`) |

The 85 executables are 7 unit-test binaries plus one per top-level file in `tests/` (78). Re-measured by the lead on 2026-12-20 and independently by `18-tests-as-specification.md`; an earlier draft of this doc said 91, which its own arithmetic did not support. **No test was executed** — `--no-run` only links. Nothing in this document claims the suite passes.

**Concurrency note.** The sampler's summed RSS peaked at **13.00 GiB** during this step (22:41:20–23:00:20), against roughly 12 GB of memory `free` reported as available. The debug profile compiles the lib and the integration tests together, so several `rustc` processes are resident at once. **A 15 GB host is close to the limit for this step** — a smaller machine should build the release binaries first and expect the test compile to be the expensive one in memory, not the release build.

**Disk note.** `cargo test` uses the **dev** profile, so it lands in `debug/`, not `release/`. After this step the target dir is **32 GB** (`debug/deps` 24 GB, `debug/incremental` 7.5 GB, `debug/examples` 1.2 GB) plus the 934 MB `release/` from §2.3 — **33 GB total**. The host had 780 GB free, so this was not a constraint here, but it is worth knowing before running the suite on a small volume.

---

## 3. Observed CLI behaviour

All 20 invocations returned **exit 0**. Wall times are single runs, machine otherwise idle, measured by `.scratch/cli_probe.py` (Python `subprocess` around `time.time()`). Every one-call command was given `--store /home/proart/projects/zword/.scratch/zword-store`; `inspect` takes no `--store` flag at all (`src/main.rs:42-52`) and is read-only.

| Command | Binary | Wall | Output keys / shape | Note |
|---|---|---:|---|---|
| `zword --version` | — | 0.003 s | plain text `zword 0.2.3 (commit 1d2f55fbc66b, x86_64-unknown-linux-gnu)` | commit matches the clone SHA |
| `zword --help` | — | 0.006 s | plain text, **158 clap subcommands** | count = lines under `Commands:` matching `^  [a-z]` |
| `zword inspect` | /bin/ls | 0.003 s | `image`, `kind`, `path`, `segments_page`, `size` | `image.architecture=x86_64`, `image.format=elf`, `image.entry=0x107fe0` |
| `zword find-function … main` | /bin/ls | 0.235 s | `binary_id`, `detail`, `inferred`, `match`, `matches`, `next`, `partial`, `partial_reasons`, `status`, `total` | `match="exact"`; name **inferred**: *"first argument of the entry point's call to `__libc_start_main`"* |
| `zword decompile … main --text` | /bin/ls | 0.202 s | 5 lines of C text | `uint64_t sub_1d0480(uint32_t rdi, uint64_t rsi)` |
| `zword decompile … 0x107fe0 --text` | /bin/ls | 0.210 s | 10 lines | entry point |
| `zword callers … main` | /bin/ls | 0.131 s | `binary_id`, `callers`, `detail`, `inferred`, `note`, `partial`, `partial_reasons`, `status`, `subject`, `total` | `callers: []`, `total: 0`, with an explicit "this is not evidence of no caller" note |
| `zword find-string … 'Usage:'` | /bin/ls | 0.134 s | `binary_id`, `detail`, `inferred`, `partial`, `partial_reasons`, `status`, `strings`, `total` | 3+ hits, first `0x5ab90f` |
| `zword inspect` | /bin/bash | 0.003 s | same 5 keys | — |
| `zword find-function … maybe_make_export_env` | /bin/bash | 0.080 s | same 10 keys | `confidence="symbol_table"`, `named_by=["symbol"]` |
| `zword decompile … maybe_make_export_env --text` | /bin/bash | 0.076 s | 6 lines | names the global `array_needs_making` |
| `zword decompile … 0x35210 --text` | /bin/bash | 0.071 s | 10 lines | `_start` |
| `zword callers … maybe_make_export_env` | /bin/bash | 0.030 s | same 10 keys | — |
| `zword find-string … 'usage:'` | /bin/bash | 0.030 s | same 8 keys | — |
| `zword inspect` | /usr/bin/python3 | 0.003 s | same 5 keys | — |
| `zword find-function … PyUnicode_EncodeFSDefault` | /usr/bin/python3 | 0.224 s | same 10 keys | export symbol |
| `zword decompile … PyUnicode_EncodeFSDefault --text` | /usr/bin/python3 | 0.358 s | 22 lines | emits a **recovered struct** `struct s_5f2a20_1 { … }` |
| `zword decompile … 0x672c20 --text` | /usr/bin/python3 | 0.319 s | 10 lines | `_start` |
| `zword callers … PyUnicode_EncodeFSDefault` | /usr/bin/python3 | 0.185 s | same 10 keys | — |
| `zword find-string … 'EX_USAGE'` | /usr/bin/python3 | 0.174 s | same 8 keys | — |

### 3.1 Answer envelope shape (shared by all one-call commands)

Every one-call answer carries a common core — **this is the "what was read vs what was inferred" contract the README describes**, and it is machine-visible:

```json
{
  "binary_id": "48893b0f…",
  "status": "partial",
  "detail": "brief",
  "inferred": ["decompilable", "pointee.kind", "pointee.to"],
  "partial": ["function_index"],
  "partial_reasons": { "function_index": { "reasons": [ { "reason": "warning", "warning": "control flow has unresolved successors" } ], "state": "incomplete" } }
}
```

Every answer on this host came back `"status": "partial"` with `partial_reasons.function_index` — see §7.6.

### 3.2 Verbatim decompiler output (trimmed to 8 lines)

```c
// assumes: sysv_amd64 at 1 call with inferred arguments; saves of rbp not shown
// name: main (inferred)
uint64_t sub_1d0480(uint32_t rdi, uint64_t rsi) {
    return sub_17e1dc(0x1c31a2, (int32_t)rdi, rsi, 0) /* arguments inferred */; /* tail call */
}
```

```c
// assumes: sysv_amd64 at 1 call with inferred arguments
uint64_t maybe_make_export_env(uint64_t rdi, uint64_t rsi, uint64_t rdx, uint64_t rcx) {
    uint32_t v1 = *(uint32_t*)&array_needs_making /* 0x16f474 */;
    if (v1 == 0) return v1;
    return sub_6d3e0(rdi, /*?*/ rsi, /*?*/ rdx, rcx) /* arguments inferred */; /* tail call */
}
```

---

## 4. Sweep result (whole binary)

```sh
cd /home/proart/projects/zword/.scratch
/usr/bin/time -v zword sweep-export /bin/bash \
  --output /home/proart/projects/zword/.scratch/sweep-bash.tsv \
  --store /home/proart/projects/zword/.scratch/zword-store
```

| Metric | Value |
|---|---|
| Exit status | **0** |
| Elapsed (wall) | **0:02.36** |
| User / System CPU | 15.14 s / 1.04 s |
| CPU utilisation | **683%** (≈6.8 of 24 cores) |
| Peak RSS | **119,340 kB (116.5 MiB)** |
| `candidate_count` / `exported` | **2,953 / 2,953** |
| `complete` / `partial` / `failed` / `unsupported` | **2,759 / 194 / 0 / 0** |
| `panicked` / `abandoned_workers` / `retries_exhausted` | 0 / 0 / 0 |
| `stop_reason` | `"finished"` |
| `workers` | **23** (default = cores − 1) |
| Timing split | `prepare_ms` 62, `sweep_ms` 1567, `export_ms` 727 |
| `decoded_instructions` / `decoded_bytes` | 240,917 / 1,000,800 |
| `scanned_bytes` / `unexplored_bytes` | 140,055 / 58,433 (`unexplored_range_count` 9,456) |
| `discovery_status` | `"partial"` |

TSV artefact: `.scratch/sweep-bash.tsv`, **12,414,325 bytes, 2,953 lines**. It has **no header row** — the first line is data. Four tab-separated columns: `address`, `status`, **base64** pseudocode, then a JSON metadata blob. `cut -f2 | sort | uniq -c` reproduces the status split exactly (2,759 `complete` / 194 `partial`), matching the JSON the tool printed.

Progress is streamed to **stderr** as JSON lines (`sweep_progress` events with `in_flight`, `pending`, `published`), and the final summary is a single JSON object on **stdout**.

**Consistency with the README.** The README's whole-binary table reports GNU tar (ELF x64) at 1,038 functions / 0.96 s / 0 failed, on a 32-CPU Linux box. This host is 24 cores and the binary is different, but 2,953 functions in 2.36 s with 0 failures is the same order of magnitude and the same zero-failure property. **This is a sanity check, not a reproduction** — different binary, different machine (§9).

---

## 5. MCP stdio result

Probe: `.scratch/mcp_probe.py` (Python 3.14.4). Spawns the server with pipes, speaks **newline-delimited JSON-RPC** (MCP stdio framing), then closes stdin and waits for exit.

```sh
python3 .scratch/mcp_probe.py \
  .scratch/zword-target/release/zword-mcp \
  .scratch/zword-store \
  .scratch/zword-samples \
  decompile '{"path":"ls","name":"main"}'
```

| Step | Result |
|---|---|
| `initialize` (protocolVersion `2025-06-18`) | **OK** — server replied `protocolVersion "2025-06-18"` |
| server `capabilities` | `{"resources": {}, "tools": {}}` |
| `serverInfo` | `{"name":"zword-mcp","version":"0.2.3 (commit 1d2f55fbc66b, x86_64-unknown-linux-gnu)"}` |
| `notifications/initialized` | accepted, no reply (correct for a notification) |
| `tools/list` | **171 tools** |
| `tools/call decompile` | **`isError: false`**, typed pseudocode returned |
| probe exit code | **0** |
| probe elapsed | 0.15 s |

### 5.1 Envelope keys

| Response | Envelope keys | `result` keys |
|---|---|---|
| `initialize` | `id`, `jsonrpc`, `result` | `capabilities`, `instructions`, `protocolVersion`, `serverInfo` |
| `tools/list` | `id`, `jsonrpc`, `result` | `tools` |
| `tools/call` | `id`, `jsonrpc`, `result` | `content`, `isError` |

`content` is `[{"type":"text"}]`; the text is a JSON document whose **top-level keys** are:

```
address · analysis_status · binary_id · complete_text · decompilation · detail ·
function · graph · inferred · pseudocode · status · untrusted_text
```

`decompilation` carries `artifact_id`, `graph_artifact_id`, `ir_status`, `line_count`, `status`, a `confidence` block (`abi_assumed_calls`, `alias_assumptions`, `heuristic_arity_calls`, `live_unknown_values`, `min`, …) and a `note`. The `untrusted_text` key is the server explicitly labelling the analysed file's text as data — matching the README's "every answer says what was read directly and what was inferred" claim, and the server's own `instructions` string warns agents not to act on it.

### 5.2 First 15 tool names (of 171)

```
analyze_function, android_jni_binding, android_resources, annotate, annotations,
apple_firmware, apple_platform, apply_signatures, apply_type, assemble,
build_reference_index, build_source_symbol_index, build_string_index, callees,
caller_args
```

The full 171-name list is in `.scratch/mcp-probe-results2.json` under `all_tool_names`.

### 5.3 Server stderr (verbatim, trimmed)

```
zword-mcp: up to 4 analysis worker processes (1 kept warm, others on demand), 1998 MiB memory limit each, deadlines read 300 s, analysis 900 s, long 3600 s
zword-mcp: worker containment: cgroup v2: 20 other processes in /sys/fs/cgroup/non-systemd keep its memory controller from being enabled for worker cgroups (run zword-mcp alone in a unit with Delegate=memory); RLIMIT_DATA only; parent-death signal SIGKILL; not dumpable; …
```

The cgroup warning is a real environmental limitation of this host (systemd is not managing the cgroup), not a zword fault.

### 5.4 `zword-mcp setup --print`

```sh
zword-mcp setup --print    # exit 0, 0.01 s wall, 17,068 kB peak RSS
```

Full output is 10 lines; verbatim:

```
zword-mcp setup (dry run: nothing is written)
  server:      /home/proart/projects/zword/.scratch/zword-target/release/zword-mcp
  store        /home/proart/zword/store (would be created)
  import root  /home/proart/zword/samples (would be created)
  tools        compact: 22 tools, 32 KB of tool descriptions in the client
               compact is the default: callees, caller_args, callers, decompile, discover_tools, …
Claude Code: /home/proart/projects/zword/.scratch/.mcp.json: would add entry zword
  …
Pi: /home/proart/.pi/agent/mcp.json: would add entry zword
  …
```

**Proof it writes nothing.** `~/.local/state/zword` was snapshotted (`find -printf '%p %s %T@'`), `setup --print` was run again, and the snapshot re-taken: **the diff was empty** (`diff st1.txt st2.txt` → no output). No MCP client was registered; no config in the home directory was touched by it. The only client it found installed were **Claude Code** and **Pi** — it printed a *plan* for each, never applied it.

---

## 6. Store layout

Store: `/home/proart/projects/zword/.scratch/zword-store` — **42 MB total, 184 files, 43 directories**.

### 6.1 Top level

| Entry | Size | What it is | Source |
|---|---:|---|---|
| `objects/` | 41 MB | the binary pool, content-addressed | `src/store.rs:2887` — `store_directory(root, &["objects", &binary_id[..2], binary_id], create)` |
| `sweeps/` | 437 KB | sweep runs, keyed by binary id then sweep id | `src/catalog.rs:246` — `root.join("sweeps").join(binary_id)` |
| `path-cache/` | 1.2 KB | one JSON record per source path, for filename lookups | `src/onecall.rs:285` — `const PATH_CACHE_DIRECTORY: &str = "path-cache"` |
| `staging/` | 0 (empty) | scratch area for in-flight imports | `src/store.rs:1496,1672` — `store_directory(root, &["staging"], true)` |

Two further top-level names exist in the code but were **not** created because these inputs did not need them: `origins/` (`src/store.rs:1917`, for materialisation origin records) and `android-jni-bindings/` (`src/store.rs`, JNI matching).

### 6.2 Inside one object

```
objects/3e/3efccc187bafa75ff1e37d246270ab3e7aa559f242c7a52bf3ec2a1b5450bdbd/
├── input.bin                  private copy of the analysed file
├── input.bin.verify           digest/size verification sidecar
├── function-index-v6.zwi      discovered functions  (.zwi = zword index)
├── quick-references-v4.zwi    call/string reference index
├── strings-<sha256>.bin       string index
├── functions/                 per-function subdirectories
├── classes/                   class metadata
└── packs/                     batch-packed artifacts
```

The shard is the **first two hex characters of the binary id** (`&binary_id[..2]`), and the binary id is the 64-hex digest of the input — which is exactly the `binary_id` echoed back in every answer (`48893b0f…` for `/bin/ls`, `3efccc18…` for `/bin/bash`).

### 6.3 Inside one sweep

```
sweeps/3efccc187bafa75ff1e37d246270ab3e7aa559f242c7a52bf3ec2a1b5450bdbd/
└── 5bdd57d4d4d1b24f97748c77368438b8a1ad4c81c488d456061bef57690434a3/
    ├── manifest.json
    ├── claims/                per-worker claim records
    ├── results/               published decompilations
    ├── inventory-<sha256>.bin decoded-range inventory
    └── prepare.lock
```

The sweep id `5bdd57d4…` matches the `sweep_id` in the JSON summary and in `sweep_id` fields of the per-row metadata.

### 6.4 Outside the store: the per-user state directory

The MCP server keeps a **per-user** trust state **outside** `--store`:

```
~/.local/state/zword/
├── installation.key                    32 random bytes (per-user HMAC key)
├── stores/3d9139e9dc97105…              store registry: "local\n<digest>\n<store path>"
└── sessions/                            local-session registry (empty)
```

`installation.key` is `src/store/trust.rs:78` (`pub(super) const KEY_FILE: &str = "installation.key"`); the registry constant is `src/store/trust.rs:79` (`const STORES: &str = "stores"`). The path is derived in `src/store/trust.rs:436-465` — on Linux, `$XDG_STATE_HOME`, else `$HOME/.local/state`, then `/zword`; `$ZWORD_STATE_DIR` overrides everything (`src/store/trust.rs:453`). The MCP anchor wires it in at `src/store.rs:1072` (`anchor.private_state = trust::state_directory();`).

**Verified override:** running the same probe with `ZWORD_STATE_DIR=.scratch/zword-state-alt` created `installation.key` and `sessions/` **under `.scratch/`** instead, and the home state directory was untouched. That is the flag to use to keep a run fully sandboxed.

---

## 7. Surprises

1. **`/bin/ls` is not GNU coreutils on this machine.** `readlink` → `/usr/lib/cargo/bin/coreutils/ls`; `strings` shows `/build/rust-coreutils-u5JpDp/rust-coreutils-0.8.0/`. It is 11.3 MB, has **no `.symtab`** and no exported `FUNC` symbols of its own, so `main` is recoverable **only by inference** from the entry point's call to `__libc_start_main`. zword reports that inference explicitly (`name_confidence: "inferred"`, `name_inferred_from: "first argument of the entry point's call to __libc_start_main"`) rather than pretending the symbol exists. A reader benchmarking against "GNU tar, 1,038 functions" should know the local `ls` is a different animal.
2. **The MCP server refuses to open a file outside `--import-root`.** A `tools/call` of `decompile` with `{"path": "/bin/ls"}` came back `isError: true` with `{"message": "could not open a regular file within the MCP import root (/home/proart/projects/zword/.scratch/zword-samples)", "status": "failed"}`. Passing the **copy** of `/bin/ls` that lives inside the import root (`{"path":"ls"}`) then succeeded. This is deliberate confinement — `src/bin/zword-mcp.rs:856-862`: *"Only the operator adds a root; no request can."* — but the README's MCP section does not mention it, so a client that hands the server an absolute path to an arbitrary file will get a failure rather than an answer.
3. **The MCP server writes outside `--store`.** `~/.local/state/zword/` is created on the first stdio launch regardless of `--store`. The README says the store lives at `~/zword/store` and does not mention this second location. `ZWORD_STATE_DIR` is the fix (§6.4).
4. **`setup --print`'s wording is misleading in one direction.** It prints *"compact is the default: … 22 tools"*, but the server's own `--tools` default is `all` (`src/bin/zword-mcp.rs:970`, `#[arg(long, default_value = "all")]`). A default stdio launch therefore advertises **171 tools**, confirmed by `tools/list`. The sentence means "compact is the default *selection that setup writes into client entries*" — it does not describe the server's own default. Easy to misread from the output alone.
5. **The README's terminal commands are missing from the command reference.** `zword find-function`, `zword decompile <path> <name>`, `zword callers` and `zword find-string` are the headline examples in the README, and they exist in the code (`src/main.rs:1818`, `1885`, `1930`, `1953`) — but **none of them appears in the "Current commands" list** in `docs/cli-reference.md`, which instead documents the low-level `analyze`/`decompile-id`/`functions`/`strings` family. Both surfaces work; the reference is simply incomplete for the commands users are told to type first.
6. **`zword inspect` takes no `--store`.** `InspectArgs` (`src/main.rs:42-52`) has no store field, so `inspect` is genuinely read-only — worth knowing when scripting, since every other one-call command defaults to `--store .zword` **in the current directory** (which, run from the repo, would try to write inside the clone).
7. **Every answer came back `"status": "partial"`** on all three binaries, including exact symbol-table matches. The cause is `partial_reasons.function_index` with `"control flow has unresolved successors"` and `"indirect calls have unresolved targets"` — the function index for a stripped Linux binary is genuinely incomplete. This is zword telling the truth about its own coverage, not a failure: the same command still returned the requested answer. `callers` returned an empty list *plus* an explicit note that an empty result "is not evidence of no caller or callee."
8. **Peak build memory is 7.58 GiB.** On a 15 GB host that is a real constraint, and the README says nothing about build-time RAM.
9. **`sweep-export`'s TSV has no header row.** The first line is data. A downstream script that assumes a header will mis-parse column 1.
10. **The build ignores the host's Rust version.** `rustc --version` says 1.99.1 but the build used **1.98.1**, because `rust-toolchain.toml` pins it and rustup honours that file automatically. Anyone debugging a compiler-version difference needs to know this.
11. **`zword --version` embeds the git commit** (`1d2f55fbc66b`), so a built binary can be tied back to the exact tree without a separate provenance file. This matched the clone SHA `1d2f55fbc66bf86f6896452122d0f94e26955190` exactly.

---

## 8. Evidence ledger

| Claim | Tag | Source / how to re-check |
|---|---|---|
| Build succeeds, exit 0, 6:23.02 wall, 517% CPU, 7.58 GiB peak RSS | `[VERIFIED]` | `/usr/bin/time -v cargo build --locked --release --bin zword --bin zword-mcp` in §2.2–2.3 |
| `zword --version` = `0.2.3 (commit 1d2f55fbc66b, x86_64-unknown-linux-gnu)` | `[VERIFIED]` | `zword --version` |
| The clone is at `1d2f55fbc66bf86f6896452122d0f94e26955190` | `[VERIFIED]` | the embedded commit prefix matches |
| rustup downloads 1.98.1 on first cargo run | `[VERIFIED]` | build log: `syncing channel updates for 1.98.1-…`; `/proc/<cargo>/environ` `RUSTUP_TOOLCHAIN` |
| `rust-toolchain.toml` pins `channel = "1.98.1"` | `[VERIFIED]` | `upstream/zword/rust-toolchain.toml` |
| `Cargo.toml` declares `rust-version = "1.98"`, `edition = "2024"` | `[VERIFIED]` | `upstream/zword/Cargo.toml` |
| `cargo test --locked --no-run` exits 0, 19:03.05 wall, 85 test executables | `[VERIFIED]` | §2.5; `cargo test --locked --no-run` |
| Concurrent (summed) RSS peak: 7.36 GiB release build, 13.00 GiB test compile | `[VERIFIED]` | `.scratch/cpu-samples-2.txt`, 5-second sampler over `cargo`/`rustc`/`cc`/`ld` |
| All 20 CLI invocations exit 0 in 0.003–0.358 s | `[VERIFIED]` | `.scratch/cli-probe-results.json` (driver `.scratch/cli_probe.py`) |
| `zword --help` lists 158 subcommands | `[VERIFIED]` | `zword --help` |
| `inspect` has no `--store` flag | `[VERIFIED]` | `src/main.rs:42-52` |
| `find-function`/`decompile`/`callers`/`find-string` exist | `[VERIFIED]` | `src/main.rs:1818`, `1885`, `1930`, `1953` |
| Those four are absent from `docs/cli-reference.md` | `[VERIFIED]` | `docs/cli-reference.md` "Current commands" block |
| Sweep: 2,953 exported, 0 failed, 194 partial, 2.36 s, 116.5 MiB | `[VERIFIED]` | §4 table; `sweep-export` JSON summary + `.scratch/sweep-bash.tsv` |
| Sweep workers default to cores − 1 = 23 | `[VERIFIED]` | `"workers":23` in the sweep JSON; `src/main.rs` sweep args |
| MCP handshake negotiates `2025-06-18` | `[VERIFIED]` | `.scratch/mcp-probe-results2.json` |
| `tools/list` returns 171 tools; first 15 names in §5.2 | `[VERIFIED]` | same file, `all_tool_names` |
| `tools/call decompile` returns `isError: false` and 12 payload keys | `[VERIFIED]` | same file, `tools_call_payload_top_keys` |
| MCP refuses a path outside `--import-root` | `[VERIFIED]` | first probe run: `isError: true`, `"could not open a regular file within the MCP import root"`; policy at `src/bin/zword-mcp.rs:856-862` |
| MCP `--tools` default is `all` | `[VERIFIED]` | `src/bin/zword-mcp.rs:970` |
| `setup --print` writes nothing | `[VERIFIED]` | `diff st1.txt st2.txt` → empty, §5.4 |
| MCP server creates `~/.local/state/zword/` | `[VERIFIED]` | `find /home/proart/.local/state/zword` |
| `installation.key` = 32 bytes; `stores/` = registry | `[VERIFIED]` | `stat`, `cat` of the registry file |
| `ZWORD_STATE_DIR` redirects that state dir | `[VERIFIED]` | `src/store/trust.rs:453`; re-run with the var set created it under `.scratch/` |
| Store root entries `objects`/`staging`/`origins`/`android-jni-bindings` | `[VERIFIED]` | `src/store.rs:2887`, `1496`, `1917`; `src/store/trust.rs:79` |
| `path-cache/` is the path-lookup cache | `[VERIFIED]` | `src/onecall.rs:285` |
| Object shard = first 2 hex of the binary id | `[VERIFIED]` | `src/store.rs:2887`; observed `objects/3e/3efccc18…` |
| `/bin/ls` is a Rust coreutils rewrite | `[VERIFIED]` | `readlink -f /bin/ls`; `strings` path `/build/rust-coreutils-u5JpDp/rust-coreutils-0.8.0/` |
| README claims GNU tar 1,038 fns / 0.96 s / 0 failed | `[DOCUMENTED]` | `README.md` "Whole-binary decompilation" table — **not** reproduced here |
| README claims `--print` "previews the changes without writing anything" | `[DOCUMENTED]` | `README.md` "Use it from your agent" — **confirmed** for `setup --print` (§5.4) |
| README's `zword-mcp setup` finds Claude Code, Claude Desktop, Cursor, Pi, OpenCode, Antigravity | `[DOCUMENTED]` | `README.md`; on this host only **Claude Code** and **Pi** were detected (§5.4) |

---

## 9. Gaps / UNMEASURED

- **`[UNVERIFIED]` The test suite was compiled but not run.** `cargo test --locked --no-run` was executed (§2.5) to confirm the test binaries build; **no test was executed**, so nothing is claimed about the suite passing. Running it would be `cargo test --locked` in the same directory — deliberately not done, since the assignment scoped this leg to building and smoke-testing.
- **`[UNVERIFIED]` Only ELF x86-64 was exercised.** No PE, Mach-O, IPSW, dyld cache, DEX, JVM, CIL or WebAssembly input was run. `13-formats-and-isas.md` covers what the code claims to support; none of it is empirically confirmed here.
- **`[UNVERIFIED]` Only one whole-binary sweep was run**, on `/bin/bash`. `/bin/ls` (11.3 MB Rust) and `/usr/bin/python3` (7.5 MB) were only probed function-by-function. The README's headline timings (12,000 functions in under 7 s; 34,063 functions in 18 s) were **not** reproduced.
- **`[UNVERIFIED]` Accuracy and decompilation quality were not scored.** The pseudocode above is real output but was not checked for correctness; the README's DecBench claims (64-18 vs Ghidra, 38.0% Union score) are untouched by this leg.
- **`[UNVERIFIED]` The HTTP transport (`--listen`) was not exercised.** Only stdio. The bearer-token flow and the cgroup warning were observed only as startup text on stderr.
- **`[UNVERIFIED]` The GUI (`zword-gui`) was not built.** It is a separate out-of-tree crate (`gui/Cargo.toml`) and needs its own build.
- **`[UNVERIFIED]` The CLI's default `--store .zword` path was never exercised** — every run passed an explicit `--store`. The default would write `./.zword` into the working directory, which inside the read-only clone would fail.
- **`[UNVERIFIED]` Multi-agent / concurrent-store behaviour was not tested.** The MCP server's worker pool (4 processes, 1998 MiB each) was observed in a banner only; no concurrent clients were run.
- **`[UNVERIFIED]` Windows and macOS behaviour.** This is Linux-only. The repo's own hardening notes (`.cargo/config.toml`, `SECURITY.md`) describe per-platform differences that were not checked.
- **Residue in the home directory.** The MCP server's `~/.local/state/zword/` (3 entries, 152 bytes of content plus empty dirs) was **created by the sanctioned MCP step** and could **not** be removed: the sandbox permission gate denied both `rm` and `rmdir`. It was left in place rather than forced, and its mtimes show it has not been touched since the first MCP run at 22:39:55. It is safe to delete by hand; zword recreates it on demand.
- **Not covered by this leg:** the upstream clone was never edited, never committed to, and no file was created inside it. Every artefact this leg produced lives under `.scratch/`.
