# Research dossier — the living map of the three-pillar program

> **TL;DR**
> - The three pillars do intersect, further along than this program assumed. **[INFERRED]** — from the bridges in §1.1, not from any source.
> - A free stochastic maximum principle and a free Riccati equation exist, and the free Riccati is the classical one up to the sign the cost conventions force. **[DOCUMENTED]** for the free half, **[VERIFIED]** for the classical half derived here, **[INFERRED]** for the identification
> - The operator-valued free Fisher information is additive exactly when the nodes are free with amalgamation over a common subalgebra, and it carries an operator-valued Cramér–Rao inequality. **[DOCUMENTED]**
> - Two routes are dead ends: the non-tracial free Fisher information is infinite where the algebra has a trace, and the two versions of free entropy do not agree in general. **[REFUTED]** / **[DOCUMENTED]**
> - The gap is between the two halves: a free *filtering* half to sit beside the free control half. **[UNMEASURED]**
> - The sharpest open question is now Axis D: does the free Fisher information decrease under a conditional expectation? **[UNMEASURED]**

> Author: lead (Mavis) · Date: 2026-12-25 · Status: **first issue; one cycle worked**
> Program: the autonomous research agent described in `docs/strategy/40-research-agent-mandate.md`.
> This dossier is the **single evolving document** of that program, rewritten as the program runs; the long proofs
> live in the per-axis documents, and this file holds the map, the glossary, the ledger and the worked models.
> House tags: **[VERIFIED]** read from the artifact or proved here · **[DOCUMENTED]** a source says it ·
> **[INFERRED]** reasoned from what is cited · **[UNMEASURED]** not measured (the house rules name this one **[UNVERIFIED]**).
> Ledger tags: **[VERIFIED]** · **[SKETCHED]** · **[CONJECTURE]** · **[REFUTED]** (§3).

## 0. How to read this dossier

**The four sections.** §1 is the map: which bridges hold, which routes are dead, what to take up next. §2 fixes one
symbol per object across the three literatures. §3 gives every claim that has a status, its exact hypotheses and a
proof outline. §4 works at least one model step by step to an answer, and every cycle updates all four.

**The rules that bind it.** Every claim cites a `path:line`, a repository URL plus a SHA, or a URL plus a date, and
carries a house tag; the house rules' fourth tag, **[UNVERIFIED]**, is written **[UNMEASURED]** here, and UNMEASURED
is an answer, never zero. The vocabulary of the mandate §3.2 binds, and §2.3 says how. The classical object and the
free object are never named by the same word.

**The cap, and what happens at it.** The dossier stays under about 500 lines and is rewritten, not appended to.
When the four sections no longer fit, it splits into `43a-research-dossier.md`, `43b-...`, the index in `README.md`
points at the parts, and the change log in §6 records the split. A worked model that grows past its section becomes
its own file `docs/strategy/<n>-toy-<slug>.md`. §3 entries carry a proof outline, not a proof; the proof lives in the
axis document named in the entry, and §4 models are worked here so that a reader can follow one without leaving the
file.

## 1. Executive synthesis

**The one-paragraph version.** The three pillars do intersect. **[INFERRED]** — from the bridges in §1.1 and the
citations there, not from any source that says so. The control-theoretic side is the most advanced: a free
stochastic maximum principle and a free Riccati equation already exist, and the free Riccati has the same algebraic
form as the classical one once the two cost conventions are accounted for. **[DOCUMENTED]** The information-theoretic
side is second: the operator-valued free Fisher information exists, is additive exactly when the variables are free
with amalgamation over a common subalgebra, and carries an operator-valued Cramér–Rao inequality. **[DOCUMENTED]**
What is missing is the *link between the two*: a free filtering half to sit beside the free control half, and a
statement of how the free Fisher information of a closed loop behaves under the channel's conditional expectation.
**[UNMEASURED]** Six routes are known to be dead; §1.3 records them so that no cycle re-walks them.

### 1.1 The bridges that hold

| Bridge | Pillars | Standing | Where it comes from |
|---|---|---|---|
| B-1 The free linear-quadratic problem has a Riccati equation with the classical algebraic form, once the two cost conventions are accounted for | II + III | **[DOCUMENTED]** for the free equation; the identification with the classical one is **[INFERRED]** (entry T-1) | Schlüchtermann-Wibmer, arXiv:2606.21778 (19 Jun 2026), §5.2 |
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

