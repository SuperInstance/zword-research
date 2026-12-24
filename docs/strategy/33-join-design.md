# The join design: three decisions, four rules

> Author: lead (Mavis) · Date: 2026-12-23 · Status: **agreed, not built**
> Purpose: turn Casey's three answers into the rules the build must obey, and say what each rule forbids.
> Nothing here has been built. Every claim about the existing system is cited; the design rules are decisions,
> tagged **[VERIFIED]** only where an artifact proves them.

---

## 1. What was asked, and what was answered

The build phase was gated on three questions in `24-open-questions.md` §1. Casey answered them on
2026-12-23. None of the three was a yes/no, and none of the three picks a runtime. All three are design
constraints.

| Question | Casey's answer, 2026-12-23 | What it changes |
|---|---|---|
| Q3 — which Quilt runtime is the substrate: the TypeScript core that runs, or `quilt-rust` which owns the ledger? | "we want to be able to use any and swap modularly with components of different languages… for our mainline project, we should probably move toward more rust as default. the versions in other languages are for portability and compatibility and understandability by others as much as anything" | The substrate stops being a runtime and becomes a **format** |
| Q4 — which direction is the product: zword as a Quilt capability, or Quilt as zword's evidence layer? | "zword could be far more powerful if it's work was graphed live in quilt and patterns encoded in pincher and lever-runner and equipment and other spreadsheet and plato utilities could reverse-engineer… research across our projects taking notes… jev and other decision models being able to take the place of engines sometimes in processing until the hard code is found" | The join's output is a **live graph** a decision model can read, not a pile of rows |
| Q6 — is NoModem in scope as a worked target? | "NoModem is mostly being studied for the technology of stepping outside the logical box and the paradigms of what devices are called and used for… there are many like this… these hold ways of seeing the world that are helpful" | NoModem is a **paradigm study**, not the join's worked target |

## 2. The rules that follow

### 2.1 The format is the interface; a language is an implementation detail

Q3 was answered with a property, not a choice: any runtime, swapped modularly, with Rust the mainline
default and the other-language versions there for portability, compatibility and understandability.

The consequence is concrete. The thing the join must agree on is the **row format**, and it must be
specifiable without reference to an implementation:

| Must hold | Why |
|---|---|
| A row is defined by bytes, fields and a canonical form, not by a type in some language | A second implementation in another language has to be able to produce the same chain |
| The format is published with **conformance vectors** — rows, digests and chains with their expected values | "Understandable by others" is only true if the others have something to check against |
| The mainline implementation is Rust; a second implementation in another language is a conformance target, not a port | Casey, 2026-12-23: "move toward more rust as default… other languages are for portability and compatibility" |
| Dialect selection stays per project, as settled for Q1 | `27-next-phase-brief.md` §2 |

The existing substrate already has the shape this needs: `quilt-stone` is a canonical receipt-chain format
with a spec and a zero-dependency verifier, and `quilt-mcp-receipts` exposes a signed chain over MCP in three
tools (`20-zword-as-prize-quilt-as-substrate.md` §3). **[VERIFIED]** The fleet runs both dialects today —
`stone.mjs` in JS and the ledger in `quilt-rust` — so "one format, many implementations" is the practice, not
a new idea.

### 2.2 A receipt is an edge in a live graph, not a row in a file

Q4's answer puts zword's work *inside* Quilt: "graphed live in quilt", with patterns encoded in pincher and
lever-runner, and equipment, spreadsheets and Plato utilities consuming it.

So the join is not only a chain. A chain answers "is this row true"; a graph answers "what does this mean,
and what is related to it". The receipt therefore has to carry the identity of the thing it is about, and
the join has to leave that identity addressable by the rest of the fleet.

| Must hold | Why |
|---|---|
| Every row names the artifact it describes by a stable identifier, not only by digest | A digest proves a payload; it cannot be queried |
| The chain remains the evidence trail, and the graph is an index over it | The fleet's law: a receipt without a chain is a rumor (`20-zword-as-prize-quilt-as-substrate.md` §4) |
| The graph is queryable by pattern, the way pincher and lever-runner query their corpora | Q4 names them as the consumers of the encoded patterns |
| A row is written once and read many times, by tools that did not write it | The verification tier already assumes a stranger with the chain file and the public key (`28-verification-spec.md` §2) |

