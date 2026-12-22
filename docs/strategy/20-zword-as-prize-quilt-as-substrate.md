# zword is the prize; Quilt is the substrate it is missing

> Author: lead (Mavis) · Date: 2026-12-20 · Status: **proposal, not a decision**
> Thesis (Casey Digennaro, 2026-12-20): "zword is the prize because quilt is the substrate it's missing."
> Sources: `upstream/zword` @ `1d2f55f`, `upstream/nomodem` @ `894ad5b`, read-only GitHub API as SuperInstance
> (2026-12-20/21), and this workspace's `docs/zword/*`, `docs/superinstance/02-conventions-and-culture.md`,
> `docs/superinstance/03-quilt-ecosystem.md`, `docs/nomodem/31-nomodem-efficiency.md`. Nothing was built; no
> repository was modified.
> Tags: **[VERIFIED]** read from the artifact this session · **[DOCUMENTED]** stated by a README/doc only ·
> **[INFERRED]** reasoned from evidence · **[UNVERIFIED]** not checked.

---

## 1. The thesis, stated so it can be wrong

**Claim.** zword is a strong analysis *backend* wearing a thin *frontend* (CLI, MCP, GUI preview). It has no
substrate: nothing that makes its results addressable, composable and verifiable by a second party. The Quilt
fleet is a substrate with no heavy backend. Put them together and each supplies what the other lacks.

**What would falsify it, and how each test came out:**

| Test | Result | Evidence |
|---|---|---|
| zword already has the substrate pieces | **Partly true.** Receipts, provenance documents, a crash-safe claim journal and per-call budgets all exist — but they are per-installation, local and unchained | `src/capsule.rs:115`, `src/decomp_store.rs:743-745`, `src/sweep/in_flight.rs:7-20`, `src/onecall.rs:267-268` |
| zword has tamper-evident evidence | **False.** No hash-chain or Merkle construct exists anywhere in `src/` | grep `hash_chain\|prev_hash\|chain_hash\|merkle` over `upstream/zword/src` → **0 matches** [VERIFIED] |
| The substrate exists in the fleet | **True, and stronger than expected** — a canonical receipt-chain format with a spec, a zero-dependency verifier covering 14 dialects, a signed MCP receipt organ, and a Rust `CellLedger` | `quilt-stone/STONE-SPEC.md:3-6`, `quilt-stone/README.md:29`, `quilt-mcp-receipts/README.md:13-39`, `quilt-rust/packages/core/src/ledger.rs` |
| …but it is wired into a running engine | **False.** The Rust ledger is "not yet wired into engine evaluation"; the TypeScript core has no ledger at all | `quilt-rust/docs/cell-ledger.md:10-12`; `docs/superinstance/03-quilt-ecosystem.md` |
| Something in the family already does binary analysis | **False.** `quilt-elf` is Cloudflare Workers housekeeping, not ELF — and an exhaustive sweep of all 351 Quilt-family repos found no binary-analysis, decompilation, disassembly, RF or firmware-RE repo | `quilt-elf/README.md:1-3,25-27`; `docs/superinstance/04-quilt-component-catalog.md` [VERIFIED] |
| The seam is affordable | **[UNMEASURED].** Nobody has measured a receipt against a real sweep | — |

**The refined claim this doc defends.** The fleet's own house law is: **"a receipt without a chain is a rumor"**
(`quilt-stone/STONE-SPEC.md:28`). By that definition zword's receipts are rumors — it seals and hashes records,
but nothing links them, so no one can re-derive a result from genesis. The substrate that would turn them into
evidence **already exists in the fleet**. What is missing is not the substrate; it is the join.

---

## 2. The prize, in one page