- **B-1 and B-2 answer half of Axis B.** The free maximum principle's backward equation is the adjoint equation of the
  free linear-quadratic problem, and the optimality condition is a first-order condition on a Hamiltonian that is
  not the classical one. Whether the *conjugate variable* is that adjoint is open, and is the axis's question.
  **[DOCUMENTED]** for the principle, **[UNMEASURED]** for the identification.
- **B-3 and B-4 answer the *existence* half of Axes C and E.** The composition law exists, but it is a law **iff** the
  variables are free with amalgamation over a common subalgebra — one specific interconnection, not series, parallel
  and feedback interconnections in general. **[DOCUMENTED]**
- **B-5 removes an assumption the mandate was carrying.** Free entropy was expected to bridge the classical information
  geometry and the free one; it does not, and any argument through it must survive that. **[REFUTED]**
- **B-6 constrains the mandate's own escape hatch.** §4.1d offers 'tracial to non-tracial' as the first refinement; on
  an algebra with a trace the non-tracial free Fisher information is infinite, so the only surviving route is through
  the core and completely positive maps. **[DOCUMENTED]**

### 1.3 The dead ends, and the searches that killed them

| Dead end | What kills it | Source |
|---|---|---|
| D-1 'Drop the trace and get a richer theory.' The free Fisher information of a non-tracial state on an algebra with a trace is infinite, so the quantity stops existing exactly where the mandate wanted more of it. | arXiv:math/0101137 (17 Jan 2001) |
| D-2 'Derive the free Fisher information from the classical one at large n.' The two are separated; a Wasserstein distance between them is the explicit measure of the failure. | arXiv:2610.27243 (19 Oct 2026) |
| D-3 'Transfer the classical control recipe by analogy.' The free Ito formula adds terms to the Hamiltonian, and the free backward equation needs biprocesses; the recipe does not transfer verbatim. | arXiv:2606.21778, abstract and §2.4 |
| D-4 'The free Riccati gives an operator-valued gain.' In the worked linear-quadratic case the gain is a deterministic scalar function p(t) even though the state is operator-valued; the operator-valued gain a control engineer wants is not produced. | arXiv:2606.21778, §5.2 (entry T-1) |
| D-5 'The composition law holds for any network.' It holds if and only if the nodes are free with amalgamation over the common subalgebra; a bus with any other kind of overlap is outside the law. | arXiv:2601.14355, Thm 7.26 |
| D-6 'The free entropy route reproduces classical information behaviour.' The unification of the two free entropies fails, and the first counterexample was, by the account of the paper that presents it, machine-generated. | arXiv:2610.27243 (19 Oct 2026) |

**How D-6 is worded in the source.** The abstract of arXiv:2610.27243 states that it has been a long-standing open
problem to determine when the two versions of Voiculescu's free entropy agree, that a first example with
`-infinity < chi < chi*` was recently generated by OpenAI, and that the paper presents a similar example in detail.
That account of the earlier example is the source's statement, not something this workspace verified. **[DOCUMENTED]**

### 1.4 The highest-leverage open problems, in order

