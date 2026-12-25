# Research dossier — the living map of the three-pillar program

> **TL;DR**
> - The three pillars do intersect, and the intersection is further along than this program assumed. **[DOCUMENTED]**
> - A free stochastic maximum principle and a free Riccati equation exist; the free Riccati has the same
>  algebraic form as the classical one, term by term. **[VERIFIED]** (entry T-1)
> - The operator-valued free Fisher information is additive exactly when the nodes are free with amalgamation
>  over a common subalgebra, and it carries an operator-valued Cramer-Rao inequality. **[DOCUMENTED]** (T-2, T-3)
> - The free entropy route to classical information behaviour is a dead end: the two free entropies do not agree
>  in general, and the free Fisher information is separated from the large-n classical one. **[REFUTED]** (T-5)
> - Dropping the trace is also a dead end: the non-tracial free Fisher information is infinite when the algebra
>  carries a trace. **[DOCUMENTED]** (T-4)
> - The gap is between the two halves: a free *filtering* half to sit beside the free control half. **[UNMEASURED]**
> - The sharpest open question is now Axis D: does the free Fisher information decrease under a conditional expectation? **[UNMEASURED]**

> Author: lead (Mavis) · Date: 2026-12-25 · Status: **first issue; one cycle worked**
> Program: the autonomous research agent described in `docs/strategy/40-research-agent-mandate.md`.
> This dossier is the **single evolving document** of that program. It is rewritten as the program runs; the
> long proofs live in the per-axis documents and this file holds the map, the glossary, the ledger and the
> worked models.
> House tags: **[VERIFIED]** read from the artifact or proved here · **[DOCUMENTED]** a source says it ·
> **[INFERRED]** reasoned from what is cited · **[UNMEASURED]** not measured.
> Ledger tags: **[VERIFIED]** · **[SKETCHED]** · **[CONJECTURE]** · **[REFUTED]** (§3).

## 0. How to read this dossier

**The four sections.**

| Section | What it is for | Who changes it |
|---|---|---|
| §1 Executive synthesis | the map: which bridges hold, which routes are dead, what to take up next | every cycle |
| §2 Notation and operator glossary | one symbol per object, across the three literatures | when a new object enters |
| §3 Theorem and conjecture ledger | every claim that has a status, with hypotheses and a proof outline | every cycle |
| §4 Worked toy models | at least one model carried step by step to an answer | when a model is worked |

**The rules that bind it.** Every claim cites a `path:line`, a repository URL plus a SHA, or a URL plus a date.
Every finding carries a house tag. UNMEASURED is an answer, never zero. The vocabulary of the mandate §3.2 binds:
an information constraint is an observability limit, a stochastic channel capacity, a spectral decoupling, a
coarse-grained projection or dissipative information loss; the channel is a conditional expectation; the noise
is channel noise; the price of resolution is a rate-distortion trade-off; a lost packet is an erasure. The
classical object and the free object are never named by the same word.

**The cap, and what happens at it.** The dossier stays under about 500 lines. It is rewritten, not appended to.
When the four sections no longer fit, it splits into `33a-research-dossier.md`, `33b-...` and the index in
`README.md` points at the parts; the change log in §6 records the split. A worked model that grows past its
section becomes its own file `docs/strategy/<n>-toy-<slug>.md` and the section keeps a pointer.

**Where the long text lives.** §3 entries carry a proof outline, not a proof; the proof lives in the axis
document named in the entry. §4 models are worked here, because a worked model is meant to be followable
without leaving the file.

## 1. Executive synthesis

**The one-paragraph version.** The three pillars do intersect, and the intersections are not where this
program expected them to be hardest. The control-theoretic side of the intersection is the most advanced: a
free stochastic maximum principle and a free Riccati equation already exist in the literature, and the free
Riccati has the same algebraic form as the classical one. The information-theoretic side is the second most
advanced: the operator-valued free Fisher information exists, is additive exactly when the variables are
free with amalgamation over a common subalgebra, and carries an operator-valued Cramer-Rao inequality. What is
missing is the *link between the two*: a free filtering half to sit beside the free control half, and a
statement of how the free Fisher information of a closed loop behaves under the channel's conditional
expectation. Two routes are already known to be dead, and the mandate records them so no cycle re-walks them.

### 1.1 The bridges that hold

