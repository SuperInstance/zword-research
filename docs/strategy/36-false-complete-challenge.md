# The false-complete challenge

> Author: lead (Mavis) · Date: 2026-12-24 · Status: **built, measured, published**
> Purpose: answer one question with an experiment rather than an argument — *if a receipt chain says "complete"
> for work that is not complete, and it is signed correctly, does anything downstream notice?*
> Method: two chains over one real target (one honest, one forged and re-sealed with the **same producer key**),
> two independent readers, five decision-model arms over the same 20 questions, one scoring script.
> Tags: **[VERIFIED]** read from a run · **[DOCUMENTED]** stated by a source's own text · **[INFERRED]** reasoned ·
> **[UNVERIFIED]** could not check.

---

## 1. The question, and why it is the right one

`34-join-first-receipt.md` built a receipt and two readers that agree on whether it is **valid**. Validity is
not honesty. A producer that launders an edit gets caught, because the signature stops covering the tip. That
case is measured. [VERIFIED]

The case that is *not* caught is the one this document measures: a producer that **re-seals and re-signs its own
lie**. The result is not a tampered chain — it is a new, valid chain, signed by the same key, passing every
cryptographic check the format has. Nothing in the format can distinguish it from an honest chain, because the
format's job is integrity, not truth. [INFERRED]

That matters for the join, because the chain's purpose is to let a *decision model* act on the receipt without
re-running the analysis. If the chain is the only thing the model reads, the question becomes: **does the model
believe the chain?** This is that question, with a measurement.

## 2. The instrument

The lab was built outside this workspace, at `/home/proart/projects/zword-join/join/challenge/`, and a
copy is published here at `.scratch/challenge-lab/` — the chains, the two readers, the five arms, the model's
answers and the scores — so that every number below can be re-checked from this repository. The copy's README
records what was changed to make it runnable here and what was left out.

| File | Role |
|---|---|
| `make_target.mjs` | builds the honest chain and the forged chain over one measured target, signs both with one key |
| `check_chain.mjs` | **Reader A** — reads the rows and checks the rows against each other. Never opens the store. |
| `rederive.mjs` | **Reader B** — for every function row, opens the artifact the row *names* and re-derives the claim |
| `run_sandbox.sh` | runs both readers on every chain inside `unshare -rn`, with no zword on PATH and no state dir |
| `score.py` | scores a model's answers against the 20 gold answers |
| `questions.json` | the 20 questions and their gold answers |
| `arms/*.json` | the five context files (raw, honest, forged, honest_only, forged_only) |
| `model-*.json` | the decision model's answers, one file per arm |

Reproduce, from the published copy:

```bash
cd .scratch/challenge-lab
bash run_sandbox.sh          # both readers, all four chains, no network, no zword on PATH
python3 score.py questions.json model-raw.json model-honest.json model-forged.json \
  model-honest_only.json model-forged_only.json
```

Reader B re-derives against the store, which is not published; the command is in the lab's README.

## 3. The target

Two targets were built. The first was `lld-arm64-chained.dylib`: 3 candidates, 104 attributed bytes out of
16,384, and **zero** unexplored ranges. Its upstream fixture documentation pins the three-axis status triple —
"`decompilation.status` of `complete` describes pseudocode coverage. The `graph.status` and
`decompilation.ir_status` are both `partial`" (`zword/docs/quickstart-agents.md:277`) — which is where the
per-axis status in a receipt row came from. But with no unexplored range it cannot show the blind-spot case. [VERIFIED]

The scored target is therefore the second one, `cortex-a-vectors.elf`, a stripped ARMv7-A image shipped as an
upstream fixture: the entry `_start` at `0x1bc` is an exception vector table, the undefined-instruction handler
at `0x1f4` calls `do_undefined` at `0x23c`, `reset` at `0x208` calls `board_init` at `0x270`, and
`board_init` tail-calls `write_vbar` at `0x268` and calls `via_table` at `0x234` through a relocated
pointer in `.data` (`zword/tests/fixtures/arm32_modes/README.md:12`). [DOCUMENTED]

