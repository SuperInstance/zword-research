# AGENTS.md — how to work in this workspace

This workspace exists to answer one question for Casey Digennaro (GitHub `SuperInstance`): **what is zword,
what is the Quilt ecosystem, and what happens when the two meet.** Everything here is research output — documents,
not code. Nothing in this workspace is a product.

## Ground truth

| Thing | Value |
|---|---|
| Workspace | `/home/proart/projects/zword` — published as `SuperInstance/zword-research` |
| zword clone | `upstream/zword` @ `1d2f55fbc66bf86f6896452122d0f94e26955190` (= `v0.2.3-1-g1d2f55f`: one README-only commit past tag `41a9c7f`; Apache-2.0) |
| NoModem clone | `upstream/nomodem` @ `894ad5ba5fbcc533729b2a003d1a88e1adf56fc5` (AGPL-3.0) |
| Built binaries | `.scratch/zword-target/release/{zword,zword-mcp}` — **not published**; `REPRODUCE.md` tier 2 rebuilds them |
| Leg rules | `.scratch/LEG-BRIEF.md` — read it before writing any doc |
| Citation audit | `.scratch/cite_check2.py` — re-run it after editing any doc (`python3 .scratch/cite_check2.py`) |
| Q5 lab | `.scratch/q5-lab/` — producer chain, eight tamper variants, three readers, sandbox runner, and the qmr / zword / capsule artefacts (`qmr/RESULTS.md`, `qmr/truncation/RESULTS.md`, `zw/RESULTS.md`, `zw/capsule/RESULTS.md`) |
| Turn-key reproduction | `REPRODUCE.md` — `bash scripts/verify-all.sh` re-checks every measured claim from published artefacts |

## Hard rules

1. **The clones are read-only.** Never edit, commit, branch, or `git checkout` inside `upstream/`. Change
   experiments happen in a copy outside it.
2. **Publishing is allowed — to `SuperInstance` repositories only.** This workspace publishes to
   `SuperInstance/zword-research`. Never push to zword (`sai2fast/zword`), to NoModem
   (`jonathanmuller/NoModem`), to `agent-inbox`, or to any repository Casey does not own.
3. **`gh` may create and push to `SuperInstance`-owned repositories.** It must never create, edit, delete,
   merge, comment, change secrets or change workflows on a repository Casey does not own — in particular
   zword and NoModem. Reads are unrestricted.
4. **NoModem: do not build, flash or run firmware; do not install ESP-IDF.** Transmit is off by default and the
   project asks AI agents to confirm a controlled lab first.
5. **Never read or print tokens, keys, `.env` files, auth directories or ssh keys.** Lab private keys are
   excluded from the repository by `.gitignore`; mint throwaways with `scripts/mint-lab-keys.sh`.
6. **Casey's own sessions are his** — never book them, never enter them (`agent-inbox/schedule/README.md`).

## House rules for every document

- Every claim cites `path:line`, a repo URL + SHA, or a URL + date.
- Every finding is tagged **[VERIFIED]** (read from the artifact), **[DOCUMENTED]** (a README/doc says it),
  **[INFERRED]** (reasoned), or **[UNVERIFIED]**.
- **UNMEASURED is an answer.** Absence of data is never zero.
- No speculation about people; no accusations. Observations with citations only.
- Quote at most ~30 lines of source; keep a doc under ~500 lines.
- Generated blocks are never hand-edited; a leg owns exactly one file.

## Running zword without surprises

- Build outside the clone: `CARGO_TARGET_DIR=/home/proart/projects/zword/.scratch/zword-target`.
  The release build peaked at **7.58 GiB**; `cargo test --no-run` reached **13.00 GiB concurrent** on a 15 GB
  host — do not start a test compile while other heavy work runs.
- Always set `ZWORD_STATE_DIR` to a scratch directory. The MCP server otherwise writes an installation key and
  a session registry into `~/.local/state/zword/`, outside `--store`.
- The store defaults to `.zword` **relative to the current directory**, and there are no global flags:
  `--store` belongs to the subcommand.
- `/bin/ls` on this machine is a Rust rewrite of coreutils without a `.symtab` — pick another sample.

## Reading GitHub data without being misled

- `gh repo list --json licenseInfo` returns null for repos that *do* have a licence. Use
  `gh api repos/SuperInstance/<n> -q '.license.spdx_id'`. (`04-quilt-component-catalog.md` §3.5 used the correct
  method and reproduces exactly.)
