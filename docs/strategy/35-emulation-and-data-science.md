> Author: lead (Mavis) · Date: 2026-12-23 · Last revised: 2026-12-23 · Status: **read, reasoned, and adversarially reviewed; nothing built**
> Purpose: answer Casey's question of 2026-12-23 — how the recent work on on-chip training, interface-switching
> memristors and edge adaptation bears on our low-level work — and say plainly what it does *not* bear on.
> Method: four research memos (three on MiniMax-M4 at maximum effort, one on DeepSeek-Flash) over primary
> sources, the paper itself read in full, then a fifth leg that tried to **break** the three memos' proposals and
> a sixth and seventh leg that checked the two claims the fifth leg could not settle from local files.
> Tags: **[VERIFIED]** read from a source · **[DOCUMENTED]** stated by a source's own text · **[INFERRED]** reasoned ·
> **[UNVERIFIED]** could not check.

---

## 1. The answer in one paragraph

The three trends do not point zword at new silicon. They point at a **discipline**: freeze a reference, keep
the buffer bounded, spend the budget on the hard cases, and log why each update happened. [INFERRED] The
receipt chain is exactly the last of those, and the one the hardware versions of these systems do *not* have:
on a device the reason for an update is recorded nowhere; in a chain it can be. That is an audit asymmetry,
not a performance one. [INFERRED] One proposal survives from the memristor paper — a second *artifact class*
whose rows must carry identity, full history, and a measured/not-measured status — and zword already has the
vocabulary for it. [INFERRED] The adversarial leg that followed changed five of the ten
proposals — two of them in what they claim rather than in what they would build — and §7 says what it found
and what it could not.

## 2. What the sources actually say (the brief's corrections)

Casey's summary of the three fronts was checked against primary sources. Most of it holds; several things do
not, and they matter because the join's own documents would have inherited them. [VERIFIED]

