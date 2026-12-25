# zword × Quilt — research workspace

Research for **Casey Digennaro** (`SuperInstance`), December 2026. Three questions:

1. What is **zword**, the open-source Rust reverse-engineering tool (`github.com/sai2fast/zword`)?
2. What is Casey's **Quilt ecosystem**, and what does it already have?
3. What happens when they meet — "**zword is the prize because quilt is the substrate it's missing**"?

## Read in this order

| Doc | What it answers |
|---|---|
| `docs/strategy/20-zword-as-prize-quilt-as-substrate.md` | The thesis, stated so it can be wrong, with the substrate inventory |
| `docs/strategy/25-not-quite-best.md` | What zword does not-quite-best, plus build, test, experiment and research lists |
| `docs/strategy/21-reverse-engineer-anything.md` | The method, with NoModem as the worked target |
| `docs/zword/10-zword-overview.md` | What zword is, in one document |
| `docs/superinstance/03-quilt-ecosystem.md` | What Quilt is, and which repo to open next |
| `docs/strategy/23-reversing-plan.md` | How to actually extend zword |
| `docs/strategy/24-open-questions.md` | Everything this research could not settle |
| `docs/strategy/26-receipt-cost-measurement.md` | The measured cost of a receipt row against a real sweep |
| `docs/strategy/27-next-phase-brief.md` | Everything the build phase needs, in one place |
| `docs/strategy/28-verification-spec.md` | Who must be able to verify a receipt chain, and what that forces |
| `docs/strategy/29-verification-conformance.md` | What happened when a stranger actually tried — measured across four systems |
| `docs/strategy/33-join-design.md` | What the owner's three decisions mean for the build, and what each rule forbids |
| `docs/zword/19-ir-contract.md` | What a lifted function *is*: the IR, the schema ladder, the profile's bit space |
| `docs/strategy/34-join-first-receipt.md` | The first receipt row, and two readers that verify it |
| `docs/strategy/35-emulation-and-data-science.md` | What the on-chip-training and memristor work changes about the join, what it does not, and what the adversarial review changed |
| `docs/strategy/36-false-complete-challenge.md` | What happens when a receipt chain lies: a validly re-sealed forgery, two readers, and the over-claim it produces |
| `docs/strategy/37-format-layer-and-blind-spot-receipt.md` | The receipt format as a pluggable layer with four dialects and conformance vectors, and the blind-spot receipt as a row the format cannot omit |
| `docs/strategy/38-receipt-chain-over-mcp.md` | The receipt chain over MCP: read, verify and append, the two chains that make the exit test true, and the interoperability check against the upstream client |
| `docs/strategy/39-chain-graph.md` | The graph rule 2.2 asks for, as an index over the receipts — and the measurement that settled what one edge is |
| `docs/strategy/40-research-agent-mandate.md` | The brief for an autonomous research agent working at the intersection of dynamical algebra, free Fisher information and cyber-physical control |
| `docs/strategy/41-axis-catalogue.md` | Axes A to H in full: the verbatim question, the rationale, the sub-questions, the minimal solvable example, and what the literature already settles |
| `docs/strategy/42-working-state.md` | The artifact the mandate's gate names: the cycle in progress, the axis, the bridge under test, and the order the axes are worked in |
| `docs/strategy/43-research-dossier.md` | The living dossier for that program: the bridges that hold, the dead ends, the notation, the ledger, the worked models |

## The four findings that matter most

1. **zword is real and it is fast.** It builds here in 6:23 (7.58 GiB peak), sweeps `/bin/bash` — 2,953
   functions, 0 failed — in 2.36 s at 116.5 MiB, and speaks MCP `2025-06-18` with **171 tools** behind a
   157-command CLI. Apache-2.0. (`docs/zword/16-build-and-run.md`, `12-cli-and-mcp.md`)
2. **Its evidence is not verifiable by anyone else.** It seals and hashes records, but nothing *chains* them —
   no `prev_hash`, `chain_hash` or Merkle construct exists in `src/`. The fleet's own law is "a receipt
   without a chain is a rumor". (`docs/strategy/20-...`)
3. **The substrate already exists in the fleet.** `quilt-stone` is a canonical receipt-chain format with a
   spec and a zero-dependency verifier; `quilt-mcp-receipts` exposes a signed chain over MCP in three tools;
   `quilt-rust` has a hash-chained `CellLedger`. Nothing in the family does binary analysis — zword would be
   the first heavy backend. (`docs/strategy/20-...`)
4. **Two structural ceilings are close.** The semantic profile's `PassSet` is a `u128` with 99 bit
   declarations reaching bit 121 — six bits left — and `src/ir.rs` already carries 47 global schema-version
   declarations over 45 distinct values. (`docs/strategy/25-...`, `docs/zword/19-ir-contract.md`)

## Full index

**zword** — `10` overview · `11` architecture · `12` CLI and MCP · `13` formats and ISAs ·
`14` claims vs evidence · `15` supply chain and security · `16` build and run · `17` external coverage ·
`18` tests as specification · `19` the IR contract: what a lifted function is