| # | Problem | Why it is high leverage | What would settle it |
|---|---|---|---|
| 1 | **The free filtering half.** A free Kalman-Bucy filter and its Riccati equation, beside the free control Riccati that exists. | It is the smallest missing object in the whole program, and it is what makes B-1 a statement about a *closed loop* rather than about a control problem. | A construction of the free Riccati for estimation in a tracial von Neumann algebra, or a proof that no such Riccati exists. |
| 2 | **Does free Fisher information decrease under a channel's conditional expectation?** | The sharpest yes/no in the program, on the smallest model: one variable, one conditional expectation. It is the free data-processing question, and it decides whether the information-theoretic pillar can carry the control one. | A proof or a one-variable counterexample, with the conditional expectation given concretely. |
| 3 | **Is the operator-valued Cramer-Rao bound attained in the regime the program cares about?** | The bound exists and its equality case is known for standard semicircular free variables; what is open is whether an estimator with delay, a channel modelled as a conditional expectation, and a non-trivial plant attains it. | A finite-N random-matrix experiment on the estimator, with the deviation from the bound reported as a function of N. |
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
| `M`, `A` | von Neumann algebra | `A` is an algebra only; the plant matrices are `A_p`, `B_p`, `H_p` |
| `B` | von Neumann subalgebra | the common subalgebra of a network |
| `D` | core of `M` (non-tracial case); the conditional expectation target | context decides; `D(L)` and `D` never appear in the same sentence |
| `E_D` | faithful normal conditional expectation `M -> D` | the operator-valued probability space is the triple `(M, E_D, D)` |
| `xi` | conjugate variable, the Fuglede-Kadison derivative `mu'(X)` | the free score |
| `J_D(X : B)` | conjugate variable of `X` relative to `B` | carries the operator-valued Fisher information |
| `j_D(A : C)` | operator-valued free gradient | the source writes the second argument as `B`; it is renamed here to keep `B` for a subalgebra. Zero if and only if `A` and `C` are free with amalgamation over `D` |
| `Phi*` | free Fisher information | the measure-level and state-level versions are different objects with one name; a document says which |
| `Phi*_D(X : D)` | operator-valued free Fisher information of `X` relative to `D` | the source writes the target as `B`; here `B` is reserved for a subalgebra |
| `chi*` | non-microstates free entropy | |
| `kappa_n`, `kappa_1,1` | free cumulants; the mixed free cumulant | the mixed one plays the role the covariance plays classically |
| `W_t` | free Brownian motion | |
| `Z_t # dW_t` | the free stochastic integral of a biprocess | not a Brownian integral; the martingale representation needs biprocesses |
| `L`, `D(L)` | generator of a semigroup, and its domain | |
| `K` | Koopman operator | the Kalman gain is `K_f` |
| `V` | storage function of a dissipative system | |
| `x_t`, `u_t`, `y_t` | state, control, measurement | |
| `A_p`, `B_p`, `H_p` | plant matrix, actuator matrix, measurement matrix | `H_p` is the measurement matrix; the Hamiltonian is `H` |
| `Q`, `R` | state and control cost weights | the pair is written `(Q, R)`; neither is the R-transform |
| `P` | the Riccati solution, or the estimation covariance | which one is stated |
| `p(t)` | a scalar Riccati gain, as in the worked model of §4.1 | |
| `H(x, u, y, z)` | Hamiltonian | |
| `phi(t)` | the classical adjoint, or costate | never the trace; the trace is `tau`. The 2026 free-control source writes its trace as `phi`, and this dossier writes it `tau` |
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

The mandated framing table is the mandate §3.2 and binds here in full — the information constraints, the channel,
the noise, the decision-maker, the price of resolution and the packet are named there, and this dossier adds no
term of its own. Every perturbation analysis names which of robustness, resilience, input-to-state stability or
disturbance attenuation it is.

## 3. Theorem and conjecture ledger

**An entry has five fields.** Tag · Statement · Hypotheses, stated exactly · Proof outline (or the reason there is
none yet) · Standing, which says where the full text lives; for every entry in this ledger the full text is the
entry itself. A tag never means the claim is true; it means the claim is in that state of knowledge.
**[VERIFIED]** the statement is proved or read in a source named here · **[SKETCHED]** the statement is precise and the
proof route is written, but the proof is incomplete · **[CONJECTURE]** the statement is proposed and is not
established either way · **[REFUTED]** a counterexample or a source refutes it.

### T-1 — The free Riccati equation is the classical one, under the sign the two cost conventions force

- **Tag:** **[DOCUMENTED]** for the free equation; **[INFERRED]** for the identification of the two.
- **Statement.** Let the free linear-quadratic problem be as in §4.1: a tracial von Neumann algebra, a linear
  plant `dX_t = (a X_t + b U_t) dt + dW_t`, a quadratic cost with weights `alpha`, `beta` and terminal weights
  `theta_1`, `theta_2`. Then the Riccati equation obtained from the free backward equation under the ansatz
  `Y_t = p(t) X_t` is

  `dp/dt + 2 a p + (b^2/beta) p^2 - alpha = 0`,

  and the classical linear-quadratic problem, with the cost written `1/2 int (alpha x^2 + beta u^2) ds +
  theta_1 x_T^2` and the value function `V = 1/2 P x^2`, gives

  `dP/dt + 2 a P - (b^2/beta) P^2 + alpha = 0`,   with   `P(T) = 2 theta_1`,

  so the two are the same equation with `p = -P`. The sign is forced by the two cost conventions — the free
  source maximizes the negated cost, the classical derivation minimizes the cost — and by the two ansätze,
  `Y_t = p X_t` against `V = 1/2 P x^2`.