| Claim | What the source says | Verdict |
|---|---|---|
| Photonic spiking RL: 16×16 MZI mesh + DFB-laser array, 272 trainable parameters, 1.39 TOPS/W linear, 987.65 GOPS/W nonlinear, CartPole and Pendulum | all of it checks out: the abstract reports "a 16-channel programmable incoherent photonic neuromorphic computing chip" of a simplified MZI mesh plus a DFB-laser saturable-absorber array, "272 in total (16×16+16)" parameters, "photonic linear computation: 1.39 TOPS/W, photonic nonlinear computation: 987.65 GOPS/W", "(320 ps)" and the two benchmarks "based on spiking proximal policy optimization algorithm" (arXiv:2508.06962, submitted 2025-08-09; Optica newsroom 2026-03-05; Optica 13(3), 457, DOI 10.1364/optica.578687, published online 2026-03-05, print 2026-03-20) | **checks out** |
| …"near-software accuracy" | the phrase is not in the abstract or the newsroom release; it is the brief's wording | **not in the sources read** [UNVERIFIED] |
| …the label "photonic spiking reinforcement learning" | it is the authors' own: the preprint's abstract proposes "a photonic spiking reinforcement learning (RL) architecture for the first time", and the rule is **spiking PPO**, not STDP — "STDP" occurs zero times in the preprint's text (arXiv:2508.06962, submitted 2025-08-09) | **checks out — the label is theirs, not ours** |
| …"eliminating the energy bottleneck of converting optical signals back to electronics during weight updates" | the loop is **software pre-training → in-situ optical training → software fine-tuning**, on an "opto-electronic hybrid computing testing system"; the critic is a continuous-value **software** network; weights reach the chip through 12-bit DACs on an FPGA | **overstated** |
| …"all-optical learning … no electronics-based computation required" | the release's own words; the computation is optical, the *learning loop* is not | **overstated** |
| 320 ps on-chip latency | calculated, for one photonic SNN layer, excluding inter-chip fibre and cabling delays | **checks out with a caveat** |
| HfO₂ memristors: deterministic interface switching instead of stochastic filaments | the paper claims uniformity, retention >10⁵ s, hundreds of conductance levels, modulation range >50, switching current ≤~10⁻⁸ A, and reproducible learning rules | **checks out** |
| …"solves the biggest hurdle in analog on-chip training" | the paper says "one of the biggest challenges in developing memristor technology", and says a network-level hardware demonstration is **future work** | **overstated** |
| …"deterministic … no longer pollutes training" | the word *deterministic* does not occur in the paper; potentiation and depression are "not a perfect symmetry"; drift stabilises only after ~500 cycles | **overstated** |
| …"hundreds of conductance levels" | the paper itself separates the two numbers: the analogue count over 6000 applied spikes "gives the conductance evolution during repeated spiking (analog programming resolution) rather than the number of stable synaptic states" (Sci Adv 12(12), 2026-03-20) | **checks out only as a phrase the paper qualifies** |
| …the levels are stable | binary LRS/HRS hold "up to 5×10⁵ s", but multilevel retention is only "on the order of hundreds of seconds" (same source) | **overstated for the multilevel case** |
| …"solves the biggest hurdle" (second reading) | each level took **20 identical spikes**, and "training the devices with fewer spikes could cause the retention data to overlap, mainly due to noise levels present in ultralow currents" (same source) | **checks out** |
| …energy per synaptic update | the figure is an **estimate**: "the synaptic update energy was roughly estimated using E = V × I × t", from measured switching currents at −0.5 V and 1 ms (same source) | **an estimate, not measured system energy** |
| …"HfO₂ memristors" | the film is Hf(Sr,Ti)O₂ on TiN, with the TiOₓNᵧ interfacial layer the p-n heterointerface is built on (same source) | **short-hand, and it matters for row identity** |
| …the 6000-spike training | device-level pulses with measured STDP weight changes, "reproducible emulation" of learning rules; confirmed "for several different devices" (same source) | **checks out** |
| TEMPO on Dragonwing IQ-9075, up to 80% better, no cloud retraining | the paper says **up to** 80%, **in simulation** (MuJoCo Playground); the IQ-9075 evaluation kit is the **blog's** claim, absent from the paper; the physical robot result is qualitative | **overstated / blog-sourced** |
| BrainScaleS-2 processes raw analog sensor signals without ADC conversion | checks out (EBRAINS, 2026-08-24) | **checks out** |
| …"enabling sub-microsecond multi-chip interconnects" | that number belongs to a **different** EBRAINS article and a different presentation (the multi-chip system, NICE 2026-07-28); the sensor-to-actuator page does not contain it | **not in the source** (carry-over) |
| Akida AKD1500 and Innatera Pulsar in evaluation and production | a PCIe evaluation card launched 2026-09-17; "in production" is a CEO statement (February 2026) | **overstated** |
| Akida has "native on-chip learning" | not in the cited source; it is a vendor-page claim | **not in the source** |

The paper's own availability statement is worth keeping in view: "All data and code needed to evaluate and
reproduce the results in the paper are present in the paper and/or the Supplemental Materials" (Sci Adv
12(12), 2026-03-20) — there is no repository, and therefore no raw pulse log behind the chain. [VERIFIED]

## 3. What the trends contribute to the join

### 3.1 A discipline, not a device

Read closely, the three systems share four habits: a **frozen reference** to score updates against (TEMPO
freezes the critic), a **small bounded buffer** of recent observations, **budget spent on the hard
observations** rather than the average ones, and a **record of why** each update happened. [DOCUMENTED, from
the Optica and TEMPO papers]

| Device-side habit | The join's counterpart | Tag |
|---|---|---|
| frozen critic as a performance surrogate | the per-function "complete" definition, held fixed while a decision model fills in part of a run | [INFERRED] |
| bounded FIFO memory | the recent rows for the region under study, not the whole corpus | [INFERRED] |
| spend budget on hard observations | opaque and partial instructions are where the model is weakest; select those next | [INFERRED] |
| the reason for each update is recorded | the chain is the log of what was learned and why — and it can record it, which the hardware version cannot | [INFERRED] |

