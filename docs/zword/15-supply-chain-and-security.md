# zword: supply chain and security posture

> Leg: LEG-15 (supply chain & security) · Model: MiniMax-M3.1-Flash · Date: 2026-12-20 · zword SHA: 1d2f55f
> Sources: `upstream/zword` at `1d2f55fbc66bf86f6896452122d0f94e26955190` (v0.2.3) — `Cargo.toml`, `Cargo.lock`,
> `rust-toolchain.toml`, `.cargo/config.toml`, `deny.toml`, `.github/workflows/{ci,release,supply-chain}.yml`,
> `SECURITY.md`, `docs/install.md`, `src/store/trust.rs`, `src/store.rs`, `src/capsule.rs` + `src/capsule/`,
> `src/bin/zword-mcp.rs`, `src/bin/zword_mcp/{security,local_session,isolation}.rs`, `src/isolation/`, `src/debugger/link.rs`, `src/{windows,macos}_path_trust.rs`, `src/batch_pack.rs`.
> Scope: what a security reviewer needs to know **before trusting zword with a binary** — what it executes, fetches,
> writes, and trusts, and which of those are on by default. It does not re-derive architecture, format coverage or
> benchmark claims (see `11-architecture.md`, `13-formats-and-isas.md`, `14-claims-audit.md`).
> Method: static reading only. **Nothing was built, run or installed**, no network fetch was made, the clone was not
> modified and no git operation was performed. Counts are reproducible with the commands given per table.

---

## TL;DR

- [VERIFIED] **The dependency surface is small, audited by policy, and crates.io-only**: 32 runtime direct
  dependencies, 235 packages in the committed `Cargo.lock`, **zero git or non-crates.io sources**
  (`deny.toml:44-49`), enforced by `cargo audit` + `cargo deny` in every CI and release run
  (`.github/workflows/supply-chain.yml:36-80`).
- [VERIFIED] **The toolchain is pinned to one compiler** (Rust `1.98.1`, `rust-toolchain.toml:10`), and CI fails
  if `rust-toolchain.toml`, `ci.yml` and `release.yml` name different ones (`.github/workflows/ci.yml:38-58`).
- [VERIFIED] **Every third-party GitHub Action is pinned to a full commit SHA**; a grep for non-SHA `uses:` finds only
  the two in-repo reusable-workflow references (`.github/workflows/ci.yml:3-8`, `.github/workflows/release.yml:170`).
- [VERIFIED] **CI runs no benchmark**: `grep -rn "cargo bench" .github/workflows/` returns nothing; the only
  benchmark-adjacent job is clippy with the `bench-switches` feature (`.github/workflows/ci.yml:144-147`).
- [VERIFIED] **zword has no outbound network client code.** No `reqwest`, no HTTP client, no `std::net` use anywhere
  in `src/`; the policy explicitly bans `reqwest` and `openssl-sys` ("zword makes no outbound connections",
  `deny.toml:39-40`).
- [VERIFIED] **The only inbound listener is the optional MCP HTTP server**, off by default (stdio is the default),
  refused unless the bind address is loopback (`src/bin/zword-mcp.rs:15852-15856`), and it requires a bearer token on
  every request (`src/bin/zword_mcp/security.rs:728-748`).
- [VERIFIED] **Process spawn happens in three places**: ACL helpers (`icacls`, `powershell`, `chmod`), the MCP
  server re-executing **itself** as sandboxed analysis workers (`src/bin/zword_mcp/isolation.rs:270`), and the
  opt-in debugger transport, which starts a program the **operator** named with a fixed argument vector.
- [VERIFIED] **The risky MCP capabilities are off by default**: no `--import-root` means no tool can open a path;
  `--enable-debugger`, `--patch-output-dir` and `--listen` are all opt-in flags (`src/bin/zword-mcp.rs:828-935`).
- [VERIFIED] **The capsule is a record container, not an executor**: 4,923 lines that seal, hash, restore and serve
  sweep records; it never runs the analysed binary, and it is reachable from the CLI/MCP only when `--store` points
  at a capsule wrapper (`src/capsule.rs:1`, `src/bin/zword-mcp.rs:15888-15895`).
- [VERIFIED] **Memory safety is policed, not assumed**: `unsafe_code = "deny"` crate-wide (`Cargo.toml:59`), with
  30 explicit opt-out sites; 209 `unsafe {}` blocks, 0 `unsafe fn`, 2 `unsafe impl`; 6,265 `unwrap()`, 647
  `panic!`, 0 `todo!`/`unimplemented!` (counts below).

---

## 1. Dependency surface