| What | Fact | Source |
|---|---|---|
| Licence | Apache-2.0 | `Cargo.toml:13` [VERIFIED] |
| CLI | **157** commands in one flat Clap enum; **115** documented, **42** not | `src/main.rs:821-2403`; `docs/zword/12-cli-and-mcp.md` |
| MCP | **171** tools, protocol `2025-06-18`; the `compact` set is 22 | `docs/zword/12-cli-and-mcp.md`, `docs/zword/16-build-and-run.md` |
| One analysis path | CLI and MCP both call the same 7 one-call tools | `src/onecall.rs:6861` |
| Sweep tools | 6 tools defined as `#[tool]` methods **outside** `TOOL_GROUPS`; only 4 of 6 exist in a read-only capsule | `src/bin/zword-mcp.rs:633-731`, `:9929-10084`, `:735-751` |
| Capsule | "Bounded experiment", ~4,923 lines; a record container that seals, hashes, restores and serves sweep records — it never runs the analysed binary; emits a `Receipt` and can record that *this installation* produced it | `src/capsule.rs:1`, `:115`, `:1162`, `:1167`; `docs/zword/15-supply-chain-and-security.md` |
| Provenance | Decompilation output carries a provenance document into the store | `src/decomp_store.rs:743-745` |
| Crash safety | A sweep marks each candidate in a `.journal` file before it starts and clears it when it ends; a stale journal is treated as abandoned | `src/sweep/in_flight.rs:7-20`, `:45` |
| Budgets | Per-call wall clock (default 2,000 ms, max 600,000 ms) and per-reply bytes with an explicit refusal plus a `next_call` cursor | `src/onecall.rs:267-268`; `src/bin/zword_mcp/page_budget.rs:14-33`; `decompile_budget.rs:75-82` |
| Security posture | No outbound network code at all; MCP HTTP is off by default, loopback-only, bearer token with constant-time compare; the **CLI runs without** the isolation layer the MCP server uses | `docs/zword/15-supply-chain-and-security.md` |
| Measured here | Release build 6:23 wall / 7.58 GiB peak RSS; sweep of `/bin/bash` = 2,953 functions, 0 failed, 2.36 s, 116.5 MiB; 20 CLI calls 0.003–0.358 s | `docs/zword/16-build-and-run.md` |
| Known cautions | CI runs **no** benchmark; the README timing table matches no committed artifact; three different readability tallies exist; "42×" is cross-day; the radare2 comparison measured zword 0.1.0 | `docs/zword/14-claims-audit.md` |
| Coverage holes | Xtensa is ELF-only; RV32 decodes but is not lifted; R5900 decodes with no lift; no Rust v0 demangling | `docs/zword/13-formats-and-isas.md` |

---

## 3. What the prize is missing

**G1 — Evidence is not verifiable by a second party.** [VERIFIED] A capsule receipt records that *this
installation* produced a result (`src/capsule.rs:1167`), and the capsule seals and hashes the records it holds.
But nothing **chains** receipts: no `prev_hash`, `chain_hash` or Merkle construct exists in `src/` (0 matches).
A second agent, or an auditor, cannot re-derive a result from genesis — which is precisely what the fleet's
receipt-chain law requires (`quilt-stone/STONE-SPEC.md:28-31`).

**G2 — Work is not addressable after the call.** [VERIFIED] The store defaults to `.zword` *relative to the
current directory*; the per-user state directory (installation key, session registry) is a different thing and
the MCP server writes it outside `--store` (`docs/zword/12-cli-and-mcp.md`, `docs/zword/16-build-and-run.md`).
An interrupted sweep leaves a claim journal, not a named unit of work another agent can pick up.

**G3 — No composition model.** [VERIFIED] 171 tools sit in a flat list; the six sweep tools are outside the
grouping (`src/bin/zword-mcp.rs:633-731`); the `compact` default (22) disagrees with the server's own
`--tools` default of `all` (`src/bin/zword-mcp.rs:970`). The only declared edge between two analyses is a
paging cursor.

**G4 — No scheduler that knows about cost.** [VERIFIED] Budgets are per call — milliseconds and reply bytes —
not per goal. Nothing in zword knows about quota, priority, or whether a human is waiting. `quilt-elf` already
implements that shape of scheduling (`quilt-elf/README.md:25-27`).

**G5 — Reproducibility is opt-in and manual.** [VERIFIED] No benchmark runs in CI; the executed-replay step is
opt-in in the scorecard harness (`benchmarks/scorecard/run.py:260-261`, `:535`); the gate binaries and the
frozen Ghidra reference are not committed (`docs/zword/14-claims-audit.md`).

**G6 — Blind spots are not recorded as results.** [INFERRED] Xtensa firmware without an ELF, RV32 and R5900
beyond decode, Rust v0 symbols: a run that cannot see these returns a partial answer, but nothing records *what
this run could not see* as a first-class output. The fleet's own convention is the opposite — `UNMEASURED` is
never zero (`docs/superinstance/02-conventions-and-culture.md`).