| Bridge | Pillars | Standing | Where it comes from |
|---|---|---|---|
| B-1 The free linear-quadratic problem has a Riccati equation with the classical algebraic form | II + III | **[VERIFIED]** (derived here, entry T-1) | Schlüchtermann-Wibmer, arXiv:2606.21778 (19 Jun 2026), §5.2 |
| B-2 A free stochastic maximum principle exists, with a free backward equation and a Hamiltonian that differs from the classical one | II + III | **[DOCUMENTED]** | arXiv:2606.21778, abstract and §4 |
| B-3 Operator-valued free Fisher information is additive if and only if the variables are free with amalgamation over a common subalgebra | II + I | **[DOCUMENTED]** | Meng-Guo-Cao (2004); restated in arXiv:2601.14355, Thm 7.26 and Cor 7.21 |
| B-4 An operator-valued Cramer-Rao inequality exists, with equality for standard semicircular free variables | II + III | **[DOCUMENTED]** | arXiv:2601.14355, Prop 7.27, after Meng-Guo-Cao (2004) |
| B-5 Free Fisher information and the large-n limit of the classical Fisher information are separated in general | II | **[REFUTED]** as a unification | Jekel, arXiv:2610.27243 (19 Oct 2026) |
| B-6 Non-tracial free Fisher information is defined, and is infinite when the algebra carries a trace | II | **[DOCUMENTED]** | Shlyakhtenko, arXiv:math/0101137 (17 Jan 2001) |
| B-7 Free entropy with respect to completely positive maps on the core — the object a channel needs | II | **[DOCUMENTED]** | Shlyakhtenko, arXiv:math/0101137, abstract |
| B-8 Free Markov processes over a common subalgebra: the natural model of a shared bus | II + I | **[DOCUMENTED]** | Gao, Illinois J. Math. 52 (2008) 153-180 |
| B-9 The Koopman spectral picture of a flow exists; whether the lift carries the storage function does not | I + III | **[DOCUMENTED]** / **[UNMEASURED]** | Budisic-Mohr-Mezic, arXiv:1206.3164 (14 Jun 2012, rev. 30 Nov 2012) |
| B-10 Realization and linearization compute the free law of an operator-valued variable | II | **[DOCUMENTED]** | Helton-Mai-Speicher, arXiv:1511.05330 (17 Nov 2015, rev. 29 Sep 2017) |

### 1.2 What each bridge actually gives the program

- **B-1 and B-2 answer half of Axis B.** The conjugate variable is not merely *like* a costate: a free backward
  stochastic equation is the adjoint equation, and the optimality condition is a first-order condition on a
  Hamiltonian that is not the classical one. The catch: the free Ito formula adds terms to that Hamiltonian,
  and the martingale representation it needs is valued in biprocesses. **[DOCUMENTED]**
- **B-3 and B-4 answer the *existence* half of Axes C and E.** The composition law exists, but it is a law
  **iff** the variables are free with amalgamation over a common subalgebra — a statement about one specific
  interconnection, not about series, parallel and feedback interconnections in general. **[DOCUMENTED]**
- **B-5 removes an assumption the mandate was carrying.** Free entropy was expected to bridge the classical
  information geometry and the free one; it does not, and any argument that passes through it must survive
  that. **[REFUTED]**
- **B-6 constrains the mandate's own escape hatch.** §4.1d offers 'tracial to non-tracial' as the first
  refinement; on an algebra with a trace the non-tracial free Fisher information is infinite, so the only
  surviving route is through the core and completely positive maps. **[DOCUMENTED]**

### 1.3 The dead ends, and the searches that killed them

| Dead end | What kills it | Source |
|---|---|---|
| D-1 'Drop the trace and get a richer theory.' The free Fisher information of a non-tracial state on an algebra with a trace is infinite, so the quantity stops existing exactly where the mandate wanted more of it. | arXiv:math/0101137 (17 Jan 2001) |
| D-2 'Derive the free Fisher information from the classical one at large n.' The two are separated; a Wasserstein distance between them is the explicit measure of the failure. | arXiv:2610.27243 (19 Oct 2026) |
| D-3 'Transfer the classical control recipe by analogy.' The free Ito formula adds terms to the Hamiltonian, and the free backward equation needs biprocesses; the recipe does not transfer verbatim. | arXiv:2606.21778, abstract and §2.4 |
| D-4 'The free Riccati gives an operator-valued gain.' In the worked linear-quadratic case the gain is a deterministic scalar function p(t) even though the state is operator-valued; the operator-valued gain a control engineer wants is not produced. | arXiv:2606.21778, §5.2 (entry T-1) |
| D-5 'The composition law holds for any network.' It holds if and only if the nodes are free with amalgamation over the common subalgebra; a bus with any other kind of overlap is outside the law. | arXiv:2601.14355, Thm 7.26 |
| D-6 'The free entropy route reproduces classical information behaviour.' The unification of the two free entropies fails, and the first counterexample was, by the account of the paper that presents it, machine-generated. | arXiv:2610.27243 (19 Oct 2026) |

**How D-6 is worded in the source.** The abstract of arXiv:2610.27243 states that it has been a long-standing
open problem to determine when the two versions of Voiculescu's free entropy agree, that a first example with
-infinity < chi < chi* was recently generated by OpenAI, and that the paper presents a similar example in
detail. The account of the earlier example is the source's statement, not something this workspace verified.
**[DOCUMENTED]**

### 1.4 The highest-leverage open problems, in order