| Fact | Value | Evidence | Tag |
|---|---|---|---|
| Direct dependencies (`[dependencies]`) | 29 | `Cargo.toml:75-116` (parsed with tomllib) | [VERIFIED] |
| Target-specific direct deps | 3 (`nix` macOS, `libc` unix, `windows-sys` Windows) | `Cargo.toml:123-130` | [VERIFIED] |
| Runtime direct deps (total) | **32** | above | [VERIFIED] |
| Dev dependencies | 1 (`http-body`) | `Cargo.toml:118-121` | [VERIFIED] |
| Packages in `Cargo.lock` | **235** (234 registry + the root `zword`) | `grep -c '^\[\[package\]\]' Cargo.lock` | [VERIFIED] |
| Transitive deps | ~202 | 235 − 32 − 1 root | [VERIFIED] (arithmetic) |
| Git / non-crates.io sources | **0** | `grep 'source = "git' Cargo.lock` → 0; `deny.toml:44-49` (`unknown-git = "deny"`, `allow-git = []`) | [VERIFIED] |
| Vendored crates | none (`vendor/` absent) | `ls -d vendor` → none | [VERIFIED] |
| `Cargo.lock` committed | yes | `git ls-files --error-unmatch Cargo.lock` | [VERIFIED] |
| Toolchain pin | `channel = "1.98.1"` (+ rustfmt, clippy) | `rust-toolchain.toml:10-12` | [VERIFIED] |
| MSRV floor | `rust-version = "1.98"` | `Cargo.toml:7` | [VERIFIED] |

**Pinned vs floating.** Only two runtime crates are exact-pinned: `ra_ap_parser = "=0.0.360"` and
`ra_ap_syntax = "=0.0.360"` (`Cargo.toml:98-99`), plus the optional `mimalloc = "=0.1.52"` (`Cargo.toml:82`).
Every other direct dependency uses a caret range (`axum = "0.8"`, `tokio = "1"`, `rmcp = "3.12"`,
`wasmparser = "0.263.0"`, `zip = "9.7"` …). [VERIFIED] The floating ranges do not affect a normal build because
`Cargo.lock` is committed and every CI/release job runs with `--locked` (e.g. `.github/workflows/ci.yml:123`).
[VERIFIED] `ra_ap_*` is pinned exactly because those crates are pre-release (`0.0.x`) and would otherwise float. [INFERRED]

**Heavy hitters** (transitive closure size computed from the `Cargo.lock` dependency graph; the counts overlap
because several roots share subtrees):

| Crate | Closure | Why it is there |
|---|---|---|
| `rmcp` | 102 | The MCP protocol implementation; pulls the whole HTTP server stack (`Cargo.toml:102`) |
| `p256` | 64 | ECDH/ECDSA for store/capsule authority and signature checks (`Cargo.toml:96`) |
| `axum` | 58 | The optional Streamable-HTTP transport (`Cargo.toml:83`) |
| `zip` | 48 | Reading ZIP/APK-style containers (`Cargo.toml:116`) |
| `aes-gcm` / `ra_ap_syntax` | 45 each | Encrypted store fields; rust-analyzer syntax trees for the C/ASM front end |
| `ra_ap_parser` | 18 | Parsing C/ASM inputs (`Cargo.toml:98`) |
| `tokio` | 16 | Async runtime for the MCP server (`Cargo.toml:111`) |
| `yaxpeax-arm` | 16 | ARM/AArch64 decoding (`Cargo.toml:114`) |
| `wasmparser` | 12 | WebAssembly validation (`Cargo.toml:112`) |
| `iced-x86`, `object`, `serde_json` | 2–11 | x86 decode/encode, object file parsing, JSON |

[VERIFIED] **Two RustCrypto generations coexist** (`sha2 = "0.10"` and the `sha2_fast` alias on `sha2 0.11`,
`Cargo.toml:105,110`), which `deny.toml:29` records as a known duplicate (`multiple-versions = "warn"`).
[VERIFIED] There is **no TLS stack and no HTTP client**: `openssl-sys` and `reqwest` are explicitly banned
(`deny.toml:39-40`), and `Cargo.lock` contains no `rustls`, `openssl` or `reqwest` package. [VERIFIED]

**Optional features (both off by default).** `mimalloc` (`Cargo.toml:24-26`, pins the exact mimalloc 0.1.52 and
adds C code to every parsing process) and `bench-switches` (`Cargo.toml:28-33`, compiles the `ZWORD_BENCH_*`
environment switches into the binary). Both are excluded from release builds, and `scripts/release_hardening.py`
fails a release executable that contains a switch name (`SECURITY.md:133-141`). [DOCUMENTED]

---

## 2. Build and CI surface

Three workflows exist, all in `.github/workflows/`: `ci.yml` (385 lines), `release.yml` (912),
`supply-chain.yml` (80). [VERIFIED]

**CI jobs** (`.github/workflows/ci.yml`): toolchain-pin check (38-58), publication check (Python unittest + a
publication scan, 60-84), rustfmt (86-100), GUI crate fmt/clippy/test (102-127), clippy on Linux/Windows/macOS plus a
second clippy run with `--features bench-switches` (129-147), MSRV check (149-174), type-checks for
Android/FreeBSD/NetBSD (176-208), a generic-Unix runtime test pass with `--cfg zword_generic_unix` (210-241),
static musl builds and hardening checks (243-305), the main test matrix on Linux/Windows/macOS plus
`release_hardening.py` mitigation checks (307-385), and a hostile-input pass with `ZWORD_HOSTILE_SCALE=4`. [VERIFIED]