- `gh repo list --json parent` is empty for forks. Use `gh api repos/SuperInstance/<n> -q '.parent.full_name'`.
- The `contributors` endpoint omits commits whose author e-mail is not linked to a GitHub account. For
  authorship questions use
  `gh api --paginate "repos/SuperInstance/<n>/commits?per_page=100" -q '.[].commit.author.name'`.

## Where things are

`README.md` at the workspace root is the index. In short: `docs/zword/` (the tool), `docs/nomodem/` (the worked target),
`docs/superinstance/` (Casey's fleet and Quilt), `docs/strategy/` (the argument).

## What is still open

- Every leg has landed. The build phase opened 2026-12-23; steps 0–2 of `docs/strategy/27-next-phase-brief.md` are under way, outside this workspace.
- **Next phase prepared 2026-12-21:** `docs/strategy/27-next-phase-brief.md` — settled constraints, the
  measured design rules, an ordered plan with exit tests, and the three decisions (Q3, Q4, Q6) that gate it.
- **Settled 2026-12-23.** Q3, Q4 and Q6 — the substrate is a **format**, not a runtime: any runtime, swapped
  modularly, Rust the mainline default. zword's work is **graphed live in Quilt**, with patterns encoded in
  pincher and lever-runner, and decision models such as jev able to take the place of an engine in part of a run.
  NoModem is a **paradigm study**, not the join's worked target. The rules: `docs/strategy/33-join-design.md`.
- **Settled 2026-12-21.** Q5 — anyone holding the chain file and the producer's public key must be able to
  re-derive it; verification must itself write a row; a clean-room project may stay sealed. Evidence is
  therefore tier-relative. Specification: `docs/strategy/28-verification-spec.md`; measured across four systems
  in `docs/strategy/29-verification-conformance.md`.
- **Settled 2026-12-21.** Q1 — the join must support stone, `qmr1`/`qmr2`, `CellLedger` and a clean-room path,
  selectable per project. Q2 — MIT on the three substrate repos plus the related Quilt repos.
- **Settled and executed 2026-12-21.** Casey attested that agent-authored commits are his. **187 MIT `LICENSE`
  files were written and verified** across the Quilt family, including `quilt-stone`, `quilt-mcp-receipts` and
  `quilt-chrono`. Copyright line: `Copyright (c) 2026 Casey Digennaro`.
- **Settled and executed 2026-12-21.** Casey attested that agent-authored commits are his. **243 licence
  commits** — 187 MIT, 25 MIT stub replacements, 5 Apache-2.0 additions, 7 Apache-2.0 replacements, 16 CellFlow
  corrections, 3 manifest alignments — all verified by re-reading `license.spdx_id`. Copyright line: `Copyright
  (c) 2026 Casey Digennaro` (MIT) / `Copyright 2026 Casey Digennaro` (Apache-2.0).
- **Do not retry blindly:** 41 repos are deliberately untouched — 29 forks, 7 Apache short-form notices, 5
  dual-licence notices. Per-repo decisions are queued in `docs/superinstance/06-licence-sweep-review.md`.
- **CellFlow resolved 2026-12-21:** the 16 `CellFlow Contributors` notices were a template artifact — all 16
  LICENSE blobs were byte-identical, no repo referenced CellFlow anywhere else, and the `cellflow` org has zero
  public repos. Holders corrected. Residual caveat: a private arrangement cannot be excluded. [UNVERIFIED]
- **Measured 2026-12-21 — closes doc 29's last two UNMEASURED rows.** Truncation is *undetected* in qmr1 and
  qmr2 v3: dropping the tail, emptying the store, or appending a forged tail all verify, and a running server
  never notices (`docs/strategy/29-verification-conformance.md` §7.1, `qmr/truncation/RESULTS.md`). The zword
  capsule receipt carries **no producer identity** — a second installation answers `origin:"received",
  authenticated:false`, and the capsule's "seal" is an unkeyed SHA-256 that travels with it (§8.1,
  `zw/capsule/RESULTS.md`). R16 in doc 28 is therefore [VERIFIED], not inferred.
- **Published 2026-12-22** as `SuperInstance/zword-research`. Excluded on purpose: the 33 GB build tree, the
  four pinned vendor clones (fetched at exact SHAs by `scripts/fetch-upstreams.sh`), every private key, and two
  host-personal probe files. `bash scripts/verify-all.sh` re-checks every measured claim from published
  artefacts; CI runs it on every push.
- No doc has been reviewed by Casey yet. Treat every published conclusion as provisional until he says otherwise.
- No open decision blocks the build phase. Q3, Q4 and Q6 were answered on 2026-12-23; the rules they imply are
  in `docs/strategy/33-join-design.md` §2.
