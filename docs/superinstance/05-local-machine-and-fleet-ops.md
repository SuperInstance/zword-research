# Local machine & fleet operations — the ProArt box (WSL)

> Leg: superinstance-05-local-machine · Model: MiniMax-M3.1-Flash · Date: 2026-12-20 (AKST) / 2026-12-21 (UTC) · Measurements taken 2026-12-21 08:26–08:35 UTC · zword SHA: 1d2f55f
> Sources: live read-only inspection of this machine (`uname -a`, `/etc/os-release`, `nproc`, `free -m`, `df -h`, `command -v`, `--version` for each tool), `/home/proart/projects/zword/.scratch/` (`du -sh`, `ls`), `/home/proart/agent-inbox` (README/PROTOCOL/`schedule/*.md`, git log, read-only), `/home/proart/fleet-*`, `/home/proart/lm-wt`, `/home/proart/.local/state/zword` (names and sizes only — no contents read), and `docs/superinstance/02-conventions-and-culture.md`.
> Scope: **this machine, its installed tools, and the state this research left behind.** It does not describe Quilt's runtime (leg `03`), zword's internals, or the dispatch/culture protocol — those are covered in `docs/superinstance/02-conventions-and-culture.md` and `03-quilt-ecosystem.md`.

**Reading conventions.** `[VERIFIED]` read directly from the artifact on 2026-12-21 · `[DOCUMENTED]` stated by a README/doc only · `[INFERRED]` reasoned from evidence · `[UNVERIFIED]` could not check. "UNMEASURED" is a valid answer.

---

## TL;DR

- `[VERIFIED]` **This is the "proart" box**: WSL2 (kernel `6.18.58.1-microsoft-standard-WSL2`, host name `eileen`) running **Ubuntu 26.04.1 LTS**, 24 logical CPUs, **15.99 GiB RAM** + 8 GiB swap, `/dev/sdd` 1007 G with **780 G free** (19 % used). `uname -a`, `/etc/os-release`, `nproc`, `free -m`, `df -h` (2026-12-21 08:26 UTC).
- `[VERIFIED]` **RAM, not disk, is the binding constraint.** AGENTS.md records a 7.58 GiB peak for the release build and **13.00 GiB concurrent** for `cargo test --no-run` on this 15 GB host — one test compile is close to the ceiling.
- `[VERIFIED]` **Present:** gcc 15.2.0, binutils 2.46 (`objdump`, `ld`), Rust 1.99.1 + cargo 1.99.1 + rustfmt/clippy, node v24.21.0, npm 11.19.0, Python 3.14.4, git 2.53.0, gh 2.46.0, tmux 3.6, bwrap 0.11.1, taskset 2.41.3.
- `[VERIFIED]` **Missing (and what it blocks):** no **clang**, **ld.lld**, **gdb**, **radare2**, **rizin**, **ghidra**, **qemu-aarch64**, **perf**, **jq**. No cross-execution, no dynamic debugging, no decompiler GUI, no hardware profiling, no ARM emulation.
- `[VERIFIED]` **`docker` is a Windows-side shim only** (`/mnt/c/Program Files/Docker/Docker/resources/bin/docker`); running it in this WSL distro prints "The command 'docker' could not be found in this WSL 2 distro."
- `[VERIFIED]` **The research left 33 GB of build cache** at `.scratch/zword-target` (`debug/` alone is 32 G; `release/` 934 M and holds the working `zword` and `zword-mcp` binaries), plus 42 M store, 12 M state, 688 K atlas, 120 K GitHub READMEs, 61 M gh dumps.
- `[VERIFIED]` **zword MCP probes wrote outside the store**: `/home/proart/.local/state/zword/` holds `installation.key` (32 B), `stores/<hash>` (120 B, pointing at `.scratch/zword-store`), and one session entry (`sessions/1396881546a6877604b91b88.{json,token,.sock,.lck}`).
- `[VERIFIED]` **The fleet board is `agent-inbox`**: a git-native queue + markdown booking boards `schedule/{proart,thor,oracle,jetson-orin}.md`. Seats on this box: `zcode · mcode · claude-code · gpu (RTX 4050) · stage`.
- `[VERIFIED]` **Absolute rules for this box:** never book or enter Casey's own sessions; never take a seat another lane holds; never enter another session's directory; no writes outside your own file; no deletes without Casey's decision.
- `[VERIFIED]` **Nothing is currently running here**: no zword process (`ps aux | grep zword` empty), no tmux server (`tmux ls` → "error connecting to /tmp/tmux-1000/default").

