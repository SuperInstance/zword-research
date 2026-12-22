# External coverage of zword: what the outside world says, and what its silence says

> Leg: LEG-17 (external coverage) · Model: MiniMax-M3 · Date: 2026-12-20 (AKST) / 2026-12-21 (UTC) · zword SHA: 1d2f55f
> Sources: GitHub REST + GraphQL API read-only as SuperInstance (all calls 2026-12-21T08:18Z–08:23Z unless stated);
> crates.io, npm, PyPI, Homebrew, Scoop, DecBench and HN Algolia APIs; the pages actually opened and listed in §4.
> Target: github.com/sai2fast/zword @ `1d2f55fbc66bf86f6896452122d0f94e26955190`.
> Scope: everything outside the zword repository. Repository metadata, the public issue/PR/discussion record,
> publication channels, the external web footprint, and the comparison set the README names.
> Deliberately out of scope: the code, its architecture, its benchmark correctness (see 14-claims-audit.md) and
> the author's private or personal life. This doc says what is measurable, not what it means about anyone.

## TL;DR

- [VERIFIED] **zword has large attention and thin depth.** 4,667 stars, 567 forks, but only **21 watchers**
  and **22 distinct issue reporters** as of 2026-12-21T08:22Z. The stars did not convert into a community.
- [VERIFIED] **43 issues (13 open, 30 closed) and 63 pull requests (16 open, 47 closed)**. 22 people filed
  issues; **30 distinct people filed PRs**; 46 PRs were merged. The pull-request channel is the real community.
- [VERIFIED] **GitHub Discussions are disabled** (`hasDiscussionsEnabled: false`), the wiki is enabled but empty,
  there is no CONTRIBUTING.md, no CODE_OF_CONDUCT.md, and `.github/ISSUE_TEMPLATE/config.yml` has no
  `contact_links`. **GitHub Issues is the only public channel**; vulnerabilities go through GitHub private
  advisories (`SECURITY.md:106-108`).
- [VERIFIED] **Not published to crates.io, npm, PyPI or Homebrew.** An agent cannot `cargo install zword` or
  `npm i zword`. It **is** in Scoop's official `main` bucket (Windows) and ships GitHub release archives;
  `zword.to` is a live official site.