- **Hypotheses, exactly.** (i) the state space is a von Neumann algebra with a faithful unital normal trace;
  (ii) the first-order condition `H_u = 0` is admissible for the control set, and with `H_u = b y - beta u` it
  gives `U_t = (b/beta) Y_t`; (iii) the ansatz `Y_t = p(t) X_t` is exact for this problem rather than an
  approximation; (iv) the terminal condition is the source's, `Y_T = -2 (theta_1 + theta_2) X_T`; (v) the
  diffusion coefficient does not enter the Riccati equation.
- **Proof outline.** (a) The free half: differentiate the ansatz, substitute the forward equation and the
  first-order condition, and compare the drift coefficients against the free backward equation; the algebra is
  written out in §4.1, steps 5 and 6, and the source states the same equation in §5.2 of arXiv:2606.21778
  (19 Jun 2026). (b) The classical half, derived here on 2026-12-25: the Hamilton-Jacobi-Bellman equation with
  the minimizer `u = -(b/beta) P x` gives the equation above, with the terminal condition `P(T) = 2 theta_1`
  because the terminal cost is `theta_1 x_T^2` and not `1/2 theta_1 x_T^2`. The derivation is reproduced in
  §4.1, step 8.
- **The one discrepancy, and its cause.** The sign of the whole equation, and nothing else. It is not a
  mathematical difference between the free and the classical setting: it is the difference between maximizing
  a negated cost and minimizing a cost. With `p = -P` the equations coincide exactly.
- **Standing.** The free equation is **[DOCUMENTED]** — read in the source named. The classical equation is
  **[VERIFIED]** — derived here on 2026-12-25. The identification of the two is **[INFERRED]**: it is a comparison
  of two derivations, and no source states it. The full worked model is §4.1.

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
- **Standing and consequence.** The composition question of Axis C has an answer in the free-with-amalgamation model, and the answer is negative for interconnections that are not free over the shared subalgebra (dead end D-5). The original source is the 2004 paper of Meng Bin, Guo Mao-zheng and Cao Xiao-hong, *Free Fisher Information and Amalgamated Freeness*, Applied Mathematics and Mechanics (English Edition) 25 (2004) 1100-1106, https://www.amm.shu.edu.cn/EN/abstract/abstract12628.shtml (2004), which is to be read and cited directly; the 2026 preprint is used here as the readable statement of it.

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
  already sharp in a model the mandate can state. What it does not say is whether it is attained by an observer that has a delay, a channel modelled as a conditional expectation, and a non-trivial plant — which is open problem 3 of §1.4.
- **Standing.** arXiv:2601.14355, Proposition 7.27, after Meng-Guo-Cao (2004); the full text is this entry.

### T-4 — Non-tracial free Fisher information is infinite when the algebra carries a trace

