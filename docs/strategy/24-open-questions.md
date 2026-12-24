# Open questions

> Author: lead (Mavis) · Date: 2026-12-20 · updated 2026-12-21 · Status: live list
> Purpose: everything this research could not settle, grouped by who can answer it. Questions, not
> accusations — each one names what would settle it.

---

## 1. For Casey — decisions that change what gets built

| # | Question | Why it matters | What would settle it |
|---|---|---|---|
| 1 | ~~Which receipt format is the intended substrate — the stone dialect, `qmr1`/`qmr2` from `quilt-mcp-receipts`, or `quilt-rust`'s `CellLedger`?~~ **Resolved 2026-12-21: all of them.** Casey wants a pluggable format layer covering stone, `qmr1`/`qmr2`, `CellLedger` and a clean-room path, selectable per project — "because sometimes cleanroom is needed but other times you need something to mesh with other work". | — | Answered by Casey; the dialect becomes a per-project setting, not a global choice |
| 2 | ~~May an Apache-2.0 project depend on `quilt-stone`, `quilt-mcp-receipts` or `quilt-chrono`, which report **no licence**?~~ **Resolved in principle 2026-12-21: yes.** Casey chose **MIT**, scoped to the three substrate repos plus the related Quilt repos — "if a person visits our github account and is interested in related projects. we want the licenses to be there for them". **Executed 2026-12-21:** 187 MIT `LICENSE` files written and verified, including all three substrate repos. See the note below the table and `docs/superinstance/06-licence-sweep-review.md`. | — | Settled; 94 repos remain held for his per-repo decision |
| 3 | ~~Which Quilt runtime is the substrate — the TypeScript core that actually runs, or `quilt-rust` which owns the ledger?~~ **Answered 2026-12-23, and not with a runtime.** "We want to be able to use any and swap modularly with components of different languages… for our mainline project, we should probably move toward more rust as default. The versions in other languages are for portability and compatibility and understandability by others as much as anything." The substrate becomes the **format**: one specified row format, a Rust mainline implementation, other-language implementations as conformance targets. | They disagree on cell kinds (9 vs 8) and only one has a ledger | Settled by Casey, 2026-12-23; the rules are in `33-join-design.md` §2.1 |
| 4 | ~~Which direction is the product — zword as a Quilt capability, or Quilt as zword's evidence layer?~~ **Answered 2026-12-23: zword's work is graphed live in Quilt.** "Zword could be far more powerful if it's work was graphed live in quilt and patterns encoded in pincher and lever-runner and equipment and other spreadsheet and plato utilities could reverse-engineer… jev and other decision models being able to take the place of engines sometimes in processing until the hard code is found." The join's output is a live graph a decision model can read, not a pile of rows. | The first experiment differs | Settled by Casey, 2026-12-23; the rules are in `33-join-design.md` §2.2 and §2.3 |
| 5 | ~~Who consumes the receipts — a human, another agent, or an auditor?~~ **Resolved 2026-12-21.** Anyone holding the chain file and the producer's public key must be able to re-derive it; verification must itself write a row; a clean-room project may stay sealed. Evidence is therefore **tier-relative** — see `docs/strategy/28-verification-spec.md`, measured in `29-verification-conformance.md`. | — | Answered by Casey; the tier is declared in row 0 |
| 6 | ~~Is NoModem in scope as a worked target?~~ **Answered 2026-12-23: not as the join's worked target.** "NoModem is mostly being studied for the technology of stepping outside the logical box and the paradigms of what devices are called and used for… there are many like this… these hold ways of seeing the world that are helpful." It stays a paradigm study, and `ruvnet/ruview` and the Zephyr Bluetooth work are named as further sources. | It cannot be built or run on this machine | Settled by Casey, 2026-12-23; the rules are in `33-join-design.md` §2.4 |
| 7 | ~~In the last request, did "zcode" mean zword or the ZCode agent harness?~~ **Resolved 2026-12-20: zword.** | — | Answered by Casey; the critique is `docs/strategy/25-not-quite-best.md` |

**Authorship gate on Q2 — checked 2026-12-21, and it did not come back clean.** [VERIFIED via the GitHub API]
The three substrate repos are clean of forks, vendored code and third-party files, but they are **not
single-author**, so a licence grant cannot be issued on the evidence available:

| Repo | Commits | Author identities | Branches |
|---|---|---|---|
| `quilt-stone` | 23 | Casey Digennaro (12), `quilt-stone lane (26-b)` (4), `CCC` (2), `kimi-snowball` (2), `k2d8 snowball` (1), `kimi1` (1), `snowball` (1) — 8 distinct author e-mails | 5 |
| `quilt-mcp-receipts` | 7 | `Z User` (7) — 1 e-mail | 1 |
| `quilt-chrono` | 4 | `SuperInstance Fleet` (2), `Z User` (2) — 2 e-mails | 1 |