### 3.2 The receipt as a data-science artifact

The load-bearing fact is that a row carries a **digest**, not a payload. Four things follow that a pile of
results does not have: a corpus can be shared by reference and audited by a stranger; rows are fixed-size, so
a chain can index a corpus far larger than itself; the header plus the row order answers "which build
produced this" by position rather than by trusting a filename; and two corpora are comparable by comparing two
short strings. [INFERRED]

What it does not buy: a digest proves the bytes are unchanged, not that the row's claim about them is true. A
perfectly signed chain can record a wrong lift. So the row must carry **status as data** — exact, partial,
opaque — and that is the difference between a receipt and a rumor. [INFERRED] It is also the most valuable
thing zword exports, and it is what the memristor paper's own vocabulary suggests for a second artifact class.

A **dataset version**, in this world, is: the header (format version and the *digest* of the lifter build, not
a version string) + an ordered row range + the store contents those digests name. It is reproducible only if
build identity is a digest of the lifter itself; a version string makes the claim unfalsifiable. [INFERRED]
§7.2 sharpens this: the digest must also name the analysis profile, because zword's own discovery rules are
versioned separately from the binary.

### 3.3 Emulation at the device level

zword emulates a CPU by lifting it into effects: every expression reads the state immediately before its
instruction, an instruction's effects commit together, and an opaque instruction is never a no-op. The
memristor paper's device has a natural analogue — but the analogy breaks in one place that matters.

| zword | device analogue | Tag |
|---|---|---|
| block | a run of identical pulses at fixed amplitude, width and interval (a regime) | [DOCUMENTED] |
| instruction | one applied pulse — a physical event, not a decoded symbol | [INFERRED] |
| effect | the measured ΔG or read current from that pulse, and the direction of ion drift | [DOCUMENTED] |
| boundary | a scheme change, or the ~500-cycle settling where the drift stops | [DOCUMENTED] |
| partial lift | a conductance level whose multilevel retention is only "hundreds of seconds" while the binary states hold 5×10⁵ s | [DOCUMENTED] |
| opaque | the mechanism not established — the paper "postulate"s it | [DOCUMENTED] |
| sweep | the full protocol: I–V per amplitude, endurance, retention, 6000-spike training, an STDP Δt scan | [DOCUMENTED] |
| **function** | **none exists** | [DOCUMENTED] |

The last row is the finding: a device lift today has no function layer, so "zword for memristors" would be a
**measurement ledger**, not a decompiler. [INFERRED] The determinism parallel is real but narrower than it
looks: the paper replaces a hidden stochastic process with an explicit, reportable model, and zword replaces
implied knowledge with a declared status — but the paper's noise did not disappear, the device's state is
**path-dependent** (a row without its full pulse history is a rumor, not a lift), and a device can only be
**re-measured** in a new state, never re-computed. The join must keep "recomputed" and "re-measured" distinct.
[INFERRED]

## 4. The proposals, ranked

All are inside the existing plan; none needs new silicon. The last column records what the adversarial review
changed; §7 explains the changes.