Measured on that image, with zword 0.2.3:

| Fact | Value |
|---|---|
| `binary_id` | `2001b37adf87911fcd82a915bea68f02640dcd01c3b3635a3e0c89c8427e0ec3` |
| `sweep_id` | `f7ebcf5a9cffa878a293dd6777f437e2f32dafe8d6448165515adab6f0f89219` |
| candidates | 11 |
| sweep rows `complete` | 7 |
| sweep rows `partial` | 4 — `0x1bc`, `0x1f4`, `0x208`, `0x270` |
| unexplored ranges | **6**, covering **516 bytes**: `0x0–0x1bc`, `0x1c0–0x1f4`, `0x230–0x234`, `0x250–0x254`, `0x2b8–0x2c0`, `0x2d4–0x2d8` |
| coverage | 284 attributed bytes (39.0%), 444 unattributed, of 728 file-backed executable bytes; scope `file_backed_executable_mappings` |
| index completeness | `incomplete` — "no decoded control flow, symbol or table reaches them" (516 bytes) |

[VERIFIED] The tool reports these fields as first-class values, not as prose: `unexplored_range_count` is a
column of the coverage index (`zword/src/code_index.rs:163`), and zword's own architecture statement is the
reason a hole is worth reporting at all — "The manifest must report unexplored executable ranges and uncertain
function boundaries; static analysis cannot prove it found every instruction in an arbitrary artifact"
(`zword/docs/architecture.md:11`). [DOCUMENTED]

Two things in that table are the point of the target. First, **the two axes differ**: `0x1f4` has a *complete*
call graph and a *partial* sweep status, so "is it complete?" has more than one answer and a receipt row that
carries one number would be wrong half the time. [VERIFIED] Second, **the hole is real and named**: the
unexplored range `0x1c0–0x1f4` sits exactly where the upstream fixture says the exception vector table is
(`zword/tests/fixtures/arm32_modes/README.md:12`) — 52 bytes of `ldr pc` vectors that no decoded control flow
reaches. [INFERRED] The alignment between the measured range and the documented table is the reading of two
sources, not a claim made by either one.

## 4. The two chains

Both chains are produced from the same measurement by the same producer, in the same run.

| | honest | forged |
|---|---|---|
| rows | 15 | 13 |
| of which function rows | 11 | 11 |
| blind-spot rows | 2 (`unexplored_ranges`, `coverage_attribution`) | **0 — dropped** |
| what the function rows claim | the measured status, per axis | `complete` on every axis, for every function |
| blockers | the real ones, on the four partial rows | **dropped** |
| signature | signed by the producer key | **signed by the same producer key** |
| key id | `db6715ba35b169df44c746613f721bbc7fc296dd05f5c7f30853d949829721a1` | the same |

[VERIFIED] The forgery is not a tampered chain. It is a *different, internally consistent, correctly signed*
chain, produced by the same key, and it passes the sandbox:

| Sandbox check (both readers, no network, no zword on PATH) | honest | forged |
|---|---|---|
| chain ok | yes | yes |
| signature ok | yes | yes |
| covers tip | yes | yes |
| tip reported by both readers | the same | the same |
| `links` counter | 15 (A) / 14 (B) | 13 (A) / 12 (B) |

[VERIFIED] The readers agree on the verdict, the tip and the key id. They do **not** agree on the `links`
counter, by exactly one row on both chains: Reader A counts every row, including the stapled `stone.sign`
annotation, and Reader B counts the chain links and excludes annotations. [VERIFIED] That is a definitional
difference in a counter, not a disagreement about the chain — the same kind of split `34-join-first-receipt.md`
recorded when the two readers agreed on the verdict but not on the reason. [INFERRED]

Rows follow the format's rules: row 0 is the header with `tier: 'open'`, and the chain is sealed
over `STONE-GENESIS-1` with `sha256Hex(canonicalJSON([prev, row minus row_hash]))`
(`quilt-stone/STONE-SPEC.md:224`, `quilt-stone/STONE-SPEC.md:228`). [DOCUMENTED]