| # | Problem | Why it is high leverage | What would settle it |
|---|---|---|---|
| 1 | **The free filtering half.** A free Kalman-Bucy filter and its Riccati equation, beside the free control Riccati that exists. | It is the smallest missing object in the whole program, and it is what makes B-1 a statement about a *closed loop* rather than about a control problem. | A construction of the free Riccati for estimation in a tracial von Neumann algebra, or a proof that no such Riccati exists. |
| 2 | **Does free Fisher information decrease under a channel's conditional expectation?** | The sharpest yes/no in the program, on the smallest model: one variable, one conditional expectation. It is the free data-processing question, and it decides whether the information-theoretic pillar can carry the control one. | A proof or a one-variable counterexample, with the conditional expectation given concretely. |
| 3 | **Is the operator-valued Cramer-Rao bound attained in the regime the program cares about?** | The bound exists and its equality case is known for standard semicircular free variables; what is open is whether an estimator with delay, a lossy channel and a non-trivial plant attains it. | A finite-N random-matrix experiment on the estimator, with the deviation from the bound reported as a function of N. |
| 4 | **What is a shared bus, as an algebraic object?** | The composition law of B-3 needs free-with-amalgamation. Whether a real bus is that object is the modelling question under every network axis. | A formalization of the bus, and a statement of what changes in B-3 when the coupling is not free. |
| 5 | **Which trace, and does the answer depend on it?** | The network axes need a trace on the free product; there is no canonical one, and the choice is not cosmetic. | A statement of trace-dependence for at least one Fisher information, computed on two different traces. |
| 6 | **Is the premise false?** | A program that cannot fail is not a program. An empty axis, documented with the search that established it, is the strongest possible result. | One axis carried to exhaustion with the search recorded. |

### 1.5 What this changes

- Axis B is **no longer open in its existence form**: the free maximum principle exists (B-2); its open part is the identification of the conjugate variable with the free adjoint, and the estimation half (problem 1).
- Axis C's composition question is **answered in the free-with-amalgamation model** (B-3); its open part is the physical model (problem 4).
- Axis E's existence question is **answered in operator-valued form** (B-4); its open part is sharpness with a realistic observer (problem 3).
- Axis D is **untouched** and is now the sharpest open question (problem 2).
- Axis A is **partly blocked by D-4**: the Lyapunov reading of a free Fisher information needs a free Riccati with a gain, and the existing construction yields a deterministic scalar gain.

## 2. Notation and operator glossary

**The rule.** One symbol, one object, across all three literatures. Where two literatures use the same letter
for different things, the glossary says which one this program uses, and the other is given a different
letter. A document that uses a symbol not in this table states it in words on first use.

### 2.1 Symbols

| Symbol | Object | Notes |
|---|---|---|
| `tau` | tracial state on a von Neumann algebra `M` | the trace of the free setting; never used for the adjoint |
| `M`, `A` | von Neumann algebra | `A` is used for an algebra only; the plant matrix is `A_p` |
| `B` | von Neumann subalgebra | the common subalgebra of a network |
| `D` | core of `M` (non-tracial case); the conditional expectation target | context decides; `D(L)` and `D` never appear in the same sentence |
| `E_D` | faithful normal conditional expectation `M -> D` | the operator-valued probability space is the triple `(M, E_D, D)` |
| `mu(X)` | the *-distribution of `X` | |
| `xi` | conjugate variable, the Fuglede-Kadison derivative `mu'(X)` | the free score |
| `J_D(X : B)` | conjugate variable of `X` relative to `B` | carries the operator-valued Fisher information |
| `j_D(A : B)` | operator-valued free gradient | zero if and only if `A` and `B` are free with amalgamation over `D` |
| `Phi*` | free Fisher information | the measure-level and state-level versions are different objects with one name; a document says which |
| `Phi*_D(X : B)` | operator-valued free Fisher information | the network object |
| `chi*` | non-microstates free entropy | |
| `kappa_n`, `kappa_1,1` | free cumulants; the mixed free cumulant | the mixed one plays the role the covariance plays classically |
| `W_t` | free Brownian motion | |
| `Z_t # dW_t` | the free stochastic integral of a biprocess | not a Brownian integral; the martingale representation needs biprocesses |
| `L`, `D(L)` | generator of a semigroup, and its domain | |
| `K` | Koopman operator | the Kalman gain is `K_f` |
| `ind(F)` | Fredholm index of an operator | |
| `V` | storage function of a dissipative system | |
| `x_t`, `u_t`, `y_t` | state, control, measurement | |
| `A_p`, `B_p`, `H` | plant, actuator, sensor | `H` is the measurement matrix, never the Hamiltonian |
| `Q`, `R` | state and control cost weights | the pair is written `(Q, R)`; neither is the R-transform |
| `P` | the Riccati solution, or the estimation covariance | which one is stated |
| `p(t)` | a scalar Riccati gain, as in the worked model of §4.1 | |
| `H(x, u, y, z)` | Hamiltonian | |
| `phi(t)` | the classical adjoint, or costate | never the trace; the trace is `tau` |
| `Sigma(z)` | the trace-valued term the free Ito formula adds to the Hamiltonian | |
| `J(U)` | a cost functional | in the free setting it is a trace of an integral |