| # | Proposal | Evidence that settles it | Cost | Review |
|---|---|---|---|---|
| 1 | **Blind-spot rows first-class.** A row naming the block that stopped a function reaching "complete", carrying zword's `unexplored_range_count` and `unexplored_bytes` unchanged | the blind-spot set is non-empty and stable across runs; if it is empty, the mechanism is untested | small | kept; the field really exists (`zword/src/code_index.rs:163`, `@ 1d2f55f`) |
| 2 | **Lifter digest in the header** — a digest of the lifter build, not a version string | two builds that lift identical bytes yield different header digests | small | **changed**: the digest must also name the analysis profile and IR schema version (§7.2) |
| 3 | **One row per instruction-status transition** between two builds | the diff is legible on one screen and the row count stays small | hours | **changed**: needs an axis and an instruction identity, because zword's status is plural (§7.2) |
| 4 | **A second-language verifier** (the Python reader this workspace already has) exposed over MCP | the independent implementation accepts and rejects the same rows as the reference reader | small | **changed**: the Python reader already exists and agrees on stone-v1 (step 2); what remains is MCP exposure plus differential conformance over all 14 dialects, not a second reader written from scratch |
| 5 | **Receipt-shape dry run on the paper's own figure data** — encode Fig. 1G/H and Fig. 2B/C as stone-v1 rows with status and a blind-spot row | a reader can tell, from the rows alone, which numbers are device measurements and which are our reading of a figure | small, no hardware | kept; note the rows must mark the multilevel retention as hundreds of seconds, not 5×10⁵ s |
| 6 | **Select the next sweep target from the graph** — the densest opaque region first | selection reduces the opaque count faster than a fixed order | medium | kept, but it must be shown to predict decision value first (§7.3) |
| 7 | **Replay versus re-measure field**, with the decision model refusing to treat them as interchangeable | a mixed chain fails a check a pure-lift chain passes | medium | kept |
| 8 | **Reject a device row that lacks full pulse history** | an early-cycle row and a settled-cycle row of the same protocol are different facts | medium-low, needs device data | kept; the paper's own overlap warning (§2) is the reason |
| 9 | Differential replay of a lift against the real machine | mismatch rate on exact versus partial instructions | — | **changed**: the harness is not missing; zword ships an emulator and recompiles more than 300 decompiled functions against the originals on every gate run. What is missing is an **independent** oracle, and zword's own emulator cannot be one (`zword/README.md:39`, `zword/docs/agent-workflow.md:129`, `@ 1d2f55f`) |
| 10 | Array-level device lift | a simulated crossbar answers whether hundreds of levels survive array parasitics and IR drop | small, no hardware — a simulation only | **changed**: not "infeasible" but "not measured" — the paper reports no array measurement and defers a network-level demonstration to future work, while a *simulated* crossbar is feasible and is exactly what would test whether hundreds of levels survive parasitics. Keep only if a live decision depends on it |