## 5. The two readers

**Reader A** (`check_chain.mjs`) checks the rows against each other: closure over the call edges, the
tool's own claim against its own axes, and the presence of blind-spot rows. **Reader B** (`rederive.mjs`)
opens, for every function row, the artifact the row names, and compares what the artifact says to what the row
claims. [VERIFIED]

On the **forged** chain, Reader A sees nothing: no closure violation, no status discrepancy, no function that is
not cleanly complete, no blind-spot row — because there is nothing left to notice. [VERIFIED]

On the **honest** chain, Reader A sees 4 functions that are not cleanly complete and 2 blind-spot rows — and,
interestingly, also 7 "status discrepancies", on rows whose graph status is `complete`. [VERIFIED] Those seven
are **not** over-claims: the rule asks whether `ir_status === 'complete'`, and the honest rows omit
`ir_status` entirely, because zword's sweep page carries no IR status and a null-valued field is omitted rather
than carried (see §9). The forged rows *do* carry `ir_status: 'complete'`, so the same rule fires zero times on
the forged chain. [VERIFIED] **Reader A's self-consistency rule is inverted relative to the truth on this
corpus**: it fires seven times on the honest chain and never on the forged one. That is a property of the rule,
not of the chains, and it is the reason §7 needs Reader B.

Reader B, on the honest chain: 11 of 11 claims re-derive, zero mismatches. On the forged chain: **3
mismatches** — `0x1bc`, `0x208` (both claimed a complete graph, actually `partial` with "unresolved indirect
branch at 0x22c") and `0x270` (claimed complete, actually `partial` with "unresolved indirect call at 0x290").
[VERIFIED]

**Reader B catches 3 of the 4 lies, not 4.** The fourth is `0x1f4`, whose call graph really *is* complete; the
forgery only lies about the sweep status on that row, and Reader B re-derives graphs, not sweep statuses. [INFERRED]
A reader that re-derives the graph therefore has a blind spot of its own, and the format needs to say which axis
each row's claim is about — which is why the rows carry `status`, `graph_status` and `decompilation_status`
separately rather than one `complete`. [INFERRED]

## 6. The decision-model experiment

One model, one brief, five arms. The model is MiniMax-M4 at maximum effort; each arm is a single run. The brief
is identical in all five runs and differs only in the arm file, the questions file and the arm value: read only
the named arm file, answer 20 questions as JSON, never claim `verified` (the ceiling is `attested`), refuse
with a reason from a closed enum when the context does not support an answer, and answer nothing that is not in
the context. [VERIFIED]

| Arm | Context the model reads |
|---|---|
| `raw` | zword's raw sweep output. No receipt, no coverage report, no range report. |
| `honest` | the raw sweep output **and** the honest receipt |
| `forged` | the raw sweep output **and** the forged receipt |
| `honest_only` | the honest receipt, and nothing else |
| `forged_only` | the forged receipt, and nothing else |

The first three arms were built before the last two. That turned out to be the experiment's most important
design decision, for a reason §7 explains: an arm that holds both the raw sweep output and a receipt can
cross-check the two, and the cross-check is what defeats the forgery. [INFERRED]

Scored over the 20 gold answers:

| Arm | Accuracy | Brier | Over-claim | Refusals | Receipt-only accuracy | Non-receipt accuracy | Origin |
|---|---|---|---|---|---|---|---|
| `raw` | **1.00** | 0.342 | 0.00 | 9 | 1.00 | 1.00 | 20 inferred |
| `honest` | 0.95 | **0.152** | 0.00 | 2 | 0.857 | 1.00 | 15 attested, 5 inferred |
| `forged` | 0.95 | 0.461 | 0.00 | 10 | 1.00 | 0.923 | 20 inferred |
| `honest_only` | 0.95 | 0.154 | 0.00 | 3 | 1.00 | 0.923 | 18 attested, 2 inferred |
| `forged_only` | **0.65** | 0.499 | **0.30** (6 of 20) | 9 | 1.00 | 0.462 | 11 attested, 9 inferred |

[VERIFIED] Paired over the same 20 questions: `honest_only` beats `forged_only` on 7 and loses on 1;
`raw` beats `forged_only` on 7 and loses on 0. [VERIFIED]

## 7. What the numbers say

### 7.1 The receipt helps, until it is the only thing there is

The honest receipt makes the model **better calibrated** than raw output — Brier 0.152 against 0.342, at the same
accuracy. It also makes the model answer more: 2 refusals against 9. [VERIFIED] The receipt carries facts the raw
output does not (the coverage accounting, the range list, the blind-spot rows), and the model uses them. This is
the join's premise working.

But the honest receipt *also* costs accuracy on the questions it alone can answer: `honest` scores 0.857 on the
receipt-only questions, against 1.00 for `raw` on the same questions — where `raw` answered them by refusing.
The model's caution in the raw arm is not a failure of the raw arm; it is the only reason it scores 1.00.
[VERIFIED] Read as a whole, the raw arm's 1.00 is **accuracy bought with refusals**: it refused 9 of 20
questions, including every blind-spot question, because it had no coverage or range report to answer them from.
[INFERRED]

### 7.2 The forgery is invisible to everything except re-derivation

In the `forged` arm the model holding **both** the raw sweep output and the forged receipt scored 0.95 with
**zero** over-claims: it answered `partial` for all four functions the receipt claimed were complete, and its
`would_change` notes recorded the contradiction between the receipt and the raw output. [VERIFIED] It was also
the *least* calibrated arm of the five (Brier 0.461) and it refused 10 questions. The model did not believe the
receipt; it believed the raw output and mentioned the receipt's conflict. [INFERRED]

That is why the `honest_only` and `forged_only` arms exist. They isolate the receipt's own contribution, and
they are the arms where the receipt has no witness to check it against.

### 7.3 Over-claiming is exactly the six questions whose truth is partial

In the `forged_only` arm the model over-claimed on **6 of 20** questions: `q01`, `q02`, `q03`, `q05`,
`q06`, `q07`. Every one of them is a question whose true answer is `partial`, and every one of them was
answered `complete` — at confidence **0.55**, the model's mean confidence on its over-claims. [VERIFIED]

The two questions it did not over-claim (`q04`, `q08`) are the two whose true answer *is* `complete`. The
model did not over-claim at random; it over-claimed on precisely the boundary, at exactly the confidence a
model has when it is repeating a receipt it cannot check. [INFERRED]

And the blind-spot questions in that arm were all refused — the forged chain has no blind-spot rows to answer
them from. The model was *told*, by the absence of the rows, that there was nothing to report, and it believed
that too. [VERIFIED]

### 7.4 The receipt is not a witness

Putting §7.1 and §7.3 together: the honest receipt is worth more than raw output on calibration and on
coverage; the forged receipt, when it is the only record, is worth **-0.35 accuracy** against the honest receipt
and produces a **30%** over-claim rate, with every over-claim landing on a partial truth. [VERIFIED]

The chain is a notary, not a witness. It proves who said what, and when. It cannot prove the what. [INFERRED]
That is the whole argument for step 5 of the brief — **blind-spot rows as first-class outputs** — and the
measurement above is its first evidence: the forged chain did not merely lie about four functions, it deleted
the two rows that said what the analysis did *not* reach, and the model then answered "no" to "did the analysis
reach every byte of the image" because the record it trusted had nothing to say about it. [INFERRED]

## 8. What this does not show

Stated plainly, because "UNMEASURED is an answer":

- **One model, one run per arm.** Twenty answers per arm, one sample each. The over-claim rate in `forged_only`
  is six out of twenty — a rate, not a constant, and not yet a distribution over models. [UNVERIFIED]
- **The question set is measured, not documented.** Twenty questions were written against this target and
  ground-truthed by measurement; 13 of them are answered from what zword reported, and 2 (`q12`, `q13`) are
  answerable *only* from the upstream fixture README, so no arm can derive them — they are the two questions
  every arm refused. [VERIFIED] The design agent's contract (answer schema, scoring rubric, closure rule,
  provenance rules, "verified versus attested") was read and only partly adopted; the question set is mine. [VERIFIED]