### 2.2 The pairing rule

Every table that sets a classical object beside a free one names both. Where a free counterpart has no
classical analogue, the document says so instead of inventing one.

| Classical | Free | Where the free one is anchored |
|---|---|---|
| Fisher information | free Fisher information `Phi*` | arXiv:math/0103168 (26 Mar 2001) |
| convolution | free convolution | arXiv:2009.01882 (3 Sep 2020) |
| Cramer-Rao bound | operator-valued Cramer-Rao inequality | arXiv:2601.14355, Prop 7.27 |
| score | conjugate variable `xi` | arXiv:math/0101137 (17 Jan 2001) |
| log-likelihood | free entropy `chi*` | arXiv:math/0103168 (26 Mar 2001) |
| covariance | mixed free cumulant `kappa_1,1` | arXiv:2009.01882 (3 Sep 2020) |
| gradient of a log-density | operator-valued free gradient `j_D` | arXiv:2601.14355, Def 7.22 |
| Riccati equation of an LQG problem | free Riccati equation of the linear-quadratic free problem | arXiv:2606.21778, §5.2 |
| Pontryagin maximum principle | free stochastic maximum principle | arXiv:2606.21778, §4 |

### 2.3 Terms, in the mandate's vocabulary

| Term | What it means here |
|---|---|
| observability limit | the boundary of what an observer can resolve, not a property of a channel |
| stochastic channel capacity | how much the channel carries |
| spectral decoupling | the mode structure against the observable subspace |
| coarse-grained projection | a lossy summary of the state |
| dissipative information loss | what the loop's dissipation accounts for |
| channel noise | the noise entering the loop |
| bounded rationality | a bounded decision-maker or a bounded sensor |
| rate-distortion trade-off | the price of resolution |
| packet erasure | a lost packet |
| conditional expectation | the channel itself |
| robustness / resilience / input-to-state stability / disturbance attenuation | the four perturbation analyses, named one at a time |
## 3. Theorem and conjecture ledger

**An entry has five fields.** Tag · Statement · Hypotheses, stated exactly · Proof outline (or the reason
there is none yet) · Standing, with the file that holds the full text. A tag never means the claim is
true; it means the claim is in that state of knowledge. **[VERIFIED]** the statement is proved or read in a
source named here · **[SKETCHED]** the statement is precise and the proof route is written, but the proof is
not complete · **[CONJECTURE]** the statement is proposed and is not established in either direction ·
**[REFUTED]** a counterexample or a source refutes it. A ledger entry also carries a house tag for the
evidence behind it.

### T-1 — The free and classical Riccati equations of the linear-quadratic problem have the same form

- **Tag:** **[VERIFIED]** (house: **[VERIFIED]** for the free half as cited; the classical half is derived here; the identification of the two is **[INFERRED]**).
- **Statement.** Let the free linear-quadratic problem be as in §4.1: a tracial von Neumann algebra, a linear
  plant `dX_t = (a X_t + b U_t) dt + dW_t`, a quadratic cost with weights `alpha`, `beta` and terminal weights
  `theta_1`, `theta_2`. Then the Riccati equation obtained from the free backward equation under the ansatz
  `Y_t = p(t) X_t` is

  `dp/dt + 2 a p + (b^2/beta) p^2 - alpha = 0`,

  and this is the same differential equation the classical linear-quadratic regulatory problem solves, term by
  term.
- **Hypotheses, exactly.** (i) the state space is a von Neumann algebra with a faithful unital normal trace;
  (ii) the first-order condition `H_u = 0` is admissible for the control set; (iii) the ansatz `Y_t = p(t) X_t`
  is exact for this problem rather than an approximation; (iv) the terminal cost is quadratic with the
  trace-linear term `theta_2 phi(X_T) X_T`.
- **Proof outline.** (a) The free half: differentiate the ansatz, substitute the forward equation and the optimality condition, and compare the drift coefficients against the free backward equation; the algebra is written out in §4.1, step 6, and the source states the same equation in §5.2 of arXiv:2606.21778 (19 Jun 2026). (b) The classical half, derived here on 2026-12-25: with the value function `V(t,x) = 1/2 p(t) x^2 + c(t)` in the Hamilton-Jacobi-Bellman equation and the minimizer `u = -(b/beta) p x`, coefficient matching gives the same equation, with terminal condition `p(T) = theta_1`; the derivation is reproduced in §4.1, step 8.
- **The one discrepancy, and its cause.** The terminal conditions differ in sign and scale only: the cited
  paper maximizes the negated cost and therefore carries a negative terminal coefficient, while the classical
  derivation above minimizes the cost. The differential equations agree; the terminal conditions are the same
  object under the two conventions.
- **Standing.** Proved on the classical side here, cited on the free side. The full worked model is §4.1.

### T-2 — Additivity of the operator-valued free Fisher information under D-freeness