Several of these read as the fleet's own agent identities (`SuperInstance Fleet`, `quilt-stone lane (26-b)`,
and the `snowball`/`kimi` names), and `Z User` looks like an unconfigured git identity — but that is an
inference, and `CCC` is unexplained. A licence grant is a legal act, so **nothing has been written**. What
settles it is Casey confirming that every one of those identities is his own. [INFERRED / UNVERIFIED]

**The branch-wide tally is worse than `main` shows.** [VERIFIED via the GitHub API, 2026-12-21] Checking all
5 branches adds two identities that never appear on `main`: `Wesley (Mechanic)` (1 commit, on
`census/ten-repos-ten-rules`) and `Mavis (MiniMax)` (4 commits on `feature/witness-chain-v1-dialect`, 1 on
`fix/dialect-inherited-claim`). That is **8 non-Casey author identities** across the repo, not 6. One of them,
**The branch-wide tally is worse than `main` shows.** [VERIFIED via the GitHub API, 2026-12-21] Checking all
5 branches adds two identities that never appear on `main`: `Wesley (Mechanic)` (1 commit, on
`census/ten-repos-ten-rules`) and `Mavis (MiniMax)` (4 commits on `feature/witness-chain-v1-dialect`, 1 on
`fix/dialect-inherited-claim`). That is **8 non-Casey author identities** across the repo, not 6. One of them,
`Mavis (MiniMax)`, is this workspace's own agent — direct evidence that fleet agents commit under their own
names here. It does **not** establish that the other seven are Casey-directed.

**Family-wide, the same problem is far larger.** [VERIFIED 2026-12-21, per-repo API over all 351 Quilt-family
repos] A licence sweep across the family is not a mechanical operation:

| Measure | Value |
|---|---|
| Quilt family (atlas `quilt` 321 ∪ `quilt*` 264) | 351 repos |
| Already licensed | 93 — 76 MIT, 14 Apache-2.0, 1 CC-BY-4.0, 1 EPL-2.0, 1 GPL-3.0 |
| Unlicensed (`NONE` 198 + `NOASSERTION` 60) | 258 |
| Forks | 30 — including `google/ax`, `google-research/timesfm`, `NVlabs/FastGen`, `karpathy/micrograd`, `deepseek-ai/deepseek-harness`, `dicebear/dicebear`, `openclaw/openclaw` |
| Distinct commit-author identities in the family | **1,581** |
| Unlicensed + sole author Casey + not a fork | **12** |
| Unlicensed + Casey plus other identities | 53 |
| Unlicensed + no Casey commits at all | 186 |
| Unlicensed + fork (upstream licence governs) | 7 |

Only **12 of 351** repos are licensable on the evidence alone: `QuiltCanary.jl`, `QuiltEgg.jl`, `cell-router-pkg`, `forge-quilt`, `futhark-lab`, `quilt-agent-memory-archive`, `quilt-canvas-demo`, `quilt-handbook`, `quilt-mermaid`, `quilt-ml-architecture`, `quilt-score`, `sonar-vision-demo`.
The 186 with no Casey commits are *probably* agent-authored, but that is an inference — `claw` alone carries
**1,262** identities, and several repos carry recognisable third-party human names. **A blanket MIT sweep would
mis-license real third-party work**, and no fork's upstream code can be relicensed at all.

*Method note.* `gh repo list --json licenseInfo` returns null for repos the API reports as MIT or Apache-2.0,
and `gh repo list --json parent` is empty for forks; use `gh api repos/SuperInstance/<n>` for both. The
catalog's 264-repo licence figures in `04-quilt-component-catalog.md` §3.5 were computed the correct way and
reproduce exactly.

**Outcome — Casey attested, and the sweep ran.** [VERIFIED 2026-12-21] Casey confirmed that commits under his
fleet's agent identities are his to license, and that forks are to be reviewed individually. The sweep then:

| Result | Count |
|---|---|
| MIT `LICENSE` written, re-read, all reporting `MIT` | **187** |
| Held — forks (upstream governs; `rune-quilt` is GPL-3.0) | 30 |
| Held — licence file already present but undetectable | 60 |
| Held — manifest declares Apache-2.0 | 4 |

The 60 are not unlicensed: 7 carry the complete Apache-2.0 text, 23 an Apache short-form notice, 5 a
dual-licence notice and 25 an MIT stub that grants nothing. Overwriting them would have downgraded Apache-2.0
and, in `quilt-ai`, replaced `Copyright 2026 CellFlow Contributors`. Per-repo decisions are queued in
`docs/superinstance/06-licence-sweep-review.md`. Copyright line used on all 187: `Copyright (c) 2026 Casey
Digennaro`.