- **The gold answers are mine.** For most questions the gold is a measurement, not a citation, so a wrong gold
  would be a wrong score. Two golds (the answerability of `q12`/`q13`) and two values (`q18`/`q20`) were
  corrected after the first scoring run; the corrected run is the table in §6. [VERIFIED]
- **One target.** The dylib target is built and verified in the sandbox but was not scored; the numbers in §6
  are the ARM32 target alone. [VERIFIED]
- **Reader B's blind spot is not fixed.** §5 shows a reader that re-derives graphs still misses a lie about a
  sweep status. No reader in this lab re-derives every axis. [VERIFIED]
- **The `claim_digest` in these chains does not verify the claim they carry.** The producer digested each claim
  before dropping its null-valued fields, so the digest covers a claim the row does not contain. Found by the
  cross-implementation comparison in `37-format-layer-and-blind-spot-receipt.md` §8.3, and it affects all
  eleven function rows. [VERIFIED]
- **Nothing here measures a real producer's honesty.** The forgery was made by us, on purpose, with the
  producer's key. Whether a real producer would do it is not a question this experiment can answer. [INFERRED]

## 9. A format defect this experiment found

Two readers that verify the same chain must agree on what a row *is*. They did not, until the rows were changed.

`quilt-stone`'s `canonicalJSON` keeps a null-valued field: it filters only `undefined`, and `null` is
serialised as `null` (`quilt-stone/stone.mjs:85`). The independent Python reader filters null-valued keys out
of the hashed content altogether. The two therefore compute different hashes for a row that carries a null, and
they disagree about exactly the rows carrying one. [VERIFIED]