- **Tag:** **[VERIFIED]** (house: **[DOCUMENTED]**).
- **Statement.** Let `(M, E_D, D)` be an operator-valued noncommutative probability space and let `X`, `Y` be
  self-adjoint elements of `M`. If `W*(D, X)` and `W*(D, Y)` are free with amalgamation over `D` with respect to
  `E_D`, and the conjugate variables exist, then

  `Phi*_D(X, Y : D) = Phi*_D(X : D) + Phi*_D(Y : D)`.

- **Hypotheses, exactly.** Those of the statement, and in particular the existence of every conjugate variable
  that appears; the freeness is in the operator-valued sense, with respect to `E_D`.
- **Proof outline.** As given in the source: the insensitivity of conjugate variables under free enlargement
  (its Proposition 7.20) applied twice, then its Definition 7.17 for the pair. Source: arXiv:2601.14355
  (v1 20 Jan 2026, v2 4 Feb 2026), Corollary 7.21, which follows Meng-Guo-Cao (2004).
- **The stronger form.** The same source states the converse as an equivalence: equality of the Fisher
  information forces amalgamated freeness (its Theorem 7.26, via the operator-valued free gradient). The
  composition law is therefore a **characterization** of freeness over a common subalgebra, not a heuristic.
- **Consequence for the program.** The composition question of Axis C has an answer in the free-with-amalgamation model, and the answer is negative for interconnections that are not free over the shared subalgebra (dead end D-5). The original source is the 2004 paper of Meng Bin, Guo Mao-zheng and Cao Xiao-hong, *Free Fisher Information and Amalgamated Freeness*, Applied Mathematics and Mechanics (English Edition) 25 (2004) 1100-1106, https://www.amm.shu.edu.cn/EN/abstract/abstract12628.shtml (2004), which is to be read and cited directly; the 2026 preprint is used here as the readable statement of it.

### T-3 — The operator-valued Cramer-Rao inequality

- **Tag:** **[VERIFIED]** (house: **[DOCUMENTED]**).
- **Statement.** Let `X_1, ..., X_n` be self-adjoint elements of `(M, E_D, D)` and assume the conjugate
  variables defining `Phi*_D(X_1, ..., X_n : B)` exist. Then

  `Phi*_D(X_1, ..., X_n : B) * sum_j ||E_D(X_j^2)|| >= n^2 * 1_D`,

  the norm being the C*-norm on `D`, so the right-hand side is a scalar. Moreover, if each `X_j` is standard
  semicircular and `{B, X_1, ..., X_n}` is free with amalgamation over `D`, then equality holds.
- **Hypotheses, exactly.** Existence of the conjugate variables; the C*-norm on `D`; for the equality case,
  standard semicircularity of each `X_j` and freeness with amalgamation over `D`.
- **Proof outline.** Module Cauchy-Schwarz with `u_j = J_D(X_j : B_j)` and `v_j = X_j`, where `B_j` is the
  algebra generated by the other variables; the defining relation of the conjugate variables gives the uniform
  lower bound `n^2`.
- **Consequence for the program.** This is the bound Axis E asks for, in operator-valued form, and it is
  already sharp in a model the mandate can state. What it does not say is whether it is attained by an
  observer that has a delay, a lossy channel and a non-trivial plant — which is open problem 3 of §1.4.
- **Source.** arXiv:2601.14355, Proposition 7.27, after Meng-Guo-Cao (2004).

### T-4 — Non-tracial free Fisher information is infinite when the algebra carries a trace

- **Tag:** **[VERIFIED]** (house: **[DOCUMENTED]**).
- **Statement.** For a von Neumann algebra `M` with a normal faithful state `phi` and a subalgebra `B` whose
  modular group preserves `B`, the free Fisher information is defined by
  `Phi*_phi(X : B) = ||J_phi(X : B)||^2_2 * ||X||^-2_2`. Once the algebra has a trace, the free Fisher
  information is automatically infinite when it is computed with respect to a non-tracial state.
- **Hypotheses, exactly.** `M` a von Neumann algebra; `phi` a normal faithful state; `B` a subalgebra with
  `sigma_t^phi(B)` contained in `B` for all `t`; the modular-group compatibility for the definition.
- **Proof outline.** In the source: the non-tracial ingredients are required to behave covariantly with respect
  to the modular group, and the trace case forces the Fisher information to diverge. Not re-proved here.
- **Consequence.** Dead end D-1. The mandate's first refinement — tracial to non-tracial — survives only
  through the route the same source describes: pass to the core and use completely positive maps acting on
  it. That route is the one to take if a non-tracial state is ever needed.
- **Source.** Shlyakhtenko, *Free Fisher Information for Non-Tracial States*, arXiv:math/0101137 (17 Jan 2001).

### T-5 — The unification of the two versions of free entropy fails in general