---

## 4. What the substrate already has

| Asset | Evidence | Gap it closes |
|---|---|---|
| **The receipt format.** `STONE-SPEC.md` is "Task 26-b, canonical": row kinds, field normalisation, genesis conventions, exact serialisation per dialect, verification contract | `quilt-stone/STONE-SPEC.md:3-6`, `:35-40` [VERIFIED 2026-12-20] | **G1** |
| **The verifier.** `stone.mjs` — zero dependencies, ESM: `fnv1a64`, `rowHash`, `sealChain`, `verifyChain`, `detectAlg`, `canonicalJSON`, `sha256Hex`, 14 dialects; `verify_all.mjs` discovers and verifies every chain in every sibling repo and cross-checks each verdict against that repo's own verifier | `quilt-stone/README.md:29-33`; repo description claims 42/42 sibling chains verified [VERIFIED / claim]. **Caveat measured 2026-12-21:** from a clean clone it scans 1 repo, verifies 5/6 chains, and prints `CONFORMANCE GREEN` — which means agreement with local verifiers, not that every chain verified (`docs/strategy/26-receipt-cost-measurement.md` §6) | **G1** |
| **The MCP organ.** `quilt-mcp-receipts` exposes the chain over MCP stdio with exactly three tools — `read_receipts` (never skips an unparseable line silently), `verify_chain` (re-derives from genesis, fail-closed), `append_receipt` (client signs; server validates structure → seq → prev → id → sig). Named errors: `E_SEQ_MISMATCH` covers replay, `E_PREV_MISMATCH` a broken link | `quilt-mcp-receipts/README.md:13-39` [VERIFIED] | **G1/G3** — a shape zword's 171 tools could adopt |
| **The primitives.** Eight recurring primitives across 47 repos, including RECEIPT `{seq, prev, body, id}` (+sig), CHAIN/REPLAY ("replay ≡ live state; tamper localises to the exact row"), PROJECTION (`stateAt`, `diff`, `flowMap`, rewind), SEAL/GATE and FOLD | `quilt-atlas/seed-dna/seed-dna-catalog.md:20-29` [VERIFIED] | **G1/G2/G3** |
| **Two signature constants.** Canary `fnv1a64("café Δ 日本語") = 0x024a555471370b18d`, pinned byte-exact across Python/TS/Rust/C#/Julia; the organ triple `{hash, manifestHash, seq}` under HMAC-SHA256 | `quilt-atlas/seed-dna/seed-dna-catalog.md:31-38` [VERIFIED] | **G1** — a portable hash convention already exists |
| **Time as a dimension.** `quilt-chrono` — an append-only ledger over a small reactive cell core with projections and rewind ("the spreadsheet with a playhead") | repo description [VERIFIED 2026-12-20] | **G2** |
| **The Rust ledger.** `CellLedger` — per-cell, append-only, hash-chained, double-entry; the empty chain's hash commits to the cell id and genesis state; `ChainAudit` walks and recomputes every seal | `quilt-rust/packages/core/src/ledger.rs:3`, `:41-44`, `:72-73`, `:468`; 50,148 B [VERIFIED] | **G1** |
| …but it is a prototype | "working prototype (pure data structure + serde, 16 unit tests). **Not yet wired into engine evaluation**" — `quilt-rust/docs/cell-ledger.md:10-12` | the caveat on G1 |
| Cell kinds with an `effects` field: effectful cells "can declare what they did" | `quilt/packages/core/src/types.ts:146-159` [VERIFIED] | **G1/G3** |
| Five opcodes with laws — BIND idempotence, LINK transitivity, EFFECT associativity, VIEW purity, TICK monotonicity. (The same header says "The 5 laws" but lists a sixth, FORGET completeness, at `:24`.) | `quilt-rust/crates/quilt-polyformalism/src/lib.rs:17-24`, `:72-76` [VERIFIED] | **G3** |
| `beam-quilt` seam protocol in Python (`quilt-engine`, v0.3.1, 96 tests, CC1 audit F1–F6) | `docs/superinstance/03-quilt-ecosystem.md` | **G2/G3** |
| `agent-inbox` — inbox → claimed/<worker-id>/ → done/<task>/; results are commits | `docs/superinstance/02-conventions-and-culture.md` | **G2** |
| `quilt-elf` — daily-limit-aware background scheduling, throttles when the user is busy | `quilt-elf/README.md:25-27` [VERIFIED] | **G4** |

