# Axis catalogue — the axes in full

> Author: lead (Mavis) · Date: 2026-12-25 · Status: **companion to `40-research-agent-mandate.md`**
> Axes A–E are Casey's and are recorded here verbatim. Axes F–H are the lead's proposals and are **[INFERRED]**
> until he confirms or replaces them. Every entry says what the literature already settles, so that no cycle
> re-derives a known result and no cycle mistakes an open question for a new one.
> House tags: **[VERIFIED]** · **[DOCUMENTED]** · **[INFERRED]** · **[UNMEASURED]** (the house rules name the
> fourth one **[UNVERIFIED]**). The live map of bridges, dead ends and ranked problems is
> `43-research-dossier.md` §1; the statement-level entries are its §3.

**How to read an axis.** The question is the unit of work, not a topic. The rationale says why the question
is answerable at all. The sub-questions are the work items; the one the axis must settle is marked. The
minimal example is the model class in which the axis can be carried to an answer (mandate §4.1b). What the
literature settles is recorded with a citation and a date, so the axis starts from the current state of the
subject rather than from 2001. What remains open is the part this program owns.

---

## Axis A — Free Fisher information as a Lyapunov functional

**Question (Casey's, verbatim).** Can `Phi*(X_t)` along a noncommutative Ornstein–Uhlenbeck or Lindblad
semigroup serve as a strict Lyapunov functional for closed-loop stabilization of high-dimensional or
mean-field cyber-physical systems?

**Rationale.** A Lyapunov functional has to be a property of the *state*, not of its distribution, and it
has to decrease along the closed loop. Voiculescu's `Phi*` is attached to a law. The axis asks whether the
gap between those two things can be closed, and a negative answer is as valuable as a positive one: it would
say that the information-theoretic pillar cannot carry the stability pillar directly, and the two halves of
the program have to meet somewhere else (open problem 1 of the dossier §1.4).

**Sub-questions.**
1. Is `Phi*(X_t)` non-increasing along the closed loop for any semigroup at all?
2. If it is not monotone in time, is it monotone in the free-convolution order — does it decrease under
   free convolution powers?
3. Is the strict-inequality condition available, or only non-increase?
4. Which version of `Phi*` is the candidate: the measure-level one or the state-level one?
5. Keep the two apart. `Phi*` for a *measure* and `Phi*` for a *state* on a tracial von Neumann algebra are
   different objects with the same name; a document that uses both says which, every time.
6. Does the mean-field limit change the answer, and does the high-dimensional limit change it differently?
7. What is the free counterpart of the classical statement that a strict Lyapunov function for a linear
   system exists if and only if the closed loop is exponentially stable?

**Minimal solvable example.** The free LQG system (mandate §4.1b): a SISO linear plant with free Brownian
motion over a tracial von Neumann algebra, and the closed loop computed on it. The finite-N check is a
Wigner-ensemble simulation of the same observable.

**What the literature settles.**
- Free Fisher information and free entropy are defined (Voiculescu, arXiv:math/0103168, 26 Mar 2001).
- Their behaviour under free convolution powers is stated (Shlyakhtenko–Tao, arXiv:2009.01882, 3 Sep 2020).
  This is the closest existing statement to sub-question 2, and it is about the *distribution*, not the
  closed loop.
- A free Riccati equation exists for the linear-quadratic free problem (arXiv:2606.21778, 19 Jun 2026, §5.2),
  and the gain it produces is a deterministic scalar even though the state is operator-valued — the dead end
  D-4 of the dossier. The Lyapunov reading needs a gain, so this is the axis's binding constraint.

**What remains open.** Everything about the *closed loop*. No reading of `Phi*` as a Lyapunov functional is
established in what has been read. **[UNMEASURED]**

**Status.** Open, and partly blocked by D-4. Sub-question 4 and 5 are bookkeeping rules, not research: they
exist so that the axis never mixes the two objects named `Phi*`.

---

## Axis B — Conjugate variables as feedback gains

**Question (Casey's, verbatim).** When a system's state observables evolve under a free stochastic
differential equation (free SDE), what is the exact control-theoretic interpretation of the conjugate variable
`xi_i`? Does it correspond to a dual/adjoint costate in Pontryagin's maximum principle lifted to a tracial
W*-probability space?

**Rationale.** The conjugate variable is the free analogue of the score, and the score is not an adjoint. The
classical programme has three different adjoints — the costate, the score and the gradient of a log-density —
and the classical analogies pull them together. The axis asks whether the free lift keeps them apart, and
that question has a definite shape: it is a question about an adjoint equation, not about a formula.

**Sub-questions.**
1. Is the free backward stochastic equation the adjoint equation of the free LQG problem?
2. Does the conjugate variable coincide with the free adjoint, and in which space does the adjoint live?
3. What does the extra term of the free Ito formula do to the Hamiltonian, and hence to the optimality
   condition?
4. Is there a free analogue of the classical Euler-Lagrange relation between score and likelihood?
5. Is the free Stein identity the right formalization of the score's defining relation?
6. What is the free counterpart of the observation that the classical maximum principle is a statement about
   a filtration, and what replaces the filtration here?

**Minimal solvable example.** The linear-quadratic free problem, exactly as worked in the dossier §4.1: the
free backward equation, the ansatz, the Riccati equation, and the comparison with the classical derivation
term by term.

**What the literature settles.**
- A free stochastic maximum principle exists, with a controlled forward free SDE, a free backward stochastic
  equation, global existence theorems, and linear examples with explicit solutions (Schlüchtermann–Wibmer,
  arXiv:2606.21778, 19 Jun 2026).
- The Hamiltonian differs from the classical one because the free Ito formula imposes additional terms, and
  the martingale representation the backward equation needs requires general biprocesses (same source,
  abstract and §2.3–2.4).
- The costate in the worked example is operator-valued while the Riccati gain is a deterministic scalar
  (same source, §5.2): the two adjoints of the free setting are not the same object. **[INFERRED]**

**What remains open.** The identification of the *conjugate variable* with the adjoint — the axis's actual
question — and the estimation half, which no source read supplies. **[UNMEASURED]**

**Status.** Half answered by the literature, in a form the axis did not anticipate: the free maximum principle
exists, so the axis's open part is the identification and the filtering half, not the existence of a
principle.

---

## Axis C — Dynamical algebra of interconnected loops

**Question (Casey's, verbatim).** Model a network of CPS nodes using amalgamated free products over a common
subalgebra `B` (representing shared bus state or clock synchronization). How do operator-valued free Fisher
information `Phi*(X:B)` and subordination functions behave under series, parallel, and feedback
interconnections?

**Rationale.** A network is not a set of independent systems once they share a bus. The free product with
amalgamation is the algebra of independent structures over a common part, which is exactly the shape of the
question. The axis asks whether the information quantity composes across the network the way Fisher
information is subadditive across a classical convolution.

**Sub-questions.**
1. Is a shared bus or clock best modelled as a common subalgebra `B`, and what exactly does `B` hold?
2. Does `Phi*_D(X : B)` compose across nodes?
3. What happens under a series interconnection, a parallel interconnection and a feedback interconnection
   specifically?
4. Which trace is fixed on the free product with amalgamation, and does the answer depend on the choice?
5. What does closing the feedback loop do to the free cumulants of the node laws?
6. What is the free counterpart of the classical statement that the Fisher information of a sum of
   independent variables is the sum of the Fisher informations?

**Minimal solvable example.** The two-node coupled oscillator ring specified by free cumulants (mandate §4.1b):
two oscillators over a common `B`, the joint law given by the marginal cumulants and the mixed cumulant
`kappa_1,1`, with the mixed cumulant carrying the shared part.

**What the literature settles.**
- The operator-valued free Fisher information is **additive if and only if** the variables are free with
  amalgamation over a common subalgebra (Meng-Guo-Cao, 2004; restated as Corollary 7.21 and Theorem 7.26 in
  arXiv:2601.14355, v2 4 Feb 2026). This is sub-question 2, answered, and answered as a characterization
  rather than as a heuristic.
- Free Markov processes over a common subalgebra are the natural model of a network in this setting (Gao,
  Illinois J. Math. 52 (2008) 153–180, https://doi.org/10.1215/ijm/1242414126).

**What remains open.** The physical model of the bus (problem 4), the choice of trace (problem 5), and the
non-free case, where the excess of the pair over the sum of its parts is not covered by any law read here
(ledger entry C-2). **[UNMEASURED]**

**Status.** The composition law exists and is narrower than the axis hoped; the modelling question is now the
axis's real content.

---

## Axis D — Quantization, latency and noncommutative data processing

**Question (Casey's, verbatim).** Formulate analogues of the free Stam inequality and free Fisher information
decay under discrete-time sampling, zero-order holds, packet drops modeled as completely positive
trace-preserving (CPTP) maps, and finite-alphabet quantization.

**Rationale.** This is the axis where the three pillars meet most directly: a channel between a sensor and a
controller is exactly a map that the information has to survive. The classical data-processing inequality is a
theorem, so the axis has a sharp yes/no shape, and the whole axis can be tried on the smallest possible model —
one variable, one map.

**Sub-questions.**
1. Does `Phi*` decrease under a conditional expectation, and therefore under a CPTP map?
2. Does it decrease under sampling, and under a zero-order hold?
3. Under a finite-alphabet quantization — a map into a finite-dimensional algebra — what is the sharp
   constant?
4. Is there a free inequality of Stam's type relating the free entropy of a joint law to that of its
   marginals?
5. What does the non-tracial route through the core and completely positive maps give that the tracial route
   cannot?
6. In the mandate's vocabulary: is the decay here an observability limit, a spectral decoupling, a
   coarse-grained projection, or dissipative information loss? The axis must say which, per constraint.

**Minimal solvable example.** One free variable `X` and one conditional expectation `E : M -> B`, with
`Phi*(X : B)` and `Phi*(X : M)` computed on both sides. Then the smallest family: a free pair, with the
conditional expectation onto the algebra generated by one coordinate.

**What the literature settles.**
- Free entropy and free Fisher information with respect to completely positive maps acting on the core are
  constructed (Shlyakhtenko, arXiv:math/0101137, 17 Jan 2001): the object the axis needs exists.
- The non-tracial free Fisher information is infinite whenever the algebra carries a trace (same source), so
  the non-tracial route is available only through the core (dead end D-1).
- The free Fisher information is not the large-n limit of the classical Fisher information (Jekel,
  arXiv:2610.27243, 19 Oct 2026): the classical comparison cannot be assumed (dead end D-2).

**What remains open.** The decay inequality itself, in every form. Nothing read here states it. **[UNMEASURED]**

**Status.** The sharpest open axis in the program, and the one the dossier ranks second (problem 2). The
classical counterpart (Stam, IEEE Trans. Inf. Theory 28, 1982) is on the mandate's list to be read.
---

## Axis E — Free Cramer-Rao bounds in the large-dimension limit

**Question (Casey's, verbatim).** Establish lower bounds on asymptotic estimation error variance for a
cyber-physical observer estimating operator-valued parameters in the large-dimension limit (N → infinity
random matrix regimes converging to free variables).

**Rationale.** In the classical setting the asymptotic covariance of an efficient estimator is the inverse of
the Fisher information, and that is the sharpest link between estimation and information. In the free
setting the sample is not a sequence of independent draws but a free product of a network's nodes, and the
parameter is an operator rather than a scalar. The axis asks in which space the bound lives and whether it
is attainable.

**Sub-questions.**
1. What is the operator-valued Cramer-Rao inequality, in the form that a control engineer can use?
2. Is it sharp for operator-valued parameters, and what is the equality case?
3. What is the parameter space, and how is a bias defined in a tracial algebra?
4. How does the observer's structure enter — the delay, the channel between the sensor and the estimator, and
   the finite alphabet of the actuator?
5. Does the free product of a network's nodes play the role the sample plays classically?
6. The finite-N check: does the bound hold at finite `N` or only in the limit, and how fast does the
   deviation shrink?

**Minimal solvable example.** The free LQG system with a measurement (mandate §4.1b), and then the finite-N
check: sample `N x N` matrices from a Wigner ensemble, compute the observable's free cumulants or an estimate
of the free Fisher information, and compare against the free-limit prediction as a function of `N`.

**What the literature settles.**
- An operator-valued Cramer-Rao inequality exists: with `X_1, ..., X_n` self-adjoint in `(M, E_D, D)` and the
  conjugate variables existing, `Phi*_D(X_1, ..., X_n : B) * sum_j ||E_D(X_j^2)|| >= n^2 * 1_D`, with equality
  when each `X_j` is standard semicircular and the family is free with amalgamation over `D` (Proposition
  7.27 of arXiv:2601.14355, v2 4 Feb 2026, after Meng-Guo-Cao, 2004). Sub-questions 1 and 2 are answered
  in this form.
- Least squares in free probability is the estimation tool of the classical counterpart and is on the
  mandate's list to be read (Aizenman–Rumin, 2012).

**What remains open.** Sub-questions 3 to 6: whether the bound is attained by an observer that has a delay, a
channel modelled as a conditional expectation and a non-trivial plant, and whether it survives the finite-N regime
the mandate asks for. **[UNMEASURED]**
**[UNMEASURED]**

**Status.** The existence question is answered; the sharpness question in the regime that matters is the open
part, and it is the dossier's problem 3.

---

## Axis F — The index of a feedback loop

**Question (lead's proposal, [INFERRED]).** The index of a feedback loop: does the Fredholm index of the
feedback operator count the unstable poles, the modes a delay line hides, or the DAE modes a descriptor
system hides?

**Rationale.** In operator algebra a composition is a Fredholm operator, and a Fredholm operator has an index
that is additive over compositions and invariant under small perturbations. Control theory counts things that
are all, informally, the same kind of object: unstable poles, hidden modes, descriptor indices. If one
algebraic index could count all three, delay margins, sampled stability and DAEs would be one theory. The
proposal is a unification conjecture, and it is the lead's, not Casey's.

**Sub-questions.**
1. What is the feedback operator of a closed loop, as an operator on a Hilbert space or an algebra?
2. When is it Fredholm, and what is its index?
3. Does the index change when the loop loses stability — that is, does it count the unstable poles?
4. Does it count the modes a delay line hides?
5. Does it count the DAE modes a descriptor system hides?
6. Is the index additive under the interconnection of two loops, as the Fredholm index is under composition?

**Minimal solvable example.** A single scalar loop with a rational plant and a delay, where the unstable
poles and the hidden modes can both be counted by hand. Then the descriptor version.

**What the literature settles.** The algebraic ingredients are on the mandate's list to be read: Fredholm
operators and dynamical systems (Cuntz–Diderrich, 1983), the index for C*-algebras (Arveson, 1984), the H-infinity
loop robust stability frequency-domain approach (Vinnicombe, 1993), descriptor systems and their indices
(Karniadakis, 1991). None of them is read. **[UNMEASURED]**

**What remains open.** Everything. The risk the mandate §7 names is real here: the unification may be an
analogy, and the honest outcome is a statement of why the three counts differ. **[UNMEASURED]**

**Status.** Lead's proposal. **Open decision 1 of the mandate §8** — whether F–H are the right axes — gates this.

---

## Axis G — The Koopman lift of a dissipative system

**Question (lead's proposal, [INFERRED]).** The Koopman lift of a dissipative system: does the lift carry the
storage function, the contractivity, or neither?

**Rationale.** Pillar I lifts a flow to an operator on observables; Pillar III has a storage function that
decreases along trajectories. A lift that carried the storage function would put passivity and dissipativity
on one footing with the spectral theory of the lift, and would give Axis A's Lyapunov question a second route
in. The proposal is the lead's.

**Sub-questions.**
1. Which lift is meant: the Koopman operator on observables, or the Perron-Frobenius operator on measures?
2. What is the storage function in the lifted picture — a functional on the observables, or an observable?
3. Does the lift preserve contractivity of the flow?
4. If the storage function is not carried, is there a different functional that is, and is it the observable
   that survives the lift?
5. What does the finite-dimensional truncation do to the answer?

**Minimal solvable example.** A linear contraction, whose Koopman operator and Perron-Frobenius operator are
both computable, with a quadratic storage function.

**What the literature settles.** The Koopman spectral picture exists, with its convergence theory
(Budisic-Mohr-Mezic, arXiv:1206.3164, 14 Jun 2012, revised 30 Nov 2012). Whether the lift carries the storage
function is not stated there. **[UNMEASURED]**

**What remains open.** Everything, and in particular whether the answer is lift-dependent — the two lifts are
adjoints, and a functional carried by one need not be carried by the other.

---

## Axis H — Symmetry of the semigroup versus symmetry of the loop

**Question (lead's proposal, [INFERRED]).** Symmetry of the semigroup versus symmetry of the loop: does the
dissipation survive the closure of the loop?

**Rationale.** A semigroup can be symmetric, contractive, or strongly stable; a closed loop is a different
object, formed by a composition with a controller. The proposal asks whether the properties of the open-loop
semigroup survive the closure — and if they do not, what exactly is lost. It is the sharpest form of the
question Axis A asks in the abstract.

**Sub-questions.**
1. Which symmetry: contractivity, reversibility, or invariance under a group of symmetries?
2. What is the symmetry of the closed loop, as an object?
3. Does dissipation survive the closure — and if not, what is the residual?
4. Is the loss of dissipation measurable by the free Fisher information of the loop's error?
5. Does the answer change under a non-tracial state?

**Minimal solvable example.** A dissipative linear system closed by a proportional controller, where the
closed loop is computed exactly.

**What the literature settles.** Passivity as a stability certificate is on the mandate's list to be read
(Kalman, Proc. First IFAC Congress, 1960). Nothing read here answers the question. **[UNMEASURED]**

**What remains open.** Everything.

---

## The catalogue as a working instrument

**Order.** The axes are worked in the order they are worked, not in the order they are written here: D first,
then B, because the dossier's ledger says the sharpest open questions are in D and in the filtering half of B.
The order is recorded in the working state artifact (`42-working-state.md`), which is where a cycle starts and
ends.

**What each cycle does to this file.** One thing, and only one: it updates the status line of the axis it
worked, and it records the ledger entries the cycle produced. Nothing else in this file is edited by a cycle.

**The standing question.** Every axis in this catalogue can still be answered *no* — that the intersection
does not exist in the model classes examined. The mandate §4.5 treats that as a result, and this catalogue
records it the same way as a positive answer. An axis whose status line reads 'empty in the model classes
examined, search recorded in the axis document' has succeeded.