- **Tag:** **[REFUTED]** (house: **[DOCUMENTED]**).
- **Statement refuted.** The free Fisher information is not the large-n limit of the classical Fisher
  information in general. It has been a long-standing open problem to determine when the two versions of
  Voiculescu's free entropy, `chi` and `chi*`, agree; the source presents an example with
  `-infinity < chi < chi*`, and shows the separation between the free Fisher information and the large-n
  limit of the classical Fisher information through a Wasserstein distance.
- **Hypotheses of the refutation.** The example constructed in the source; the separation is exhibited for
  that example, not asserted universally.
- **Consequence.** Dead ends D-2 and D-6. Any free statement whose classical counterpart is obtained by a
  large-n limit must be checked on its own. Note that this does **not** touch the commutative limit of the
  mandate §4.1c, which is a different limit: the commutative limit replaces the algebra by a maximal abelian
  one and keeps the dimension finite.
- **Source.** Jekel, *On counterexamples to the unification of free entropy*, arXiv:2610.27243 (19 Oct 2026).

### C-1 — The free Fisher information does not increase under a conditional expectation

- **Tag:** **[CONJECTURE]** (house: **[UNMEASURED]**).
- **Statement.** Let `(M, tau)` be a tracial von Neumann algebra, `X` a self-adjoint element of `M`, and
  `E : M -> B` a conditional expectation onto a von Neumann subalgebra `B`. Then
  `Phi*(X : B) <= Phi*(X : M)`, where `Phi*(X : B)` is the free Fisher information of `X` relative to `B`.
- **Hypotheses, exactly.** Tracial state; `X` self-adjoint with a finite second moment; the relative conjugate
  variable `J(X : B)` exists; `B` a von Neumann subalgebra and `E` the conditional expectation onto it.
- **Why it is a conjecture and not a theorem.** The classical data-processing inequality for the Fisher
  information is a theorem, and its proof uses the positivity of the score, the score being the gradient of a
  density. The free score is a conjugate variable; there is no density and no gradient, and the positivity
  step has no established analogue in what has been read.
- **Proof outline.** (i) Express the relative Fisher information through the free Stein identity, so that the
  comparison is between two conjugate variables rather than between two scores. (ii) Use the contraction
  property of `E` in `L^2(tau)` to compare `J(X : M)` and `J(X : B)`. (iii) The missing step is the passage
  from that contraction to a contraction of the Fisher information itself; this is where the conjecture either
  closes or breaks.
- **What would settle it.** A one-variable example with a concretely given conditional expectation, computed
  on both sides. The smallest candidate is the conditional expectation onto the algebra generated by one
  coordinate of a free pair.

### C-2 — The excess of a coupled pair over the sum of its parts is carried by the mixed free cumulant

- **Tag:** **[CONJECTURE]** (house: **[UNMEASURED]**).
- **Statement.** For two nodes over a common subalgebra `B` whose coupling is *not* free with amalgamation,
  the operator-valued free Fisher information of the pair exceeds the sum of the two marginal quantities, and
  the excess is determined by the mixed free cumulant `kappa_1,1(X_1, X_2)` alone.
- **Hypotheses, exactly.** Two nodes over a common `B`; the coupling is not free with amalgamation over `B`;
  all conjugate variables exist; the mixed free cumulant exists.
- **Why it is a conjecture and not a theorem.** T-2 settles the *free* case exactly, and by the equivalence in
  T-2 the free case has no excess at all. The excess is therefore a statement about the non-free case, where
  the additivity law does not apply and nothing in the sources read computes it.
- **Proof outline.** (i) Use the two-node ring of the mandate §4.1b, whose joint law is specified by the free
  cumulants `kappa_1(X_i)` and `kappa_1,1(X_1, X_2)`. (ii) Compute `Phi*_D(X_1, X_2 : D)` and subtract the two
  marginals. (iii) Vary the higher mixed cumulants while holding `kappa_1,1` fixed; if the excess does not
  move, the conjecture holds on that model, and if it does move, the conjecture is refuted and the mixed
  cumulant is not the carrier.
- **What would settle it.** Step (iii) on the two-node model — one computation with two variants.

### C-3 — A free Riccati equation for estimation, with a stabilizing solution

- **Tag:** **[CONJECTURE]** (house: **[UNMEASURED]**).
- **Statement.** In the tracial free LQG system of the mandate §4.1b there is a Riccati equation for the
  estimation error whose solution is a positive operator, and the closed loop is exponentially stable under
  free noise.
- **Hypotheses, exactly.** A tracial von Neumann algebra `(M, tau)`; a plant driven by free Brownian motion; a
  measurement driven by free Brownian motion, free from the plant noise; the candidate gain is operator-valued.
- **Why it is a conjecture.** No free Kalman-Bucy filter was located in the sources read on 2026-12-25. The
  free maximum principle paper (arXiv:2606.21778) covers the control half and does not treat estimation. This
  is a statement about the sources read, not a claim that none exists.
