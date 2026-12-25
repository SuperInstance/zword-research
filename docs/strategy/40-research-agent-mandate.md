# Research agent mandate: three pillars, one frontier

> Author: lead (Mavis) · Date: 2026-12-25 · Status: **mandate; first dossier issued 2026-12-25**
> Purpose: the mission, the questions, the terminology, the loop and the evidence rules for an autonomous,
> long-running research agent working at the intersection of dynamical algebra, free probability and cyber-physical
> control. Nothing here has been researched. This is the brief, not the results.
> Tags: **[VERIFIED]** read or measured · **[DOCUMENTED]** a paper or a doc says it · **[INFERRED]** reasoned ·
> **[UNMEASURED]** not measured (the house rules name this one **[UNVERIFIED]**).

**Companions.** `41-axis-catalogue.md` holds the axes in full — the rationale, the sub-questions, the minimal
example and the literature status of each. `42-working-state.md` is the working state artifact: it is rewritten
at the end of every cycle, and it is the gate between one cycle and the next (§4.3). `43-research-dossier.md` is
the research dossier: the single evolving document, holding the executive synthesis, the notation and operator
glossary, the theorem and conjecture ledger, and the worked toy models (§5).

---

## 1. Mission & Research Scope

**The mission.** Map, formalize and synthesize the frontier intersections among three pillars.

| Pillar | Name | What it brings |
|---|---|---|
| I | **Dynamical Algebra** | Noncommutative operator algebras; C\*- and von Neumann algebraic dynamics; Koopman and Perron–Frobenius operator lifts; Lie-algebraic and Hopf-algebraic symmetries of time-evolution semigroups; differential-algebraic equations (DAEs) |
| II | **Free Fisher Information** | Voiculescu's free probability theory; conjugate variables; free score functions; non-microstates free entropy \`chi*(X_1, …, X_n)\`; free Cramér–Rao bounds; free Brownian motion and semicircular interpolations |
| III | **Cyber-Physical Control Loops (CPS)** | Closed-loop feedback architectures; distributed networked sensing and actuation; stochastic optimal control; passivity and dissipativity theory; hybrid automata; real-time stability under bounded bandwidth or quantization |

**In scope.** Mathematical physics, noncommutative probability, systems theory, control engineering — and the
formal objects of those four: operator algebras, tracial von Neumann algebras, semigroups, pencils, Hilbert
spaces, dissipativity functionals, stochastic optimal control, hybrid automata.

**Out of scope.** Applied cryptography, adversarial evasion, offensive security, and their vocabulary. Information
constraints are stated only in the vocabulary of §3.2, and the mechanism that carries one is named as a
**conditional expectation** where a channel is meant. A sentence that cannot be rewritten in that vocabulary does
not belong here. [INFERRED — a scope rule, not a finding]

**Also not in scope.** Implementation, deployment, product work, and any claim about hardware, latency, throughput or memory residency. The mandate produces documents, proofs and counterexamples, not code or measurements of a
running system. A numerical experiment on a mathematical object — random matrices converging to free variables — is
allowed, and is reported as a measurement of mathematics, not of hardware. Everything here is provisional until
Casey says otherwise, and the house rules in `AGENTS.md` apply unchanged: every claim cited, every finding tagged,
"UNMEASURED is an answer".

## 2. Core Research Questions

Nine questions carry the mandate. Each is deliberately answerable, and each names the pillars it spans.

**Q1 — Is there a common algebraic object behind the three pillars?** Pillar I has operator algebras and
semigroups; Pillar II has tracial von Neumann algebras and free products; Pillar III has transfer functions, pencils
and delay lines. Are these the same objects wearing different clothes — a semigroup, a *-algebra and a transfer
function as three faces of one category? *Answerable in principle:* "no, and here is the obstruction" is worth as
much as "yes". [INFERRED]