**NoModem** — `30` architecture · `31` code efficiency · `32` provenance and licensing

**SuperInstance** — `01` account landscape · `02` conventions and culture · `03` Quilt ecosystem ·
`04` component catalog · `05` local machine and fleet ops

**Strategy** — `20` the thesis · `21` the method · `23` the reversing plan · `24` open questions ·
`25` the not-quite-best critique with build, test, experiment and research lists ·
`28` the verification specification · `29` the verification conformance measurements ·
`33` the join design, from the owner's three decisions ·
`34` the first receipt and two readers · `35` the emulation and memristor synthesis ·
`36` the false-complete challenge: a re-sealed forgery, two readers, and the over-claim it produces ·
`37` the format layer with four dialects, and the blind-spot receipt ·
`38` the receipt chain over MCP: read, verify and append
`40` the research agent mandate · `41` the axis catalogue · `42` the working state artifact ·
`43` the research dossier

## A second program: the three-pillar research agent

On 2026-12-25 the mandate for an autonomous, long-running theoretical research agent was written here, working at
the intersection of three pillars: **dynamical algebra**, **free Fisher information**, and **cyber-physical
control loops**. It has not started — no axis has been worked, and the working state names D as the first. The
dossier records what the literature settles and what is dead:

- a **free stochastic maximum principle** and a **free Riccati equation** exist (arXiv:2606.21778, 19 Jun 2026), and
  the free Riccati has the same algebraic form as the classical one, once the sign the two cost conventions force
  is accounted for;
- the **operator-valued free Fisher information** is additive exactly when the variables are free with amalgamation
  over a common subalgebra, and it carries an operator-valued Cramér–Rao inequality (Meng-Guo-Cao 2004;
  arXiv:2601.14355);
- six routes are **dead ends**: the non-tracial free Fisher information is infinite wherever the algebra carries a
  trace (arXiv:math/0101137), and the two versions of free entropy do not agree in general (arXiv:2610.27243);
- the sharpest open question is whether the **free Fisher information decreases under a channel's conditional
  expectation** — nobody has answered it in the sources read.

The owner's open decisions are in the mandate §8; the ranked problems are in the dossier §1.4.
## Reproduce

`bash scripts/verify-all.sh` re-checks every measured claim in `29-verification-conformance.md` from
published artefacts — no build, no network, no private key. `REPRODUCE.md` covers both tiers, including how to
rebuild the zword side. CI runs the same script on every push.

## Status

35 documents on disk. Every leg has landed. The build phase opened 2026-12-23: the owner's three
gated decisions are settled (`docs/strategy/33-join-design.md`), and steps 0–5 of the next-phase brief are
built outside this workspace: the format layer and the MCP server are in `SuperInstance/zword-receipts`
(`docs/strategy/37-...`, `docs/strategy/38-...`) and are published on crates.io as `zword-receipts`
0.2.0 and `zword-receipts-mcp` 0.1.0.

Every document is citation-tagged, and `python3 .scratch/cite_check2.py` machine-checks them. Current state:
**1,802 resolvable citations point at the cited file and line, and none is out of range.** 139 point at
repositories that are not cloned here — their load-bearing lines were verified through the GitHub API
instead. 19 are ambiguous (a bare filename that matches several files and cannot be resolved), and **44 are
`BASENAME_GUESS`**: a citation written as a bare filename that happens to match one candidate, so it resolved
but was under-specified. Those are listed by the auditor and should be written out in full.

That last bucket exists because **the outside test caught a real defect in the auditor itself.** Its
basename fallback returned whichever candidate `os.walk` yielded first, so the same citation resolved to a
different file on a clean checkout than on the workstation — a clean CI run reported 4 out-of-range citations
where the workstation reported 1. Two of them were genuinely wrong targets: `lib.rs:211-245` in
`03-quilt-ecosystem.md` means `quilt-rust/crates/quilt-polyformalism/src/lib.rs`, not `zword/gui/src/lib.rs`,
and `local_session.rs:1381-1384` in `15-supply-chain-and-security.md` means the 2,031-line
`src/bin/zword_mcp/local_session.rs`, not the 268-line `tests/local_session.rs`. Both are now written out, the
fallback is sorted and deterministic, and CI fails if any citation is out of range. The efficiency doc
additionally had 17 line numbers corrected by hand after every claim was confirmed present, and two test-count
figures were reconciled across three docs after the lead re-measured them.

**Nothing in these documents has been reviewed by Casey yet.** Treat every conclusion as provisional. He has
settled three of the six open decisions — the receipt format (all of them, switchable per project), the
licensing, and who must verify receipts (anyone with the chain file and the producer's public key; verification
writes a row; sealed is a valid tier) — and the licence sweep has run: **187 MIT licences written and verified**, 94 repos held on purpose
(`docs/superinstance/06-licence-sweep-review.md`).

Nothing was built for the fleet, and both upstream clones are untouched. This workspace is published at
`SuperInstance/zword-research`; the build tree, the four pinned vendor clones, every private key and two
host-personal probe files are excluded on purpose (`REPRODUCE.md` § "What is deliberately not in this repository").