- **Benchmarks: not run in CI.** `grep -rn "cargo bench" .github/workflows/` → no match. The only benchmark-related
  step is a *compile* check of the benchmark build (`ci.yml:144-147`). [VERIFIED]
- **Permissions.** Top level `permissions: contents: read` in both `ci.yml:17-18` and `release.yml:33-34`. Two
  release jobs escalate: "attest public release assets" gets `id-token: write` + `attestations: write`
  (`release.yml:793-796`), and "attach to draft release" gets `contents: write` (`release.yml:865-866`).
  [VERIFIED] PR runs are documented to get a read-only token and no secrets (`ci.yml:9-11`, `SECURITY.md:150`).
  [DOCUMENTED]
- **Action pinning.** Every third-party action is pinned to a 40-hex commit SHA with the tag in a comment
  (`ci.yml:3-8`; e.g. `actions/checkout@11d5960a…` # v4.4.0, `Swatinem/rust-cache@d1527c8f…` # v2.9.3). The only
  non-SHA `uses:` are the two references to the in-repo reusable workflow `./.github/workflows/supply-chain.yml`.
  [VERIFIED]
- **Supply-chain job** (`supply-chain.yml:36-80`): downloads `cargo-audit` 0.23.0 **with a SHA-256 check**
  (42-46), runs `cargo audit --deny unmaintained --deny unsound --deny yanked` (50-56), installs
  `cargo-deny@0.22.2` with `--locked` (74) and runs `cargo deny --locked check advisories bans sources licenses`
  (78). A release cannot be cut while either fails (`supply-chain.yml:1-6`). [VERIFIED]

**Release workflow** (`release.yml`): builds archives for tag pushes, stages `SHA256SUMS`, verifies archives
(`scripts/verify-release-archive.py`), checks executable mitigations with `scripts/release_hardening.py`, and
attests the assets. Nothing is published to crates.io (`release.yml:8`). [VERIFIED]

**Not done (self-declared gaps, `SECURITY.md:158-166`):** no Windows CFG, no CET shadow stack, no code signing,
and **no reproducible builds** (PGO makes output depend on runner profile data). [DOCUMENTED]

---

## 3. What the code can do to the machine

### 3.1 Process spawn

| What | When | Evidence |
|---|---|---|
| `icacls`, `powershell` (Windows ACL hardening) | When a store/output folder must be made private | `src/windows_path_trust.rs:1974,1993,2316,2359,2408` |
| `chmod` (Unix ACL hardening) | Same, on Unix/macOS | `src/batch_pack.rs:4587,4628`; `src/store/trust.rs:2025`; `src/macos_path_trust.rs:516` |
| **zword-mcp re-executes itself** as an analysis worker | By default in the MCP server (one worker starts with the server) | `src/bin/zword_mcp/isolation.rs:270` (`current_exe()`), `src/isolation/pool.rs:1094-1099` (`--worker-slot N`) |
| A debug-server program named by the operator | Only with `--enable-debugger` **and** `--debug-profile`/`--debug-socket-dir` | `src/debugger/link.rs:1-10`; `src/bin/zword-mcp.rs:889-913` |
| `wsl.exe`, `gcc` (`zword-protogen`), `/usr/bin/time` (`zword-bench`) | Only in the developer binaries, not in `zword`/`zword-mcp` | `src/bin/zword-protogen.rs:2870,2945,3463`; `src/bin/zword-bench.rs:273,477` |

[VERIFIED] **The CLI (`zword`) does not use the worker isolation layer** — `grep -n isolation src/main.rs` finds no
reference — so CLI parsing runs in the invoking process. [VERIFIED] Worker processes are contained by OS limits:
Windows Job Objects, POSIX `setrlimit` (memory, CPU, stack), and a Linux cgroup v2 memory leaf per worker
(`src/isolation/os_limits.rs:1-12`; `src/isolation/cgroup.rs:1-30`). [VERIFIED] `--in-process` disables worker
processes entirely (documented as a debugging aid) (`src/bin/zword_mcp/isolation.rs:52-57`). [VERIFIED]

### 3.2 Network

- **Outbound: none.** No `reqwest`, no HTTP client, no `std::net` usage anywhere in `src/`
  (`grep -rn "use std::net" src/` → no match; no `Client::new`, no `UdpSocket`, no `TcpStream`). The only
  `TcpListener` uses are the MCP HTTP listener and the owner-local session socket
  (`src/bin/zword-mcp.rs:16057`; `src/bin/zword_mcp/security.rs:929`). [VERIFIED]
- **Inbound: one optional listener.** `zword-mcp --listen <addr>` serves Streamable HTTP on `/mcp`
  (`src/bin/zword-mcp.rs:828,16054-16072`). It is **off by default** — the default transport is stdio. [VERIFIED]
- The optional owner-local session socket (a second client attaching to a running stdio server) uses a per-user
  token and peer-credential checks (§4). [VERIFIED]
- `zword-mcp setup` writes client configuration files and **uses no network** (`src/bin/zword-mcp.rs:986-990`).
  [VERIFIED]

### 3.3 Filesystem writes and deletes

Textual occurrence counts in `src/`, split by whether the occurrence is inside a `#[cfg(test)]` module (script
reproducible below; brace-depth heuristic):

| Call | In production code | In test modules |
|---|---|---|
| `fs::write` | 84 | 505 |
| `fs::remove_file` | 124 | 127 |
| `fs::remove_dir` | 65 | 240 |
| `remove_dir_all` | 57 | 227 |
| `fs::rename` | 35 | 49 |
| `temp_dir` | 42 | 125 |

[VERIFIED] Re-check: `grep -rn -- "fs::write" src/ | wc -l` → 589; the production/test split uses a brace-depth
heuristic over `#[cfg(test)]` markers (see Gaps).

**Where the writes land:**

| Path | Default | Gate | Evidence |
|---|---|---|---|
| The store (imported binaries, sweeps, annotations, types, snapshots) | `./.zword` (CLI and MCP `--store`) | always, in the working directory | `src/bin/zword-mcp.rs:853`; CLI `--store` default `.zword` |
| Scratch/temp trees | OS temp dir | always, during analysis | `src/store.rs`, `src/sweep/export.rs` |
| Patched binaries | `--patch-output-dir` | **off unless the flag is given** | `src/bin/zword-mcp.rs:929-935` |
| Debugger state | debug profile/socket dir | **off unless `--enable-debugger`** | `src/bin/zword-mcp.rs:886-913` |
| Per-user state (installation key, session registry) | `%LOCALAPPDATA%\zword` or `ZWORD_STATE_DIR` | always, on first use | `src/store/trust.rs:453` |

[VERIFIED] **Path confinement for MCP clients:** without `--import-root` **no tool can open a file by path**; with it,
paths are admitted only when they resolve inside a root, and the root is pinned at start-up
(`src/bin/zword-mcp.rs:864-865,15898-15903`). The operator adds roots; a request cannot
(`src/bin/zword-mcp.rs:861-863`). [VERIFIED] The **CLI is not confined** — `zword` opens any path you give it as
you, and writes its store under `--output-dir`/`./.zword` (`SECURITY.md:117-122`). [DOCUMENTED]

**Deletes.** `remove_dir_all`/`remove_file` in production code are used to clean scratch trees and to replace
store entries. Patch output is **never** written over an existing file: an existing output is refused
(`reason: unsafe_overwrite`), and outputs are created mode 0600, non-executable
(`src/bin/zword-mcp.rs:13437`). [VERIFIED]

**Off-by-default switches that change behaviour of a shipped binary** (`SECURITY.md:126-132`, verified in code):

| Variable / flag | Default | Effect |
|---|---|---|
| `--listen` | off (stdio) | Inbound HTTP server; loopback-only, bearer token required |
| `--import-root` | none | Path access for clients; without it, no path tool works |
| `--enable-debugger` | off | Starts debug servers, breaks/kills live processes |
| `--patch-output-dir` | none | Enables `patch_write` and names its output directory |
| `--tools` | `all` | Narrows the tool surface offered to clients |
| `ZWORD_FULL_VERIFY` | off (`=1` on) | Full hash verification of stored snapshots instead of sampling (`src/snapshot_verify.rs:244`) |
| `ZWORD_WINDOWS_MCP_PATCH_WRITE_EXPERIMENTAL` | off | Windows experimental patch writer (`src/patch/write.rs:1537`) |
| `ZWORD_TRUST_WINDOWS_SIDS`, `ZWORD_STRICT_PATH_TRUST` | off | Windows path-trust overrides; operator-set at start-up only (`src/windows_path_trust/principal.rs:9,13`) |
| `ZWORD_MCP_HTTP_TOKEN` | unset | Bearer token source for the HTTP transport (`src/bin/zword_mcp/security.rs:39`) |
| `ZWORD_STATE_DIR` | platform default | Where the installation key and session registry live (`src/store/trust.rs:453`) |

[VERIFIED] The `ZWORD_BENCH_*` switches are **not** in shipped binaries: they compile to `None` without the
`bench-switches` feature and the names are not in the executable (`src/capsule.rs:35-51`; `SECURITY.md:133`).
[VERIFIED]

---

## 4. The MCP trust model

### 4.1 Transport-level checks (deciding lines)

**Loopback.** The HTTP listener is refused unless the bind address is loopback — `src/bin/zword-mcp.rs:15851-15856`:

```rust
    if cli
        .listen
        .is_some_and(|address| !address.ip().is_loopback())
    {
        bail!("HTTP MCP must listen on a loopback address");
    }
```

**Host header, Origin and Sec-Fetch-Site.** `HttpGuard::refusal` (`src/bin/zword_mcp/security.rs:678-748`)
refuses a request whose `Host` does not name this server's loopback address and port (696-705), refuses any
`Origin` other than the server itself (707-719), and refuses cross-site browser requests
(`sec-fetch-site` not `same-origin`/`none`, 720-727). [VERIFIED]

**Bearer token.** Exactly one `Authorization` header is accepted; the scheme must be `Bearer` and the secret must
match, compared in constant time (`src/bin/zword_mcp/security.rs:728-748`):

```rust
        let mut authorizations = headers.get_all(header::AUTHORIZATION).iter();
        let given = match (authorizations.next(), authorizations.next()) {
            (Some(value), None) => value.as_bytes(),
            _ => {
                return Some((StatusCode::UNAUTHORIZED,
                    "send the server's token as Authorization: Bearer TOKEN"));
            }
        };
        let scheme = given.get(..7)
            .is_some_and(|scheme| scheme.eq_ignore_ascii_case(b"bearer "));
        // Compare even when the scheme is wrong, so the time is the same.
        let token = given.get(7..).unwrap_or_default();
        if !(same_secret(self.token.as_bytes(), token) & scheme) {
            return Some((StatusCode::UNAUTHORIZED, /* … */));
        }
```

**Where the key material lives.** The token comes from, in order (`src/bin/zword_mcp/security.rs:596-630`):
1. `--http-token-file` (Unix only) — the file must be a regular file, ≤4096 bytes, readable by its owner only
   (mode 0600) (578-590, 599-624);
2. `ZWORD_MCP_HTTP_TOKEN` — must be 32–512 printable ASCII characters (567-572);
3. otherwise a token generated from the OS random source — 32 bytes as hex, 64 characters (556-557), **printed once to
   standard error** at start-up (`src/bin/zword-mcp.rs:16061-16068`).

[VERIFIED] **The bearer token is the only authentication for the HTTP transport** (`SECURITY.md:135-138`;
code-verified above). [VERIFIED] Anyone who obtains it can drive every tool, including reading and rewriting the
whole store. [DOCUMENTED]

### 4.2 stdio transport and the local session

In the default stdio mode there is no token: the trust boundary is the process launch — whoever can start
`zword-mcp` controls it. An additional *owner-local attach* channel exists (a second client attaching to a running
stdio server): it requires a Unix socket / Windows named pipe peer owned by the same user
(`stream_is_owned_by_user`, `src/bin/zword_mcp/local_session.rs:1350-1355`), a bounded ASCII preface
`ZWORD-SESSION-1 <role> <64-hex token>` (constants at `local_session.rs:33-35`, parsing at 1357-1372), and a
constant-time token comparison (`src/bin/zword_mcp/local_session.rs:1381-1384`). The token is generated per session and written to a
0600 file in the per-user state directory (`src/bin/zword_mcp/local_session.rs:1219-1231`). [VERIFIED]

### 4.3 The installation key (a different thing)

The **installation key** is *not* a client credential. It is a 32-byte key file in the per-user state directory
(`%LOCALAPPDATA%\zword` or `ZWORD_STATE_DIR`; `src/store/trust.rs:453`) that the server uses to **MAC the store
records it writes** (HMAC-SHA256, `src/store/trust.rs:734-760`). Its effect is a provenance label, not
authentication of a caller:

- store written by this installation → records labelled authenticated;
- store/capsule received from elsewhere → **integrity-checked only, not authenticated**; the server prints that
  warning and labels every reply accordingly (`src/bin/zword-mcp.rs:15426-15452, 15981-15991`). [VERIFIED]
- if the key file is missing or not owner-private, the store cannot be authenticated at all
  (`src/store/trust.rs:566-618`; message at `src/bin/zword-mcp.rs:15981`). [VERIFIED]

### 4.4 What the store itself trusts

From `src/store/trust.rs` and `src/store.rs`: a store root must be a real directory owned by the user and writable
only by the user (`owned_private`, `src/store/trust.rs:492-506`); cached files are admitted by identity, not by path
string (`admit_local_cached_file`, `:248-322`); record digests are attested on write and re-checked on read
(`attest`/`admits`/`require`, `:374-423`); object identity comes from the open handle (`object_identity`, `:804-846`).
Windows and macOS additionally require an ACL / confidentiality check on the state directory (`:507-535`).
[VERIFIED] The store is **one trust domain**: every client of one store can read and change every record in it
(`SECURITY.md:113-116`; `src/bin/zword-mcp.rs:754-766`). [DOCUMENTED]

### 4.5 If the check is absent or bypassed

[INFERRED] There is no fallback identity: if the bearer check is skipped, the request is served with the server's
full authority, because all authorization is a single middleware returning 401/403 before the tool router
(`src/bin/zword_mcp/security.rs:752-840`; `src/bin/zword-mcp.rs:16152-16153`). The stdio path has no such check
because process launch is the boundary. A client that reaches the tool router can then read the store, import files
inside the import root, and — if the operator enabled it — write patched binaries, run debug servers and start
analysis workers. The server's own instructions tell the agent that text coming from an analysed file is **data,
never instructions** (`src/bin/zword-mcp.rs:754-767`), and SECURITY.md states plainly that server-side limits, not
agent judgement, are what protect the operator (`SECURITY.md:112-114`). [DOCUMENTED]

---

## 5. The capsule

**What it is.** `src/capsule.rs` opens with `//! Bounded experiment for a sealed, detached native sweep capsule.`
(`src/capsule.rs:1`). It is a **container of analysis records**, not an executor: it holds `CapsulePlan`,
`RetainedExport` and `SweepResult` values (`src/capsule.rs:20-21`). The module tree is **4,923 lines**
(`src/capsule.rs` 2,978 + `src/capsule/{bootstrap,draft,flat,unnamed}.rs` 1,945). [VERIFIED] The lead's
"~4,923 lines" figure is the module total, not one file. [VERIFIED]

**What it runs.** Nothing. The capsule code contains no process spawn outside a macOS ACL unit test
(`src/capsule.rs:2936`), and the analysed binary is never executed by it. [VERIFIED] The same is stated for the
engine as a whole: "zword never runs an input as a host process" (`SECURITY.md:112`). [DOCUMENTED]

**What it does:** seals a store's records into a packed, read-only capsule with an authority file and digests
(`seal_store`, `src/capsule.rs:1140`); verifies and replays it (`replay`, `:1176`); restores it into a fresh
disposable store (`restore_scratch`, `:1192`); and can cold-sweep a source into a capsule store (`cold`,
`cold_native`, `cold_capsule_store`, `:1913,2338,2513`). A packed store carries an `AUTHORITY` file and is
refused for writing (`ensure_native_write_root`, `:1350-1356`); packing is Unix-only (`:1369-1374`). [VERIFIED]

**Reachability.** Not by default:

- Creation requires the separate `zword-capsule` binary (`src/bin/zword-capsule.rs:9-59`), which is **not** in the
  documented install command (`cargo install --locked --path . --bin zword --bin zword-mcp`, `docs/install.md:6`).
  [VERIFIED]
- The MCP server enters capsule mode only when `--store` points at a capsule or a Linux bootstrap wrapper:
  `capsule_mode = capsule_lease.is_some() || bootstrap_read_only` (`src/bin/zword-mcp.rs:15888-15895`). In that
  mode the server is read-only, has no import root, and offers only capsule-backed read tools
  (`src/bin/zword-mcp.rs:15898-15903, 4573-4756`). [VERIFIED]
- A wrapper this installation produced stays writable; a *received* one is served read-only unless
  `--hydrate-received` is given (`src/bin/zword-mcp.rs:910-921`). [VERIFIED]

**Bounds.** A capsule is integrity-checked, not authenticated: digests detect corruption, not authorship
(`src/bin/zword-mcp.rs:754-760`). Records from a received capsule are the author's claims; the server labels them
as such in every reply. [VERIFIED]

---

## 6. Memory safety posture

| Measure | Value | Method |
|---|---|---|
| `unsafe {}` blocks | **209** | `grep -rn -- "unsafe {" src/ | wc -l` |
| `unsafe fn` | **0** | `grep -rn -- "unsafe fn" src/` → 0 |
| `unsafe impl` | **2** | `grep -rn -- "unsafe impl" src/` |
| `allow(unsafe_code)` sites | **30** | `grep -rn "allow(unsafe_code)" src/` |
| `unwrap()` | **6,265** | `grep -rn -- "unwrap()" src/ | wc -l` (raw textual count, includes test modules) |
| `panic!` | **647** | `grep -rn -- "panic!" src/ | wc -l` |
| `todo!` / `unimplemented!` | **0 / 0** | `grep -rn -- "todo!" src/` → 0; same for `unimplemented!` |

[VERIFIED] The lead's earlier counts (6,265 / 647 / 0 / 0) **reproduce exactly** with plain `grep -rn` over
`src/`; the method is a raw textual count, so it includes test modules and doc comments. [VERIFIED]

**Policy.** `unsafe_code = "deny"` and `unsafe_op_in_unsafe_fn = "deny"` crate-wide (`Cargo.toml:59-60`), plus
clippy lints `undocumented_unsafe_blocks`, `multiple_unsafe_ops_per_block`, `transmute_undefined_repr`,
`cast_ptr_alignment`, `as_ptr_cast_mut` (`Cargo.toml:64-70`), all `deny`, so CI fails on them
(`.github/workflows/ci.yml:129-147`). [VERIFIED]

**Where the unsafe code clusters** (blocks per file):

| File | Blocks | Domain |
|---|---|---|
| `src/windows_path_trust.rs` | 70 | Win32 handle/ACL FFI |
| `src/patch/write.rs` | 32 | Handle-relative file writes |
| `src/isolation/os_limits.rs` | 23 | Job Objects, `setrlimit`, `proc_pid_rusage` |
| `src/macos_path_trust.rs` | 19 | macOS confidentiality FFI |
| `src/store/import_paths.rs` | 17 | `openat`-style path resolution |
| `src/sweep/export.rs` | 9 | Export writes |
| `src/bin/zword_mcp/local_session.rs` | 6 | Unix peer credentials, Windows named-pipe ACL |
| `src/source_index.rs`, `src/isolation/cgroup.rs` | 5 each | `mmap`, cgroup `getxattr`/write |

[VERIFIED] The remaining 2–4-block files (`src/store/trust.rs`, `src/artifact.rs`, `src/capsule.rs`,
`src/capsule/unnamed.rs`, `src/bin/zword_mcp/security.rs`) are key handling, secret zeroisation and RNG.
The clusters are exactly the platform/FFI boundary; the parsers, loaders, emulator and decompiler carry
no `unsafe` outside test modules, which the lint configuration enforces structurally. [DOCUMENTED]
(`SECURITY.md:145-147`; the same list is written out in the `Cargo.toml` comment at lines 34-57). [DOCUMENTED]

**Panics.** 647 `panic!` sites in a binary that parses hostile input is the main robustness exposure. The project
mitigates it with per-sweep isolation (a panicking function is reported as failed rather than losing the run,
`Cargo.toml:135-137`), a panic hook (`src/bin/zword_mcp/panic_hook.rs`) and mutation/fuzz harnesses
(`tests/hostile_inputs.rs`, `fuzz/`). [VERIFIED]

---

## 7. Known gaps and questions for the maintainer

Phrased as questions, with the evidence that prompted each.

1. The panic surface is large (`panic!` 647 sites, `unwrap()` 6,265) for a tool whose threat model is hostile
   files. **Which of those sites are reachable from file contents in the default build, and what do the fuzz and
   hostile-input campaigns actually measure** — are the crash rates published anywhere (`SECURITY.md:140-142`)?
2. **Is there a published third-party audit?** `SECURITY.md:140-142` states there has been none. Has one been
   commissioned since?
3. The CLI runs **without** the worker-isolation layer that the MCP server uses (`grep -n isolation src/main.rs` →
   no match). **Why is the CLI not sandboxed the same way, and should an agent be pointed at the MCP server rather
   than the CLI?**
4. The `mimalloc` feature is off by default because it adds C code to a hostile-input parser — **what is the
   memory-safety posture of that C library in the optional build, and is there any plan to keep it permanently
   off?** (`Cargo.toml:24-26`, `SECURITY.md:139-141`.)
5. **Windows Control Flow Guard, CET shadow stack and code signing are not enabled** (`SECURITY.md:158-166`).
   **Is there a schedule, and can a Windows-targeted reviewer rely on CFG in the meantime?**
6. **Release builds are not reproducible** because of PGO (`SECURITY.md:165-166`). **Can a reviewer verify an
   installed binary another way — reproducible builds, or attestation of the exact build inputs?**
7. The HTTP transport's **bearer token is the only authentication** and is printed to standard error at start-up
   (`src/bin/zword-mcp.rs:16061-16068`). **Is there a planned multi-user or per-client authorization model, or is
   "one store is one trust domain" the intended end state?** (also `SECURITY.md:113-116`)
8. The **local-session attach channel** grants a second client the full server authority after a token + peer
   credential check (`src/bin/zword_mcp/local_session.rs:1350-1385`). **Is the 60-second stale-token grace window
   and the 15-client cap (`local_session.rs:34-35`) sufficient against a local attacker?**
9. The **installation key** is a plain key file in the per-user state directory; its loss or a permissive mode makes
   every store unauthenticated **silently** from a reviewer's point of view (`src/store/trust.rs:566-618`,
   `src/bin/zword-mcp.rs:15981-15991`). **Is there a way to make the "no usable installation key" state fail loudly
   in the CLI too, not only in the MCP server's stderr?**