### 2.3 A decision model may stand in for an engine

Q4 also says: "jev and other decision models being able to take the place of engines sometimes in processing
until the hard code is found and sometimes even when its know".

That is a statement about *who decides*, and it constrains the join's shape twice over.

| Must hold | Why |
|---|---|
| The join's output must be **addressable by a decision model**, not only readable by a program that knows the schema | Jev ranks and judges; it needs to address the same rows the chain holds |
| Processing must be **interruptible**: a decision model may take part in a run, and the hard-coded path must be findable when the model is done | "until the hard code is found" means the model's part is a phase with an end |
| A row written by a decision model is a row like any other, with the same evidence requirements | Otherwise the chain has two trust levels and a stranger cannot tell them apart |
| The blind-spot receipt (step 5) becomes a first-class output for a decision model too | A model that did not see something must be able to say so, or its conclusion reads as complete (`25-not-quite-best.md` B6) |

This is the one place where the join's requirements grow beyond "receipts". A chain is a list; a decision
model wants a graph with predicates over it.

### 2.4 NoModem is studied, not targeted

Q6 moves NoModem out of the join's scope and into a different one. The reason given is not that it is hard to
build — it is that it is studied for "the technology of stepping outside the logical box and the paradigms of
what devices are called and used for", alongside `ruvnet/ruview` and Zephyr's Bluetooth work.

| Consequence | Detail |
|---|---|
| Step 5's exit test needs a different worked target | A target that can be built and swept here; NoModem is AGPL-3.0 ESP-IDF firmware and cannot be run on this machine (`27-next-phase-brief.md` §6) |
| NoModem stays a **documented paradigm source** | `30-nomodem-architecture.md` §1 keeps the reasoning about device paradigms, without a build dependency |
| The study widens | `ruvnet/ruview` and the Zephyr Bluetooth page are named as further sources of "ways of seeing the world" |

## 3. What each rule forbids

| Rule | Forbidden |
|---|---|
| 2.1 the format is the interface | A row format that only one implementation can produce; a dialect chosen once for the fleet; a second implementation that is a port rather than an independent reading of the spec |
| 2.2 the receipt is an edge in a graph | A chain whose rows cannot be addressed by anything but the chain; a graph that is a separate artifact with no receipts behind it |
| 2.3 a decision model may stand in for an engine | A run whose model phase cannot be identified, resumed or ended; a second trust level for model-written rows |
| 2.4 NoModem is studied, not targeted | A build phase that waits on firmware, a toolchain or hardware it cannot have |

## 4. What does not change

- The verification tiers, the sealed tier, and the "anyone with the chain file and the producer's public key"
  rule (`28-verification-spec.md`). Q5 was settled and the answers did not revisit it.
- The receipt-cost measurements: a digest, not a payload; sha256 by default; the row is affordable
  (`26-receipt-cost-measurement.md`).
- The delivery route: fork-or-patch, not a pull request, because zword is idle (`25-not-quite-best.md` §8).
- Steps 0, 1 and 2 of the plan, which no decision gates.

## 5. What this does not settle

- Which concrete project takes the first graph, and who hosts it. **[UNVERIFIED]**
- Whether the graph lives in the Quilt substrate's own store or in a derived index beside it. The rule says the
  chain is the evidence and the graph indexes it; it does not say where the index is kept. **[UNVERIFIED]**
- How much of zword's output is "work" in the Q4 sense — a graph edge per function, per call site, per
  finding, or per campaign. The measured cost of a row is known; the right granularity for a graph edge is
  not. **[UNVERIFIED]**
- Whether a decision model may write to the chain directly, or must write through the same append path with the
  same validation. The rule says model-written rows are rows like any other; the append path's authority for
  that is not written down. **[UNVERIFIED]**

## 6. Where to read the rest

| Question | Doc |
|---|---|
| What the build phase is, in order, with exit tests | `27-next-phase-brief.md` |
| Who must be able to verify, and what that forces | `28-verification-spec.md` |
| What happened when a stranger actually tried | `29-verification-conformance.md` |
| The substrate inventory, and the gap this closes | `20-zword-as-prize-quilt-as-substrate.md` |
| What zword does not-quite-best, with the build, test and experiment lists | `25-not-quite-best.md` |
