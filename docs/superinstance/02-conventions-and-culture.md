# Conventions & culture — how Casey and the agent fleet actually work

> Leg: conventions-culture · Model: MiniMax-M3 · Date: 2026-12-20 (AKST) / 2026-12-21 (UTC) · zword SHA: 1d2f55f · Sources: GitHub REST API (read-only, authenticated as SuperInstance); `.scratch/atlas/` doc package (snapshot `atlas.json` `generated_at_utc: 2026-12-21T05:36:40.086Z`, `total_repos: 5352`); `superinstance-lab/worklog.md` (1613 lines); local `/home/proart/agent-inbox` clone @ `f9003acddb24aff755827948ddc303007d4cbadb` (2026-12-21T08:05:53Z, == origin/main); local seat inventory (PATH + `--version` only)
> Scope: the **working culture** — vocabulary, commit style, doc layout, epistemic rules, dispatch mechanism, roster, and the prohibitions a new agent inherits. It does **not** describe Quilt's runtime (leg `quilt-ecosystem`), zword's internals, or NoModem; those are separate legs.

**Reading conventions.** `[VERIFIED]` read directly from the artifact · `[DOCUMENTED]` stated by a README/docs file only · `[INFERRED]` reasoned from evidence · `[UNVERIFIED]` could not check. Repo short names (`quilt`, `quilt-atlas`, …) mean `github.com/SuperInstance/<name>`. `.scratch/atlas/docs_*.md` are a **local snapshot** of `quilt-atlas/docs/` (the snapshot's `docs_ONBOARDING.md` = `quilt-atlas/docs/ONBOARDING.md`, and likewise for the other five) whose own numbers describe the 2026-10-04 run (5,168 repos); the snapshot's `atlas.json` is the 2026-12-21 run (5,352 repos). Quoted source text is verbatim, except that a hard line break inside a quotation is shown as a single space.

---

## TL;DR

- `[VERIFIED]` **Work arrives as a claim, not a request.** A task is a file in `agent-inbox/inbox/`; the worker `git mv`s it to `claimed/<worker-id>/` with a commit `claim: <task> by <my-id>`. A rejected push means someone else won (`agent-inbox/PROTOCOL.md`).
- `[VERIFIED]` **Results are commits.** `done/<task>/result.md` must open with the literal word `DONE` or `BLOCKED`; "If it isn't pushed, it didn't happen" (`agent-inbox/README.md`, `PROTOCOL.md`).
- `[VERIFIED]` **Seats are booked, not found.** Shared boxes carry a markdown board (`schedule/<box>.md`); the row is `| lane | seat | from (UTC) | planned | check-by (UTC) | what |` and the booking commit is `book: <box> <seat> <lane>` (`agent-inbox/schedule/README.md`).
- `[VERIFIED]` **The hardest prohibition is about Casey himself**: "Casey's own sessions are his — never book them, never enter them" (`agent-inbox/schedule/README.md`).
- `[VERIFIED]` **"a number without a denominator is a slogan."** Score rows must declare a denominator, be pre-registered, keep claim kinds (CERTIFIED/ASSERTED/OBSERVED) un-averaged, and carry a re-derivable receipt chain (`score-table/README.md`).
- `[VERIFIED]` **Absence of data is UNMEASURED, never zero** (`quilt-atlas/docs_ENGINEERING-NOTES.md` invariant 3); empty CI lists render `— none —`.
- `[VERIFIED]` **Failures are booked, not buried**: "Book failures verbatim. M1's registered P2 FAIL is the layer's most-cited row" (`quilt-atlas/docs_DEVELOPER-GUIDE.md`).
- `[VERIFIED]` **Residuals are priced, not fixed.** The stability rule forbids unforced reclassification; the ~2% qthe adjective collision stays in `notes` (`quilt-atlas/docs_DEVELOPER-GUIDE.md`).
- `[VERIFIED]` **Studies and seed-DNA are append-only** — "never deleted or rewritten"; addenda go in new files or explicit Addendum sections (`quilt-atlas/docs_DEVELOPER-GUIDE.md`).
- `[VERIFIED]` **The dispatch unit is a numbered wave with lettered tasks** (`74-a`, `75-b`, `76-a`), each wave sealed by a keeper entry in `superinstance-lab/worklog.md`.

---

## 1. Vocabulary glossary

One line each. Every row cites the artifact that names it.

| Term | Meaning as the fleet uses it | Source |
|---|---|---|
| **lane** | A chat / agent stream that owns work and books seats; the unit of parallel push. | `agent-inbox/schedule/README.md` ("the owning chat/lane name (e.g. `chrono-tensor`)"); `superinstance-lab/worklog.md` headers ("Agent: general-purpose (SuperInstance fleet lane agent)") [VERIFIED] |
| **wave** | A numbered round of fleet work (wave 50, 66, 78) with a seal entry at the end. | `superinstance-lab/worklog.md`: "Task ID: 50 (wave 50 seal — keeper)" [VERIFIED] |
| **task id** | `<wave>-<letter>` (e.g. `74-a`, `55-c`, `76-a`) naming one unit of work inside a wave; carried in artifacts, commits and the journal. | `quilt-atlas/docs_DEVELOPER-GUIDE.md` ("Task IDs everywhere"); `quilt-atlas/docs_KNOWLEDGE-MAP.md` task lists [DOCUMENTED] |
| **seat** | An occupiable resource on a shared box: `zcode`, `mcode`, `claude-code`, `gpu`, `stage` (shared tmux watch stage), `box` (whole machine). | `agent-inbox/schedule/README.md`; `schedule/proart.md`, `schedule/oracle.md`, `schedule/jetson-orin.md` headers [VERIFIED] |
| **round** | A repeated pass of a fixed procedure with its own ledger and verdict (cell-lab round 3/4; a league round; a study round). No single canonical definition was found. | `quilt-atlas/docs_KNOWLEDGE-MAP.md` (CELL-LAB-ROUND3-72 / ROUND4-72); `agent-inbox` commit `79ce2f8a01` ("round 2 complete") [VERIFIED] (existence), [UNVERIFIED] (one shared definition) |
| **receipt** | A hash-chained, append-only record of an act: `{seq, prev, body, id}` (+ optional signature). | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 primitive 4 [VERIFIED] |
| **receipt chain** | The linked sequence of receipts; replay ≡ live state and tamper localises to the exact row. "a receipt without a chain is a rumor." | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 primitive 5; `quilt-stone/README.md` [VERIFIED] |
| **stone standard** | A *stranger* must be able to see what the fleet is and whether it is alive without trusting any lane's word. | `quilt-atlas/docs_ONBOARDING.md` ("per the stone standard a *stranger* should be able to see what this fleet is and whether it is alive without trusting anyone's word"); `quilt-atlas/docs_CTO-BRIEF.md` ("the account's stated stone standard") [DOCUMENTED] |
| **booked failure** | A negative result recorded as a first-class receipt instead of being patched into silence. | `quilt-atlas/docs_DEVELOPER-GUIDE.md` ("Book failures verbatim"); defined in `AI-Writings/situations/TRAINING.md` ("A scar is a booked failure") and `AI-Writings/essays/prompts/n4-what-counts-as-a-result.md` ("A booked failure is the one output that could not have been produced by pretending") [VERIFIED] |
| **honest residue** | The remainder that did not classify — reported as residue, not failure. | `quilt-atlas/docs_ONBOARDING.md` ("\"other\" is honest residue, not failure"); `research/fleet-state-report-2026-09-28.md` [VERIFIED] |
| **UNMEASURED** | The label for "not probed". Never a synonym for zero. | `quilt-atlas/docs_ENGINEERING-NOTES.md` invariant 3; `docs_DEVELOPER-GUIDE.md` ("Honest gaps stay visible") [VERIFIED] |
| **preregistration** | The kill condition / tolerance / denominator written and committed *before* a run, so the verdict cannot negotiate afterwards. | `AI-Writings/essays/prompts/n4-what-counts-as-a-result.md` ("Pre-register the kill condition before the run."); `score-table/README.md` rule table [VERIFIED] |
| **evidence tuple** | `classification[repo] = [family, stage, "kw1\|kw2", language]` — every assignment shows its work. | `quilt-atlas/docs_ENGINEERING-NOTES.md` invariant 2; `docs_DEVELOPER-GUIDE.md` [VERIFIED] |
| **cell** | A typed, addressable unit holding state + behaviour; in Quilt, "a value, a formula, a listener, an API call, an AI call, a sensor, a router, a program, or a vector store". | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 primitive 1; `quilt/README.md` [VERIFIED] |
| **sheet** | A JSON/YAML document of cells with dependencies; the unit of the Quilt runtime. | `quilt/README.md` ("A **sheet** is a JSON document of cells with dependencies") [DOCUMENTED] |
| **tile** | (a) An atomic knowledge unit that remembers every Q&A, tagged and versioned; (b) an image tile in the quilted-sheet pipeline. Distinct from a cell. | `cocapn/README.md` ("**Tiles** — atomic knowledge units that remember every Q&A, tagged and versioned"); `agent-inbox/schedule/jetson-orin.md` ("builds one quilted sheet + 512px tiles") [VERIFIED] |
| **fold** | Merge-order-independent combination of a knowledge set (commutative, associative, idempotent); also "derived state as a fold of the ledger". | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 primitive 8; `quilt-engine/README.md` [VERIFIED] |
| **crossing** | A threshold-crossing event — the canonical Quilt failure was listeners missing "the first real crossing of any threshold". | `quilt/packages/core/src/cells/formula.ts:202` (comment quoting the z.ai patch-9 symptom) [VERIFIED] |
| **booking** | A reservation of a seat for a planned window, written as a row on a box's board. | `agent-inbox/schedule/README.md` [VERIFIED] |
| **contract** | The governing identity/version under which an exchange happens; versions are specified in DESIGN notes and pinned by tests. | `quilt-engine/DESIGN-V03-contract-versioning.md`; `quilt-engine/README.md` ("the governing contract identity") [VERIFIED] |
| **JEV** | The fleet's judgment/decision substrate — cousin of TypeSafe's Jev and openJEV; used as a judge (Casper critic) and as a decision tier (idle gate). | `jev-quilt/README.md`; `AI-Writings/bots/casper-critic/casper_critique.py`; `zero-poc/README.md` [VERIFIED] |
| **SMPbot** | "Seed + Model + Prompt → Stable Output" — an architectural recipe for reproducible AI output. | `SuperInstance-papers/white-papers/06-SMPbot-Architecture-README.md` [DOCUMENTED] |
| **origin-centric** | Every agent sits at the centre of its own radar and measures proximity by interaction frequency; no god's-eye view, no central coordinator. | `SuperInstance/architecture/ORIGIN-CENTRIC.md` [DOCUMENTED] |
| **keeper** | The lane that owns the record and seals a wave; commits as "Z User" / "main (Super Z)". | `superinstance-lab/worklog.md` ("Task ID: 49 (wave 49 seal — keeper)"); `research/fleet-state-report-2026-09-28.md` ("internally called the \"keeper\"") [VERIFIED] |
| **body** | A compute locus with a location and a key — the laptop, the Oracle box, a Kimi worker, an Uno Q. Claims tasks, runs the tick, pushes receipts. | `git.pp/GLOSSARY.md` §Body [DOCUMENTED] |
| **tick** | The mechanical spine of a body: claim, run, receipt. One task per tick; the push is the lock. | `git.pp/GLOSSARY.md` §Tick [DOCUMENTED] |
| **ROM** | The agreed immutable recipe store — a repo at a commit; both sides agree and the channel carries only pointers. | `git.pp/GLOSSARY.md` §ROM [DOCUMENTED] |
| **projection / nexus** | A read-only deterministic view over the chain; the reverse index (hash → coordinates). | `git.pp/GLOSSARY.md` [DOCUMENTED] |
| **demarcation** | The first-class act of deciding where to stop decomposing and marking that boundary, with a timestamp. | `git.pp/GLOSSARY.md` §Demarcation; commit `6fbbc92958` ("glossary: demarcation as first-class act") [VERIFIED] |
| **canary** | `fnv1a64("café Δ 日本語") = 0x024a555471370b18d`, pinned byte-exact across Python/TS/Rust/C#/Julia — it guards source portability. | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 [VERIFIED] |
| **organ triple** | `{hash, manifestHash, seq}` under HMAC-SHA256 — the custody seal that guards history. | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 [VERIFIED] |
| **seal / gate** | Fail-closed, named-error checkpoints over the organ triple. | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 primitive 7 [VERIFIED] |
| **fail-closed** | On any error the instrument stops rather than guessing; partial work is never committed as complete. | `quilt-atlas/docs_ENGINEERING-NOTES.md` invariant 6; `quilt` commit `5bec4da3` ("fail-closed credential key-scan") [VERIFIED] |
| **byte-identity** | The standard of inertness: if an intervention should not touch a healthy case, the treated and untreated runs must produce the same bytes. | `AI-Writings/essays/prompts/n4-what-counts-as-a-result.md` [VERIFIED] |
| **dispatch lane** | A sub-lane handed a bounded task by the keeper; it may hit a context deadline and hand back ("dispatch lane hit context deadline; adopted + audited by main"). | `superinstance-lab/worklog.md` Task IDs 23-a / 23-b [VERIFIED] |
| **compose-don't-clobber** | When parallel lanes push at once, merge composition rather than overwrite — the fleet's answer to concurrent writes. | `superinstance-lab/worklog.md` (wave 50 census: "live push burst from parallel lanes observed DURING the session … compose-don't-clobber adopted") [VERIFIED] |
| **resume-first law** | On restart, audit and reproduce the prior incarnation's registration chain before doing new work. | `superinstance-lab/worklog.md` (wave 62-b entry: "Resume-first exercised again") [VERIFIED] |
| **two-reader rule** | No chain may be verified by a single repo — a "verification monoculture" is refused. | `research/fleet-state-report-2026-09-28.md` [DOCUMENTED] |
| **counterpoint** | The casting constraint: a pipeline must not run two models of the same family in parallel ("no parallel octaves"). | `casting-call/README.md` [DOCUMENTED] |
| **cast()** | The casting step the pipeline calls before each stage to choose which model plays which role. | `casting-call/README.md` ("The pipeline calls `cast()` before each stage") [DOCUMENTED] |

---

## 2. Commit conventions

### 2.1 Verbatim subjects (all ≤ 200 chars)

| # | Subject (verbatim) | Repo | SHA | What it models |
|---|---|---|---|---|
| 1 | `version: unified 0.4.0 across all five packages (NOT published)` | `quilt` | `108909debe29272825b77fa8bd568873bae2d6ad` | Scope prefix + a parenthesised honesty flag in the subject itself. |
| 2 | `hygiene: license fields, range alignment, error contract pinned; rubygems workflow fixed` | `quilt` | `ab1a84dc661d6927daec013d46d171a3dce12670` | Three semicolon-separated clauses; "pinned" = the behaviour is locked by a test. |
| 3 | `fix(license): ship the full Apache-2.0 text, not the short notice` | `quilt` | `4f2f30cc41f323c9504b2ae33c19695f18213c2a` | Conventional-commit prefix plus a contrast ("not the short notice") that says what was wrong. |
| 4 | `seed: fail-closed credential key-scan pre-commit (fleet-hooks, wave 53)` | `quilt` | `5bec4da37d78acbd46dfcfb9b48eb9d719950c34` | Source repo **and wave number** in parentheses — the task id made visible at commit time. |
| 5 | `playtest class 12 (welded): read-set state version in the effectful cache key` | `quilt` | `0ccb514639543acf9d27373dd35e3df16897b06e` | Named test class + the one mechanism changed; "welded" marks a fix chosen as permanent. |
| 6 | `fix: RUSTSEC-2026-0333 was unreachable from below, so stop depending on the crate that carries it` | `quilt-rust` | `fa75a12a7d9a4a3ff1de723ab79b0d7abab57b17` | The *reason* and the *consequence* in one sentence, no ticket number needed. |
| 7 | `test: the shared canonical vectors, regenerated FROM THE NORMATIVE port (#16)` | `quilt-rust` | `a9d78ddeb43aee0d7e6ba54d111a37c6877c7592` | Caps for emphasis; states which port is authoritative. |
| 8 | `glossary: demarcation as first-class act` | `git.pp` | `6fbbc92958951f2c61370a21d25ff5002bccb9ba` | Vocabulary commits are first-class and named by the concept, not the file. |
| 9 | `E4: real Jev reads text-rendered grids; gates help but code should compute them` | `last-mile` | `cffa327024aa13632b4b6ef32977b63a1ccbb398` | Experiment id first; the second clause states the *conclusion*, not the activity. |
| 10 | `book: thor gpu neon-brass-wide (wave 1 heartbeat)` | `agent-inbox` | `700e09b9b885d2969988f9d5ac38a9ebfde531d4` | The board's own verbs become commit verbs: `book:` / `heartbeat` / `DONE:`. |
| 11 | `heartbeat 5 gemma-test-improve-perf (seat b): variant blocks done, quant arm gated, check-by 2026-12-21 06:00Z` | `agent-inbox` | `86df4510f3e65013129901c2b1220022e4909356` | Liveness commits carry the seat id and the next check-by timestamp. |
| 12 | `Rewrite README as educational walkthrough` | `holonomy-consensus` | `2447f1e368f95b4d2cdd818e2cf5a00875e91330` | An older register: imperative sentence-case, no prefix. Shows the convention tightened over time. |

For contrast, bot commits are formulaic and carry no prose: `ci: bump actions/checkout from 4 to 7 in the github-actions group (#44)` (`quilt` `1eaf45ec3bbea32ace259f2713491017629ab9bd`, dependabot) and `atlas: scheduled regen <YYYY-MM-DDTHH:MMZ>` (`quilt-atlas/docs_DEVELOPER-GUIDE.md`).

### 2.2 What the style tells a new agent

- `[INFERRED]` **One subject, one story.** Subjects are one clause or three short semicolon clauses; they name the *mechanism* (`read-set state version`, `contextKey() ignored call input`) rather than the file.
- `[INFERRED]` **The body is where the receipt lives.** Bodies state the failure symptom, the cause, the fix, and the exact verification output (e.g. `cargo audit -> exit 0`, `cargo test 34/34 + 2 doc tests`) — see `knowledge-vault-rs` commit `4830c22e5f6736eed2df5c686cb569d887059d6c` ("VALIDATION (local, rustc 1.98.1)").
- `[VERIFIED]` **Failures are stated in the same breath as fixes.** `quilt` `f3fbcbd8`: "… no other shipped code changes. publish-rubygems.yml remains chronically red on … its own pre-merge baseline (issue #33 documents, not caused by)." — the pre-existing red workflow is attributed to its own baseline, not to this change.
- `[VERIFIED]` **Scope prefixes are used loosely.** `fix`, `fix(ci)`, `fix(deps)`, `docs`, `ci`, `build(deps-dev)`, `seed`, `playtest`, `test`, `hygiene`, `version`, `publish prep`, `book`, `heartbeat`, `DONE:`. Treat the prefix as a hint, not a contract.
- `[VERIFIED]` **The wave/task id appears when it matters** — `(fleet-hooks, wave 53)`, `(seat b)`, `E4:`, `#16`.
- `[DOCUMENTED]` The house rule of thumb: "the bot commits `atlas: scheduled regen <ts>`; human lanes write descriptive messages with the task ID" (`quilt-atlas/docs_DEVELOPER-GUIDE.md`).

---

## 3. Documentation conventions

### 3.1 The README-with-receipts pattern

- `[VERIFIED]` The README carries **checkable claims, not adjectives**. `quilt/README.md` has a "Concrete proof" section whose first item is a runnable sheet, and its badges are pulled from real files (version from `packages/core/package.json`, tests 165). `quilt` commit `7c654371` ("front door: one true install path, working examples, TUI bin fix") rewrote the README flagship example and **executed** it.
- `[VERIFIED]` `quilt-pincher` made the pattern a pipeline: commit `fe7d95c962` — "ci: receipts-grade pipeline — named determinism spine canary, node matrix, build+pack gate, fail-closed publish (#16)".
- `[VERIFIED]` `quilt-engine/README.md` has a dated `Status` block (v0 built 2026-10-21, v0.1 same day, v0.2 built 2026-10-22) that links each version to a report file (`V02-REPORT.md`, `FIX-REPORT.md`, `CC1-AUDIT.md`).
- `[VERIFIED]` `git.pp/README.md` is framed as "the triad, privacy as topology, the test that never converges" (`git.pp` `15b3197887`) — doctrine plus the adversarial test.

### 3.2 File-naming patterns observed (12 repos sampled)

| Artefact | Where it appears | Purpose as used |
|---|---|---|
| `NOTES.md` | `agent-world/NOTES.md`, `git.pp/NOTES.md`, `agent-world/NOTE-FROM-DIRECTOR.md`, `casting-call/SEED_NOTES.md` | Chronological desk log: "One line per step: what I tried, what happened (the numbers, with the box state), what I decided next" (`agent-world/NOTES.md`); or a draft spec with "Honest limitations" and "Verification caveats" (`git.pp/NOTES.md`). |
| `AGENTS.md` | `Otherhere`, `zero-poc`, `cocapn` | The cold-start manual for an agent. `Otherhere/AGENTS.md`: "Read this before changing anything." `zero-poc/AGENTS.md`: "This document tells you everything you need to operate, extend, and explain this system … If something here is unclear, that is a bug in the docs." |
| `CLAUDE.md` | `Otherhere` only | Contains exactly `@AGENTS.md` — one source of truth, one pointer. |
| `CONTEXT.md` | `Otherhere`, `zero-poc` | Working memory of the agent itself (`zero-poc/AGENTS.md`: "**Memory**: `CONTEXT.md` (working memory), `MEMORY.md` (event log)"). |
| `docs/adr/` | `Otherhere/docs/adr/0001…0024`, `cocapn/docs/ADR-001-NEURAL-PLATO.md`, `ADR-002-SXC1-SPEC-SEAL-BINDING.md` | Numbered, append-only decision records; `Otherhere/AGENTS.md` routes to them ("`docs/adr/` records each decision"). |
| `DESIGN-V0N-*.md` | `quilt-engine/DESIGN-V03-contract-versioning.md`, `DESIGN-V04-fog-prediction.md`; `quilt/0001-room-as-cell-rfc.md`, `quilt/CANON.md` | Versioned design notes that the SPEC outranks ("Where anything in this repo and the SPEC disagree, the SPEC wins"). |
| `docs/` wave package | `quilt-atlas/docs/`: ONBOARDING, KNOWLEDGE-MAP, CTO-BRIEF, ENGINEERING-NOTES, DEVELOPER-GUIDE, USER-GUIDE | A six-file documentation set written as one wave (wave 69). `quilt-pincher` commit `e06112acbc`: "docs: wave-69 knowledge package — onboarding, user/dev/engineer/CTO guides, knowledge map + README router". |
| `RELEASE-vX.Y.Z.md` | `quilt` (v0.2.0/0.4.0/0.5.0/0.6.0), `quilt-rust/RELEASE-v0.2.0.md` | Release receipts. |
| `CHANGELOG.md` | `casting-call` | Conventional changelog. |
| `LICENSE` | Present in `quilt`, `quilt-rust`, `quilt-pincher`, `quilt-engine`, `knowledge-vault-rs`, `holonomy-consensus`, `Otherhere`, `zero-poc`, `cocapn`, `casting-call`, `score-table` | Apache-2.0 full text is the default (MIT in `holonomy-consensus`: commit `59a6c45b`). `quilt` ships per-package `LICENSE` copies plus `packages/core/LICENSE`. |
| `.github/workflows/` | `quilt` (ci.yml, publish-rubygems.yml), `quilt-rust` (ci.yml), `quilt-pincher` (ci.yml, publish.yml), `git.pp` (test.yml), `knowledge-vault-rs` (ci.yml, security.yml), `holonomy-consensus` (ci.yml), `quilt-atlas` (atlas.yml), `Otherhere` (ci/deploy/pages), `zero-poc` (react/telegram/think), `cocapn` (ci.yml). **Absent** in `agent-inbox`, `last-mile`, `quilt-engine`, `agent-world`. | The standing liveness receipt. `quilt-atlas/docs_DEVELOPER-GUIDE.md`: "The scheduled workflow is the standing regression harness." |

### 3.3 Generated blocks that must not be hand-edited

- `[VERIFIED]` `quilt-atlas/README.md` carries a machine-owned block between `<!-- ATLAS:BEGIN ... ATLAS:END -->`. `quilt-atlas/docs_ONBOARDING.md`: "**Do not hand-edit inside `<!-- ATLAS:BEGIN ... ATLAS:END -->`.** The next scheduled run will replace whatever is between the markers. Prose above the block is yours; the block is the machine's."
- `[VERIFIED]` `atlas.json` is fully rewritten each run: "do not hand-merge diffs; regenerate instead" (`docs_DEVELOPER-GUIDE.md`). The local snapshot is 36k+ lines.
- `[INFERRED]` The generalisable rule: **generated regions are delimited and machine-owned; prose outside them is human-owned.** Any new generated block should follow the marker pattern rather than being silently overwritten.

### 3.4 Append-only discipline

- `[VERIFIED]` `quilt-atlas/docs_DEVELOPER-GUIDE.md`: "**Append-only**: studies and seed-dna chapters are never deleted or rewritten"; addenda live "in new files or explicit Addendum sections".
- `[VERIFIED]` `quilt-atlas/docs_ENGINEERING-NOTES.md` invariant 1: "The map only grows truer; nothing is deleted."
- `[VERIFIED]` `superinstance-lab/worklog.md` is itself append-only by task: each entry is `Task ID:` → `Agent:` → `Task:` → `Work Log:` → `Stage Summary:`.

---

## 4. Epistemic rules the fleet expects

### 4.1 What counts as a receipt

- `[VERIFIED]` A receipt needs **run id, sha, timestamp and the exact command** (`score-table/README.md`, rule 4: "a row that cannot be re-derived is a story, not a measurement").
- `[VERIFIED]` A receipt needs a **chain**: "House law: **a receipt without a chain is a rumor.**" (`quilt-stone/README.md`). Chain rows are `{seq, prev, body, id}` (+sig); replay ≡ live state.
- `[VERIFIED]` The verification bar is **re-execution**: "**The fleet's trust layer. One append-only hash chain. Trust = re-execution.**" (`receiptd/README.md`).
- `[VERIFIED]` A receipt must declare its **denominator**: "every row declares its denominator — record count, participant count, corpus version … *a number without a denominator is a slogan*" (`score-table/README.md`).
- `[VERIFIED]` A receipt must **separate claim kinds**: "CERTIFIED / ASSERTED / OBSERVED … they are not the same kind of number and are never averaged together" (`score-table/README.md`).
- `[VERIFIED]` Gates are **three-valued**: "`-1, 0, +1`. INCONCLUSIVE is a first-class state — a gate that can't say UNKNOWN will lie to you" (`receiptd/README.md`). `score-table` renders the third state literally as `NOT_MEASURED`.
- `[VERIFIED]` Anchor replay is required before new sweeps: "**Replay your anchors exactly.** … If an anchor drifts, nothing downstream is evidence" (`n4-what-counts-as-a-result.md`).

### 4.2 How failures are booked

- `[VERIFIED]` "**Book failures verbatim.** M1's registered P2 FAIL is the layer's most-cited row; the honest-failure rule is what makes verdicts load-bearing" (`quilt-atlas/docs_DEVELOPER-GUIDE.md`). `studies/data/w74-m1-results.json` holds M1's pre-registered results *including* the booked FAIL (`docs_KNOWLEDGE-MAP.md`).
- `[VERIFIED]` The journal records honest FAILs inline: wave 49-a "honest FAIL P1 (0.948: world too easy, initial loss at floor)"; wave 50 "Honest scoreboard: 6 PASS / 3 FAIL (all three FAILs localize the same mechanism: memory-priors need a hard world) — P-G2d pre-queued as the falsifiable fix".
- `[VERIFIED]` A failed hypothesis is followed by a **falsifiable next step**, not a patch: the same P-G2d example; likewise "the residual lives in `notes`" for classifier residuals.
- `[VERIFIED]` Defects found in the fleet's own tooling are booked as lessons: `knowledge-vault-rs` `ab81a8d9` closes with "**METACOGNITION NOTE:** this repo's CI had six independent failure modes stacked on one another. The dependabot PRs that triggered this sweep were blamed for reds they did not cause."

### 4.3 What may never be claimed without measurement

- `[VERIFIED]` **Never zero for "not measured".** "Absence of CI data is UNMEASURED, never zero" (`quilt-atlas/docs_ENGINEERING-NOTES.md` invariant 3); "Never fabricate a number to fill a hole" (`docs_DEVELOPER-GUIDE.md`); empty workflow lists render `— none —`, not `0`.
- `[VERIFIED]` **Never "fail-closed" silently.** A run must die before writing a partial artifact: "the run dies before `writeFileSync('atlas.json')`, so a partial map is never committed" (`docs_ENGINEERING-NOTES.md` invariant 6).
- `[VERIFIED]` **Never a moving yardstick.** "a scoreboard that moves its yardstick is the fleet's own trick with new clothes" — a row whose tolerance or denominator changes after the run is FLAGGED (`score-table/README.md`).
- `[VERIFIED]` **Never a threshold chosen after the data.** "A threshold chosen after the data is not a threshold; it is a verdict walking backward to find justification." (`n4-what-counts-as-a-result.md`).
- `[VERIFIED]` **Never "roughly unchanged".** "Byte-identity is your standard of inertness. 'Roughly unchanged' is a story; spread = 0 is a result." (`n4-what-counts-as-a-result.md`).
- `[VERIFIED]` **Never a clean-looking row from a filtered log.** "**Log what the result doesn't require.** Counters of non-action — gates never opened, arms never run, runs that bailed and were flagged D — are the ballast that keeps the" (`n4-what-counts-as-a-result.md`).
- `[VERIFIED]` **Never a single-reader verdict.** The two-reader rule exists to kill a "verification monoculture" (`research/fleet-state-report-2026-09-28.md`).
- `[VERIFIED]` **Never a checksum called a chain.** `AI-Writings/bots/README.md`: "**10 logs, 328 rows, 0 with linkage.**" … "Do not keep calling a checksum a chain — the filename already borrows credibility the format cannot return."

### 4.4 The stability rule

- `[VERIFIED]` "The stability rule … **no unforced reclassification** — audited residuals (e.g. ~2% of desc-stage qthe matching 'canonical' as an adjective) are *priced, not fixed*" (`quilt-atlas/docs_ONBOARDING.md`).
- `[VERIFIED]` Rationale as recorded: "The stability rule (no unforced reclassification) won; the residual lives in `notes`. Tradeoff: permanent small imprecision, purchased stability." (`quilt-atlas/docs_ENGINEERING-NOTES.md`, design decision 2).
- `[INFERRED]` The stability rule is the general form of "don't churn the record to make it look better"; it applies to classifiers, family assignments, and published numbers alike. A change that *improves* a number still needs a receipt, because the number that moves is itself the evidence.

### 4.5 Re-check commands

```bash
# The atlas is the account's own receipt of its last run:
grep -m1 '"generated_at_utc"' .scratch/atlas/atlas.json
gh api repos/SuperInstance/superinstance-lab/contents/worklog.md --jq '.content' | base64 -d | grep -n "wave .* seal"
# The board state (live):
git -C ~/agent-inbox log -1 --format="%H %ad %s" --date=iso
sed -n '1,12p' ~/agent-inbox/schedule/proart.md
# A repo's doc surface:
gh api repos/SuperInstance/<repo>/contents -q '.[].name'
gh api repos/SuperInstance/<repo>/git/trees/HEAD?recursive=1 -q '.tree[].path' | grep -iE 'adr|design|notes|changelog'
```

---

## 5. How work reaches agents

### 5.1 agent-inbox — hooks and drops (the git-native task queue)

`[VERIFIED]` from `agent-inbox/README.md` and `agent-inbox/PROTOCOL.md`:

| Element | Exact convention |
|---|---|
| Queue | The repo is the queue; a commit is the claim; a push is the delivery. |
| Task file | `inbox/<nnn>-<slug>.md`, plain Markdown, **self-contained**. Header: `# <title>`, `to: <worker-id \| any>`, `from: <who dropped it>`, `created: <ISO-8601 UTC>`, then the directive, then `## Done when` (observable criteria), then `## Results to` → `done/<nnn>-<slug>/result.md` (+ artifacts beside it). |
| Claim | `git mv inbox/<task>.md claimed/<my-id>/<task>.md` → `git commit -m "claim: <task> by <my-id>"` → `git push`. A rejected push means someone claimed first: `git pull --rebase`, check the task is gone, pick another. |
| Work | One worker, one task at a time. Finish or explicitly release (`git mv` back to `inbox/`, commit `release: <task>`) before claiming another. Keep intermediate junk out of the repo — only the result and real artifacts get committed. |
| Deliver | `mkdir -p done/<task>`; write `result.md` + artifacts; `git mv claimed/<my-id>/<task>.md done/<task>/task.md`; commit `done: <task> by <my-id>`; push. |
| Result format | `result.md` starts with one line: **DONE** or **BLOCKED**, then the findings. "Blocked results say what is missing and who can unblock it." |
| Addressing | `to: any` — anyone may claim. `to: <worker-id>` — reserved; other workers leave it alone unless it sits unclaimed for 24h, then it is fair game "(note the steal in the claim commit)". |
| Known workers | `laptop` (ProArt WSL), `oracle` (Oracle ARM box), `prospector` (Kimi cloud). "New workers pick an id and start claiming." |
| Poll | `git pull --quiet; ls inbox/`; the CLI wraps it as `inbox poll`; `bin/worker-loop.sh` runs the whole cycle unattended wherever a `--work-cmd` exists. |
| Hard rules | 1. Task files are public work products — **never put secrets in them**; 2. a task file must be self-contained ("If the worker has to ask a clarifying question, the task file failed"); 3. claim before you work; 4. **Results are commits, not chat messages. If it isn't pushed, it didn't happen.** |

`[VERIFIED]` The hook per machine (`agent-inbox/INSTALL.md`): the laptop bot gains `hook: inbox` ("The Luceneer2026bot gains one hook: `hook: inbox`"); the Oracle box is driven by a 30-minute cron that surfaces tasks to Muse; the Kimi cloud worker ("prospector") polls on its own slow tick with none of the fleet's context — "which is the point".

### 5.2 Lanes and seats — the booking board

`[VERIFIED]` from `agent-inbox/schedule/README.md` ("Schedule: booking time on shared boxes", seeded 2026-10-27 by the chrono-tensor lane):

- **Row format**: `| lane | seat | from (UTC) | planned | check-by (UTC) | what |`. `lane` = the owning chat/lane name so a human or another lane can find the owner; `seat` = `zcode` / `mcode` / `claude-code` / `gpu` / `stage` / `box`; `planned` = honest duration estimate ("Planning the length is the point: it makes contention a decision instead of a surprise"); `check-by` = when you next verify the job is alive and report.
- **Booking**: append your row, commit `book: <box> <seat> <lane>`, push. A rejected push means someone booked first — "your plan changes, not theirs".
- **Release**: mark the row `DONE` (or delete it) in a follow-up commit. On overrun, append a `REBOOK` row **before** the planned end passes — "an expired booking with no heartbeat is presumed dead, and another lane may take the seat".
- **Exclusivity**: "**TUI seats and the stage are exclusive.** One driver at a time for `mcode`, `claude-code` interactive sessions, and the shared `muse/muse2` stage. (Casey's own sessions are his — never book them, never enter them.)"
- **Overlap**: "**Detached CLI lanes may overlap** (two `zcode -p` processes can share a box), but only when both are booked — contention must be visible and deliberate, never discovered."
- `[VERIFIED]` "**The GPU is a seat.** Book it like one, with a planned duration." Read-only audits are light but still book the box.
- **Ties**: "**First booking wins ties.** If two lanes need the same seat at the same time, the one already on the board keeps it; the other plans around it or negotiates through the user."
- **Box files**: "Boxes get a file when they get their first booking: `proart.md`, `jetson-orin.md`, `thor.md`, `oracle.md`." (All four exist in the local clone; `thor.md` is 69 KB and the live tail.)

### 5.3 The per-seat working directory ("fleet-*" pattern)

`[INFERRED]` from `agent-inbox/schedule/*.md` (`proart.md`, `oracle.md`, `jetson-orin.md`, `thor.md`): each seat runs in **its own directory, its own tmux session, and pushes its own branch** — never a shared checkout. Observed names:

- `fleet-` family (coordinator seats): `~/fleet-manager/` (with `run-manager.sh`), `~/fleet-docs`, `~/fleet-cc-stepup/`. The booking rows state the isolation explicitly: "~/fleet-manager/ only; no GPU, no TUI", "~/fleet-docs; no GPU, no TUI".
- `lane-<topic>` (worker seats): `~/lane-telltape-tutorial`, `~/lane-tenancy-tutorial`, `~/lane-trust-loop`, `~/lane-cfc-test`, `~/lane-wsp-team`, `~/lane-rd-art-z`.
- Named worktrees/branches: `~/stitch-v04-ws2` (branch `v04-ws2`), `~/stitch-v04-ws3` (branch `v04-ws3`), `~/stitch-c` (branch `stitch-c`), `~/gitpp-sign-work`, `~/gitpp-contest-work`, `~/jacquard-p11`, `~/jacquard-p11-seat/`, plus own-tmux lanes such as `lane-tt` and `lane-rd-z`.
- Rows record collisions as deliberate: "overlaps F13 deliberately (light; box memory is tight — 975 MB avail, swap full — lane yields if F13 needs the room)" (`jetson-orin.md`); "Detached CLI lane in ~/stitch-v04-ws3, no TUI/GPU use"; "both were detached CLI builds in separate clones, no shared seat was contended."

### 5.4 Casting — which model plays which role

`[DOCUMENTED]` `casting-call/README.md`: "**A living library of AI voices. Each model is an instrument. This is the score that knows which one to play, and when.**" It maps pipeline roles to models via a capability atlas (`ModelAtlas`, 16 models); `cast(role)` returns the model for the next stage; the `CastingDirector` also enforces "the counterpoint constraint (no parallel octaves)", provides what-if analysis for model swaps, and sets tempo ranges. Models "auditioned. They wrote 2,400+ pieces. They reviewed each other."

### 5.5 The journal — how waves and tasks are recorded

`[VERIFIED]` `superinstance-lab/worklog.md` (1613 lines, 86 `Task ID:` headers). Each entry is:

```
---
Task ID: 20-a
Agent: research-engineer lane (murmur-fleet, SuperInstance)
Task: E35 sleeper cell — probation-evasion attack + strategy transfer test

Work Log:
- … what was read, built, run, measured …
Stage Summary:
- … the verdicts, labelled S1/S2/S3/S4/S5, with numbers …
```

Task ids are `<number>` or `<number>-<letter>` (e.g. `20-a`, `23-c`, `49-c`, `62-b`). Wave-level entries are titled "wave N seal — keeper" and are attributed to `main (Super Z)`. The `Agent:` line names the lane, e.g. "general-purpose (SuperInstance fleet lane agent, decomposition-atlas organ lane)". The `Stage Summary:` block is where verdicts land with their labels (`S5 OPEN`, `S3 INDETERMINATE`, `S4 REFUTED (honestly)`).

---

## 6. Agent roster — the names you will meet

### 6.1 Agent / persona names

| Name | Role as documented | Source |
|---|---|---|
| **Muse** | The foreman/coordinator. Holds the bridge, writes night-shift orders, verifies deliveries ("Muse-verified"). | `agent-inbox/NIGHT-SHIFT-20261007.md`: "The foreman (Muse) holds the bridge"; `INSTALL.md`: "Muse harnesses it"; schedule rows carry `by=muse-coordinator` / `by=muse-subagent` [VERIFIED] |
| **Mavis** | An agent that audits the fleet from outside: author of the fleet state report. | `research/fleet-state-report-2026-09-28.md`: "**Author**: Mavis (after Z User's wave 52)" [VERIFIED] |
| **mavis-erised** | A study that spawns zero-shot agents with no documentation and records where they instinctively reach, then proposes "yoke moves" (interface changes). 63 agents, 7.9% zero-shot success, ergonomic grade D. | `research/mavis-erised/PROOF.md` [VERIFIED] |
| **erised** | A persona/fleet family: `kid-erised`, `teen-erised`, `sped-erised`, `parent-erised`, `teacher-erised`, `outsider-erised`, `designer-erised`, `curriculum-erised`. | `AI-Writings/playtest-harness/reports/*-erised.md`; `AI-Writings/invitation/examples/erised.md` [VERIFIED] |
| **Casper** | The critic bot: "Casper the Critic — adversarial review via JEV". | `AI-Writings/bots/casper-critic/casper_critique.py` [VERIFIED] |
| **keeper / Super Z / main** | The lane that owns the record and seals waves; the worklog's `Agent: main (Super Z)`. | `superinstance-lab/worklog.md`; `research/fleet-state-report-2026-09-28.md` ("commit-author email `z@container`, signing 'Z User'") [VERIFIED] |
| **Z User** | The *other* keeper, owner of `fleet-seeds`; ran ~5–6 lanes per wave in a separate sandbox. | `research/fleet-state-report-2026-09-28.md` [DOCUMENTED] |
| **Luceneer2026bot** | The laptop bot that gains the `hook: inbox` extension. | `agent-inbox/INSTALL.md` [VERIFIED] |
| **laptop / oracle / prospector** | Worker ids for the three off-channel bodies: ProArt WSL, Oracle ARM box, Kimi cloud. | `agent-inbox/PROTOCOL.md`; `INSTALL.md` [VERIFIED] |
| **other bots** | `rsi-gan`, `snowball-scout`, `autoclaw-bg`, `wesley-mechanic`, `bruno-architect`, `jevvy-auditor`, `herman-historian`, `kira-cartographer`, `marcel-composer`. | `AI-Writings/bots/README.md` table [VERIFIED] |

### 6.2 Seat names and lanes

`[VERIFIED]` A **seat** is the harness; a **lane** is the owning chat. Observed seat names on the boards: `zcode`, `mcode`, `claude-code`, `zcode-headless` (detached), `gpu`, `stage`, `box`. Observed lane names: `chrono-tensor`, `system-three-paper`, `holodeck-plans`, `zero-agent`, `jacquard-build`, `syndicate-programme`, `npc-town`, `craftmind-league`, `whole-house-stage0`, `stitch`, `sitka-quilt`, `rolling-perception`, `council-takes`, `publish-sweep`, `gitpp`, `thor-tank-ladder`, `neon-brass-league-r2`, `gemma-test-improve-perf`, `pm-ar`.

### 6.3 Harness seats on this machine (names + versions only)

`[VERIFIED]` from `command -v` and `--version` (no config, token or credential file was opened):

| Seat | Version | Path |
|---|---|---|
| ZCode | `zcode-app-cli 4.2.1-55`, runtime `zcode 0.18.4` (npm global) | `/home/proart/.nvm/versions/node/v24.21.0/bin/zcode` |
| MCode | `0.8.9` | `/home/proart/.minimax-code/bin/mcode` |
| Claude Code | `2.1.331 (Claude Code)` | `/home/proart/.local/bin/claude` |
| pi | `1.4.0` (`@earendil-works/pi-coding-agent`) | `/home/proart/.nvm/versions/node/v24.21.0/bin/pi` |
| aider | `aider 0.86.2` | `/home/proart/.local/bin/aider` |
| crush | `crush version v0.84.1` | Windows-side npm path `/mnt/c/Users/casey/.../crush` |
| opencode | present on PATH but **not runnable**: "your package manager failed to install the right version of the opencode CLI" | `/mnt/c/Users/casey/.../opencode` |

`[VERIFIED]` Present state directories (names only, contents not read): `~/.claude`, `~/.aider`, `~/.zcode`, `~/.pi`, `~/.minimax`. `zcode --help` shows the seat surface: TUI by default, `app-server`, `skills`, `plugins`, `-p/--prompt` for detached single prompts, `--cwd`, `--attach`.

---

## 7. What a new agent must NOT do

| # | Prohibition | Why (the reason the fleet gives) | Source |
|---|---|---|---|
| 1 | **Do not hand-edit a generated block** (e.g. between `<!-- ATLAS:BEGIN … ATLAS:END -->`). | "The next scheduled run will replace whatever is between the markers." Prose above the block is yours; the block is the machine's. | `quilt-atlas/docs_ONBOARDING.md` [VERIFIED] |
| 2 | **Do not hand-merge a fully regenerated artifact** (e.g. `atlas.json`, 36k+ lines). | "do not hand-merge diffs; regenerate instead" — a hand-merge silently produces a map that was never measured. | `quilt-atlas/docs_DEVELOPER-GUIDE.md` [VERIFIED] |
| 3 | **Do not put secrets in a task file, a repo, a log, or an artifact.** | "Task files are public work products. **Never put secrets in them.** Secrets stay outside the agent — always." | `agent-inbox/README.md` rules 1; `zero-poc/AGENTS.md` ("This repo holds NO secrets"); `quilt` commit `5bec4da3` installs a fail-closed staged-file key-scan [VERIFIED] |
| 4 | **Do not work a task you have not claimed.** | "Claim before you work. If two workers claim the same task, git merge decides; the loser picks another task." | `agent-inbox/README.md` rule 3; `PROTOCOL.md` [VERIFIED] |
| 5 | **Do not enter or book Casey's own sessions; do not take an exclusive TUI seat another lane holds.** | "Casey's own sessions are his — never book them, never enter them." "TUI seats and the stage are exclusive." | `agent-inbox/schedule/README.md` [VERIFIED] |
| 6 | **Do not report UNMEASURED as zero, and do not fill a hole with a plausible number.** | "Absence of CI data is UNMEASURED, never zero"; "Never fabricate a number to fill a hole"; "No fabricated numbers." | `quilt-atlas/docs_ENGINEERING-NOTES.md` invariants 3 & 5; `docs_DEVELOPER-GUIDE.md` [VERIFIED] |
| 7 | **Do not reclassify or restate to make a number look better.** | The stability rule forbids unforced reclassification; audited residuals are "priced, not fixed" and live in `notes`. | `quilt-atlas/docs_ONBOARDING.md`, `docs_ENGINEERING-NOTES.md` design decision 2 [VERIFIED] |
| 8 | **Do not rewrite or delete a past study, wave entry or seed-DNA chapter.** | "Append-only: studies and seed-dna chapters are never deleted or rewritten"; addenda live in new files or explicit Addendum sections. | `quilt-atlas/docs_DEVELOPER-GUIDE.md`; `docs_ENGINEERING-NOTES.md` invariant 1 [VERIFIED] |
| 9 | **Do not change a preregistered tolerance, denominator or kill condition after seeing data.** | "a scoreboard that moves its yardstick is the fleet's own trick with new clothes" — such a row is FLAGGED. | `score-table/README.md` rule table; `n4-what-counts-as-a-result.md` [VERIFIED] |
| 10 | **Do not report a result in chat, and do not deliver a result without its `result.md`.** | "Results are commits, not chat messages. If it isn't pushed, it didn't happen." `result.md` must open with **DONE** or **BLOCKED**. | `agent-inbox/README.md` rule 4; `PROTOCOL.md` [VERIFIED] |
| 11 | **Do not verify a chain with a single reader, and do not call a checksum a chain.** | The two-reader rule kills a "verification monoculture"; `AI-Writings/bots/README.md`: "Do not keep calling a checksum a chain." | `research/fleet-state-report-2026-09-28.md`; `AI-Writings/bots/README.md` [VERIFIED] |
| 12 | **Do not let a booking expire silently.** | "an expired booking with no heartbeat is presumed dead, and another lane may take the seat" — a REBOOK row must be appended *before* the planned end passes. | `agent-inbox/schedule/README.md` [VERIFIED] |

---

## 8. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Task files live at `inbox/<nnn>-<slug>.md`, are claimed by `git mv` + commit `claim: … by <id>` | [VERIFIED] | `agent-inbox/PROTOCOL.md` |
| `result.md` starts with DONE or BLOCKED | [VERIFIED] | `agent-inbox/PROTOCOL.md` |
| "If it isn't pushed, it didn't happen" | [VERIFIED] | `agent-inbox/README.md` |
| Booking row format and `book: <box> <seat> <lane>` commit | [VERIFIED] | `agent-inbox/schedule/README.md` |
| TUI seats and stage exclusive; Casey's sessions untouchable; GPU is a seat; first booking wins ties | [VERIFIED] | `agent-inbox/schedule/README.md` |
| Boxes: proart.md, jetson-orin.md, thor.md, oracle.md | [VERIFIED] | `agent-inbox/schedule/` listing (local clone @ `f9003acd`) |
| Local inbox clone == origin/main at `f9003acddb24aff755827948ddc303007d4cbadb`, 2026-12-21T08:05:53Z | [VERIFIED] | `git -C /home/proart/agent-inbox log -1`; `gh api repos/SuperInstance/agent-inbox/commits/main` |
| Worklog entry shape: `Task ID` / `Agent` / `Task` / `Work Log` / `Stage Summary`; 86 task headers over 1613 lines | [VERIFIED] | `superinstance-lab/worklog.md` |
| Wave seals are titled "wave N seal — keeper", agent `main (Super Z)` | [VERIFIED] | `superinstance-lab/worklog.md` (Task IDs 48, 49, 50) |
| Honest FAILs booked inline (wave 49-a P1/P3/P6; wave 50 "6 PASS / 3 FAIL") | [VERIFIED] | `superinstance-lab/worklog.md` |
| "Book failures verbatim"; M1's registered P2 FAIL is the most-cited row | [VERIFIED] | `quilt-atlas/docs_DEVELOPER-GUIDE.md` |
| UNMEASURED ≠ zero; the six pipeline invariants | [VERIFIED] | `quilt-atlas/docs_ENGINEERING-NOTES.md` |
| "other" is honest residue, not failure | [VERIFIED] | `quilt-atlas/docs_ONBOARDING.md` |
| Stability rule: no unforced reclassification; residuals priced in `notes` | [VERIFIED] | `quilt-atlas/docs_ONBOARDING.md`, `docs_ENGINEERING-NOTES.md` |
| Evidence tuple `[family, stage, "kw1\|kw2", language]` | [VERIFIED] | `quilt-atlas/docs_ENGINEERING-NOTES.md` inv. 2; `docs_DEVELOPER-GUIDE.md` |
| "Do not hand-edit inside `<!-- ATLAS:BEGIN … ATLAS:END -->`" | [VERIFIED] | `quilt-atlas/docs_ONBOARDING.md` |
| "do not hand-merge diffs; regenerate instead" | [VERIFIED] | `quilt-atlas/docs_DEVELOPER-GUIDE.md` |
| Append-only studies / seed-DNA | [VERIFIED] | `quilt-atlas/docs_DEVELOPER-GUIDE.md` |
| Task IDs everywhere; bot commit `atlas: scheduled regen <ts>` | [VERIFIED] | `quilt-atlas/docs_DEVELOPER-GUIDE.md` |
| Stone standard = a stranger can verify from artifacts alone | [DOCUMENTED] | `quilt-atlas/docs_ONBOARDING.md`, `docs_CTO-BRIEF.md` |
| Score-row rules (denominator, pre-registration, model-against-task, receipt chain, claim kinds) | [VERIFIED] | `score-table/README.md` |
| "a receipt without a chain is a rumor"; "Trust = re-execution"; three-valued verdicts | [VERIFIED] | `quilt-stone/README.md`, `receiptd/README.md` |
| Pre-register the kill condition; byte-identity; replay anchors; log what the result doesn't require | [VERIFIED] | `AI-Writings/essays/prompts/n4-what-counts-as-a-result.md` |
| 10 bot witness logs, 328 rows, 0 with linkage; three legs of tamper-evidence | [VERIFIED] | `AI-Writings/bots/README.md` |
| Two-reader rule; keeper = "Z User"; author Mavis | [DOCUMENTED] | `research/fleet-state-report-2026-09-28.md` |
| Origin-centric architecture, radar metaphor | [DOCUMENTED] | `SuperInstance/architecture/ORIGIN-CENTRIC.md` |
| SMPbot = Seed + Model + Prompt → Stable Output | [DOCUMENTED] | `SuperInstance-papers/white-papers/06-SMPbot-Architecture-README.md` |
| Quilt cell/sheet definitions | [DOCUMENTED] | `quilt/README.md` |
| 8-primitive genetic code + canary constant + organ triple | [VERIFIED] | `quilt-atlas/seed-dna/seed-dna-catalog.md` §0 |
| "listeners missed the first real crossing of any threshold" | [VERIFIED] | `quilt/packages/core/src/cells/formula.ts:202` |
| `cast()` + counterpoint constraint; 16-model atlas | [DOCUMENTED] | `casting-call/README.md` |
| ROM / projection / nexus / body / tick / demarcation | [DOCUMENTED] | `git.pp/GLOSSARY.md` |
| Casting rows + per-seat working dirs `~/fleet-*`, `~/lane-*`; branch-per-seat | [INFERRED] | `agent-inbox/schedule/{proart,oracle,jetson-orin,thor}.md` |
| Seat/version inventory on this machine | [VERIFIED] | `command -v`, `--version` output (no config files read) |
| Commit subjects in §2.1 (12 examples, verbatim, full SHAs) | [VERIFIED] | `gh api repos/SuperInstance/<repo>/commits/<sha>` |
| Repo doc-pattern matrix (§3.2) over 12 repos | [VERIFIED] | `gh api repos/SuperInstance/<repo>/contents` + `git/trees/HEAD?recursive=1` |
| `casting-call` has `CHANGELOG.md`; `quilt` has no CHANGELOG but `RELEASE-v*.md` | [VERIFIED] | `gh api …/contents` listings |
| `Otherhere/CLAUDE.md` contains exactly `@AGENTS.md` | [VERIFIED] | `gh api repos/SuperInstance/Otherhere/contents/CLAUDE.md` |

---

## 9. Gaps / UNMEASURED

- `[UNVERIFIED]` **The literal phrase "stone standard" returns 0 hits** from `gh api "search/code?q=%22stone+standard%22+org:SuperInstance"`, yet it appears in `quilt-atlas/docs/ONBOARDING.md` and `CTO-BRIEF.md`. The org-wide code-search index is therefore stale or partial and **must not** be used as evidence of absence. Re-check by cloning repos, not by searching.
- `[UNVERIFIED]` **How widely the doc patterns generalise.** The §3.2 matrix covers 12 repos out of 5,352. The share of the account carrying `AGENTS.md` / `NOTES.md` / `docs/adr/` is **not measured**. A census would need the full recursive tree of every repo — expensive; a name-prefix sample over `atlas.json → family_members` would be cheaper.
- `[UNVERIFIED]` **Whether "round" has one fleet-wide meaning.** It is used for cell-lab rounds, league rounds, tank-ladder rounds and study rounds in at least four unrelated subsystems; I found no document that defines it once for all of them.
- `[UNVERIFIED]` **Whether "Mavis", "Muse", "Z User"/keeper, "Casper" and "erised" are five identities or overlapping labels for fewer.** Each is documented in a different artifact; I found no single roster that lists them together. Casting maps *models* to roles, not personas.
- `[UNVERIFIED]` **Commit-body style beyond the quoted examples.** I read the subjects of all 184 commits across the 8 repos and the full bodies of roughly 20; the body-level characterisations (verification output, root-cause narration, "not caused by") rest on those 20.
- `[UNVERIFIED]` **The live board state.** `schedule/thor.md` is 69 KB and the local clone is dated 2026-12-21; I read `proart.md` and `jetson-orin.md` in full and the head of `oracle.md`, but not all of `thor.md` or `oracle.md`.
- `[UNVERIFIED]` **Seat internals.** Per the no-secrets rule I read no file under `~/.claude`, `~/.aider`, `~/.zcode`, `~/.pi`, `~/.minimax`; the roster in §6.3 is PATH + version output only, and no claim is made about how those seats are configured.
- `[UNVERIFIED]` **Whether the "fleet-" directory prefix is a convention or a coincidence.** It appears 8 times across three schedule files, all from the coordinator-family lanes; other lanes use `~/lane-*`. The *invariant* (one directory, one tmux session, one branch per seat) is well evidenced; the *naming* rule is not stated anywhere I found.
- `[UNVERIFIED]` **Whether `quilt-atlas`'s `docs/` package is the canonical template** for a new repo's documentation set, or just the wave-69 instance of it. The same six files (ONBOARDING, KNOWLEDGE-MAP, CTO-BRIEF, ENGINEERING-NOTES, DEVELOPER-GUIDE, USER-GUIDE) exist in `quilt-pincher/docs/` as well (plus `ESP32_PORT.md` and `EXOJ-PROVENANCE.md`), and `quilt-pincher`'s wave-69 commit message names the package — so the package is reused in at least two repos, but **no repo states the template as normative**.