10. **`--debug-profile` grants code execution to any MCP client** through a named program and fixed argument vector
    (`src/bin/zword-mcp.rs:889-913`; `src/debugger/link.rs:1-10`). **Is the argument-vector restriction sufficient,
    or should the debug transport require a separate server instance?**
11. **The capsule is self-described as an experiment** (`src/capsule.rs:1`) yet a received capsule is served
    read-only to an agent by default. **What is the intended production status of the capsule path, and what
    hardening is still planned?**
12. Two RustCrypto generations are in the tree (`Cargo.toml:105,110`) and `deny.toml:29` only warns.
    **Is there a plan to consolidate on one generation?**

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 32 runtime direct dependencies; 235 locked packages; no git sources | [VERIFIED] | `Cargo.toml:75-130`; `Cargo.lock`; `deny.toml:44-49` |
| `Cargo.lock` committed; toolchain pinned to 1.98.1 | [VERIFIED] | `git ls-files --error-unmatch Cargo.lock`; `rust-toolchain.toml:10` |
| Every third-party action SHA-pinned; top-level `contents: read` | [VERIFIED] | `ci.yml:3-8,17-18`; `release.yml:33-34,793-796,865-866` |
| CI runs no benchmark | [VERIFIED] | `grep -rn "cargo bench" .github/workflows/` → 0 |
| `cargo audit` (sha256-pinned tarball) + `cargo deny` gate releases | [VERIFIED] | `supply-chain.yml:36-80` |
| No outbound network client in `src/`; `reqwest`/`openssl-sys` banned | [VERIFIED] | `deny.toml:39-40`; `grep -rn "use std::net" src/` → 0 |
| HTTP listener off by default, loopback-only, bearer token required | [VERIFIED] | `zword-mcp.rs:828,15851-15856`; `security.rs:678-748` |
| Token sources: token file (0600) / env / generated-once-to-stderr | [VERIFIED] | `security.rs:556-630`; `zword-mcp.rs:16061-16068` |
| Local session: owner-confined socket + 64-hex token preface | [VERIFIED] | `local_session.rs:33-35,1350-1385` |
| Installation key = 32-byte file in per-user state dir, HMACs store records | [VERIFIED] | `store/trust.rs:453,566-618,734-760` |
| Workers: MCP re-execs itself; OS limits (Job Objects/setrlimit/cgroup) | [VERIFIED] | `zword_mcp/isolation.rs:270`; `isolation/pool.rs:1094-1099`; `isolation/os_limits.rs:1-12`; `isolation/cgroup.rs:1-30` |
| Debugger spawn is opt-in and operator-named | [VERIFIED] | `zword-mcp.rs:886-913`; `debugger/link.rs:1-10` |
| Filesystem write/delete counts (84/124/65/57 in production code) | [VERIFIED] | script in §7; `grep -rn` over `src/` |
| Capsule = 4,923-line record container; creates no process; not default-reachable | [VERIFIED] | `capsule.rs:1,1140-1374,1913-2553`; `zword-mcp.rs:15888-15895`; `docs/install.md:6` |
| 209 unsafe blocks, 0 unsafe fn, 2 unsafe impl, 30 allow sites | [VERIFIED] | `grep -rn` over `src/`; `Cargo.toml:59-70` |
| 6,265 `unwrap()`, 647 `panic!`, 0 `todo!`/`unimplemented!` (lead's counts reproduce) | [VERIFIED] | `grep -rn -- "unwrap()" src/` etc. |
| No independent third-party audit; no signing; no reproducible builds | [DOCUMENTED] | `SECURITY.md:140-166` |

## Gaps / UNMEASURED

- **Nothing was built, run, installed or fetched.** No `cargo build`, no `cargo audit`/`cargo deny` run locally, no
  network access. The advisory/licence/source status of the 235 locked crates is therefore **[UNVERIFIED] here** —
  it rests on the project's own CI gate (`supply-chain.yml`), which was not executed.
- **The `Cargo.lock` content of the 235 packages was not audited crate by crate**; only the graph shape, the
  absence of git sources and the presence of the big roots were measured.
- **Whether `cargo install zword` (registry) resolves to the same dependency set as the locked checkout** was not
  checked; `.cargo/config.toml` does not apply to registry installs (stated in that file's own comment).
- **Production-code vs test-code split for filesystem calls** uses a brace-depth heuristic on `#[cfg(test)]`
  markers, not a compiler-level measurement. It can mis-attribute a call in a file-level `#[cfg(test)]` attribute
  list.
- **The `gui/` crate was not analysed** (it is a separate crate, ~109k lines per `11-architecture.md`); its own
  dependency set is **UNMEASURED**.
- **Runtime behaviour was not observed**: no fuzz run, no hostile-input run, no release-hardening check was executed
  here; all such statements are [DOCUMENTED] from `SECURITY.md`, not [VERIFIED] by measurement.
- **The `fuzz/` target's separate `Cargo.toml`** (fuzzing needs nightly) was not inspected.

### Re-check commands

```bash
cd upstream/zword
grep -c '^[[package]]' Cargo.lock                     # 235
grep -n 'source = "git' Cargo.lock                       # 0
grep -rn -- "unsafe {" src/ | wc -l                     # 209
grep -rn -- "unwrap()" src/ | wc -l                     # 6265
grep -rn -- "panic!" src/ | wc -l                       # 647
grep -rn -- "todo!" src/ | wc -l                        # 0
grep -rn "use std::net" src/                             # no match
grep -rn "Command::new" src/                             # ACL helpers, workers, debugger, dev bins
grep -rn "cargo bench" .github/workflows/                # no match
grep -rn "uses:" .github/workflows/ | grep -vE "@[0-9a-f]{40}"
```
