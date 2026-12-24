# Emulation and data science: what the hardware trends change

> Author: lead (Mavis) · Date: 2026-12-23 · Status: **read and reasoned; nothing built**
> Purpose: answer Casey's question of 2026-12-23 — how the recent work on on-chip training, interface-switching
> memristors and edge adaptation bears on our low-level work — and say plainly what it does *not* bear on.
> Method: four research memos (three on MiniMax-M4 at maximum effort, one on DeepSeek-Flash) over primary
> sources, plus the paper itself read in full. Tags: **[VERIFIED]** read from a source · **[DOCUMENTED]** stated by
> a source's own text · **[INFERRED]** reasoned · **[UNVERIFIED]** could not check.

---

## 1. The answer in one paragraph

The three trends do not point zword at new silicon. They point at a **discipline**: freeze a reference, keep
the buffer bounded, spend the budget on the hard cases, and log why each update happened. [INFERRED] The
receipt chain is exactly the last of those, and the one the hardware versions of these systems do *not* have:
on a device the reason for an update is recorded nowhere; in a chain it can be. That is an audit asymmetry,
not a performance one. [INFERRED] One proposal survives from the memristor paper — a second *artifact class*
whose rows must carry identity, full history, and a measured/not-measured status — and zword already has the
vocabulary for it. [INFERRED]

## 2. What the sources actually say (the brief's corrections)

Casey's summary of the three fronts was checked against primary sources. Most of it holds; four things do not,
and they matter because the join's own documents would have inherited them. [VERIFIED]

| Claim | What the source says | Verdict |
|---|---|---|
| Photonic spiking RL: 16×16 MZI mesh + DFB-laser array, 272 trainable parameters, 1.39 TOPS/W linear, 987.65 GOPS/W nonlinear, CartPole and Pendulum, "near-software accuracy" | all of it checks out (Optica newsroom 2026-03-05; Optica 13, 457-468) | **checks out** |
| …"eliminating the energy bottleneck of converting optical signals back to electronics during weight updates" | the paper's loop is **software pre-training → in-situ optical training → software fine-tuning**, on an "opto-electronic hybrid computing testing system"; weights reach the chip through 12-bit DACs on an FPGA | **overstated** |
| 320 ps on-chip latency | calculated, for one photonic SNN layer, excluding inter-chip fibre and cabling delays | **checks out with a caveat** |
| HfO₂ memristors: deterministic interface switching instead of stochastic filaments | the paper claims uniformity, retention >10⁵ s, hundreds of conductance levels, modulation range >50, switching current ≤~10⁻⁸ A, and reproducible learning rules | **checks out** |
| …"solves the biggest hurdle in analog on-chip training" | the paper says "one of the biggest challenges in developing memristor technology", and says a network-level hardware demonstration is **future work** | **overstated** |
| …"deterministic … no longer pollutes training" | the word *deterministic* does not occur in the paper; potentiation and depression are "not a perfect symmetry"; drift stabilises only after ~500 cycles | **overstated** |
| TEMPO on Dragonwing IQ-9075, up to 80% better, no cloud retraining | the paper says **up to** 80%, **in simulation** (MuJoCo Playground); the IQ-9075 evaluation kit is the **blog's** claim, absent from the paper; the physical robot result is qualitative | **overstated / blog-sourced** |
| BrainScaleS-2 processes raw analog sensor signals without ADC conversion | checks out (EBRAINS, 2026-08-24) | **checks out** |
| …"enabling sub-microsecond multi-chip interconnects" | that number belongs to a **different** EBRAINS article and a different presentation (the multi-chip system, NICE 2026-07-28); the sensor-to-actuator page does not contain it | **not in the source** (carry-over) |
| Akida AKD1500 and Innatera Pulsar in evaluation and production | a PCIe evaluation card launched 2026-09-17; "in production" is a CEO statement (February 2026) | **overstated** |
| Akida has "native on-chip learning" | not in the cited source; it is a vendor-page claim | **not in the source** |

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
| partial lift | a conductance level whose retention was never measured | [DOCUMENTED] |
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

All are inside the existing plan; none needs new silicon.

| # | Proposal | Evidence that settles it | Cost |
|---|---|---|---|
| 1 | **Blind-spot rows first-class.** A row naming the block that stopped a function reaching "complete", carrying zword's `unexplored_range_count` and `unexplored_bytes` unchanged | the blind-spot set is non-empty and stable across runs; if it is empty, the mechanism is untested | small |
| 2 | **Lifter digest in the header.** A digest of the lifter build, not a version string | two builds that lift identical bytes yield different header digests — "dataset version" reproducible in the strong sense | small |
| 3 | **One row per instruction-status transition** between two builds, rather than one row per sweep | the diff is legible on one screen and the row count stays small; settles whether the chain is a provenance log or a change log | hours |
| 4 | **A second-language verifier** (the Python reader this workspace already has) exposed over MCP | the independent implementation accepts and rejects the same rows as the reference reader | small |
| 5 | **Receipt-shape dry run on the paper's own figure data** — encode Fig. 1G/H and Fig. 2B/C as stone-v1 rows with status and a blind-spot row | a reader can tell, from the rows alone, which numbers are device measurements and which are our reading of a figure | small, no hardware |
| 6 | **Select the next sweep target from the graph** — the densest opaque region first | selection reduces the opaque count faster than a fixed order; the only proposal that tests the learning analogy rather than the provenance one | medium |
| 7 | **Replay versus re-measure field**, with the decision model refusing to treat them as interchangeable | a mixed chain fails a check a pure-lift chain passes | medium |
| 8 | **Reject a device row that lacks full pulse history** | an early-cycle row and a settled-cycle row of the same protocol are different facts | medium-low, needs device data |
| 9 | Differential replay of a lift against the real machine | mismatch rate on exact versus partial instructions | parked — needs an execution harness outside the plan |
| 10 | Array-level device lift | — | not feasible: the paper has no array |