---

## 5. The seam: five concrete joins

Each join is a small experiment, not a product. None has been built.

1. **A sweep slice becomes a receipt row.** `run_sweep_slice` writes one row in the stone format:
   `{seq, prev, body, id}` with `body` = artifact digest, semantic profile, `PassSet`, candidate count,
   outcome. *Proves:* a sweep result that a stranger can re-derive. *Cost:* canonical JSON plus one hash —
   zword already emits exactly one JSON document per call.
2. **A capsule receipt becomes a signed receipt.** zword's `Receipt` (`src/capsule.rs:115-136`) and its
   "this installation produced it" write — `produced_here` (`:1169-1172`) registers the capsule seal in the
   per-user state registry and sets `Receipt.provenance`, which is computed at reply time rather than stored in
   the capsule — map onto `append_receipt`, where the client signs and the server validates fail-closed (`quilt-mcp-receipts/README.md:34`). *Proves:* "this installation produced
   this" becomes "this cell did this", checkable by a different installation.
3. **Paging becomes LINK.** The `next_call` cursor (`decompile_budget.rs:75-82`) is an edge; a sheet whose
   cells are functions and whose links are caller/callee edges is a Quilt sheet. *Proves:* an agent can ask what
   changes downstream of a re-run.
4. **Tool groups become cell kinds.** `TOOL_GROUPS` (`zword-mcp.rs:633-731`) plus the six stray sweep tools
   become declared capability cells; the compact/all split becomes a VIEW. *Proves:* a capability model for 171
   tools.
5. **Budgets become scheduling.** Per-call budgets (`onecall.rs:267-268`) plus `quilt-elf`'s quota awareness
   give a reversing job a sense of its own cost. *Proves:* G4.

---

## 6. What Quilt does not have (the street runs both ways)

- **No binary-analysis component exists in the family.** [VERIFIED 2026-12-20] `quilt-elf` is Cloudflare Workers
  housekeeping; `quilt-nomad` is a Nomad control plane; `quilt-ai` is AI cells; `quilt-rag` is a RAG runtime;
  `quilt-swarm` and `quilt-core-os` carry the literal empty description prefix "Quilt ecosystem component: ".
  zword would be the first heavy-compute backend capability in the ecosystem. An exhaustive sweep of all
  **351** Quilt-family repos (atlas family ∪ `quilt*` name prefix) confirms it: the only embedded work is
  `quilt-esp32`, a runtime port that ships prebuilt `.bin` images it *runs* rather than analyses
  (`docs/superinstance/04-quilt-component-catalog.md`).
- **The substrate would have to be wired, not adopted.** The Rust ledger is in no engine
  (`docs/cell-ledger.md:10-12`); the TypeScript core has zero ledger or receipt code.
- **The receipt chain has been re-implemented at least 12 times in two contradicting hash dialects** — the
  wave-66 census found fnv1a-64 "canary" against sha256 "custody", with the tamper battery re-proven about eight
  times (`quilt-mcp-receipts/README.md:43-45`). A join must therefore carry several dialects and select per
  project rather than pick one globally (Casey, 2026-12-21).
- **Version skew.** In-tree core 0.4.0, last published 0.3.3, README badge 0.3.4
  (`docs/superinstance/03-quilt-ecosystem.md`).
- **"Cell kind" means four different things** — 9 in the TS core (`types.ts:150-159`), 8 in the Rust port, 5
  opcodes in polyformalism, 13 design kinds in `quilt-schema.json:135`. Any join must name which one it means.

---

## 7. Risks, and where the thesis is weakest

- **R1 — The Rust ledger is a prototype** (`docs/cell-ledger.md:10-12`). *Mitigation:* treat `stone.mjs` and
  `STONE-SPEC.md` as the format, and the Rust ledger as an alternative implementation.
- **R2 — The "missing substrate" claim is weaker than it sounds.** zword already has receipts, provenance, a
  journal and budgets. The real gap is **verifiability and addressability**, not existence. Any proposal that
  says "zword has no receipts" is wrong on the facts.