- **Tag:** **[VERIFIED]** (house: **[DOCUMENTED]**).
- **Statement.** For a von Neumann algebra `M` with a normal faithful state (the source's `phi`, which is not this
  dossier's trace `tau`) and a subalgebra `B` whose modular group preserves `B`, the free Fisher information is
  defined by `Phi*_phi(X : B) = ||J_phi(X : B)||^2_2 * ||X||^-2_2`. Once the algebra has a trace, the free Fisher
  information is automatically infinite when it is computed with respect to a non-tracial state.
- **Hypotheses, exactly.** `M` a von Neumann algebra; `phi` a normal faithful state; `B` a subalgebra with
  `sigma_t^phi(B)` contained in `B` for all `t`; the modular-group compatibility for the definition.
- **Proof outline.** In the source: the non-tracial ingredients are required to behave covariantly with respect
  to the modular group, and the trace case forces the Fisher information to diverge. Not re-proved here.
- **Consequence.** Dead end D-1. The mandate's first refinement — tracial to non-tracial — survives only
  through the route the same source describes: pass to the core and use completely positive maps acting on
  it. That route is the one to take if a non-tracial state is ever needed.
- **Standing.** Shlyakhtenko, *Free Fisher Information for Non-Tracial States*, arXiv:math/0101137 (17 Jan 2001); the full text is this entry.

### T-5 — The unification of the two versions of free entropy fails in general

- **Tag:** **[REFUTED]** (house: **[DOCUMENTED]**).
- **Statement refuted.** The two versions of Voiculescu's free entropy, `chi` and `chi*`, do not agree in
  general. It has been a long-standing open problem to determine when they do; the source presents an example
  with `-infinity < chi < chi*`.
- **Hypotheses of the refutation.** The example constructed in the source; the separation is exhibited for that
  example, not asserted universally.
- **Consequence.** Dead end D-6. The same source also separates the free Fisher information from the large-n
  classical limit, which is entry R-1.
- **Standing.** Jekel, *On counterexamples to the unification of free entropy*, arXiv:2610.27243 (19 Oct 2026);
  the full text is this entry.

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

### R-1 — The free Fisher information is not the large-n limit of the classical Fisher information

- **Tag:** **[REFUTED]** (house: **[DOCUMENTED]** — the refutation is read in a source, not re-proved here).
- **Statement refuted.** The free Fisher information is not the large-n limit of the classical Fisher information
  in general. The source shows the separation between the two through a Wasserstein distance.
- **Hypotheses of the refutation.** The example constructed in the source; the separation is exhibited for that
  example, not asserted universally. **[DOCUMENTED]**
- **Proof outline.** Not reproduced here. The source's route is an upper bound on the free Fisher information for
  its example, a detection of the block structure that gives a matching lower bound, and the lower bound on the
  Wasserstein distance between the free quantity and the large-n classical one.
- **Consequence.** Dead ends D-2 and D-6. Any free statement whose classical counterpart is obtained by a large-n
  limit must be checked on its own. This does **not** touch the commutative limit of the mandate §4.1c, which is a
  different limit: the commutative limit replaces the algebra by a maximal abelian one and keeps the dimension finite.
- **Standing.** Refuted as a general statement, with the separation exhibited through a Wasserstein distance in
  arXiv:2610.27243 (19 Oct 2026). **[DOCUMENTED]**

## 4. Worked toy models

**What a worked model has to be.** It is carried to an answer — a number, a formula, a contradiction — and not merely
set up. It is the case that would break the hypothesis if the hypothesis were false. It states its ensemble, its
normalization and its observable, so that a reader can repeat it, and it says what it does not establish.

### 4.1 Toy model 1 — the free linear-quadratic problem

**Source and status.** Worked from Schlüchtermann and Wibmer, *Pontryagin Maximum Principle in Free
Probability Theory*, arXiv:2606.21778 (19 Jun 2026), §5.2, with the classical half derived here on 2026-12-25.
The free half is **[DOCUMENTED]**; the classical derivation is **[VERIFIED]** (derived here); the identification of
the two is **[INFERRED]**. One convention note first, because it is the source of the only trap in this model:
the source writes the trace as `phi`, and this document writes it `tau`, because the glossary reserves `phi` for
the classical adjoint and reserves `tau` for the trace.

**Step 1 — the space and the plant.** The state space is a von Neumann algebra with a faithful unital normal
trace `tau` (the source's `phi`); the state `X_t` is a self-adjoint element of it; the control `U_t` ranges over an
admissible set of processes; a free Brownian motion `W_t` drives the state. The forward equation of the source is
`dX_t = (a X_t + b U_t) dt + W_t`, with `X_0` a self-adjoint initial element.

**Step 2 — the cost.** The criterion is
`J(U) = -tau( 1/2 int_0^T (alpha X_s^2 + beta U_s^2) ds + theta_1 X_T^2 + theta_2 tau(X_T) X_T )`,
and the source maximizes `J` over the admissible controls. Two things to carry forward: the expectation is replaced
by the trace, so the criterion is an average over the algebra rather than a pointwise property; and the terminal cost
carries the trace-linear term `theta_2 tau(X_T) X_T`, the noncommutative replacement for a terminal linear cost. The
source's terminal condition on the adjoint is `Y_T = -2 (theta_1 + theta_2) X_T`; that is the source's condition,
quoted, and not re-derived here.

**Step 3 — the Hamiltonian.** In the source, the Hamiltonian is built in the scalars and transferred by functional
calculus:
`H(x, u, y, z) = 1/2 (a x + b u) y + 1/2 y (a x + b u) + Sigma(z) - alpha/2 x^2 - beta/2 u^2`,
with `H_x = a y - alpha x` and `H_u = b y - beta u`. Two features matter later. The drift term appears
*symmetrized*, and in the commutative case the two halves coincide while here they need not; and `Sigma(z)` is the
term the free Ito formula adds, a trace-valued quantity with no classical counterpart. The source attributes the
extra terms to the non-commutative Ito formula and notes that the free martingale representation requires
biprocesses.

**Step 4 — the adjoint equation.** The free backward equation is
`-dY_t = (a Y_t - alpha X_t) dt - Z_t # dW_t`, with `Y_T = -2 (theta_1 + theta_2) X_T`.
The symbol `#` marks the free stochastic integral of a biprocess: this is the object the free martingale
representation theorem produces, and it is the first structural difference from the classical backward equation,
which ends in an ordinary Brownian integral.

**Step 5 — the first-order condition.** Setting `H_u = 0`, with `H_u = b y - beta u`, gives
`U_t = (b/beta) Y_t`. The classical step gives `u = -(b/beta) P x`; the sign difference is the convention of
maximizing the negated cost, not a mathematical difference.

One detail is worth stating exactly, because the source's prose and the source's algebra differ. The source writes
this line as `U_t = (1/beta) Y_t`, while the line after it carries the `b` factor. The `b` is the one consistent
with `H_u = b y - beta u`, and the one that makes the free Riccati agree with the classical one once the sign
convention is accounted for. This document uses the `b`, and says so rather than hiding the discrepancy.

**Step 6 — the ansatz, and the Riccati equation.** Put `Y_t = p(t) X_t` with `p` a real function of time. Then
`dY_t = dp X_t + p dX_t = dp X_t + p (a X_t + b U_t) dt + p dW_t`
and, using `U_t = (b/beta) Y_t = (b p / beta) X_t`,
`dY_t = ( dp/dt + a p + b^2 p^2 / beta ) X_t dt + p dW_t`.
(The source writes the diffusion as `c dW_t` in this line; the coefficient `c` does not enter the Riccati
equation, which is why the classical equation of step 8 does not carry one either.)

Compare with the drift of step 4, which is `(-a p + alpha) X_t`, and the martingale term, which is `Z_t # dW_t`
with `Z_t = p`. Matching the coefficients of `X_t` gives

  `dp/dt + 2 a p + (b^2/beta) p^2 - alpha = 0`,   with   `p(T) = -2 (theta_1 + theta_2)`.

This is the free Riccati equation of the worked model, and it is entry T-1.

**Step 7 — the closed loop.** With `U_t = (b/beta) p(t) X_t` the plant obeys
`dX_t = (a + (b^2/beta) p(t)) X_t dt + dW_t`, an Ornstein-Uhlenbeck equation in the free sense. The source notes
that the optimal control does not depend on the diffusion coefficient, exactly as in the classical case. What
replaces the stationary covariance matrix here is the free cumulant structure of the invariant law of the closed
loop.

**Step 8 — the classical comparison.** In a commutative algebra with a faithful tracial state, the trace is an
expectation, `X` is a random variable, `W` is a classical Wiener process, the trace of an integral is the integral
of the expectation, the symmetrized Hamiltonian collapses to a single product, and the biprocess integral becomes a
Brownian integral. The independent classical derivation is as follows. With dynamics `dx = (a x + b u) dt + c dW`,
cost `1/2 int (alpha x^2 + beta u^2) ds + theta_1 x_T^2`, and the value function `V(t,x) = 1/2 P(t) x^2 + r(t)`,
the Hamilton-Jacobi-Bellman equation gives the minimizer `u = -(b/beta) P x`, and matching the coefficient of
`x^2` gives

  `dP/dt + 2 a P - (b^2/beta) P^2 + alpha = 0`,   with   `P(T) = 2 theta_1`.

The terminal condition is `2 theta_1` because the terminal cost is `theta_1 x_T^2` and not `1/2 theta_1 x_T^2`.
The quadratic term carries a minus sign and `alpha` a plus, which is the standard Riccati sign for this
convention; the free equation of step 6 is the same equation with `P = -p`, because the free source maximizes the
negated cost. **[VERIFIED]** for the two derivations; that the two are the same equation is **[INFERRED]** from the
sign change, and no source states it.

**Step 9 — what this model does not establish.** Five items, each an open problem rather than a result.

1. **No filtering.** There is no measurement equation, no estimator and no error covariance. The classical LQG answer
   has two halves; only the control half is here. This is open problem 1 of §1.4 and entry C-3.
2. **The gain is a deterministic scalar** multiplying the identity, although the state is operator-valued (dead end
   D-4). Nothing here produces the operator-valued gain a control engineer would need to actuate an
   operator-valued state.
3. **The criterion is a trace**, so it is an average over the algebra. A criterion that must hold for each state, or
   that carries a worst-case term, is a different problem, and the mandate's vocabulary of bounded rationality and
   disturbance attenuation has not been brought to bear on it.
4. **The model is scalar-linear and quadratic.** The free Ito formula's extra terms show up here only as `Sigma(z)`;
   where the state is genuinely noncommutative the Hamiltonian has to be differentiated with respect to operator
   arguments, which the source handles with multiple operator integrals and calls inflexible for applications.
5. **Nothing here touches the Fisher information.** This is a control model: it connects Pillar II through the *dual*
   direction — a free adjoint — and not through the information direction. The two halves of the program have not met
   in this model.

### 4.2 Toy model 2 — the two-node ring (specified, not yet worked)

**What it is.** Two oscillators whose joint law is given by its free cumulants: the marginals `kappa_1(X_i)` and the
mixed free cumulant `kappa_1,1(X_1, X_2)`, the last playing the role the covariance plays classically. The two nodes
sit over a common subalgebra `B` — the bus — and the mixed cumulant is what the shared part contributes. It is the
smallest network that is still a network: it has a shared part and a cycle.

**What it will compute.** (a) the `*`-distribution of the pair; (b) the operator-valued free Fisher information of
the pair relative to `B`, and whether it splits into the two nodes' contributions plus a coupling term; (c) what
closing the feedback loop does to the cumulants; (d) the difference from the classical two-oscillator result.

**What the ledger already predicts.** Under D-freeness the answer to (b) is known: by T-2 the pair's operator-valued
free Fisher information is exactly the sum of the two marginals, with no coupling term. So the informative case is
the one where the coupling is *not* free — entry C-2 — and the model must be run in both regimes.

## 5. Gaps, and what is not measured

- **[UNMEASURED]** No free Kalman-Bucy filter was located. This is a statement about the nine sources read on
  2026-12-25 and listed in the mandate §9, not a claim that none exists. Searching further is a cycle.
- **[UNMEASURED]** The free Fisher information under a conditional expectation has not been computed on any example.
  C-1 is open, and it is the sharpest question in the program.
- **[UNMEASURED]** No finite-N random-matrix experiment has been run for this program, and the classical counterpart of
  every free statement in the ledger has not been worked side by side; only the §4.1 step 8 comparison has been.
- **[UNMEASURED]** Whether the 2026 preprint used as the readable statement of the operator-valued results has been
  superseded by a published version is unknown; the 2004 original has been identified but not read.
- **[DOCUMENTED]** Every conclusion here is provisional: no document in this workspace has been reviewed by Casey.

## 6. Change log

| Date | Change |
|---|---|
| 2026-12-25 | First issue. Sections 0 to 6 written from the mandate and the sources read on 2026-12-25. Toy model 1 worked. Ledger seeded with T-1 to T-5, C-1 to C-3 and R-1. |
| 2026-12-25 | Second issue. The M4 review's findings applied: the free Riccati and the classical Riccati are the same equation up to the sign the two cost conventions force, the identification is **[INFERRED]** rather than **[VERIFIED]**, the worked model's algebra is corrected, T-5 and R-1 now state one claim each, the plant matrices are renamed `A_p`, `B_p`, `H_p`, and the file is back under the 500-line cap. |