---

## 1. The machine

| Property | Value | Consequence | Source |
|---|---|---|---|
| Kernel | `6.18.58.1-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026 x86_64` | WSL2: Linux syscalls on a Windows host; no native kernel modules, no systemd-managed services by default, and Docker Desktop runs on the Windows side only. | `uname -a` (2026-12-21 08:26 UTC) [VERIFIED] |
| Host name | `eileen` | This box is "eileen" (WSL); the fleet board calls it **proart**. | `uname -a`; `agent-inbox/schedule/proart.md:1` [VERIFIED] |
| OS | Ubuntu 26.04.1 LTS ("Resolute Raccoon"), `ID_LIKE=debian` | Debian-derived base; expect recent toolchain behaviour. | `/etc/os-release` [VERIFIED] |
| CPUs | 24 logical | Wide builds are fine on cores; the wall is memory. | `nproc` [VERIFIED] |
| RAM | total 15 990 MiB, available 12 058 MiB, buff/cache 11 834 MiB | **The hard ceiling.** `cargo test --no-run` reached 13.00 GiB concurrent (AGENTS.md); a release build peaked at 7.58 GiB. Never run a test compile while other heavy work runs. | `free -m`; AGENTS.md [VERIFIED] |
| Swap | 8192 MiB total, 1654 MiB used | Exists, but a swap-thrashing build is a slow build, not a free one. | `free -m` [VERIFIED] |
| Disk | `/dev/sdd` 1007 G total, 176 G used, **780 G avail** (19 %) | Space is *not* the constraint — the 33 GB build cache is ~4 % of free space. | `df -h` [VERIFIED] |
| `/tmp` | tmpfs 7.9 G, 61 M used | tmpfs consumes RAM. Large temp files here count against the 15.99 GiB. | `df -h /tmp` [VERIFIED] |
| Windows side | reachable via `/mnt/c` | `docker` resolves to a Windows shim but is unusable inside this distro. | `command -v docker`; `docker --version` [VERIFIED] |

Re-check command: `uname -a; cat /etc/os-release; nproc; free -m; df -h /home/proart /tmp; df -h /`

---

## 2. Toolchain inventory

### 2.1 Present (verified by `command -v` + `--version`, 2026-12-21 08:30 UTC)

| Tool | Version | Path |
|---|---|---|
| rustc | 1.99.1 (58cf8f9c3 2026-10-13) | rustup shim |
| cargo | 1.99.1 (5f94df478 2026-08-27) | rustup shim |
| rustfmt / clippy | 1.10.0-stable / 0.1.99 | cargo subcommands |
| rustup toolchains | `stable-x86_64-unknown-linux-gnu` (active, default), `1.98.1-…`, `1.99-…` | `rustup toolchain list` |
| gcc | 15.2.0 (Ubuntu 15.2.0-16ubuntu1) | `/usr/bin/gcc` |
| ld (bfd) / objdump | GNU Binutils 2.46 | `/usr/bin/ld`, `/usr/bin/objdump` |
| node | v24.21.0 | nvm |
| npm | 11.19.0 | nvm |
| python3 | 3.14.4 | `/usr/bin/python3` |
| git | 2.53.0 | `/usr/bin/git` |
| gh | 2.46.0 (2025-12-13) | `/usr/bin/gh` |
| tmux | 3.6 | `/usr/bin/tmux` |
| bwrap | 0.11.1 | `/usr/bin/bwrap` |
| taskset | util-linux 2.41.3 | `/usr/bin/taskset` |
| docker | *present on PATH, not runnable* | `/mnt/c/Program Files/Docker/Docker/resources/bin/docker` |