- **R3 — Licensing is unresolved in both directions.** zword is Apache-2.0 (`Cargo.toml:13`); `quilt` is
  Apache-2.0; NoModem is AGPL-3.0 with srsRAN AGPL-3.0 and esp-sdr GPL-3.0-or-later parts. And the three most
  relevant substrate repos — **`quilt-stone`, `quilt-mcp-receipts`, `quilt-chrono` — report no licence at
  all** [VERIFIED 2026-12-20 via the GitHub API]. The catalog puts it in context: of 264 `quilt*`-prefixed
  repos, **only 6 carry a GitHub-detectable Apache-2.0 licence and 162 have no licence file at all**, so the
  ecosystem README's "Apache 2.0 across the family" does not hold
  (`docs/superinstance/04-quilt-component-catalog.md`). **Settled and executed 2026-12-21.** Casey attested
  that agent-authored commits are his, chose **MIT**, and the sweep wrote and verified **187 `LICENSE` files** —
  including `quilt-stone`, `quilt-mcp-receipts` and `quilt-chrono`. **The Q2 blocker is gone**: the substrate is
  now legally joinable from Apache-2.0 code. 94 repos were held on purpose — 30 forks (upstream governs, and
  `rune-quilt` forks a GPL-3.0 upstream), 60 carrying a licence file GitHub cannot detect, and 4 declaring
  Apache-2.0 in a manifest (`docs/superinstance/06-licence-sweep-review.md`).
- **R4 — Two state locations.** The MCP server writes an installation key and a session registry outside
  `--store`; a substrate that assumes one store will be surprised (`docs/zword/16-build-and-run.md`).
- **R5 — The worked target cannot be run here.** NoModem ships no prebuilt firmware and no releases, ESP-IDF is
  not installed, and transmit is off by policy (`docs/nomodem/31-nomodem-efficiency.md`).
- **R6 — Cost is [MEASURED 2026-12-21].** Sealing one lean receipt row per candidate across a full
  `/bin/bash` sweep (2,953 rows) costs **22.52 ms — 0.95 %** of the 2.36 s sweep. zword's page JSON survives
  stone's `canonicalJSON` losslessly. The rule it produces: carry a digest, not the payload — a row carrying
  the 4.2 KB slice costs ~20× more. Full method and limits in `docs/strategy/26-receipt-cost-measurement.md`.

---

## 8. Three ways to start

| Option | What it is | Proves | Cost |
|---|---|---|---|
| **A. Thin seam** | Emit zword results in the stone row format (JSON in, row out); no engine, no signing | J1, J3 | Lowest; no new dependency |
| **B. Receipts first** | Write sweep slices and capsule receipts as chained rows, verify with `stone.mjs`, and expose `read_receipts`/`verify_chain`/`append_receipt` next to zword's MCP tools | **G1** — the load-bearing claim | Medium; needs canonical JSON, a format layer selectable per project, and a licence text |
| **C. Sheet first** | Model a target as a sheet (functions = cells, xrefs = LINKs) and drive zword through MCP from an engine | G2, G3 — the whole thesis | Highest; needs an engine that is real today |

**Recommendation: B, then A.** The thesis stands or falls on verifiability (G1), and B is the smallest
experiment that could *falsify* it: if chaining a sweep slice costs more than the sweep, or the canonical form
cannot carry zword's payloads, or the licence question blocks the dependency, the substrate story needs a
different shape. C should wait until B has a number.

**Constraint from Casey, 2026-12-21.** The join is not one dialect. It must emit stone, `qmr1`/`qmr2`,
`CellLedger` or a clean-room equivalent, switchable per project, because a clean-room format is sometimes
required and mesh-with-other-work is sometimes required. That turns the format choice from a design decision
into a configuration surface, and it is the one requirement B must satisfy from the first commit.

---