An asset this workspace has and no proposal used: a second, independent decompiler is reachable from this
machine — a REA analysis server exposing Ghidra- and Hopper-backed procedure analysis, listing, decompilation
and xref tools. [DOCUMENTED, from its tool catalogue] Diffing zword's lift against a second implementation is
the cheapest available test of whether "complete" means the same thing twice, and it is not in the list
above. [UNVERIFIED — the server's outputs were not read, and its own status vocabulary is unknown]

## 5. What it would be wrong to claim

| Claim | Verdict | Why |
|---|---|---|
| "The photonic chip learns entirely on chip" | overstated | the loop has software pre-training and software fine-tuning stages |
| "320 ps is the system's latency" | wrong as stated | calculated, for one layer, excluding inter-chip delays |
| "The HfO₂ device is deterministic" | overstated | not the paper's word; asymmetry and early drift remain |
| "Training noise no longer pollutes training" | overstated | uniformity statistics and learning-rule emulation; no trained network |
| "TEMPO makes robots 80% better on device" | overstated | "up to", in simulation; the physical result is qualitative |
| "BrainScaleS-2 needs no ADCs" | wrong as stated | the sensor-input path bypasses conversion; the system keeps tightly coupled ADCs and digital units |
| "Neuromorphic edge parts are shipping" | defensible, vendor-framed | one card in evaluation, one vendor's production statement |
| "These trends mean zword should target neuromorphic hardware" | wrong | nothing in the three trends speaks to binary lifting; what transfers is the update discipline and the audit asymmetry |
| "This makes zword's receipts trustworthy" | wrong | the paper changes nothing about the chaining gap |

## 6. Sources

| Source | Date | What it was used for |
|---|---|---|
| [Science Advances 12(12) eaec2324, PMC13004029](https://pmc.ncbi.nlm.nih.gov/articles/PMC13004029/) | 2026-03-20 | the device physics, the numbers, the device-side vocabulary |
| [Optica newsroom, photonic chips advance real-time learning](https://www.optica.org/about/newsroom/news_releases/2026/photonic_chips_advance_real-time_learning_in_spiking_neural_systems/) | 2026-03-05 | the photonic system and its numbers |
| [Optica 13, 457-468](https://opg.optica.org/optica/fulltext.cfm?uri=optica-13-3-457) | 2026 | the paper behind the newsroom: latency definition, full-system power, the hybrid loop |
| [arXiv:2508.06962](https://arxiv.org/abs/2508.06962) | 2025-09-09 | the preprint of the photonic work |
| [Cambridge research news](https://www.cam.ac.uk/research/news/new-computer-chip-material-inspired-by-the-human-brain-could-slash-ai-energy-use) | 2026-03-20 | the university's framing of the device |
| [Qualcomm OnQ, NeurIPS 2026](https://www.qualcomm.com/news/onq/2026/12/qualcomm-ai-research-neurips-2026) | 2026-12-03 | the IQ-9075 demo claim |
| [arXiv:2610.20318](https://arxiv.org/abs/2610.20318) | 2026-10-14 | TEMPO: the frozen critic, the bounded buffer, the 80% figure |
| [EBRAINS, from sound to movement](https://ebrains.eu/news-and-events/2026/from-sound-to-movement-brainscales-2-processes-analogue-signals-in-real-time) | 2026-08-24 | ADC-free sensor-to-actuator processing |
| [EBRAINS at NICE 2026](https://ebrains.eu/news-and-events/2026/ebrains-researchers-present-latest-neuromorphic-computing-advances-at-nice) | 2026-07-28 | the multi-chip sub-microsecond figure, which belongs here and not to the sensor work |
| [Supercomputing News, neuromorphic computing](https://www.supercomputing.news/emerging/neuromorphic-computing-2026-spinnaker2-intel-edge-robotics) | 2026-10-09 | the edge parts and their status |
| [Datasheets for Datasets](https://arxiv.org/abs/1803.09010) | 2018 | the nearest published frame for what a dataset header must record |

## 7. UNMEASURED

- Whether any of the ten proposals is worth building, which is Casey's call and not a research question.
- Whether zword's upstream has moved past the clone this workspace reads: the clone is at `1d2f55f` (v0.2.3),
  and one memo read `main` at `9c1c018` (v0.2.4) on the network. The join is being designed against a clone
  that is one release behind the upstream's tip. [VERIFIED, from the two readings]
- Whether the REA server's status vocabulary matches zword's, which would make the diff proposal cheap. [UNVERIFIED]
- Whether the optic rules the memristor paper satisfies are the ones a decision model would need to encode as
  patterns, which is where Q4's "patterns encoded in pincher and lever-runner" would meet this work. [UNVERIFIED]