**Q2 — What does a free Fisher information measure, when the state is a system and not a distribution?** Pillar II
has \`Phi*\`, a scalar attached to a measure or a state. Pillar III measures how much a system reveals about its
state through an observability or dissipation functional. Is there a free analogue of Fisher information for
*estimation* — a free Cramér–Rao bound — playing the role the classical one plays in statistical observability?
[UNMEASURED]

**Q3 — Does the free product with amalgamation give the right algebra for a network, and does the free Fisher
information compose?** A network of CPS nodes sharing a bus or a clock is a free product over a common subalgebra.
Do the interconnections — series, parallel, feedback — have free analogues at all, and is there a law of
composition for \`Phi*\` across a network, the way Fisher information is subadditive across a classical
convolution? [UNMEASURED]

**Q4 — Does information lose the same way in the free setting?** Classically, Fisher information cannot increase
under a channel, and Stam's inequality bounds the loss in a finite block by the entropy of the source. Do the free
analogues hold: does \`Phi*\` decrease under a CPTP map, under sampling, under a zero-order hold, under
quantization; and is there a free inequality of Stam's type relating the free entropy of a joint law to that of
its marginals? [UNMEASURED]

**Q5 — Is there a free Cramér–Rao bound, and is it sharp in the large-dimension limit?** Classically the
asymptotic covariance of an efficient estimator is the inverse of the Fisher information. In the free setting the
"sample" is not a sequence of independent draws but the free product of a network's nodes, and the parameter is
an operator rather than a scalar. Is there a bound of the same shape, in which space, and is it attainable?
[UNMEASURED]

**Q6 — Can a dissipativity functional be lifted, and stay a dissipativity functional?** Pillar I lifts a flow to
an operator on observables (Koopman, Perron–Frobenius). Pillar III has passivity and dissipativity: a storage
function that decreases along trajectories. Does the lift carry the storage function, the contractivity, or
neither? [INFERRED]

**Q7 — What is the algebraic signature of a feedback loop?** A closed loop is a composition; an operator algebra
says compositions are Fredholm operators, and a Fredholm operator has an index. Does the index of a feedback
operator count the unstable poles, the modes a delay line hides, or the DAE modes a descriptor system hides? If
so, one index would unify delay margins, sampled stability and DAEs. [INFERRED — the unification is a conjecture
of this mandate, not a fact]

**Q8 — Where do the three pillars actually meet in the free-noise limit?** Pillar II's noise is free
(semicircular); Pillar III's is Brownian and its channels are capacity-bounded; Pillar I's algebra has a natural
\*-algebraic notion of "free" behaviour (free products, free amplifications). Is there a regime in which a CPS
driven by free noise has a closed-loop stability criterion stated in free-probabilistic terms? [UNMEASURED]

**Q9 — What would falsify the premise that these three pillars intersect?** The mandate must be able to fail. An
empty intersection, measured and documented, is a result — and "UNMEASURED is an answer" means the absence of an
intersection is never silently recorded as zero. [INFERRED]

**Where these stand in the literature.** Three of these questions are partly answered already, and the answers change what the axes are for. The composition law of the operator-valued free Fisher information (Q3), the
operator-valued Cramér–Rao inequality (Q5) and a free stochastic maximum principle (the neighbourhood of Q2) are
documented in sources read on 2026-12-25; the behaviour of the free Fisher information under a conditional
expectation (Q4) is not, and is now the sharpest open question in the program. The map, with citations, is
`43-research-dossier.md` §1, and each axis's literature status is in `41-axis-catalogue.md`.

## 3. Terminology & Framing Guidelines

**The rule.** Every concept the mandate uses has one name in the mandate's own text, and that name is the one the
literature uses. Where two literatures use different words, the document says once which it uses and why. The
purpose is not tidiness: it is that a reader must be able to tell, from a single sentence, whether a claim is
about the classical world or the free one.

### 3.1 The terms

| Term | What it means here |
|---|---|
| tracial W\*-probability space | a pair \`(tau, (A, tau))\`: a von Neumann algebra \`A\` with a tracial state \`tau\`; the setting for free random variables, free Brownian motion and CPTP maps |
| \`*-distribution | the law of an operator-valued random variable in the noncommutative sense, \`mu(X)\` |
| conjugate variable | the Fuglede–Kadison derivative \`xi = mu'(X)\` of a \`*\`-distribution |
| free score function | the free analogue of the score: the sensitivity of the law to the observable, through the free Stein identity |
| free Fisher information \`Phi*\` | Voiculescu's free analogue of Fisher information. **The measure-level and the state-level versions are different objects with the same name; a document that uses both must say which.** |
| non-microstates free entropy \`chi*\` | free entropy defined without a finite-dimensional approximation |
| free product with amalgamation | the algebra of independent structures sharing a common subalgebra \`B\` |
| conditional expectation | the trace-preserving projection onto a subalgebra: the noncommutative channel, the free counterpart of conditioning on an event, and the canonical formalization of a lost packet |
| subordination function | the analytic handle on free convolution, and on free convolution with amalgamation |
| Koopman / Perron–Frobenius operator | the two lifts of a flow: to an operator on observables, and to an operator on measures |
| passivity / dissipativity | the storage-function view of stability: a functional that cannot increase along the loop |
| observability | the classical sense — the output determines the state — and the statistical sense — the parameter is estimable; a document says which |
| coarse-grained projection | a lossy map applied to a state: the projection onto a coarser description |

### 3.2 The banned vocabulary, and the mandated framing (binding)

The mandate does not use the vocabulary of applied cryptography, adversarial evasion or offensive security, and does
not borrow analogies from them. Banned outright: attack, attacker, adversary, adversarial, stealth, evade, bypass,
exploit, payload, covert, infiltration, intrusion, backdoor, reconnaissance, denial of service, secrecy, secret,
obfuscation, and concealment. The word "key" is banned in the cryptographic sense only — "Haar unitary" and "the
key property" are standard free-probability terms and are permitted, and so is "hidden mode", standard control
language for the modes a descriptor system does not expose.

**Every information-loss constraint is stated in this vocabulary, and the document names which entry it uses.** The
entries have different mathematics and different remedies, so a constraint that does not say which one it is has
not been stated:

| The constraint is about | the mandate says |
|---|---|
| what the observer can resolve | an **observability limit** |
| how much the channel carries | a **stochastic channel capacity** |
| the mode structure against the observable subspace | **spectral decoupling** |
| a lossy summary of the state | a **coarse-grained projection** |
| what the loop's dissipation accounts for | **dissipative information loss** |
| the noise entering the loop | **channel noise** |
| a bounded decision-maker or a bounded sensor | **bounded rationality** |
| the price of resolution | a **rate–distortion** trade-off |
| a lost packet | **packet erasure** |
| the channel itself | a **conditional expectation**, or a CPTP map |

**Every perturbation analysis names which of these it is**, because the four answer different questions:
**robustness** is worst-case performance under a perturbation; **resilience** is recovery after one;
**input-to-state stability (ISS)** is the gain from a disturbance to the state; **disturbance attenuation** is the
size of the steady-state response to a disturbance.

The second rule follows from the first: **the classical object and the free object are never named by the same
word.** "Fisher information" means the classical one; "free Fisher information" means Pillar II's. A sentence that
mixes them without saying so is a defect, and the reviewer rejects it.

### 3.3 Notation

The mandate writes mathematical names in ASCII — \`Phi*\`, \`chi*\`, \`xi\`, \`mu\`, \`tau\`, \`L2\` — rather than in Greek or Unicode: every file stays greppable, and the citation auditor reads ASCII without an encoding question. A
document that needs a symbol the ASCII form cannot carry states the symbol in words on first use and then uses the
words.

Classical and free objects are paired by name in every table and every claim, and where a free counterpart has no
classical analogue at all, the document says so instead of inventing one.

## 4. Iterative Operating Loop

The research is executed in **structured cycles**. A cycle is one stage of one axis, and every cycle ends with the
working state artifact updated (§4.3). The shape is fixed so that a long autonomous run cannot drift: each stage
produces something a reader can check, and the loop stops on a result, not on a budget.

### 4.1 The stages of a cycle

| Stage | What it produces | What ends it |
|---|---|---|
| **1. Formalize** | the axis's question as a proposition or a conjecture, with the four-part formalization of §4.1a: the tracial W*-probability space, the generators, the domain assumptions, and the control architecture | the statement can be formalized. If it cannot, the axis is reported as unformalizable — which is a result, and the axis stops |
| **2. Hypothesize** | **one concrete bridge**: a lemma, a proposition, or a modeling bridge connecting at least two of the three pillars, stated precisely enough that a reader can say whether it is true | the bridge is stated, names the two pillars it connects, and is checkable. A statement that could sit in either pillar alone is not a bridge and does not end the stage |
| **3. Derive** | the argument, every borrowed step cited | the derivation either reaches the claim or reaches a named obstruction |
| **4. Test / Stress-test** | the hypothesis evaluated on a minimal solvable example (§4.1b), the computation carried out, and the counterexample hunt around it: the model class, the parameter regime, the dimension or the limit in which the claim fails | the example has been carried to an answer and the hunt has recorded what it tried, including the failures |
| **5. Verify** | the statement checked against the limiting cases of §4.1c, each limit worked out and recorded | every limit has been checked, and a limit that fails has been reported as a falsification |
| **6. Refine & branch** | the decision point: when the stress test or a limiting case failed, the assumptions are adjusted and the failure is logged — tracial state to non-tracial state, scalar freeness to operator-valued freeness, the domain, the trace, the topology | either the adjustment is made and logged, or the statement is refuted and the axis stops with the refutation published |
| **7. Conjecture** | the numbered open conjectures, each with the observation that would settle it and its tag | the conjectures are stated, not implied |
| **8. Hand over** | the axis document: eight parts, cited, tagged, under ~500 lines | the document is written and the citation audit is clean |

### 4.1a What a formalization must contain

Every axis's formalization states these four, in this order, as hypotheses rather than as results. Each
assumption carries a tag saying whether the literature requires it **[DOCUMENTED]** or the agent chose it
**[INFERRED]**.

1. **The tracial W*-probability space.** A pair `(M, tau)`: `M` a von Neumann algebra, `tau` a tracial state.
   State whether `M` is a factor or has atoms, whether it is finite or properly infinite, whether `tau` is
   normalized, and — where a network is in play — how the trace of the free product with amalgamation is fixed.
2. **The generators.** The semigroup's generator `L` — a Lindblad or Ornstein–Uhlenbeck operator, a heat
   generator, or the evolution of the free Markov process — with its domain `D(L)` stated, and the state space
   the observables live on.
3. **The domain assumptions.** Self-adjointness, or the self-adjoint extension chosen where the generator is
   only symmetric; boundedness of the observables; the finite moments the free Fisher information and the
   free entropy need in order to exist; and the trace-classness a non-microstates `chi*` requires.
4. **The control architecture.** The loop, written out: plant, sensor, the channel between them, estimator,
   controller, actuator, delay. State which component is the controller and which is the channel, because that
   choice decides which of the five framings in §3.2 applies, and what "the observer" means in the axis.

An assumption left implicit is an assumption the next cycle will quietly change.

### 4.1b The minimal solvable example

The hypothesis is tested on the smallest model in which the quantities can be computed, and the computation is
shown. Two rules make the test worth something: the example must be carried to an answer — a number, a
formula, a contradiction — and not merely set up; and it must be the case that would break the hypothesis if
the hypothesis were false.

The **canonical example**, unless an axis has a better one, is the **free LQG system**: a SISO linear system
`dx_t = A_p x_t dt + B_p u_t dt + c dW_t` with a measurement `dy_t = H_p x_t dt + dN_t`, where `W_t` and `N_t` are
free Brownian motions over a tracial von Neumann algebra `(M, tau)` rather than classical Wiener processes, so
the state is operator-valued and the filter is a free Kalman–Bucy filter. The plant matrices are subscripted so
that `A` stays an algebra and `B` a subalgebra, as the dossier glossary has them.
two-node coupled oscillator ring specified by free cumulants, and the **finite-N check** is a matrix-valued
simulation at finite `N` from a Wigner or Wishart ensemble.

Each model is specified in full — what is computed on it, what is reported, and the rules that make the
measurement worth something — in `41-axis-catalogue.md` under the axis that uses it. The free LQG example is
worked step by step in `43-research-dossier.md` §4.1. [INFERRED as a formalization; the literature on the free
Riccati equation and the free filter is to be read, not assumed]

### 4.1c The limiting cases

A free statement that has no classical counterpart is not a free analogue of anything, and a statement checked
only in the interior of its parameter range has not been checked where it matters. Every statement is checked
against four limiting cases, each worked out rather than asserted.

1. **The classical commutative limit.** The algebra is commutative (maximal abelian) with a faithful tracial state; the free setting becomes classical probability, and every free statement must reduce to its
   classical counterpart — the free Fisher information to the classical one, the free Cramér–Rao bound to the
   classical bound, the free Riccati solution to the algebraic Riccati solution.
2. **The zero-noise limit.** As the noise level goes to zero the classical bound becomes vacuous because the
   information diverges, and the estimate becomes exact. The free statement must reproduce that behaviour, and
   the rate at which the free Fisher information diverges is part of what is checked.
3. **The decoupling limit `tau(ab) = tau(a)tau(b)`.** When the state becomes multiplicative — the trace becomes
   a character — free independence becomes classical independence and the free cumulants become the classical
   cumulants. Every statement about free cumulants must reduce to the classical cumulant statement.
4. **The stability boundary.** The point at which the closed loop loses stability is where the Riccati equation
   stops having a stabilizing solution and the free Fisher information of the estimate stops being positive
   definite. The statement must say what happens at the boundary, not only on one side of it.

A limit that fails is a falsification of the statement, and it is reported with the same weight as a
counterexample found by the hunt.

### 4.1d Refine and branch

The loop branches where the evidence says the current statement is wrong for the reason given, not where the
work became hard. When the stress test or a limiting case fails, the agent does not push on with a statement it
knows to be false: it adjusts the assumptions, logs the failure, and returns to the stage the adjustment
implicates.

The adjustments the mandate expects, in rough order of how much they change the question:

- **Tracial to non-tracial.** A tracial state `tau` is what makes the free cumulants of a tuple behave as they
  do, and dropping the trace changes which free statements survive. The literature already bounds this move: on
  an algebra that carries a trace the non-tracial free Fisher information is infinite (dossier entry T-4), so
  the only surviving route is through the core and completely positive maps. If a statement holds only under the
  trace, that is what the document says.
- **Scalar to operator-valued freeness.** A free product of scalars and a free product of algebras are different
  settings, and the free Fisher information of an operator-valued random variable is not the free Fisher
  information of a scalar one. When the scalar version of a claim fails, the operator-valued version is a
  different claim and is stated as one.
- **Domain, trace and topology.** A weaker domain assumption `D(L)`, a different normalization of `tau`, or a
  different topology on the algebra changes what the operator statements mean.

Every adjustment is logged with the failure that forced it, the assumption that changed, and what the adjustment
costs the statement. A reader must be able to see the search move, not only the final claim.

### 4.2 What every cycle records

- **Derivations.** Every step of the argument, with a citation for every step that is not the agent's own algebra.
- **Hypotheses.** The bridge statement, with the two pillars it connects named. The shape of a bridge is "if *X*
  holds in one pillar, then *Y* holds in another", where *X* and *Y* are objects each pillar already has — a
  candidate for Axis D has the shape of the classical data-processing inequality with the Fisher information
  replaced by the free one, under a CPTP map on a tracial von Neumann algebra. The shape is **[INFERRED]**, and
  no candidate is a claim until it is proved or refuted.
- **Counterexamples.** The search, not only the hit: the model classes tried, why each was chosen, what each
  showed. A hunt that reports only the model it won in has not been hunted.
- **Stress tests.** The minimal solvable example, its computation, and the reading of it — including the case
  where the example agrees and the general case is still open.
- **Open conjectures.** Numbered, tagged, each with the observation that would settle it. These are what the
  next cycle inherits, and they are the mandate's real output.
- **Limits.** The four limiting cases of §4.1c, each worked out: what the statement becomes, and whether it
  survives.
- **Failures.** Every failed attempt, with the assumption that failed and the adjustment it forced. A cycle
  that reports only what worked has not been run honestly.

### 4.3 The working state artifact, and the gate

The working state artifact is `docs/strategy/42-working-state.md`: one file, rewritten, never grown without
bound. It carries the axis and the cycle in progress, the bridge under test and the two pillars it connects,
what was settled since the last cycle, what failed and which assumption it forced, the open conjectures by
number, what the next stage needs, and what would make the next cycle not worth running.

**The gate.** A cycle is not finished until the working state artifact has been updated and the axis document
(or the catalogue entry) reflects it. Proceeding to the next cycle without the update is the one failure the
loop cannot recover from, because the next cycle's starting point is exactly what the update carries. If a
cycle cannot be closed, the agent stops and says so in the artifact rather than continuing on a state only it
knows.

### 4.4 Between axes

When an axis stops, its document is published and the conjecture ledger is updated with everything it left open.
The next axis starts from the ledger, not from the agent's memory, so that an interruption costs a cycle and
not an axis. The order the axes are worked in is recorded in the working state artifact.

### 4.5 Stopping conditions

An axis stops when either (a) the conjecture is settled — proved, or refuted with a counterexample — or (b) the
axis is empty: the intersection does not exist in the model classes examined, and the emptiness is documented
with the search that established it. Condition (b) is a result and is published like any other. There is no
third stopping condition, and in particular no "ran out of budget" stop that produces an unfinished document.

### 4.6 What the agent must not do

It must not assert a result it has not derived; it must not quote more than about thirty lines from any source;
it must not let a document exceed about five hundred lines; it must not edit the pinned clones (they are
read-only, `AGENTS.md` rule 1); and it must not publish to any repository other than
`SuperInstance/zword-research` (`AGENTS.md` rule 2).

### 4.7 The axes in order

Axes are the unit of work: each is a *question*, not a topic. **Axes A–E are Casey's.** Axes F–H are the
lead's proposals and are **[INFERRED]** until he confirms or replaces them. The rationale, the sub-questions,
the minimal example and the literature status of every axis are in `41-axis-catalogue.md`; the live map of
what the literature already settles, and of the dead ends, is in `43-research-dossier.md` §1.

| Axis | Question | Status |
|---|---|---|
| **A** | Can `Phi*(X_t)` along a noncommutative Ornstein–Uhlenbeck or Lindblad semigroup serve as a strict Lyapunov functional for closed-loop stabilization of high-dimensional or mean-field cyber-physical systems? | Casey's |
| **B** | When a system's state observables evolve under a free stochastic differential equation (free SDE), what is the exact control-theoretic interpretation of the conjugate variable `xi_i`? Does it correspond to a dual/adjoint costate in Pontryagin's maximum principle lifted to a tracial W*-probability space? | Casey's |
| **C** | Model a network of CPS nodes using amalgamated free products over a common subalgebra `B` (representing shared bus state or clock synchronization). How do operator-valued free Fisher information `Phi*(X:B)` and subordination functions behave under series, parallel, and feedback interconnections? | Casey's |
| **D** | Formulate analogues of the free Stam inequality and free Fisher information decay under discrete-time sampling, zero-order holds, packet drops modeled as completely positive trace-preserving (CPTP) maps, and finite-alphabet quantization. | Casey's |
| **E** | Establish lower bounds on asymptotic estimation error variance for a cyber-physical observer estimating operator-valued parameters in the large-dimension limit (N → infinity random matrix regimes converging to free variables). | Casey's |
| **F** | The index of a feedback loop: does the Fredholm index of the feedback operator count the unstable poles, the modes a delay line hides, or the DAE modes a descriptor system hides? | Lead's proposal, **[INFERRED]** |
| **G** | The Koopman lift of a dissipative system: does the lift carry the storage function, the contractivity, or neither? | Lead's proposal, **[INFERRED]** |
| **H** | Symmetry of the semigroup versus symmetry of the loop: does the dissipation survive the closure of the loop? | Lead's proposal, **[INFERRED]** |

## 5. Required Deliverable Structure

The program produces five kinds of document; only the dossier grows over time.

### 5.1 The axis document — one per axis

Eight parts, one per stage of §4.1: (1) the question formalized, with §4.1a; (2) the bridge, the two pillars
it connects, and the statement to be proved or refuted; (3) the derivation, with a citation for every step
that is not the agent's own algebra; (4) the minimal solvable example of §4.1b, carried to an answer, with
the counterexample hunt recorded; (5) the four limiting cases of §4.1c, each worked out; (6) the adjustments
the failures forced, each with the failure that forced it and what it cost the statement; (7) the numbered
conjectures, each with the observation that would settle it; (8) the evidence ledger — every claim with its
tag and its citation, and the gaps that remain.

Each axis document is named `docs/strategy/<n>-axis-<letter>-<slug>.md`, takes the next free number, and is
listed in the workspace index in the same commit. Under about 500 lines: an axis that will not fit is two
axes, not a longer document.

### 5.2 The axis catalogue

`41-axis-catalogue.md` — for every axis: the question verbatim, why it is a question, the sub-questions,
the minimal example, what the literature already settles with a citation and a date, and what remains open.
A new cycle reads it so that no cycle re-derives a known result.

### 5.3 The working state artifact

`42-working-state.md` — rewritten at the end of every cycle (§4.3). It carries the axis and stage in progress;
the bridge under test and the two pillars it connects; what was settled since the last cycle; what failed and
which assumption it forced; the open conjectures by number; what the next stage needs; what would make the
next cycle not worth running; and the change log.

### 5.4 The research dossier

`43-research-dossier.md` — the single evolving document of the program, with four sections: **the executive
synthesis** (the bridges that hold, the dead ends and the searches that killed them, and the open problems
ranked by leverage); **the notation and operator glossary** (one symbol per object across the three
literatures, and the pairing rule that keeps the classical object and the free object apart); **the theorem
and conjecture ledger** (every numbered statement with a status, its exact hypotheses, its proof outline, and
where the full text lives); and **the worked toy models** (at least one model carried step by step to an
answer, with what it does not establish).

The dossier is rewritten, not appended to, and it splits into numbered parts when it outgrows the ~500-line
cap. The conjecture ledger lives inside it: a ledger entry is a dossier entry, and the working state artifact
references entries by number rather than copying them.

### 5.5 The negative-results note

Published with the synthesis: the axes that were empty, and the search that established it. An empty axis is
a result, and it is written the same way as a positive one.

### 5.6 What is not a deliverable

No document in this workspace is a product. There is no implementation, no deployment and no measurement of a running system; a numerical experiment on a mathematical object is a measurement of mathematics and belongs
in an axis document, with the ensemble and the observable stated.

## 6. Evidence rules

The workspace rules apply unchanged and are restated here because they are the ones most likely to be broken by
a long autonomous run.

- **Every claim cites** a `path:line`, a repository URL plus a SHA, or a URL plus a date. - **Every finding is tagged** **[VERIFIED]** (read from the artifact or proved this session), **[DOCUMENTED]** (a
  paper or document says so), **[INFERRED]** (reasoned from what is cited), or **[UNMEASURED]**.
- **UNMEASURED is an answer.** Absence of data is never zero, never "no difference", never "equivalent".
- **No speculation about people**; no accusations; observations with citations only.
- **Quote at most ~30 lines** from any source; keep a document under ~500 lines.
- **Generated blocks are never hand-edited**; a leg owns exactly one file.
- After editing any document, re-run `python3 .scratch/cite_check2.py`; a citation that resolves to the wrong
  file or to a line that does not exist is a defect in the document, not in the auditor.
- **No security vocabulary.** Information constraints are observability limits, stochastic channel capacities,
  spectral decoupling, coarse-grained projections or dissipative information loss; the noise is channel noise,
  the decision-maker is boundedly rational, the price of resolution is a rate–distortion trade-off, the lost
  packet is an erasure, and the channel is a conditional expectation — nothing else (§3.2).

### 6.1 Literature policy

- **The source is the primary one.** A paper is cited to the publisher's page, the DOI, or the arXiv abstract
  page — never to a summary, an aggregator, a lecture-note reproduction of someone else's theorem, or an
  encyclopaedia entry. Where a result is known to the agent from training and no source has been read, the
  claim is tagged **[UNMEASURED]** and the source is named as *to be read*, never cited as though it had been.
- **Textbooks are cited for results that are textbook results** — the Cramér–Rao inequality, the
  data-processing inequality, the Fredholm index of a Toeplitz operator, the passivity theorem — and the
  edition and page are given.
- **Preprints are cited as preprints.** An arXiv number is a preprint; if the work has since been published, the
  published version is cited and the arXiv number noted. The mandate does not treat a preprint as settled when a
  published version exists, and does not present its own conjecture as published work.
- **Every citation carries a date**, because the literature moves: a result that was true on the date the axis
  document was written may have been superseded.
- **A classical counterpart is cited when the free claim modifies it.** The free analogue is only interesting
  next to the classical result it modifies, and the classical source is what the free claim is measured against.

## 7. Risks, and what to do about them

- **The intersection may be thin.** The most likely outcome of Axis A is that the free Fisher information is monotone under free convolution powers but is not a *control* Lyapunov function, because it is a functional of the distribution and not of the state. That is a result, not a failure, and §4.5 condition (b) covers it.
- **The free analogues may not exist, or may not be monotone.** Axis D is where this bites hardest: the classical data-processing inequality for Fisher information is a theorem, and its free counterpart may fail outright, in which case the sharpest possible outcome of the axis is "the free Fisher information *increases* under a CPTP map, here is the smallest example, and here is what it costs the control design". A negative result of that shape is worth more than a positive one that is only true by analogy.
- **The bound may not survive the estimator.** Axis E's classical counterpart is a theorem about *unbiased* estimators of *scalar* parameters; a CPS observer estimates an operator, over a delay, with a bias that has to be defined in a tracial algebra. If the classical shape does not survive, the axis's result is the precise statement of how it fails — worth more than a bound that holds only in a model the control engineer cannot build.
- **The free analogue may not exist at all.** Some sub-questions may have no noncommutative counterpart. The mandate must say so rather than invent an analogue by analogy; a named open question with no candidate answer is better than a plausible but wrong construction. Axis B is where this bites hardest: the conjugate variable, the costate and the score are three different adjoints, and the classical analogy pulls them together.
- **The adjustment may not be available.** §4.1d assumes the failure can be answered by changing an assumption. If no adjustment rescues the statement, the axis ends with the failure, and that is a published result.
- **The network model may be the wrong model.** Axis C's formalization of a shared bus or clock by a common subalgebra is a proposal, not a given. If the product-with-amalgamation models something other than a shared bus, that is the axis's first finding, not a failure to hide.
- **Vocabulary drift.** The most likely way this mandate goes wrong is not mathematics; it is that "information" language drifts back toward security language. The rule in §1 and §3 is the guard.
- **Unbounded documents.** A long autonomous run accumulates text. The ~500-line cap and the one-file-per-leg rule exist for this; a leg that will not fit is two legs.
- **The measure/state confusion.** Free Fisher information for a *measure* and for a *state* on a tracial von Neumann algebra are different objects with the same name. Axis A sub-question 5 exists to keep them apart from the first line of work.

## 8. Open decisions for Casey

1. **Are Axes F–H the right axes?** Axes A–E are Casey's; F–H are the lead's proposals. Confirm, replace, or
   reorder them. This is the first decision and it gates the rest.
2. **How far into Pillar II does the mandate go?** Free probability has a technical floor: tracial von Neumann
   algebras, free products with amalgamation, semicircular laws, free Brownian motion, the Fuglede–Kadison
   derivative, subordination functions, CPTP maps and conditional expectation. It may be that some axes are better
   served by stating the free object abstractly and citing, than by deriving it.
3. **Is the deliverable a document set or a single synthesis?** §5 proposes both, with the synthesis last.
4. **What counts as settled for an axis** — a proof, a counterexample, or a measured boundary of the model class?
   §4.5 allows all three and requires the choice to be stated in the document.
5. **Which trace?** Axes C, D and E may depend on the choice of tracial state on the free product, and there is no
   canonical one. Is a preferred trace to be fixed at the outset, or is the trace-dependence itself the object of
   study?
6. **How much numerics?** Axis E's sub-question 6 asks for a finite-N check against the stated bound. The scope
   forbids claims about running systems, but a numerical experiment on random matrices measures a mathematical object
   and is allowed. Is a numerical leg in scope, and at what N?

## 9. Bibliography — the anchors, and what still has to be read

| Work | Reference | Status |
|---|---|---|
| Voiculescu, *Free Entropy* | arXiv:math/0103168 (26 Mar 2001) | **Read.** Defines free entropy and free Fisher information; the definition Pillar II rests on |
| Shlyakhtenko–Tao, *Fractional free convolution powers* | arXiv:2009.01882 (3 Sep 2020) | **Read.** States free entropy and free Fisher information of a measure, and their behaviour under free convolution powers — the inequality Axis A asks to test |
| Budišić–Mohr–Mezić, *Applied Koopmanism* | arXiv:1206.3164 (30 Nov 2012) | **Read.** The spectral picture of the Koopman operator; the starting point of Axis G |
| Helton–Mai–Speicher, *Applications of realizations (aka linearizations) to free probability* | arXiv:1511.05330 (17 Nov 2015) | **Read.** Realization/linearization, the tool for computing free laws of operator-valued variables — Axes C and E |
| Gao, *Free Markov processes and stochastic differential equations in von Neumann algebras* | Illinois J. Math. 52 (2008) 153–180, https://doi.org/10.1215/ijm/1242414126 | **Read.** The free Markov process over a common subalgebra — the natural model of Axis C's network |
| Schlüchtermann–Wibmer, *Pontryagin Maximum Principle in Free Probability Theory* | arXiv:2606.21778 (19 Jun 2026) | **Read.** The free stochastic maximum principle, the free backward equation, and the free Riccati equation of the linear-quadratic problem — Axis B, and toy model 1 |
| Xin & Aoqin, *Mathematical Foundations of Quantum Pricing Theory* | arXiv:2601.14355 (v1 20 Jan 2026, v2 4 Feb 2026) | **Read.** The operator-valued free Fisher information, its additivity under amalgamated freeness, the free gradient, and the operator-valued Cramér–Rao inequality — Axes C and E |
| Shlyakhtenko, *Free Fisher Information for Non-Tracial States* | arXiv:math/0101137 (17 Jan 2001) | **Read.** The non-tracial free Fisher information, its infinitude where the algebra carries a trace, and free entropy with respect to completely positive maps on the core — Axis D |
| Jekel, *On counterexamples to the unification of free entropy* | arXiv:2610.27243 (19 Oct 2026) | **Read.** The failure of the unification of the two free entropies, and the separation of the free Fisher information from the large-n classical one — Axis D |
| Belinschi, *Conjugate variables in free probability* | J. Funct. Anal. 149 (1996) | **[DOCUMENTED]**, to be read and cited: the conjugate variable and the free Stein identity — Axis B |
| Voiculescu, *Free random variables 0* | J. Operator Theory 24 (1990) | **[DOCUMENTED]**, to be read and cited: the \`*\`-distribution and the Fuglede–Kadison derivative — Axis B |
| Biane, *Free Brownian motion and free harmonic analysis on the group of unipotent upper triangular matrices* | Ann. Sci. Éc. Norm. Supér. 30 (1997) | **[DOCUMENTED]**, to be read and cited: free Brownian motion, the free Laplacian, the free central limit theorem — Axes B, E and G |
| Biane–Speicher, *Stochastic integration with respect to free Brownian motion* | Adv. Math. (1997) | **[DOCUMENTED]**, to be read and cited: the stochastic integral Axis B's free SDE needs |
| Shlyakhtenko, *Free entropy and the free cumulants* | J. Operator Theory 21 (1999) | **[DOCUMENTED]**, to be read and cited: the non-microstates entropy \`chi*\` and the cumulants Axis D's inequality would use |
| Aizenman–Rumin, *Least squares and the covariance of random variables in free probability* | (2012) | **[DOCUMENTED]**, to be read and cited: least squares in free probability, the estimation tool of Axis E |
| Stam, *Coded bit systems and entropy bounds for random fields* | IEEE Trans. Inf. Theory 28 (1982) | **[DOCUMENTED]**, to be read and cited: the classical inequality whose free analogue Axis D asks for |
| Cuntz–Diderrich, *Fredholm operators and dynamical systems* | mime types 3 (1983) | **[DOCUMENTED]**, to be read and cited: the algebraic form of a system — Axis F |
| Arveson, *An index for C\*-algebras* | J. Operator Theory 12 (1984) | **[DOCUMENTED]**, to be read and cited: the index for C\*-algebras — Axis F |
| Vinnicombe, *Frequency domain approach to the H∞ loop robust stability* | IEEE Trans. Automat. Control 38 (1993) | **[DOCUMENTED]**, to be read before the axis claims anything about margins — Axis F |
| Karniadakis, *A general approach to DAE control systems* | (1991) | **[DOCUMENTED]**, to be read and cited: descriptor systems and their indices — Axis F |
| Hsu–Xu–Smolka, *Hybrid automata: an exploratory introduction* | HSCC (2008) | **[DOCUMENTED]**, to be read and cited: hybrid automata and mode switching — Pillar III |
| Kalman, *On the general theory of control systems* | Proc. First IFAC Congress (1960) | **[DOCUMENTED]**, to be read and cited: passivity as a stability certificate — the classical object Axis A lifts |
| Meng, Guo & Cao, *Free Fisher Information and Amalgamated Freeness* | Applied Math. Mech. (Eng. Ed.) 25 (2004) 1100-1106, https://www.amm.shu.edu.cn/EN/abstract/abstract12628.shtml | **[DOCUMENTED]**, to be read and cited directly: the original of the operator-valued results — Axes C and E |

**A note on the last fourteen rows.** They are listed because the axes need them, not because they have been read
in this session: each is tagged **[DOCUMENTED]** and each carries "to be read and cited" in its status. A mandate
that cites unread literature as if it were read is the failure mode §6.1 exists to prevent.