## 9. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| zword is Apache-2.0 | [VERIFIED] | `Cargo.toml:13` |
| 157 commands, 115 documented, 42 undocumented | [VERIFIED by leg] | `src/main.rs:821-2403`; `docs/zword/12-cli-and-mcp.md` |
| 171 MCP tools; compact = 22; six sweep tools outside `TOOL_GROUPS` | [VERIFIED by leg] | `src/bin/zword-mcp.rs:633-731`, `:970`, `:9929-10084` |
| Capsule emits a `Receipt`, seals and hashes records, never runs the target | [VERIFIED] | `src/capsule.rs:115`, `:1162`, `:1167`; `docs/zword/15-supply-chain-and-security.md` |
| Decompilation provenance document | [VERIFIED] | `src/decomp_store.rs:743-745` |
| Sweep claim journal, `.journal` suffix | [VERIFIED] | `src/sweep/in_flight.rs:7-20`, `:45` |
| Per-call time and reply-byte budgets | [VERIFIED] | `src/onecall.rs:267-268`; `src/bin/zword_mcp/page_budget.rs:14-33` |
| **No** hash-chain or Merkle construct in zword `src/` | [VERIFIED] | grep `hash_chain\|prev_hash\|chain_hash\|merkle` → 0 matches |
| "A receipt without a chain is a rumor" | [VERIFIED] | `quilt-stone/STONE-SPEC.md:28-31`; `quilt-stone/README.md:23` |
| STONE-SPEC is canonical; `stone.mjs` is the reference verifier (14 dialects) | [VERIFIED] | `quilt-stone/STONE-SPEC.md:3-6`; `quilt-stone/README.md:29` |
| `quilt-mcp-receipts`: 3 tools, signed rows, fail-closed validation | [VERIFIED] | `quilt-mcp-receipts/README.md:13-39` |
| Eight primitives incl. RECEIPT and CHAIN/REPLAY | [VERIFIED] | `quilt-atlas/seed-dna/seed-dna-catalog.md:20-29` |
| Canary `fnv1a64("café Δ 日本語") = 0x024a555471370b18d` | [VERIFIED] | `quilt-atlas/seed-dna/seed-dna-catalog.md:33-35` |
| `CellLedger` append-only, hash-chained, double-entry, 50,148 B; not wired | [VERIFIED] | `quilt-rust/packages/core/src/ledger.rs:3`, `:41-44`, `:468`; `docs/cell-ledger.md:10-12` |
| 9 cell kinds; effectful cells declare `effects` | [VERIFIED] | `quilt/packages/core/src/types.ts:146-159` |
| 5 opcodes and their laws | [VERIFIED] | `quilt-rust/crates/quilt-polyformalism/src/lib.rs:19-23`, `:72-76` |
| `quilt-elf` is not an ELF tool | [VERIFIED] | `quilt-elf/README.md:1-3`, `:25-27` |
| `quilt-stone`, `quilt-mcp-receipts`, `quilt-chrono` report no licence | [VERIFIED] | GitHub API, 2026-12-20 |
| zword builds and runs; sweep numbers | [VERIFIED by leg] | `docs/zword/16-build-and-run.md` |
| Claims-audit cautions | [VERIFIED by leg] | `docs/zword/14-claims-audit.md` |

---

## 10. Open questions for Casey

1. ~~**Which receipt format is the intended one**~~ — **settled 2026-12-21: all of them, switchable per project.**
2. ~~**May an Apache-2.0 project depend on `quilt-stone` or `quilt-mcp-receipts`?**~~ — **settled 2026-12-21: yes,
   permissive licences are being added.** The licence text and sweep scope remain open.
3. **Which runtime is the substrate** — the TypeScript core (what runs today) or `quilt-rust` (which owns the
   ledger)?
4. **Which direction is the product** — zword as a Quilt capability, or Quilt as zword's evidence layer?
5. **Who consumes the receipts** — a human reviewer, another agent, or an auditor? That decides whether the
   chain must be portable across installations or only across processes.
6. **Is the NoModem story in scope as a worked target**, given it cannot be run on this machine?

## 11. UNMEASURED

- ~~The cost of a receipt row against a real sweep (R6).~~ **Measured 2026-12-21:** 22.52 ms for 2,953 rows,
  0.95 % of the sweep (`docs/strategy/26-receipt-cost-measurement.md`).
- ~~Whether zword's JSON payloads survive canonical JSON without loss.~~ **Verified 2026-12-21:** yes, and
  canonicalisation is idempotent.
- Whether `stone.mjs`'s 14 dialects include one that fits zword's payloads, or a new dialect is needed.
- Whether `quilt-stone`'s claimed 42/42 conformance run reproduces from a clean checkout.
- Any behaviour of a Quilt engine with a heavy backend attached — no Quilt engine was run this session.