- **Proof outline.** (i) Derive the free filtering equation from the free adjoint relation rather than by
  analogy with the classical filter. (ii) The candidate solution is the analogue of the algebraic Riccati
  solution, but the classical positivity argument relies on a symmetrization that has no free analogue, and
  that is where the work is. (iii) The stability statement has to be checked at the boundary the mandate
  §4.1c names: the point at which the free Fisher information of the estimate stops being positive definite.
- **What would settle it.** A construction in a tracial algebra, or a proof that the free Riccati equation
  for estimation has no solution in any tracial algebra. Either is a result.

### R-1 — The one refuted claim in the ledger

See T-5. The claim that the free Fisher information is the large-n limit of the classical Fisher information
is refuted as a general statement, with the separation exhibited through a Wasserstein distance in
arXiv:2610.27243 (19 Oct 2026).
## 4. Worked toy models

**What a worked model has to be.** It is carried to an answer — a number, a formula, a contradiction — and not
merely set up. It is the case that would break the hypothesis if the hypothesis were false. It states its
ensemble, its normalization and its observable, so that a reader can repeat it. And it says what it does not
establish, because a worked model that is read as more than it is becomes the next cycle's false premise.

### 4.1 Toy model 1 — the free linear-quadratic problem

**Source and status.** Worked from Schlüchtermann and Wibmer, *Pontryagin Maximum Principle in Free
Probability Theory*, arXiv:2606.21778 (19 Jun 2026), §5.2, with the classical half derived here on
2026-12-25. The free half is **[DOCUMENTED]**; the comparison in steps 8 and 9 is this workspace's work and
is tagged where it is made.

**Step 1 — the space and the plant.** The state space is a von Neumann algebra with a faithful unital normal
trace `phi`; the state `X_t` is a self-adjoint element of it; the control `U_t` ranges over an admissible set
of processes; a free Brownian motion `W_t` drives the state. The forward equation of the source is
`dX_t = (a X_t + b U_t) dt + W_t`, with `X_0` a self-adjoint initial element.

**Step 2 — the cost.** The criterion is
`J(U) = -phi( 1/2 int_0^T (alpha X_s^2 + beta U_s^2) ds + theta_1 X_T^2 + theta_2 phi(X_T) X_T )`,
and the source maximizes `J` over the admissible controls. Two things to carry forward: the expectation is
replaced by the trace, so the criterion is an average over the algebra rather than a pointwise property; and
the terminal cost carries the trace-linear term `theta_2 phi(X_T) X_T`, which is the noncommutative
replacement for a terminal linear cost.

**Step 3 — the Hamiltonian.** In the source, the Hamiltonian is built in the scalars and transferred by
functional calculus:
`H(x, u, y, z) = 1/2 (a x + b u) y + 1/2 y (a x + b u) + Sigma(z) - alpha/2 x^2 - beta/2 u^2`,
with `H_x = a y - alpha x` and `H_u = b y - beta u`. Two features matter later. The drift term appears
*symmetrized*, and in the commutative case the two halves coincide while here they need not; and `Sigma(z)`
is the term the free Ito formula adds, a trace-valued quantity with no classical counterpart. The source
attributes the extra terms to the non-commutative Ito formula and notes that the free martingale
representation requires biprocesses.

**Step 4 — the adjoint equation.** The free backward equation is
`-dY_t = (a Y_t - alpha X_t) dt - Z_t # dW_t`, with `Y_T = -2 (theta_1 + theta_2) X_T`.
The symbol `#` marks the free stochastic integral of a biprocess: this is the object the free martingale
representation theorem produces, and it is the first structural difference from the classical backward
equation, which ends in an ordinary Brownian integral.

**Step 5 — the first-order condition.** Setting `H_u = 0` gives `U_t = (1/beta) Y_t`. The classical step
gives `u = -(b/beta) p x`; the difference is the convention of maximizing the negated cost, not a
mathematical difference.

**Step 6 — the ansatz, and the Riccati equation.** Put `Y_t = p(t) X_t` with `p` a real function of time.
Then
`dY_t = dp X_t + p dX_t = dp X_t + p (a X_t + b U_t) dt + p dW_t`
and, using `U_t = (1/beta) Y_t = (p/beta) X_t`,
`dY_t = ( dp/dt + a p + b p^2 / beta ) X_t dt + p dW_t`.
Compare with the drift of step 4, which is `(-a p + alpha) X_t`, and the martingale term, which is
`Z_t # dW_t` with `Z_t = p`. Matching the coefficients of `X_t` gives

  `dp/dt + 2 a p + (b^2/beta) p^2 - alpha = 0`,   with   `p(T) = -2 (theta_1 + theta_2)`.

This is the free Riccati equation of the worked model, and it is entry T-1.

**Step 7 — the closed loop.** With `U_t = p(t) X_t` the state obeys `dX_t = (a + b p(t)) X_t dt + dW_t`, an
Ornstein-Uhlenbeck equation in the free sense. The source notes that the optimal control does not depend on
the diffusion coefficient, exactly as in the classical case. What replaces the stationary covariance matrix
here is the free cumulant structure of the invariant law of the closed loop.