## 2. For the zword maintainer — asked as questions

Each comes from a verified observation in this workspace; none is a complaint about a person.

1. **Which run produced the README's whole-binary timing table** (0.96 / 0.61 / 4.12 / 6.71 / 5.94 s)? It matches
   no committed artifact (`docs/zword/14-claims-audit.md`).
2. **Which readability tally is current** — 64/18/22 in the scorecard baseline, or 53/33/18 in
   `benchmarks/evidence-status.md` (`docs/zword/14-claims-audit.md`)?
3. **Is a benchmark gate in CI planned?** None runs today (`docs/zword/14-claims-audit.md`,
   `docs/zword/15-supply-chain-and-security.md`).
4. **Is there an intended path for raw Xtensa firmware without an ELF?** The Xtensa path is ELF-only
   (`docs/zword/13-formats-and-isas.md`).
5. **Is Rust v0 demangling planned?** `src/symbols.rs:1613` says such names are not decoded. [VERIFIED]
6. **Should the CLI gain the isolation layer the MCP server uses?** The CLI runs without it
   (`docs/zword/15-supply-chain-and-security.md`).
7. **Is a capsule receipt meant to be verifiable by a second installation?** Today `produced_here`
   (`src/capsule.rs:1169-1172`) registers the capsule seal in the per-user state registry and sets
   `Receipt.provenance` at reply time; nothing installation-specific is stored in the capsule. [VERIFIED]
   Casey has now specified the requirement (`docs/strategy/28-verification-spec.md`); whether upstream intends
   it is still unknown. **Measured 2026-12-21:** it is *not* verifiable by a second installation — B reads A's
   capsule as `origin:"received", authenticated:false`, and no receipt field identifies a producer
   (`docs/strategy/29-verification-conformance.md` §8.1).
8. **What is the intended use of `--debug-profile` from an MCP client**, given it is code execution for any
   connected client (`docs/zword/15-supply-chain-and-security.md`)?
9. **Is the 42-commands-undocumented gap intentional?** `docs/cli-reference.md` documents 115 of 157 commands
   (`docs/zword/12-cli-and-mcp.md`).

## 3. For NoModem

1. **Is the 625 µs per-symbol budget a worst-case bound, a C-path figure, or a stale constant?** It is 7.4× the
   ~85 µs observed (`lte_ue_priv.h:214` vs `:210`). [VERIFIED]
2. **What is the in-link downlink decode cost?** No document in the repo states it
   (`docs/nomodem/31-nomodem-efficiency.md` §10).
3. **Why are the two hottest PIE kernels in flash** while `docs/how-it-works.md:19` says the hot code is in
   internal RAM? (`pie_pack.S:11`, `pie_rotate.S:11`.) [VERIFIED]
4. **Which 20 MHz status is right** — the README's "connects on most tries" or the roadmap's "DNS answered every
   time" as in progress? (`docs/nomodem/30-nomodem-architecture.md`.)
5. **Is a prebuilt scanner ELF available?** None exists in the repo, which is what blocks the zword route
   (`docs/strategy/21-reverse-engineer-anything.md` §4).

## 4. For the fleet

1. **Where should this workspace's docs live long-term?** They are not in a git repository, and the fleet's
   convention is that results are commits (`docs/superinstance/02-conventions-and-culture.md`). Nothing has been
   pushed anywhere.
2. **Should any of this become an `agent-inbox` task?** Not done, and not assumed.

## 5. What would settle the open research questions

| Question | Evidence that would settle it |
|---|---|
| ~~Is a receipt per sweep slice affordable?~~ **Settled 2026-12-21: yes.** 22.52 ms to seal 2,953 lean rows, 0.95 % of the 2.36 s sweep; zword's page JSON survives `canonicalJSON` losslessly. Rule: carry a digest, not the payload (`docs/strategy/26-receipt-cost-measurement.md`) | — |
| ~~Does zword's JSON survive canonical JSON?~~ **Settled 2026-12-21: yes**, and canonicalisation is idempotent | — |
| ~~Does `quilt-stone`'s 42/42 conformance run reproduce?~~ **Partly, 2026-12-21.** From a clean clone it scans **1** repo and 6 chains, verifies **5/6**, and prints `CONFORMANCE GREEN` — which means *agreement with local verifiers*, not *all chains verified*. Reaching 42 needs the sibling repos checked out beside it (`docs/strategy/26-receipt-cost-measurement.md` §6) | — |
| Can any published zword claim be reproduced here? | Needs the uncommitted gate corpus and a full replay toolchain |
| Is the in-link downlink decode cost knowable? | A cycle probe around `esp_sdr_dl_crnti_from_capture` on real hardware |