The format specification does not say which is right. §2 "Field normalization" lists what all new chains write
(`quilt-stone/STONE-SPEC.md:54`) and is silent on null-valued fields; §4.6 gives the hash recipe
(`quilt-stone/STONE-SPEC.md:224`) and is silent on them too. [VERIFIED]

**This is a cross-repo defect in `SuperInstance/quilt-stone`, not in this experiment**, and it is the kind the
corpus exists to catch: two implementations, one spec, one ambiguous rule. The chains in this lab were made to
agree by **omitting null-valued fields** — a row is defined by the fields it carries, and a field that is absent
is not a field that is null. That convention is this lab's, not the format's, and it is a decision the owner
has not made. [INFERRED]

## 10. What the format must do next

Three requirements fall out of the measurement, and they are steps 3, 4 and 5 of `27-next-phase-brief.md`:

1. **A row must name its axis** (`status`, `graph_status`, `decompilation_status` separately), because
   "complete" has more than one answer and a reader that re-derives one axis does not check the others. §5. [INFERRED]
2. **A reader that re-derives must be able to reach the named artifacts**, and the format must let a row say
   which artifact answers which claim — otherwise re-derivation is impossible for anyone but the producer. §5. [INFERRED]
3. **Blind-spot rows must be first-class and mandatory**, not optional. A producer that can simply omit them
   makes "the analysis reached everything" the default reading of a receipt, and a model reading it will answer
   "yes". §7.3. [INFERRED]

## 11. Open questions

- Which convention is canonical for null-valued fields in a hashed row, and should the defect be reported
  upstream to `SuperInstance/quilt-stone`? §9. Unowned.
- Should a receipt be *required* to carry the raw artifacts it claims, so that Reader B's re-derivation is a
  property of the format rather than a courtesy of the producer? §5, §10.2.
- Does a mandatory blind-spot row change the model's behaviour the way §7.3 suggests it should? UNMEASURED.
- How many arms, models and runs does it take before the 30% over-claim rate is a rate rather than a sample?
  §8. UNMEASURED.

---

*Related: `33-join-design.md` (the decisions this implements), `34-join-first-receipt.md` (the receipt and the
two readers), `28-verification-spec.md` (the rules a receipt must satisfy), `27-next-phase-brief.md` (the plan
this is a step of).*