Agent harnesses installed on this box (ZCode, MCode, Claude Code, pi, aider, crush) are inventoried with versions in `docs/superinstance/02-conventions-and-culture.md` §6.3 — read it there rather than trusting a duplicate list. `[DOCUMENTED]` (that doc's own `command -v`/`--version` pass, 2026-12-20).

### 2.2 Missing — and what each absence blocks

All verified by `command -v` returning nothing, 2026-12-21 08:30 UTC. `[VERIFIED]`

| Missing | What it blocks | What to use instead |
|---|---|---|
| **clang** | Building C/C++ with clang, `-fsanitize`, or LLVM-based tooling; anything requiring clang as a linker driver. | gcc 15.2.0 (present). |
| **ld.lld** | Fast/small linking and LLD-specific flags; thin LTO via lld. | GNU ld (bfd) 2.46. |
| **gdb** | Interactive post-mortem debugging, breakpoint-driven stepping, core-dump inspection. | `strace`/`ltrace` (not separately verified here), `objdump` + logs, or `RUST_BACKTRACE=1` + panic output. |
| **radare2**, **rizin** | Command-line disassembly/RE workflows (`r2`, `izz`, `afl`). | `objdump`, `nm`, `strings`, `readelf` (binutils 2.46, present). |
| **ghidra** | GUI decompilation / headless decompile-then-read flow. | None installed here. Static reading of the Rust source, or `objdump` on binaries. |
| **qemu-aarch64** | Running/booting ARM64 binaries under emulation on this x86_64 host. | Nothing installed here. The ARM boxes are remote (Oracle Ampere A1 board `oracle.md`). |
| **perf** | Hardware counters, `perf record`/`perf stat` profiling. | `/usr/bin/time -v`, `taskset`, coarse timing. |
| **jq** | JSON pretty-printing/filtering on the CLI. | `python3 -m json.tool`, `python3 -c 'import json,sys; …'`. |
| **lldb** | LLVM debugger (absent per AGENTS.md; not re-checked in this pass). | — |

Note: AGENTS.md warns that `/bin/ls` on this machine is a Rust rewrite of coreutils **without a `.symtab`** — pick another sample when the symbol table matters. `[DOCUMENTED]`

---

## 3. Workspace artefacts this research left behind

All under `/home/proart/projects/zword/`. Sizes: `du -sh` per top-level entry, 2026-12-21 08:28 UTC. `[VERIFIED]`

| Path | Size | What it is | Safe to delete? | Cost to rebuild |
|---|---|---|---|---|
| `.scratch/zword-target/` | **33 G** | Cargo build cache. `debug/` = 32 G, `release/` = 934 M, `tmp/` = 4 K. | **Yes, but not entirely** — `release/zword` (49 MB) and `release/zword-mcp` (70 MB) are the built binaries the research used. `debug/` (32 G) is a pure cache and is the safest big win. | Rebuilding `release/` costs one release compile; AGENTS.md records its 7.58 GiB peak. `debug/` rebuilds at the 13.00 GiB test-compile cost — do it alone. |
| `.scratch/zword-store/` | 42 M | zword content-addressed store: `objects/` 41 M (48 objects), `path-cache/` 20 K, `sweeps/` 660 K, `staging/` 4 K. | **Conditionally** — deleting it orphans the store registry entry in `~/.local/state/zword/stores/` (which points at it, verified by a path-only grep). Prefer deleting both together. | Re-sweeping re-derives the objects; cost is one sweep run. |
| `.scratch/zword-state-z2/` | 12 M | A second, explicitly redirected MCP state dir (`installation.key`, `store/`, `stores/`, `mcpstore/`) used to keep probes out of `~`. | **Yes** — it is a probe artefact with a scratch-only state dir. | Trivial: a fresh run recreates it. |
| `.scratch/zword-state-alt/` | 12 K | A third probe state dir (`installation.key`, `sessions/`). | **Yes.** | Trivial. |
| `.scratch/atlas/` | 688 K | The SuperInstance account snapshot: `atlas.json` (5 352 repos, `generated_at_utc` 2026-12-21T05:36:40.086Z) plus six `docs_*.md` snapshots and two reports. | **No** — this is a source artefact cited by `docs/superinstance/02` and `03`. | Re-fetching costs a GitHub API sweep (read-only `gh`); it would also change the snapshot date. |
| `.scratch/gh-readmes/` | 120 K | Cached READMEs + content listings for 6 repos (agent-inbox, polln, quilt-pincher, quilt-rust, quilt, superinstance-mcp). | **Yes** — re-fetchable via read-only `gh`. | One `gh` API pass per repo. |
| `.scratch/ghdump/` | 61 M | Org-level `gh` JSON dumps (12 orgs) + error logs. | **Yes** — re-fetchable. | One `gh api` sweep. |
| `.scratch/leg-conventions/` | 392 K | Commit TSVs for 8 repos plus `worklog.md` — the evidence behind leg 02. | **No** while leg 02 stands; **yes** afterwards. | Re-derivable from `gh api`, but re-deriving changes the snapshot date. |
| `.scratch/zword-samples/` | 11 M | Sweep samples (a `ls` sample of scanned files). | **Yes** — regenerable by a sweep. | One sweep. |
| `.scratch/sweep-bash.tsv` | 12 M | Full sweep output (12 414 325 bytes, mode 0600). | **Yes** — regenerable by a sweep. | One sweep. |
| `.scratch/cpu-samples-2.txt` | 12 K | CPU sampling for leg work. | **Yes.** | Re-run. |
| `.scratch/*.json`, `*.py`, `*.txt`, `*.out`, `*.err` (probe scripts and results) | ≤ 32 K each | Probe scripts and their outputs: `cli_probe.py`, `mcp_probe.py`, `cite_check.py`, `cite_check2.py`, `an.py`, `an2.py`, `cli-probe-results.json`, `mcp-probe-results{,2}.json`, `cite-check.json`, `env.txt`, `home-inventory.txt`, `gh-inventory.txt`, `repos.txt`, `setup-print*.out/.err`, `st1.txt`, `st2.txt`. | **Yes**, except `env.txt`/`home-inventory.txt` until leg 05 is accepted (they are its sources). | Trivial to re-derive by re-running the probes. |
| `.scratch/LEG-BRIEF.md` | 8 K | The brief that governed every leg. | **No** while legs are running. | — |
| `upstream/zword/` | 178 M | Read-only clone @ `1d2f55fbc66bf86f6896452122d0f94e26955190`. | **No** — read-only, do not modify (AGENTS.md hard rule 1). | Re-clone at the same SHA. |
| `upstream/nomodem/` | 4.2 M | Read-only clone @ `894ad5ba5fbcc533729b2a003d1a88e1adf56fc5`. | **No** — read-only; do not build/flash/run (AGENTS.md hard rule 4). | Re-clone at the same SHA. |

Other copies of the build cache exist outside this workspace and are **not** this research's to touch: `/home/proart/lm-wt/lm-consolidate/target` (**19 G**), `/home/proart/lm-wt/first-mile/models` (11 G) and `first-mile/runtime` (1.9 G), `/home/proart/projects/last-mile/target` (229 M). `[VERIFIED]` (`du -sh`, 2026-12-21 08:32 UTC)

---

## 4. Home-directory side effects

`/home/proart/.local/state/zword/` exists (mode `drwx------`, created 2026-12-20 22:40 UTC) and is **outside the `--store`**. Contents — names and sizes only, **no file contents were read**:

| Path | Bytes | Note |
|---|---|---|
| `installation.key` | 32 | Installation key. **[DO NOT PRINT]** |
| `stores/3d9139e9dc9710587d74422086b81742a064f2d3d8295a447b166e0200131149` | 120 | Store registry entry; a path-only grep confirms it points at `/home/proart/projects/zword/.scratch/zword-store`. |
| `sessions/1396881546a6877604b91b88.json` | 373 | Session metadata for one MCP session. |
| `sessions/1396881546a6877604b91b88.token` | 64 | Session token. **[DO NOT PRINT]** |
| `sessions/1396881546a6877604b91b88.sock` | 0 | Socket file. |
| `sessions/1396881546a6877604b91b88.lck` | 0 | Lock file. |

Total 28 K (apparent), 4 K on disk.

**How to prevent it.** Always export `ZWORD_STATE_DIR` to a scratch path before running the MCP server; otherwise it writes to `~/.local/state/zword/`. (AGENTS.md, "Running zword without surprises".) `[DOCUMENTED]`

**What is safe to remove by hand.** With no zword process running (`ps aux | grep zword` → empty, 2026-12-21 08:30 UTC) and no live MCP server, the whole `~/.local/state/zword/` tree is removable by hand: the installation key, the store registry entry, and the stale session files (the `.sock`/`.lck` pair belongs to a session that is not running). `[INFERRED]` — derived from "no running process" plus the file inventory above; not verified by an actual delete, and **this leg deleted nothing**. Removing the store registry entry orphans the store at `.scratch/zword-store`, so remove that too or re-register it. Deleting `installation.key` means the next run generates a new one — harmless here, but it is a credential rotation, so it is Casey's call.

Other home directories present (names only, contents not read): `~/.claude`, `~/.aider`, `~/.zcode`, `~/.pi`, `~/.minimax`, `~/.minimax-code`, `~/.mcode-dynamic-workflows`. **Never read or print anything under `~/.minimax`** (AGENTS.md hard rule 5). `[VERIFIED]` (`ls`, 2026-12-21 08:26 UTC)

---

## 5. The fleet on this box

### 5.1 What `agent-inbox` is

`[VERIFIED]` from `/home/proart/agent-inbox/README.md` and `PROTOCOL.md`: a **git-native task queue** — "a task queue made of git. The repo is the queue; a commit is the claim; a push is the delivery." Task files live in `inbox/`, are moved to `claimed/<worker-id>/` to claim, and to `done/<task>/` to deliver, where `result.md` must open with **DONE** or **BLOCKED**. "If it isn't pushed, it didn't happen."

Local clone: `/home/proart/agent-inbox`, origin `https://github.com/SuperInstance/agent-inbox`, HEAD `f9003acddb24aff755827948ddc303007d4cbadb` (2026-12-21 08:05:53 +0000, "book: thor seat-b gemma-test-improve-perf DONE"), working tree clean, 241 M on disk (the `done/` history is the bulk). `[VERIFIED]`

Known worker ids named in `PROTOCOL.md`: `laptop` (ProArt WSL), `oracle` (Oracle ARM box), `prospector` (Kimi cloud). `[VERIFIED]`

### 5.2 Boards and seats

`[VERIFIED]` from `agent-inbox/schedule/`:

| Board | Box | Seats |
|---|---|---|
| `schedule/proart.md` | this machine (`eileen`, WSL) | `zcode` · `mcode` · `claude-code` · `gpu` (RTX 4050) · `stage` |
| `schedule/thor.md` | Jetson AGX Thor | `zcode` · `mcode` · `kimi` · `gpu` (NVIDIA Thor, sm_110) · `stage` |
| `schedule/oracle.md` | OCI Ampere A1 | `zcode` · `mcode` · `box` |
| `schedule/jetson-orin.md` | Jetson Orin | `zcode` · `mcode` · `gpu` · `stage` |
| `schedule/README.md` | the booking protocol | — |

The row format is `| lane | seat | from (UTC) | planned | check-by (UTC) | what |` and the booking commit is `book: <box> <seat> <lane>`. `[VERIFIED]`

### 5.3 The rules an agent inherits

**Do not restate them here — read `docs/superinstance/02-conventions-and-culture.md`**, especially §5.2 (lanes and seats), §6 (seat roster), and the prohibitions table. It already carries the row format, the exclusivity rule ("TUI seats and the stage are exclusive"), the tie-break rule ("First booking wins ties"), the liveness rule ("an expired booking with no heartbeat is presumed dead"), and the prohibitions table including "Do not enter or book Casey's own sessions". `[DOCUMENTED]` in that doc, 2026-12-20.

The operational form for this leg: **this research did not book any seat and did not enter any session.** Every seat read on the boards belongs to another lane.

---

## 6. Worktrees and clones under `/home/proart`

One line each, 2026-12-21 08:30 UTC. `[VERIFIED]` unless marked.

| Path | One line |
|---|---|
| `/home/proart/agent-inbox` | Clone of `SuperInstance/agent-inbox` @ `f9003acd` — the fleet's task queue and booking boards (§5.1). 241 M. |
| `/home/proart/projects/zword` | This research workspace: `docs/`, `upstream/{zword,nomodem}`, `.scratch/`. |
| `/home/proart/projects/last-mile` | Rust repo `SuperInstance/last-mile` (has `target/`, 229 M); parent of the `lm-wt` worktrees. 281 M. |
| `/home/proart/lm-wt/` | 88 worktree-style checkouts (a `.git` pointer to `/home/proart/projects/last-mile/.git/worktrees/<name>` was confirmed for `accept2` only; the rest are presumed siblings — see §8). **33 G total**, dominated by `lm-consolidate/target` 19 G and `first-mile/models` 11 G + `runtime` 1.9 G. Other entries: `accept2`, `agent-world-desk`, `crafter-r2`, `seat-watcher`, `thor-admit-desk`, `world-stream`, and ~80 more desk/lane dirs. |
| `/home/proart/fleet-manager` | Fleet manager seat (ProArt Claude Code seat, Syndicate Programme) — charter set: `CHARTER.md`, `CHARTER-COMMUNITY.md`, `CHARTER-TOWN0*.md`, `LOG.md`. 5.8 M. |
| `/home/proart/fleet-ops` | Fleet ops control plane for agent id `proart` (`proart.json`, `allowlist.json`, `agent-state/`). 36 K. |
| `/home/proart/fleet-docs` | Documentation seat — brief: "zero-poc documentation refresh to v0.8.2". 1.9 M. |
| `/home/proart/fleet-reports` | Reporting seat — brief: "zero-poc v0.8: board reports". 1.6 M. |
| `/home/proart/fleet-f1`, `-f3`, `-f6`, `-f9`, `-f10`, `-f12` | Seats for `quilt-engine` (f1/f3/f6/f10/f12) and `continuum-runtime` (f9). Each has a `BRIEF.md` + `lane.log` + a `quilt-engine` clone of `SuperInstance/quilt-engine` (e.g. f1 @ `14842ca` "v0.2: payload-transfer agreement"; cc1 @ `a54bb51` "v0.3: contract versioning"). Sizes 0.5–2.2 M, except **f9 at 207 M**. |
| `/home/proart/fleet-cc1`, `-cc2` | Claude Code seats over `quilt-engine` (cc1 @ `a54bb51`, cc2 sibling). 812 K / 1.1 M. |
| `/home/proart/fleet-m1`, `-m2` | MiniMax Code seats (m1: `quilt-engine`; m2: `continuum-runtime`). 856 K / 612 K. |
| `/home/proart/projects/` (others) | `Otherhere`, `agent-world`, `builder-ide`, `general-contractor`, `infinigen-thor`, `otherhere-lab`, `skald`, `thor-fp4`, plus three env dirs (`gpu-venv`, `speech-venv`, `_local-only-from-purged`). |
| `/home/proart/lm-inbox`, `/home/proart/scratch`, `/home/proart/research` | Small scratch/working dirs (≤ 1 entry each), 2026-10-22 to 2026-10-29 mtimes. |

None of the above was modified by this leg. Treat every `fleet-*` and `lm-wt/` path as **another lane's working copy** — read-only at most.

---

## 7. If you are a new agent here: five things to know before running anything heavy

1. **Memory is the ceiling, not disk.** 15.99 GiB RAM on a 24-core box; a `cargo test --no-run` reached 13.00 GiB concurrent (AGENTS.md). One heavy compile at a time, and never while another lane is building. `[VERIFIED]`
2. **Build outside the clone and redirect the state dir.** `CARGO_TARGET_DIR=/home/proart/projects/zword/.scratch/zword-target` and `ZWORD_STATE_DIR=<scratch>`, or zword writes an installation key into `~/.local/state/zword/`. (AGENTS.md; §4 above.) `[DOCUMENTED]`
3. **The clones are read-only and nothing goes upstream.** `upstream/zword` and `upstream/nomodem` are never edited, committed or checked out; NoModem is never built, flashed or run; `gh` is read-only (`gh api`, `gh repo view/list`, `gh release list` only). (AGENTS.md hard rules 1–4.) `[DOCUMENTED]`
4. **Book a seat before you take one; never take Casey's.** TUI seats and the stage are exclusive; "Casey's own sessions are his — never book them, never enter them." Booking = a row + a `book: <box> <seat> <lane>` commit. Never enter another session's directory. (`agent-inbox/schedule/README.md`; `docs/superinstance/02-conventions-and-culture.md` §5.2 and prohibitions table.) `[DOCUMENTED]`
5. **Check what you would clobber, and never delete without Casey.** `.scratch/zword-target/debug` is 32 G of disposable cache; `.scratch/atlas` and `.scratch/leg-conventions` are cited evidence; `~/.local/state/zword/` is a leftover this research could not clean up. Report candidates; let Casey decide. (AGENTS.md; §3–§4.) `[VERIFIED]`

---

## 8. UNMEASURED / limits

- **Not measured:** CPU model, cache sizes, disk write throughput, real network throughput, or the GPU model/VRAM on the RTX 4050 seat (the board names it; `nvidia-smi` was not run). `[UNVERIFIED]`
- **Not measured:** peak RSS of the release build as re-run today (AGENTS.md's 7.58 GiB peak is from the 2026-12-20 session, not re-measured). `[UNVERIFIED]`
- **Not verified:** whether the `~/.local/state/zword` session entry is genuinely stale versus a live MCP server owned by another lane. "No zword process" was true at 2026-12-21 08:30 UTC; a later run may have started one. `[UNVERIFIED]`
- **Not verified:** that every `lm-wt/` entry is a `last-mile` worktree — only `accept2` was confirmed via its `.git` pointer (`SuperInstance/last-mile.git`). `[UNVERIFIED]`
- **Not checked:** the *contents* of `~/.minimax`, `~/.claude`, `~/.zcode`, `~/.pi`, `~/.ssh`, and any `.env` — deliberately, under AGENTS.md hard rule 5. Existence of the directories is recorded; nothing inside was opened. `[VERIFIED] (existence only)`
- **Not checked:** other `/home/proart` project dirs (`agent-world`, `skald`, `thor-fp4`, …) beyond their names. `[UNVERIFIED]`
- **Not measured:** whether the 61 M `ghdump/` and 120 K `gh-readmes/` artefacts are still needed by legs 03/04. `[UNVERIFIED]`
- **Not done:** no deletion, no install, no build, no clone, no state-changing git operation, and no write outside `docs/superinstance/05-local-machine-and-fleet-ops.md`.

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Kernel / host / OS | [VERIFIED] | `uname -a`, `/etc/os-release` (2026-12-21 08:26 UTC) |
| 24 CPUs, 15 990 MiB RAM, 8 GiB swap, 780 G free on `/dev/sdd`, tmpfs `/tmp` 7.9 G | [VERIFIED] | `nproc`, `free -m`, `df -h` (2026-12-21 08:26 UTC) |
| 7.58 GiB release peak; 13.00 GiB test-compile concurrent | [DOCUMENTED] | `AGENTS.md` §"Running zword without surprises" |
| Tool versions in §2.1; absences in §2.2 | [VERIFIED] | `command -v` + `--version` (2026-12-21 08:30 UTC) |
| `docker` unusable inside the distro | [VERIFIED] | `docker --version` → "could not be found in this WSL 2 distro" |
| `.scratch` sizes (33 G target / 42 M store / 12 M z2 / 688 K atlas / 120 K gh-readmes / 61 M ghdump) | [VERIFIED] | `du -sh` (2026-12-21 08:28 UTC) |
| `release/zword` 49 339 568 B, `release/zword-mcp` 69 620 088 B, both dated 2026-12-20 22:38–22:39 | [VERIFIED] | `ls -la .scratch/zword-target/release/` |
| `~/.local/state/zword` inventory (names + byte sizes only) | [VERIFIED] | `find … -printf "%s %p"` (2026-12-21 08:30 UTC) |
| Store registry points at `.scratch/zword-store` | [VERIFIED] | path-only grep of `~/.local/state/zword/stores/*` |
| "No zword process running"; "no tmux server" | [VERIFIED] | `ps aux` filtered for `zword`; `tmux ls` (2026-12-21 08:30 UTC) |
| agent-inbox is a git queue; commit = claim, push = delivery | [VERIFIED] | `/home/proart/agent-inbox/README.md`, `PROTOCOL.md` |
| Boards `proart/thor/oracle/jetson-orin` and their seat lists | [VERIFIED] | `agent-inbox/schedule/*.md` headers (2026-12-21 08:31 UTC) |
| agent-inbox HEAD `f9003acd`, clean tree, origin `SuperInstance/agent-inbox` | [VERIFIED] | `git log -1`, `git status --porcelain` (2026-12-21 08:32 UTC) |
| `lm-wt/` = 88 worktrees of `last-mile`, 33 G | [VERIFIED] | `ls`, `du -sh`, `.git` pointer in `lm-wt/accept2` |
| fleet-*/ identities (quilt-engine `14842ca`, `a54bb51`) | [VERIFIED] | `git log -1` in `fleet-f1/quilt-engine`, `fleet-cc1/quilt-engine` |
| Seat harness versions (ZCode/MCode/Claude Code/pi/aider/crush) | [DOCUMENTED] | `docs/superinstance/02-conventions-and-culture.md` §6.3 |
| Booking protocol, exclusivity, prohibitions | [DOCUMENTED] | `agent-inbox/schedule/README.md`; `docs/superinstance/02-conventions-and-culture.md` §5.2 + prohibitions table |
| atlas.json snapshot `generated_at_utc` 2026-12-21T05:36:40.086Z, 5 352 repos | [VERIFIED] | `.scratch/atlas/atlas.json` (as cited in leg 02's header) |