**Step 8 — the commutative-limit check.** In a commutative algebra with a faithful tracial state, the trace
is an expectation, `X` is a random variable, `W` is a classical Wiener process, the trace of an integral is
the integral of the expectation, the symmetrized Hamiltonian collapses to a single product, and the
biprocess integral becomes a Brownian integral. The independent classical derivation is as follows. With
dynamics `dx = (a x + b u) dt + c dW`, cost `1/2 int (alpha x^2 + beta u^2) ds + theta_1 x_T^2`, and the
value function `V(t,x) = 1/2 p(t) x^2 + c(t)`, the Hamilton-Jacobi-Bellman equation with the minimizer
`u = -(b/beta) p x` gives

  `dp/dt + 2 a p + (b^2/beta) p^2 - alpha = 0`,   with   `p(T) = theta_1`.

The differential equation is identical, term by term. The terminal conditions differ in sign and scale
because the source maximizes the negated cost while this derivation minimizes the cost; they are the same
object under the two conventions. **[VERIFIED]** for the two derivations; the reduction of the free
construction to the classical one in the commutative case is **[INFERRED]** from the collapse listed above,
not proved here.

**Step 9 — what this model does not establish.** Five items, each of which is an open problem rather than a
result.

1. **No filtering.** There is no measurement equation, no estimator and no error covariance. The classical
   LQG answer has two halves; only the control half is here. This is open problem 1 of §1.4 and entry C-3.
2. **The gain is a deterministic scalar** multiplying the identity, although the state is operator-valued
   (dead end D-4). Nothing here produces the operator-valued gain a control engineer would need in order to
   actuate an operator-valued state.
3. **The criterion is a trace**, so it is an average over the algebra. A criterion that must hold for each state, or that carries a worst-case term, is a different problem, and the mandate's vocabulary of bounded rationality and disturbance attenuation has not been brought to bear on it.
4. **The model is scalar-linear and quadratic.** The free Ito formula's extra terms show up here only as `Sigma(z)`; where the state is genuinely noncommutative the Hamiltonian has to be differentiated with respect to operator arguments, which the source handles with multiple operator integrals and describes as inflexible for applications.
5. **Nothing here touches the Fisher information.** This is a control model: it connects Pillar II through the *dual* direction — a free adjoint — and not through the information direction. The two halves of the program have not met in this model.

### 4.2 Toy model 2 — the two-node ring (specified, not yet worked)

**What it is.** Two oscillators whose joint law is given by its free cumulants: the marginals
`kappa_1(X_1)`, `kappa_1(X_2)` and the mixed free cumulant `kappa_1,1(X_1, X_2)`, the last playing the role
the covariance plays classically. The two nodes sit over a common subalgebra `B` — the bus — and the mixed
cumulant is what the shared part contributes.

**Why it is the right next model.** It is the smallest network that is still a network: it has a shared part
and a cycle, and every bigger network reduces to it in the questions these axes ask.

**What it will compute.** (a) the `*`-distribution of the pair, and whether the free cumulants determine it;
(b) the operator-valued free Fisher information of the pair relative to `B`, and whether it splits into the
two nodes' contributions plus a coupling term; (c) what closing the feedback loop does to the cumulants;
(d) the difference from the classical two-oscillator result, in which the coupling is the covariance.

**What the ledger already predicts for it.** Under D-freeness the answer to (b) is already known: by T-2 the
pair's Fisher information is exactly the sum of the two marginals, with no coupling term. So the informative
case is the one where the coupling is *not* free, which is entry C-2, and the model must be run in both
regimes to say anything.

## 5. Gaps, and what is not measured

- **[UNMEASURED]** No free Kalman-Bucy filter was located. This is a statement about the sources read on
  2026-12-25 (the five anchors of the mandate bibliography, arXiv:2606.21778, arXiv:2601.14355,
  arXiv:2610.27243 and arXiv:math/0101137), not a claim that none exists. Searching further is a cycle.
- **[UNMEASURED]** The free Fisher information under a conditional expectation has not been computed on any
  example. C-1 is open.
- **[UNMEASURED]** No finite-N random-matrix experiment has been run for this program; the mandate's
  finite-N check (§4.1b) has not started.
- **[UNMEASURED]** The classical counterpart of the two-node ring, and of every free statement in the ledger, have not been worked side by side; only the linear-quadratic comparison of §4.1 step 8 has been done. Whether the 2026 preprint used as the readable statement of the operator-valued results has been superseded by a published version is also unknown; the 2004 original has been identified but not read.
- **[DOCUMENTED]** Every conclusion here is provisional: no document in this workspace has been reviewed by
  Casey.

## 6. Change log

| Date | Change |
|---|---|
| 2026-12-25 | First issue. Sections 0 to 6 written from the mandate and the sources read on 2026-12-25. Toy model 1 worked. Ledger seeded with T-1 to T-5, C-1 to C-3 and R-1. |