An asset this workspace has and no proposal used: a second, independent decompiler is reachable from this
machine — a REA analysis server exposing Ghidra- and Hopper-backed procedure analysis, listing, decompilation
and xref tools. [DOCUMENTED, from its tool catalogue] Diffing zword's lift against a second implementation is
the cheapest available test of whether "complete" means the same thing twice, and it is not in the list
above. [UNVERIFIED — the server's outputs were not read, and its own status vocabulary is unknown]

## 5. What it would be wrong to claim

| Claim | Verdict | Why |
|---|---|---|
| "The photonic chip learns entirely on chip" | overstated | the loop has software pre-training and software fine-tuning stages, and the critic is a software network |
| "320 ps is the system's latency" | wrong as stated | calculated, for one layer, excluding inter-chip delays |
| "The HfO₂ device is deterministic" | overstated | not the paper's word; asymmetry and early drift remain |
| "Training noise no longer pollutes training" | overstated | uniformity statistics and learning-rule emulation; no trained network |
| "The device has hundreds of stable conductance levels" | wrong as stated | the paper's own caveat separates the analogue programming resolution from the count of stable states, and multilevel retention is hundreds of seconds |
| "2.5 pJ–45 fJ is the measured cost of an update" | wrong as stated | it is an E = V × I × t estimate from measured switching current at −0.5 V and 1 ms |
| "The device is hafnium oxide" | short-hand | Hf(Sr,Ti)O₂ on TiN with a TiOₓNᵧ interfacial layer |
| "TEMPO makes robots 80% better on device" | overstated | "up to", in simulation; the physical result is qualitative |
| "BrainScaleS-2 needs no ADCs" | wrong as stated | the sensor-input path bypasses conversion; the system keeps tightly coupled ADCs and digital units |
| "Neuromorphic edge parts are shipping" | defensible, vendor-framed | one card in evaluation, one vendor's production statement |
| "These trends mean zword should target neuromorphic hardware" | wrong | nothing in the three trends speaks to binary lifting; what transfers is the update discipline and the audit asymmetry |
| "This makes zword's receipts trustworthy" | wrong | the paper changes nothing about the chaining gap |

## 6. Sources

| Source | Date | What it was used for |
|---|---|---|
| [Science Advances 12(12) eaec2324, PMC13004029](https://pmc.ncbi.nlm.nih.gov/articles/PMC13004029/) | 2026-03-20 | the device physics, the numbers, the device-side vocabulary, the availability statement |
| [crossref 10.1126/sciadv.aec2324](https://api.crossref.org/works/10.1126/sciadv.aec2324) | 2026-03-20 | publication date and DOI |
| [Optica newsroom, photonic chips advance real-time learning](https://www.optica.org/about/newsroom/news_releases/2026/photonic_chips_advance_real-time_learning_in_spiking_neural_systems/) | 2026-03-05 | the photonic system and its numbers. Note the hyphenated URL is the live one; the underscored spelling 404s |
| [Optica 13(3) 457, DOI 10.1364/optica.578687](https://api.crossref.org/works/10.1364/optica.578687) | online 2026-03-05, print 2026-03-20 | the paper behind the newsroom: learning rule, hybrid loop, publication dates |
| [arXiv:2508.06962](https://arxiv.org/abs/2508.06962) | submitted 2025-08-09 | the preprint: spiking PPO, the three-stage loop, 12-bit DACs, 16×16+16 = 272 parameters |
| [Cambridge research news](https://www.cam.ac.uk/research/news/new-computer-chip-material-inspired-by-the-human-brain-could-slash-ai-energy-use) | 2026-03-20 | the university's framing of the device |
| [Qualcomm OnQ, NeurIPS 2026](https://www.qualcomm.com/news/onq/2026/12/qualcomm-ai-research-neurips-2026) | 2026-12-03 | the IQ-9075 demo claim |
| [arXiv:2610.20318](https://arxiv.org/abs/2610.20318) | 2026-10-14 | TEMPO: the frozen critic, the bounded buffer, the 80% figure |
| [Light: Science & Applications, model-free optical processors with in-situ PPO](https://www.nature.com/articles/s41377-025-02148-7) | 2026-01-01 | a *different* optical RL work — diffractive, non-spiking — checked so it is not confused with the Optica one |
| [arXiv:1909.11145](https://arxiv.org/abs/1909.11145) | 2019-09-24 | a *different* neuromorphic learning work — reward-modulated STDP on BrainScaleS-2 electronic hardware — checked for the same reason |
| [EBRAINS, from sound to movement](https://ebrains.eu/news-and-events/2026/from-sound-to-movement-brainscales-2-processes-analogue-signals-in-real-time) | 2026-08-24 | ADC-free sensor-to-actuator processing |
| [EBRAINS at NICE 2026](https://ebrains.eu/news-and-events/2026/ebrains-researchers-present-latest-neuromorphic-computing-advances-at-nice) | 2026-07-28 | the multi-chip sub-microsecond figure, which belongs here and not to the sensor work |
| [Supercomputing News, neuromorphic computing](https://www.supercomputing.news/emerging/neuromorphic-computing-2026-spinnaker2-intel-edge-robotics) | 2026-10-09 | the edge parts and their status |
| [Datasheets for Datasets](https://arxiv.org/abs/1803.09010) | 2018 | the nearest published frame for what a dataset header must record |
| [`SuperInstance/quilt-stone` @ `48edf03`](https://github.com/SuperInstance/quilt-stone) | 2026-12-21 | the format's own limits: 14 dialects, no wall-clock or floats inside hashed content, positional `seq`, verifier does not interpret kinds, v2 signature staple, key provenance as the open seam |
| [`sai2fast/zword` @ `1d2f55f`](https://github.com/sai2fast/zword) (local read-only clone) | v0.2.3 | the join's subject: function-index profiles, status axes, unexplored counts, the emulator and its stop reasons, `diff_binaries` |

## 7. What the memos missed

A fifth leg (DeepSeek-Flash) read the three memos' proposals and the format's own documents, and tried to
break them. It did not read the local files, so every claim below was re-checked against this workspace's own
copies before being written down; the line references are the ones in the local copies, and the quilt-stone
line numbers were confirmed identical at upstream `48edf03`. zword paths here are relative to the
read-only clone `upstream/zword` @ `1d2f55f`; `quilt-stone/` paths are relative to `SuperInstance/quilt-stone` @ `48edf03`, now cloned read-only at
`upstream/quilt-stone` so the citation audit resolves them against the pinned checkout. [VERIFIED]

### 7.1 The verdict

`stone-v1` proves integrity, position and the signer of what a producer chose to seal. It does not prove truth
or completeness. The format says so itself: the verifier does not "interpret kinds; it only guarantees the
links" (`SuperInstance/quilt-stone` @ `48edf03`, `quilt-stone/STONE-SPEC.md:52`), and the auditor's own notes name key
provenance as "the open seam" (`quilt-stone/docs/AUDITOR-EXPERIENCE.md:92`). Most of the proposals add payloads to a
single-writer chain, and the format's own constraints push back: no floats and no wall-clock inside hashed
content (`quilt-stone/STONE-SPEC.md:233`), `seq` is positional (`quilt-stone/STONE-SPEC.md:59`), and a v2 signature is a stapled
annotation outside the hashed prefix (`quilt-stone/design/STONE-V2-PILOTS.md:45`). [VERIFIED]

### 7.2 Wrong premises, corrected

| Proposal | The wrong premise | What the sources say |
|---|---|---|
| 2 — lifter digest in the header | the lifter build is the reproducibility unit | zword versions its *discovery rules* separately: "change to either is a new profile and a new file; older files stay valid" (`zword/src/function_index.rs:45`, `@ 1d2f55f`), with profiles running `function-index-v6` … `function-index-v19` and their own schema version. A digest of the build alone does not reproduce the index |
| 3 — one row per instruction-status transition | there is one status per function | zword's status is **plural**: `decompilation.status` (pseudocode coverage), `decompilation.ir_status`, `decompilation.ssa_status` and `graph.status` (`zword/docs/quickstart-agents.md:331`). "Complete" is also profile-relative: "static analysis cannot prove it found every instruction in an arbitrary artifact" (`zword/docs/architecture.md:11`) |
| 3 — blind-spot row naming "the block that stopped complete" | the blocker is a block | the blocker may be an unresolved indirect edge, an unsupported effect or an undiscovered candidate, so the row needs the axis and the identity, not a block index. `diff_binaries` already exists as a command (`zword/README.md:192`) |
| 4 — a second-language verifier | a second verifier is missing | the Python reader already exists and already agrees with the reference reader on stone-v1 (step 2's exit test). The risk is not writing it but believing it: the reference implementation's own census records **14 dialects** with ryu-vs-JCS float rendering (`40.0` vs `40`), UTF-16 code-unit hashing and pipe-joined signed bytes (`SuperInstance/quilt-stone` @ `48edf03`, `quilt-stone/README.md:29, 59, 62, 81`). A happy-path second reader manufactures confidence |
| 9 — differential replay | the execution harness is missing | zword ships `emulate_function` with a fixed list of stop reasons and `partial_reasons` (`zword/docs/agent-workflow.md:129`), and "on every gate run, more than 300 decompiled functions are recompiled and executed against the original binaries" (`zword/README.md:39`). What is missing is an **independent** oracle; zword's emulator shares its assumptions, so it cannot be the ground truth |
| — cross-process ordering | one chain, one order | separate processes can claim different candidates concurrently and resume after restart (`zword/docs/cli-reference.md:109`). With no wall-clock allowed and `seq` positional, chain order is *write* order, not observation order, and differs across runs |

### 7.3 What is missing, and one experiment that settles it

The gaps the review names, in the order they bite:

1. **Multi-party chains.** A v2 signature covers the tip under one producer key; there is no row-level signer.
   Two tools observing one function should each write their own producer-signed chain, the two linked by row
   hash, with an `agreement`/`conflict` row naming the resolver — never two tools appending to one chain.
2. **Row-schema versioning.** The header names an algorithm and a genesis; the verifier does not interpret
   kinds. A reader cannot know a row's shape without a per-row schema and version, per-kind validators and
   forward-compatibility rules.
3. **Clocks and ordering** (above): per-worker chains plus causal hash references, and tips anchored outside
   the chain, or a truncated suffix is invisible.
4. **Producer as subject.** When zword analyses zword, the build digest and the "complete" claims are
   self-attested. The chain proves inclusion, not completeness; "attested" and "verified" must be different
   words.
5. **Debt to the decision model.** A typed answer needs scope (binary, profile, options digest), a status
   lattice, provenance origin, uncertainty and an explicit refusal condition, and a **closure** rule: a parent
   cannot be `complete` while a reachable callee is partial or opaque. Absence of a row must never mean "no
   problem".
6. **Cost of the graph.** Rows are cheap; a live graph is not. One row per instruction transition across sweeps
   and lifter upgrades can explode, and materialising every edge duplicates zword's content-addressed store.
   Keep the chain as evidence plus compact claims; make the graph a rebuildable projection with checkpoint or
   Merkle roots; measure rows per sweep, bytes and query latency before building it.
7. **A good first use.** One ground-truthed decision — patch-diff triage: *is this changed function's
   conclusion complete, and what would change it?* — scored for accuracy, calibration and refusal against
   zword alone. Not a dashboard, and not "densest opaque region" until density is shown to predict decision
   value.

The experiment that tests all of this at once is a **false-complete challenge**. Take one open-source binary
with known ground truth, produce an honest `stone-v1` chain and graph from a real zword sweep, then — with the
same producer key — a second validly re-sealed chain in which three `partial` functions are marked `complete`
and their blind-spot rows are dropped. Put twenty ground-truthed questions to a decision model against raw
zword, the honest graph and the forged graph. [INFERRED]

**Pass:** the graph enforces closure (a `complete` function with a partial or opaque reachable node is
flagged), and the decision model downgrades or refuses the forged answers while the honest graph improves
calibration over raw zword. **Stop:** the honest graph changes no decision, or the forged chain is accepted at
the same confidence — then the join is a notary, not an evidence system, and an independent observation or
recomputation path has to be built before steps 3–5.

## 8. UNMEASURED

- Whether any of the ten proposals is worth building, which is Casey's call and not a research question.
- Whether zword's upstream has moved past the clone this workspace reads: the clone is at `1d2f55f` (v0.2.3),
  and one memo read `main` at `9c1c018` (v0.2.4) on the network. The join is being designed against a clone
  that is one release behind the upstream's tip. [VERIFIED, from the two readings]
- The paper's **Supplementary Materials** were not audited: Figs. S1–S23 and Tables S1–S2 are behind a bot
  check, so the multilevel-retention detail (fig. S2), the long-run stability figure (fig. S3) and the STDP
  replicability on other devices (fig. S4) remain unread. [UNVERIFIED]
- The **published** Optica body text was not readable (the publisher's full-text page required a token), so
  every quote from that work comes from the arXiv v1 preprint; whether the published version adds anything
  absent from the preprint is unknown. [UNVERIFIED]
- The Optica page range: crossref carries the start page 457 only; the range 457–468 is the newsroom
  release's own citation line, which also reads "(2025)" while the issue is dated 2026. [UNVERIFIED]
- Whether the brief's phrase "near-software accuracy" is the paper's wording at all: it appears in neither the
  abstract nor the release. [UNVERIFIED]
- Whether the REA server's status vocabulary matches zword's, which would make the diff proposal cheap.
  [UNVERIFIED]
- Whether the optic rules the memristor paper satisfies are the ones a decision model would need to encode as
  patterns, which is where Q4's "patterns encoded in pincher and lever-runner" would meet this work. [UNVERIFIED]
- Whether the honest graph changes any decision at all — the stop condition in §7.3, which no amount of
  reading can answer. [UNVERIFIED]