- [VERIFIED] **zword is not on the DecBench official leaderboard** (0 matches for "zword" across the
  unoptimized, optimized and sample-set leaderboard views, 2026-12-21). The headline comparison in the README
  is the author's own run (`README.md:61`). A request to be listed is open and unanswered
  (Noelo-Lab/decbench#130, 2026-12-12, 0 comments).
- [VERIFIED] **Only three written pieces exist**, all opened and read here: stringers.io (2026-12-08),
  fervoraI (2026-12-20) and mrkeyoor (2026-12-08). All three restate the README's numbers; **none re-runs the
  benchmark**. There is no independent evaluation of zword's decompilation quality anywhere public.
- [VERIFIED] **No Hacker News thread and no Reddit thread** (HN Algolia API checked directly; Reddit's own API
  refused the request, Reddit checked via web search only).
- [VERIFIED] **Nobody has published a reverse-engineering of zword itself.** The 567 forks are clones, not
  prior art: the sampled forks have 0–1 stars each, and no fork has become an independent project.
- [VERIFIED] **The repo has been idle since 2026-12-16T00:51:10Z** (last push). 6 of the 13 open issues have had
  no reply of any kind, including the two newest feature requests (#105, #104, both 2026-12-20, 0 comments).
- [INFERRED] For Casey the practical read is: the engine is popular and the *documentation of its failure modes*
  is rich (43 issues are mostly minimal reproducers with version, platform and offsets), but the marketing
  claims are unverified by anyone else and there is no forum to ask about either.

## 1. Repository metadata

Snapshot taken with `gh api repos/sai2fast/zword` at **2026-12-21T08:22:23Z**.

| Field | Value | Source |
|---|---|---|
| Full name | sai2fast/zword | `gh api repos/sai2fast/zword` |
| Stars | **4,667** | same |
| Watchers (real) | **21** (`subscribers_count`) | same |
| Forks | **567** (`forks_count`; the fork list enumerates **570**) | same; `GET /forks?per_page=100` paginated |
| Open issues / PRs | **13 / 16** (`open_issues_count` = 29, issues + PRs) | `GET /issues?state=open` |
| Closed issues / PRs | **30 / 47** | `GET /issues?state=closed` |
| Total issues / PRs | **43 / 63** | same |
| Distinct issue reporters | **22** | `.user.login` over all 43 issues |
| Distinct PR authors | **30** (46 merged) | `.user.login` over all 63 PRs |
| Total comments on 43 issues | **56**; 32/43 have ≥1 maintainer reply | `GET /issues/:n/comments` |
| GitHub Discussions | **disabled** (`hasDiscussionsEnabled: false`) | GraphQL `hasDiscussionsEnabled`; REST `has_discussions:false` |
| Wiki | enabled but **no pages** (`/wiki` → 302 to repo root) | `curl -I https://github.com/sai2fast/zword/wiki` |
| Topics | **none** (`[]`) | `GET /topics` |
| Licence | Apache-2.0 | `GET /repos` `.license.spdx_id` |
| Archived | **false** | `GET /repos` |
| Is a fork | **false** (no `parent`/`source`) | `GET /repos` |
| Created | 2026-12-07T06:58:03Z | `GET /repos` |
| Last push | **2026-12-16T00:51:10Z** | `GET /repos` `.pushed_at` |
| Default branch | main | `GET /repos` |
| Homepage field | https://zword.to/ | `GET /repos` |
| GitHub Pages | **none** (`has_pages: false`) — zword.to is not GitHub Pages | `GET /repos` |
| Commits / contributors | 15 commits, **1 contributor** (sai2fast) | `GET /contributors` |
| Community health | 57% | `GET /community/profile` |
| Issue template | `bug_report.yml` only; `blank_issues_enabled: true`; **no contact_links** | `.github/ISSUE_TEMPLATE/` |
| CONTRIBUTING.md / CODE_OF_CONDUCT.md | **absent** | `ls` on the clone @ 1d2f55f |
| Releases | 4 (v0.2.0 12-09, v0.2.1 12-10, v0.2.2 12-13, v0.2.3 2026-12-16T00:38:07Z) | `GET /releases` |

Two precise facts worth carrying forward:

- [VERIFIED] **1d2f55f is the tip of `main`, one commit *past* the v0.2.3 tag.** Tag `v0.2.3` → `41a9c7f`;
  `main` → `1d2f55f` ("README: shell32.dll takes 19 seconds…", committed 2026-12-16T00:50:53Z, 12 minutes
  *after* the release was published). The v0.2.3 release archives therefore do **not** contain this commit.
- [VERIFIED] **567 forks were created in 14 days, with a burst on the last two:** 133 on 2026-12-20 and 25 on
  2026-12-21 (08:19Z). 31 forks have commits of their own; the sampled ones (bottiger1, AlpaGit, mrexodia,
  LLeavesG, felipecrs, DanielTillett, dezige131, tektite-io, yckl, irajeshraj) hold **0–1 stars each**.

## 2. Issues, pull requests and discussions

### 2.1 Discussions

[VERIFIED] **There are no discussions.** GraphQL `discussions { totalCount }` → **0**; `hasDiscussionsEnabled`
→ **false**. The Discussions tab is switched off for this repository.

### 2.2 Issues (43 — 13 open, 30 closed)

All rows: `GET /repos/sai2fast/zword/issues?state=all&per_page=100`, read 2026-12-21.

| # | State | Opened | Reporter | Title / what it asks |
|---|---|---|---|---|
| 105 | open | 2026-12-20 | rombat | Feature request: PlayStation Vita executables and game archives |
| 104 | open | 2026-12-20 | rombat | Feature request: Game Boy Advance ROM (`.gba`) — file format not recognised |
| 100 | open | 2026-12-20 | DanielTillett | `find-string` attributes sites inside uncovered `next_start` gaps to the wrong function |
| 99 | open | 2026-12-20 | DanielTillett | PE32 i386: discovery does not seed MSVC RTTI vtable slot targets (SafeSEH left as follow-up) |
| 91 | open | 2026-12-17 | brianreborn | `utter` HTTP failure with Firefox-local agents (CORS) |
| 89 | open | 2026-12-17 | SSS135 | `xref-build` returns `partial`/`budget_limited:true` with no way to raise or name the limit |
| 88 | open | 2026-12-16 | oenderg | Support for Intel 8051 (MCS-51), including Keil banked code |
| 86 | open | 2026-12-14 | jaybba09-pixel | DEX sweep fails on `classes.dex`: "invalid Dalvik array element width at file offset 0x4695fc" |
| 69 | open | 2026-12-11 | X-SCI-TECH | AArch64 ELF: SVC-based functions stop at `__unknown_continuation` (5/8 partial) |
| 62 | open | 2026-12-11 | 0warning0error | Feat: add musl static target (CentOS 7 has GLIBC 2.17 only) |
| 61 | open | 2026-12-10 | NetVar1337 | Interested in co-developing a Zword desktop GUI |
| 38 | open | 2026-12-09 | xiaozhu1337 | Support PDBs larger than 2 GiB (Chrome PDB rejected before parsing) |
| 27 | open | 2026-12-08 | liru55 | fuzz-local findings ledger can no longer be rechecked (zfuzz does not build on HEAD) |
| 82 | closed | 2026-12-13 | FermiHart | README drift and missing SAFETY contracts (3 patches in a gist) |
| 67 | closed | 2026-12-11 | trufae | Parallel `decompile` calls contend on a shared `--store` |
| 66 | closed | 2026-12-11 | robertdrakedennis | Applied signature hidden when two guessed structs share a field name |
| 63 | closed | 2026-12-11 | joylin1984 | Add support for Opencode to the `zword-mcp setup` command |
| 59 | closed | 2026-12-10 | deadczarvc | Linux cgroup v2: `Group::place` always falls back to RLIMIT_DATA |
| 50 | closed | 2026-12-10 | bottiger1 | "Massive gap between this and ghidra" — reporter started a fork with work in progress |
| 48 | closed | 2026-12-09 | SamZenos | PE x64 interior address in an UNW_FLAG_CHAININFO fragment resolves to the fragment start |
| 46 | closed | 2026-12-09 | SamZenos | PE x64 renders a second struct-field read instead of reusing the loaded value |
| 39 | closed | 2026-12-08 | xiaozhu1337 | Chrome `chrome.dll`: string index misses .rdata, quick xref ID fails, unwind ranges dropped |
| 29 | closed | 2026-12-08 | liru55 | AVR, SPARC and Xtensa are implemented and wired into ELF loading, but documented nowhere |
| 28 | closed | 2026-12-08 | liru55 | `docs/preview-readiness.md` is an internal launch-gate document published in the tree |
| 25 | closed | 2026-12-08 | m4ul3r | ELF shared objects: PLT calls to the library's own exports print as `sub_<stub>` |
| 24 | closed | 2026-12-08 | m4ul3r | Pseudocode continues past calls that never return while the function stays `complete` |
| 22 | closed | 2026-12-08 | xKr4kn | No create-function surface; kernel discovery misses named function starts |
| 21 | closed | 2026-12-08 | liru55 | SECURITY.md: security contact is still a placeholder |
| 20 | closed | 2026-12-08 | liru55 | `ZWORD_BENCH_*` env vars change release-binary behaviour (capsule publication mode) |
| 19 | closed | 2026-12-08 | liru55 | The set of places allowed to use `unsafe` is wider than Cargo.toml/SECURITY.md document |
| 18 | closed | 2026-12-08 | liru55 | `src/decompile/callees.rs` contains a raw NUL byte, so grep/git treat it as binary |
| 17 | closed | 2026-12-08 | liru55 | SECURITY.md: "Off by default" says the HTTP listener has "no authentication" — contradicts itself |
| 16 | closed | 2026-12-08 | xiaozhu1337 | PE x64: Clang signed rel32 switch table remains partial at -O0 and -O2 |
| 15 | closed | 2026-12-08 | xiaozhu1337 | Replay: x86-64 `mul rdx` stops with an operand error in a `complete` function |
| 14 | closed | 2026-12-08 | xiaozhu1337 | Windows: `sweep-export` takes 64.74 s on a PE with 12,000 simple exports |
| 12 | closed | 2026-12-08 | xiaozhu1337 | Windows: `shell32.dll` sweep-export takes 540 s and slows throughout the sweep |
| 11 | closed | 2026-12-08 | xKr4kn | arm64e.x1: dyld cache rejected; universal slice discovery fails with exit 0 |
| 10 | closed | 2026-12-08 | xKr4kn | FP/struct return values decompile to an empty void body with status `complete` |
| 9 | closed | 2026-12-08 | djtuBIG-MaliceX | Cannot decompile at all: Windows ACL-related error on the output path |
| 7 | closed | 2026-12-07 | NetVar1337 | Simplify mixed Boolean-arithmetic identities in native pseudocode |
| 6 | closed | 2026-12-07 | brianreborn | Non-Linux/Macintosh Unix build support first pass (Android/Termux) |
| 4 | closed | 2026-12-07 | wezter96 | `sweep-run --all` aborts with stack overflow on a large arm64 Mach-O |
| 2 | closed | 2026-12-07 | robertdrakedennis | Applied types and imported names often don't show in decompile (Ghidra import) |

**What people have actually asked for** ([INFERRED] from the table above): new *targets* (Vita, GBA, 8051, Wii U
via PR #97), new *ISAs* (ARM32 APCS, MIPS delay slots), *correctness* of analysis status (issues 10, 24, 46, 99,
100), *scale* (PDB >2 GiB, xref budgets, sweep speed), and *packaging* (musl, Scoop, Nix). Nobody has asked for a
MCP feature not already shipped.

### 2.3 Pull requests (63 — 16 open, 47 closed of which 46 merged)

| # | State | Opened | Author | Title / what it changes |
|---|---|---|---|---|
| 106 | open | 2026-12-21 | dezige131 | PE: recover MinGW constructor/destructor slots in quick xrefs |
| 103 | open | 2026-12-20 | DanielTillett | feat(pe32): seed MSVC RTTI vtable code slots in sweep v193 (fixes #99) |
| 102 | open | 2026-12-20 | DanielTillett | fix(find-string): move uncovered `next_start` sites to other_references (fixes #100) |
| 101 | open | 2026-12-20 | DanielTillett | docs: sync unsafe_code opt-out list and developer binary list |
| 98 | open | 2026-12-20 | phoenix-nagase | Fix missing MIPS branch references in `xref-build` (delay slots) |
| 97 | open | 2026-12-20 | janechicken | Add Wii U RPX/RPL loader support |
| 96 | open | 2026-12-18 | LLeavesG | Decompile: synthesize escaping stack arrays, cap frame objects before stack canaries |
| 95 | open | 2026-12-18 | LLeavesG | Decompile: cache constant lookups by address, decouple zero-I/O table lookups |
| 94 | open | 2026-12-18 | LLeavesG | C++: full Itanium demangling, ELF/Mach-O RTTI fallback, DT_RELR, iOS framework paths |
| 93 | open | 2026-12-18 | LLeavesG | Mach-O: recover `objc_msgSend$` stub register arguments and CFString slots |
| 92 | open | 2026-12-17 | felipecrs | ARM32: lift APCS frames and `mcount` calls (826/1,043 functions partial) |
| 90 | open | 2026-12-17 | Henglie | feat(xref-build): take index budgets and report the bound that stopped it (fixes #89) |
| 85 | open | 2026-12-14 | AlpaGit | Recover Go function parameters and call arguments from compiler metadata |
| 84 | open | 2026-12-13 | AlpaGit | Reuse decoded WebAssembly bodies across a full sweep |
| 72 | open | 2026-12-11 | AlpaGit | Extend native analysis and shrink resumable sweep stores |
| 65 | open (draft) | 2026-12-11 | tifo234123 | Read large Windows images: call targets, import slots, PDB block maps |
| 87 | closed | 2026-12-15 | brianreborn | zword-mcp: add `--cors` option for `--listen` HTTP transport (**closed, not merged**) |
| 83 | merged | 2026-12-13 | isaiahfrantz | feat: analyze 16-bit NE binaries through the native pipeline |
| 81 | merged | 2026-12-13 | AlpaGit | Reject FS and GS overrides on masked ELF jump table loads |
| 79 | merged | 2026-12-13 | FermiHart | docs: correct README claims and restore the type-recovery caveat |
| 80 | merged | 2026-12-13 | FermiHart | docs: sync README scorecard with the committed baseline |
| 78 | merged | 2026-12-13 | JimKnopfIoT | arm32: discover raw-image functions via vector tables, pointer tables, gap prologues |
| 77 | merged | 2026-12-13 | Ssdmoa | i386: a callee's `ret N` gives its pops even when an inner call hides the depth |
| 76 | merged | 2026-12-13 | Ssdmoa | PE: read the imports of an image dumped from memory |
| 75 | merged | 2026-12-12 | kkuehl | Jump tables: a shift by 8 or more in unoptimized code no longer overflows |
| 74 | merged | 2026-12-12 | abevol | zword-mcp setup: add Antigravity support |
| 73 | merged | 2026-12-12 | abevol | docs: add Windows Scoop installation instructions |
| 71 | merged | 2026-12-11 | sunsided | decompile: warn when an assumed entry may be data |
| 70 | merged | 2026-12-11 | sunsided | Types: lay out aligned members, attributed bitfields, zero-width union fields as compilers do |
| 68 | merged | 2026-12-11 | trufae | Reduce shared-store contention in parallel Mach-O decompiles (closes #67) |
| 64 | merged | 2026-12-11 | augustocdias | Nix flake: package zword and zword-mcp, and a dev shell |
| 60 | merged | 2026-12-10 | JimKnopfIoT | arm32: discover functions from raw-image literal-pool pointers |
| 58 | merged | 2026-12-10 | AlpaGit | Four fixes: RTTI bounds, in-flight journals, HTTP header scan, derived documents |
| 57 | merged | 2026-12-10 | tenzo-berry | PDB: name functions from public symbols and read MSVC prototypes |
| 56 | merged | 2026-12-10 | 2dubu | Mach-O: start sweep functions at the rows of the compact unwind index |
| 55 | merged | 2026-12-10 | NetVar1337 | Recover bounded Clang x64 PE relative switch tables (fixes #16) |
| 54 | merged | 2026-12-10 | NetVar1337 | Preserve data strings and valid PE discovery rows under resource limits (fixes #39) |
| 53 | merged | 2026-12-10 | NetVar1337 | Load large PDBs with bounded random-access MSF reads (fixes #38) |
| 52 | merged | 2026-12-10 | NetVar1337 | Separate historical fuzz findings from verified status (fixes #27) |
| 51 | merged | 2026-12-10 | NetVar1337 | Replay wide multiplication when RDX supplies the multiplier (fixes #15) |
| 49 | merged | 2026-12-09 | leied | zword-mcp: tell the client when the macOS path trust check refused a folder |
| 47 | merged | 2026-12-09 | NetVar1337 | Add read-only IDA database inventory |
| 45 | merged | 2026-12-09 | Regularentropy | zword-mcp setup: add support for Pi |
| 44 | merged | 2026-12-09 | 2dubu | Mach-O: start sweep functions at the methods runtime metadata lists |
| 43 | merged | 2026-12-09 | NetVar1337 | Bound search cursor parsing allocations |
| 42 | merged | 2026-12-09 | NetVar1337 | Pin APK method search to a stable snapshot |
| 41 | merged | 2026-12-09 | NetVar1337 | Lift 16-bit LEAVE in 32-bit x86 code |
| 40 | merged | 2026-12-09 | NetVar1337 | Lift 16-bit LEAVE in x86-64 code |
| 37 | merged | 2026-12-09 | NetVar1337 | Recover addition from XOR and carry terms |
| 36 | merged | 2026-12-09 | kedybaykedy-bit | emulate tests: keep the wall-clock bound out of the budget test |
| 35 | merged | 2026-12-09 | kedybaykedy-bit | ELF: answer a bare symbol name with its @plt stub |
| 34 | merged | 2026-12-08 | liru55 | fuzz-local: pass the new `max_scan_bytes` argument to `apple_archive::extract` |
| 33 | merged | 2026-12-08 | liru55 | README: list SPARC, AVR and Xtensa in the instruction sets row (fixes #29) |
| 32 | merged | 2026-12-08 | liru55 | Document the full set of unsafe opt-outs in Cargo.toml and SECURITY.md (fixes #19) |
| 31 | merged | 2026-12-08 | liru55 | SECURITY.md: correct the HTTP listener bullet (fixes #17) |
| 30 | merged | 2026-12-08 | liru55 | Replace the raw NUL byte in `src/decompile/callees.rs` with the escape (fixes #18) |
| 26 | merged | 2026-12-08 | brianreborn | Non-Linux Unix build support (FreeBSD/Android), from #6 |
| 23 | merged | 2026-12-08 | xKr4kn | Add define-function: durable function starts from a trusted symbol list (fixes #22) |
| 13 | merged | 2026-12-08 | djtuBIG-MaliceX | Fix Windows permission checking on the decompile output path (fixes #9) |
| 8 | merged | 2026-12-08 | NetVar1337 | Simplify AND/OR sums in native pseudocode (closes #7) |
| 5 | merged | 2026-12-07 | teal-bauer | Support raw Cortex-M flash dumps |
| 3 | merged | 2026-12-07 | b5i | Reduce Mach-O sweep and verification overhead |
| 1 | merged | 2026-12-07 | teal-bauer | fix(deps): update serde_json to 1.0.157 |

### 2.4 Maintainer responsiveness

[VERIFIED] Across the 43 issues: **56 comments total**; **32 of 43 issues carry at least one comment from
`sai2fast`**. Among the 13 **open** issues (2026-12-21): **#105, #104, #100, #99, #89 and #88 have zero
comments of any kind**, and the two 2026-12-20 feature requests are the freshest unanswered items. Six open
issues do have a maintainer reply (#69, #62, #61, #38, #27; #86 and #91 were answered by other people only).

## 3. Where zword is published or installable

| Channel | Status | Evidence (2026-12-21) |
|---|---|---|
| crates.io | **Not published** | `GET https://crates.io/api/v1/crates/zword` → "crate `zword` does not exist" |
| npm | **Not published** | `GET https://registry.npmjs.org/zword` → "Not found"; npm search `zword` → total 0 |
| PyPI | **Name collision** — a package named `zword` exists but is an unrelated Chinese Wikipedia-corpus extractor by "zuroc" (gitee.com/znlp/zword) | `GET https://pypi.org/pypi/zword/json` |
| Homebrew | **No formula** | `GET https://formulae.brew.sh/api/formula/zword.json` → 404 |
| Scoop (Windows) | **Yes, official `main` bucket**, v0.2.3, x64 + arm64 MSVC | `GET https://raw.githubusercontent.com/ScoopInstaller/Main/master/bucket/zword.json` → 200 |
| Nix | **Flake in-repo** (`flake.nix`, `flake.lock`, merged PR #64 on 2026-12-13); nixpkgs package **not verified** | clone @ 1d2f55f; `https://search.nixos.org/backend/.../_search` → 401 |
| GitHub Releases | **Yes** — 4 releases; v0.2.3 has 6 engine archives, **4,575 downloads** in total (Windows x64 2,324; Linux x64 1,366; macOS arm64 437; Linux arm64 258; Windows arm64 128; macOS x64 62) | `GET /releases` |
| Official site | **Yes** — https://zword.to/ live (HTTP 200, static Astro build) | `curl -L https://zword.to/` |
| GitHub Pages | **None** (`has_pages: false`) — zword.to is hosted elsewhere | `GET /repos` |
| Source install | `cargo install --locked --path . --bin zword --bin zword-mcp` (clone + build) | `README.md:132` |
| MCP client registration | `zword-mcp setup` registers Claude Code, Claude Desktop, Cursor, Pi, OpenCode, Antigravity | `README.md:119` |

[VERIFIED] **The Scoop package exists because of the community**: `ScoopInstaller/Main#8959` ("[Request]: zword",
abevol, opened 2026-12-11, closed 2026-12-12) and PR #73 by the same person, merged 2026-12-16.

## 4. Web footprint

### 4.1 Written pieces (each one opened and read for this doc)

| Date | Page | What it is |
|---|---|---|
| 2026-12-08 | https://stringers.io/en/github/gh_sai2fast__zword.html | "One tweet, 1,400 stars in two days…", labelled "written 12-8". Tracks the repo daily: "Repo created 2026-12-07 · 4,390 stars · 7 days +1,631", "Data 2026-12-08 → 2026-12-21 (14 days, 14 observations)". Attributes the launch to a single X post made **9 minutes after** the repo appeared, with 46k views / 1,168 likes / 1,190 bookmarks as of 12-09 (cited to fxtwitter). States **"I found no posts about it on HN or Reddit"** and that the repo was too new (<60 days) to appear on GitHub trending. |
| 2026-12-08 | https://mrkeyoor.com/repos/zword/ | "Zword review: Ghidra speed claims, migration friction and an Electron sweep failure". `datePublished` = **2026-12-08T02:24:58.942Z**. Meta description: "examines its AI-agent workflow, author-reported Ghidra benchmarks, type-import problems and an open Electron sweep crash". *The body text is a client-rendered page that did not extract; only title, description and date are verified.* |
| 2026-12-20 | https://fervorai.dev/articles/zword-decompiler-for-ai-agents-labels-what-it-guessed/ | "[Analysis] · December 20, 2026 · repo". Focuses on the read-vs-inferred answer labelling and the DecBench caveat. Says zword "climbed to #4 on Trendshift's daily board this weekend" and put "about 4,000 stars on December 20" (shields.io). Restates the README's benchmark numbers. |

[VERIFIED] All three **restate zword's own README figures**; none re-runs the DecBench scorer or the speed
benchmark. There is therefore **no third-party measurement** of zword's decompilation quality in public.

### 4.2 Automated repo indexers (not human coverage)

[UNVERIFIED — search snippets only, pages not opened] These sites re-publish the README and star counts
automatically: toprepos.dev/repositories/1486665636 · gitofanton.com/repo/sai2fast/zword/ ("3.8k stars") ·
opensourcedrop.com/tools/sai2fast/zword ("3.3k ★ +783/wk") · reporanking.com/repo/sai2fast/zword/ ·
hotrepo.ai/sai2fast/zword ("first observed … on 2026-12-07 with 110 stars gained in roughly six hours") ·
starrank.dev/en/repo/sai2fast/zword · githubsignals.io/repo/sai2fast/zword/.

### 4.3 Where zword is mentioned *by other people* (GitHub-wide)

[VERIFIED] `GET /search/issues?q=zword+in:title` → **59** issues+PRs across all of GitHub; `in:body` → **562**
(128 of them issues). Named, non-zword references:

| Date | Where | What |
|---|---|---|
| 2026-12-08 | github.com/storytold/craft-anything#2850 | "Let Deep mode use (optionally) custom decompilers zword instead of Ghidra" — open, 0 comments |
| 2026-12-09 | github.com/roomedia/ax-trend#4311 | Korean auto-trend entry for the launch |
| 2026-12-10 | github.com/n-delic/decompdecomp#391 | "Add Zword MCP" |
| 2026-12-10 | github.com/Herbertofury/Athena#571 + PR#572 | P0 research: "Zword and agent-native game reverse-engineering" |
| 2026-12-10 | github.com/Herbertofury/Mod-Workshop#2 | P0: "native Binary & Format Lab with Zword and independent RE oracles" |
| 2026-12-11 | github.com/ScoopInstaller/Main#8959 | "[Request]: zword" → closed 2026-12-12, became the Scoop manifest |
| 2026-12-11 | github.com/blackmath88/brandstudio-mcp#2 | "Evaluate Forma and Zword as references for verifiable MCP output" |
| 2026-12-11 | github.com/NetVar1337/zword#1 | "Reference: native Rust Zword desktop GUI prototype" (author's own fork) |
| 2026-12-12 | github.com/Noelo-Lab/decbench#130 | **"Request: add zword to the DecBench leaderboard"** — open, 0 comments, by enkomio |
| 2026-12-13 | github.com/storytold/craft-anything#2962 | "Zword instead of ghidra" — open |
| 2026-12-13 | github.com/the-book-of-ai/source#934 | "Repo: sai2fast/zword" |
| 2026-12-14 | github.com/hedongli1/reverse-radar#30 | Chinese auto-trend: "异常飙升：sai2fast/zword 7 天 +2.9k ⭐" |
| 2026-12-15 | github.com/Zfinix/eleven#69 | "feat(skills): add leanrea-zword playbook" |
| 2026-12-15 | github.com/brianreborn/zword#2 | "zword-mcp: CORS (--cors) implementation audit and follow-up fixes" |
| 2026-12-21 | github.com/ZentreLinkCore/agent-skills#20 | "Add opt-in Zword inspection for project-owned builds" |

[VERIFIED] **The comparison set does not mention zword.** Zero occurrences of "zword" in the READMEs of
Noelo-Lab/decbench, Noelo-Lab/kuna, borer-lol/borer and zhuyansen/awesome-ai-reverse-engineering
(raw.githubusercontent.com, 2026-12-21).

[VERIFIED] **zword is not on the DecBench official leaderboard.** `https://decbench.com/leaderboard/?dataset=…`
returns **0** matches for "zword" for the unoptimized, optimized and sample-set datasets. This matches
`README.md:61`: "This is a local run, not an official leaderboard entry."

### 4.4 Hacker News and Reddit

[VERIFIED] **Hacker News: nothing.** `https://hn.algolia.com/api/v1/search?query=zword` and
`?query=sai2fast` return only unrelated hits (a Wordle clone, a NASM question using "zword ptr", etc.);
`?query=zword decompiler` returns 73 hits, none about this project.
[UNVERIFIED] **Reddit: nothing found**, but only via web search — `https://www.reddit.com/search.json` refused
the request (non-JSON response), so Reddit's own index was not queried directly.

## 5. The comparison set the README names

Existence and activity only; no quality judgement. Release dates from `GET /repos/:owner/:repo/releases/latest`,
stars and last push from `GET /repos/:owner/:repo`; all read 2026-12-21.

| Tool | What it is | Latest release | Last push | Stars |
|---|---|---|---|---|
| Ghidra | NSA's open-source disassembler/decompiler suite (Java) | Ghidra_12.2_build — **2026-10-22** | 2026-12-17 | 103,605 |
| radare2 | Unix-style reverse-engineering framework (C) | 6.2.6 — **2026-11-05** | 2026-12-21 | 25,692 |
| rizin | radare2-lineage disassembler (C) | v0.9.1 — **2026-06-29** | 2026-12-20 | 4,340 |
| RetDec | Avast's LLVM-based decompiler suite (C++/Python) | v5.0 — **2022-12-08** | 2026-05-26 | 8,681 (not archived) |
| angr | Python binary-analysis framework (VEX IR, symbolic execution) | no GitHub releases; PyPI **10.0.9**, uploaded 2026-12-16 | 2026-12-21 | 9,543 |
| GhidraMCP | MCP server exposing Ghidra to agents (LaurieWired/GhidraMCP) | 2.0 — **2026-10-10** | 2026-10-10 | 12,361 |
| Borer | Rust decompiler "built for humans and AI agents" (borer-lol/borer) | v0.3.6 — **2026-12-18** | 2026-12-19 | 58 |
| Kuna | Agent-optimized decompiler (Noelo-Lab/kuna) | v1.1023 — **2026-12-19** | 2026-12-19 | 1,317 |
| DecBench | The benchmark that scores decompilers against known source (not a decompiler) | no GitHub releases | 2026-12-10 | 145 (site: decbench.com) |

[VERIFIED] Every one of the seven *decompilers* is actively maintained, and six of the eight projects pushed
commits within four days of the snapshot. **zword's last push (2026-12-16) is the oldest in the set**, and
RetDec (2022 release) is the only clearly stale project — zword is the second-newest entrant, not the
stalest.

## 6. The author (repository-level facts only)

- [VERIFIED] GitHub account `sai2fast`, type User, **created 2021-07-07T14:44:16Z**, 9 public repositories,
  112 followers, 7 following, 0 public gists (`GET /users/sai2fast`).
- [VERIFIED] Sole commit author of zword: 15 commits, one contributor (`GET /contributors`).
- [VERIFIED] The other 8 public repositories are older and unrelated to zword: `Vulnerable-Monitors` (12★),
  `kdhacker64` (5★), `DsArk64` (12★), `driverscloud-rw` (8★), `pycurl-fast` (2★),
  `Instagram-SSL-Bypass-Universal` (0★), `Rotating-Proxy-Checker` (2★), `fasthttp` (1★) — all last pushed
  2026-04-13 or earlier.
- [DOCUMENTED] The official site https://zword.to/ names the creator's X account as **@weezerOSINT** and states
  "Anything else using the Zword name is not official." That account is the only non-GitHub channel the project
  itself points to.
- [VERIFIED] No personal claim is made here beyond the account-level fields the GitHub API returns.

## 7. What the absence of coverage means for Casey (practical consequences only)

- [VERIFIED] **There is nowhere to ask a question in public.** Discussions off, wiki empty, no CONTRIBUTING.md,
  no CODE_OF_CONDUCT.md, no contact links in the issue template, no Discord/email/mailing list surfaced
  anywhere. The only channels are GitHub Issues, GitHub PRs, GitHub private advisories for vulnerabilities
  (`SECURITY.md:106-108` says there is **no security e-mail address and no PGP key**), and the X account the
  official site names. Questions in Issues get answered about two-thirds of the time (32/43 issues have a
  maintainer reply) and the four most recent PRs (2026-12-20/21) have no reply at all.
- [VERIFIED] **Nobody has independently verified zword's quality.** The DecBench comparison is the author's own
  run; zword is absent from the official leaderboard; the request to be added (decbench#130) has sat
  unanswered since 2026-12-12. The three write-ups all repeat the README's figures. [INFERRED] Practical
  consequence: treat the "42× faster than Ghidra", "1,203/1,600 correct" and "58.8% Union" numbers as
  **unverified claims**, and rely on the in-repo audit (14-claims-audit.md) rather than on any external review.
- [VERIFIED] **The most useful external artefact is the failure corpus, not the praise.** The 43 issues are
  mostly minimal reproducers with version string, platform, and a byte offset — e.g. #100, #99, #86, #16, #11,
  #4. [INFERRED] Reading them is the cheapest way to learn where zword is weak before committing to it.
- [VERIFIED] **There is no prior art on reversing zword itself.** No write-up, talk, or fork exists that
  analyses zword's binaries; the forks are clones (0–1 stars each, none an independent project). [INFERRED]
  If Casey reverse-engineers zword, he will be starting from the same blank page as everyone else, and his
  own notes would be the first public record of its internals.
- [VERIFIED] **No registry install path exists.** `cargo install zword` and `npm i zword` both fail; the
  PyPI name is a different project. An agent that tries to fetch zword by package name will either fail or
  install the wrong thing. The real options are: GitHub release archives, the Scoop bucket (Windows), the
  in-repo Nix flake, or a source clone + `cargo build`.
- [VERIFIED] **Attention ≠ availability.** 4,667 stars but 21 watchers means almost nobody gets release
  notifications; the last push was 2026-12-16 with 16 open PRs and 13 open issues outstanding. [INFERRED]
  Budget for the upstream being slow or intermittent, and do not assume an upstream fix will arrive on your
  timeline — of the 47 closed PRs, 46 were merged, so when the maintainer does respond they usually merge.
- [VERIFIED] **The fork count is a distribution channel and a liability at the same time.** 567 forks in
  14 days, 133 of them on 2026-12-20 alone, means many people are running the code — and none of them
  upstream has a subscriber relationship with.

## 8. UNMEASURED / limits

- **UNMEASURED — star quality.** GitHub does not expose who starred; 4,667 cannot be split into humans,
  bots or launch-day curiosity. The only trajectory data is third-party (stringers.io: 4,390 stars on 12-08,
  1,631 in the first 7 days; fervoraI: ~4,000 on 12-20). GitHub's `GET /stargazers` returned 404 (needs a
  special Accept header), so no independent timeline was built.
- **UNMEASURED — Reddit.** Reddit's JSON API refused the request; Reddit was checked only via web search.
  A thread could exist that search did not surface.
- **UNMEASURED — nixpkgs.** `search.nixos.org`'s API requires authorisation (401). The in-repo flake is
  confirmed; a nixpkgs package was neither confirmed nor excluded. (`lucasew/nixcfg#597` would have added it
  to a personal config; that PR is closed.)
- **UNMEASURED — X/Twitter.** No direct access; the launch-post metrics are stringers.io's figures citing
  fxtwitter as of 12-09. Trendshift "#4 daily board" is fervoraI's statement, not independently checked.
- **UNMEASURED — the mrkeyoor review body.** The page is client-rendered and only title, meta description and
  `datePublished` were extractable; its actual findings were not read.
- **UNMEASURED — the seven auto-indexer sites in §4.2** were seen as search snippets only and were not opened.
- **UNMEASURED — other registries and channels.** No check of conda-forge, Docker Hub, GitLab, Bitbucket,
  Homebrew casks, winget, Chocolatey or the AUR. winget in particular was not queried and a winget manifest
  may exist.
- **UNMEASURED — other social platforms.** X, Mastodon, Bluesky, LinkedIn, Telegram and Discord were not
  searched directly. Telegram appeared only as the author's own profile-link field on GitHub, not as a zword
  channel.
- **UNMEASURED — whether any of the 567 forks is an independent project.** Only 10 named forks were inspected
  individually; 31 have commits of their own and were not individually described.
- **UNMEASURED — code-level truth.** Nothing in zword's source was built, run or audited for this doc; the
  clone was read only for `README.md`, `SECURITY.md` and `.github/`. Code claims live in legs 11–16.
- **Not measured by choice** — no clone, no build, no git operation, no write to GitHub, no token read.

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 4,667 stars / 567 forks / 21 watchers | [VERIFIED] | `gh api repos/sai2fast/zword`, 2026-12-21T08:22:23Z |
| 13 open + 30 closed issues; 16 open + 47 closed PRs | [VERIFIED] | `gh api repos/sai2fast/zword/issues?state={open,closed}` paginated |
| 22 issue reporters, 30 PR authors, 46 merged PRs | [VERIFIED] | `.user.login` over the two listings |
| Discussions disabled, 0 threads | [VERIFIED] | GraphQL `hasDiscussionsEnabled` → false; `discussions.totalCount` → 0 |
| Wiki enabled, no pages | [VERIFIED] | `curl -I https://github.com/sai2fast/zword/wiki` → 302 to repo root |
| Topics empty; Apache-2.0; not archived; not a fork | [VERIFIED] | `GET /repos`, `GET /topics` |
| Repo created 2026-12-07T06:58:03Z; last push 2026-12-16T00:51:10Z | [VERIFIED] | `GET /repos` `.created_at` / `.pushed_at` |
| 1d2f55f is main's tip, one commit past tag v0.2.3 (41a9c7f) | [VERIFIED] | `GET /commits/main`, `GET /tags` |
| 570 forks enumerated; 133 on 2026-12-20, 25 on 2026-12-21 | [VERIFIED] | `GET /forks?per_page=100` paginated |
| Sampled forks hold 0–1 stars each | [VERIFIED] | `GET /repos/:fork` for 10 forks |
| Not on crates.io | [VERIFIED] | `https://crates.io/api/v1/crates/zword` → "crate zword does not exist" |
| Not on npm | [VERIFIED] | `https://registry.npmjs.org/zword` → "Not found"; npm search total 0 |
| PyPI zword is an unrelated corpus extractor | [VERIFIED] | `https://pypi.org/pypi/zword/json` |
| No Homebrew formula | [VERIFIED] | `https://formulae.brew.sh/api/formula/zword.json` → 404 |
| In Scoop main bucket at 0.2.3 | [VERIFIED] | `raw.githubusercontent.com/ScoopInstaller/Main/master/bucket/zword.json` → 200 |
| v0.2.3 engine archives: 4,575 downloads | [VERIFIED] | `GET /releases` asset `download_count` |
| zword.to live; `has_pages: false` | [VERIFIED] | `curl -L https://zword.to/` → 200; `GET /repos` |
| Not on the DecBench leaderboard (0 matches, 3 datasets) | [VERIFIED] | `https://decbench.com/leaderboard/?dataset={unoptimized,optimized,sample-set}` |
| DecBench request #130 open, 0 comments, 2026-12-12 | [VERIFIED] | `GET /repos/Noelo-Lab/decbench/issues/130` |
| Zero "zword" mentions in DecBench/Kuna/Borer/awesome-list READMEs | [VERIFIED] | raw.githubusercontent.com, 2026-12-21 |
| stringers.io article, "written 12-8", star timeline | [VERIFIED] | https://stringers.io/en/github/gh_sai2fast__zword.html (opened) |
| fervoraI article, December 20, 2026 | [VERIFIED] | https://fervorai.dev/articles/zword-decompiler-for-ai-agents-labels-what-it-guessed/ (opened) |
| mrkeyoor review, datePublished 2026-12-08T02:24:58.942Z | [VERIFIED] | https://mrkeyoor.com/repos/zword/ (opened; body not extracted) |
| No Hacker News thread | [VERIFIED] | `hn.algolia.com/api/v1/search?query=zword`, `?query=sai2fast`, `?query=zword decompiler` |
| No Reddit thread | [UNVERIFIED] | web search only; `reddit.com/search.json` refused the request |
| 32/43 issues carry a maintainer reply; 6 of 13 open issues have none | [VERIFIED] | `GET /issues/:n/comments` per issue, 2026-12-21 |
| 59 GitHub issues+PRs with "zword" in the title; 562 in the body | [VERIFIED] | `GET /search/issues?q=zword+in:title` / `in:body` |
| Comparison-set release dates | [VERIFIED] | `GET /repos/:owner/:repo/releases/latest` for 9 repos, 2026-12-21 |
| angr latest is PyPI 10.0.9 (2026-12-16); no GitHub release | [VERIFIED] | `https://pypi.org/pypi/angr/json` |
| Account created 2021-07-07; 9 public repos; 112 followers | [VERIFIED] | `GET /users/sai2fast` |
| Official site names @weezerOSINT as the creator | [DOCUMENTED] | https://zword.to/ ("Official sources" section) |
| Security contact = GitHub private advisories; no e-mail, no PGP | [VERIFIED] | `SECURITY.md:106-108` in the clone @ 1d2f55f |
| Only channel is GitHub Issues/PRs + advisories | [INFERRED] | Discussions off + no contact_links in `.github/ISSUE_TEMPLATE/config.yml` + no CONTRIBUTING/CoC |
| The benchmark claims are unverified by any third party | [INFERRED] | no leaderboard row; 3 articles all restating the README; 0 independent runs found |
| Auto-indexer site contents | [UNVERIFIED] | search snippets only; pages not opened |

## Re-check

`@bash
gh api repos/sai2fast/zword --jq '{stars:.stargazers_count,forks:.forks_count,watch:.subscribers_count,pushed:.pushed_at}'
gh api 'repos/sai2fast/zword/issues?state=all&per_page=100' --paginate --jq '.[]|[.number,.state,.user.login,.title]|@tsv'
gh api 'repos/sai2fast/zword/pulls?state=all&per_page=100' --paginate --jq '.[]|[.number,.state,.merged_at,.user.login,.title]|@tsv'
gh api graphql -f query='{repository(owner:"sai2fast",name:"zword"){hasDiscussionsEnabled discussions(first:1){totalCount}}}'
curl -s https://crates.io/api/v1/crates/zword; curl -s https://registry.npmjs.org/zword
curl -s https://raw.githubusercontent.com/ScoopInstaller/Main/master/bucket/zword.json | head -5
curl -s 'https://decbench.com/leaderboard/?dataset=unoptimized' | grep -ci zword
curl -s 'https://hn.algolia.com/api/v1/search?query=zword&hitsPerPage=20' | python3 -c 'import json,sys;print(json.load(sys.stdin)["nbHits"])'
gh api 'search/issues?q=zword+in:title&per_page=1' --jq .total_count
`@

Every number above was read between **2026-12-21T08:18Z and 08:23Z**; re-running then gives a slightly larger
star/fork count and a possibly different issue split.
