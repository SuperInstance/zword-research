# Working state — the artifact between one cycle and the next

> Author: lead (Mavis) · Date: 2026-12-25 · Status: **template plus the current state**
> This is `docs/strategy/42-working-state.md`, the artifact the mandate §4.3 names. It is **rewritten** at the
> end of every cycle, never grown. It is the gate: a cycle is not finished until this file has been rewritten
> and the axis document (or the catalogue entry) reflects it.
> Why it exists: the next cycle's starting point is exactly what this file carries, so an interruption costs a
> cycle rather than an axis.
> House tags: **[VERIFIED]** · **[DOCUMENTED]** · **[INFERRED]** · **[UNMEASURED]** (the house rules name the
> fourth one **[UNVERIFIED]**).

## The rules

1. **One file, rewritten.** Nothing is appended. A cycle that leaves the file longer than it found it has
   broken the rule.
2. **The gate.** No cycle may end without this file being updated. If a cycle cannot be closed, the agent
   stops and says so here, rather than continuing on a state only it knows.
3. **The fields are fixed.** The seven fields below are always present, in this order, even when the answer
   is 'nothing yet' or 'this does not apply'. A missing field is a missing answer.
4. **The bridge names two pillars.** If the bridge under test could sit in one pillar alone, it is not a
   bridge and the cycle has not started.
5. **The ledger is referenced, not copied.** The open conjectures are listed by number and tag; the
   statements live in `43-research-dossier.md` §3.
6. **The failing assumption is named.** A cycle that records only what worked has not been run honestly.

## The template

```
Working state — cycle <n>, axis <letter>
Updated: <date> · Agent: <who> · Mandate: docs/strategy/40-research-agent-mandate.md

1. Cycle in progress
   Axis:          <letter> — <one line of the question>
   Stage:         <1 Formalize | 2 Hypothesize | 3 Derive | 4 Test | 5 Verify | 6 Refine | 7 Conjecture | 8 Hand over>
   Bridge under test: <the statement, in one or two lines>
   Pillars it connects: <pillar numbers and names>

2. Settled since the last cycle
   - <claim> — <tag> — <where it now lives: entry number, or file:line>

3. Failed since the last cycle, and the assumption it forced
   - <what was tried> — <why it failed> — <the assumption that changed, or 'no adjustment available'>

4. Open conjectures, by number
   - <T-n or C-n> — <tag> — <one line>

5. What the next stage needs
   - <the specific input, source or computation>

6. What would make the next cycle not worth running
   - <the condition that would end the axis, or the signal that the search is exhausted>

7. Change log
   <date> — <cycle> — <what changed>
```

## The current state

**Working state — cycle 0, axis D (the program is set up; D is the axis now in progress)**
Updated: 2026-12-25 · Agent: lead (Mavis) · Mandate: `docs/strategy/40-research-agent-mandate.md`

**1. Cycle in progress**
   Axis: D — does the free Fisher information decrease under a conditional expectation? The axis order is D
   first, then B (the catalogue, 'The catalogue as a working instrument').
   Stage: 2 Hypothesize, for the whole program:
   `43-research-dossier.md` §1.4.
   Bridge under test: *the free Fisher information of a closed-loop estimate does not increase under the
   channel's conditional expectation* — ledger entry C-1.
   Pillars it connects: II (free Fisher information) and III (the loop and its channel).

**2. Settled since the last cycle**
   - The dossier's four sections exist, with the first issue of each. **[VERIFIED]** — `43-research-dossier.md`.
   - Toy model 1 is worked to an answer: the free Riccati equation of the linear-quadratic free problem has
     the same algebraic form as the classical one, once the two cost conventions are accounted for.
     **[DOCUMENTED]** for the free half, **[INFERRED]** for the identification — dossier §4.1, entry T-1.
   - The composition law for the operator-valued free Fisher information is documented, and is an
     equivalence with amalgamated freeness. **[DOCUMENTED]** — dossier entry T-2.
   - The operator-valued Cramer-Rao inequality is documented, with its equality case. **[DOCUMENTED]** —
     dossier entry T-3.
   - Six dead ends are recorded and are not to be re-walked (dossier §1.3); the two with the widest reach are
     the non-tracial free Fisher information, infinite when the algebra has a trace (T-4), and the free entropy
     unification, which fails in general (T-5).
   - The axes' literature status is written down in `41-axis-catalogue.md`, so that no cycle mistakes a
     known result for a new one.

**3. Failed since the last cycle, and the assumption it forced**
   - Cycle 0's first attempt was to treat free entropy as the bridge between the classical information
     geometry and the free one, in order to derive the free Fisher information from its large-n classical
     limit. It fails: the two free entropies do not agree in general, and the free Fisher information is
     separated from the large-n classical limit. The assumption that changed: **the classical information
     behaviour is not reachable by a large-n limit**; each free statement has to be checked on its own
     (dossier D-2, T-5).
   - Cycle 0's second attempt was to keep the non-tracial refinement as the first escape hatch for a failing
     statement. It fails wherever the algebra carries a trace: the non-tracial free Fisher information is
     infinite. The assumption that changed: **the tracial case is the only live case**, and the non-tracial
     route exists only through the core and completely positive maps (dossier D-1, T-4).

**4. Open conjectures, by number**
   - C-1 — **[CONJECTURE]** — the free Fisher information does not increase under a conditional expectation.
   - C-2 — **[CONJECTURE]** — the excess of a coupled pair over the sum of its parts is carried by the mixed
     free cumulant.
   - C-3 — **[CONJECTURE]** — a free Riccati equation for estimation exists, with a stabilizing solution.

**5. What the next stage needs**
   - The 2004 original of the operator-valued results (Meng-Guo-Cao), read directly rather than through the
     2026 preprint, and a check of whether a published version of the 2026 preprint exists.
   - One source on free filtering or the free Kalman-Bucy filter, to settle whether entry C-3 is open or
     already answered.
   - The classical counterpart of Stam's inequality (Stam, IEEE Trans. Inf. Theory 28, 1982) for the
     side-by-side comparison Axis D requires.
   - A decision from Casey on the six open decisions of the mandate §8, of which the first — whether axes
     F–H are the right axes — gates the lead's proposals.

**6. What would make the next cycle not worth running**
   - For the program as a whole: if the free filtering half does not exist, then Axis A's Lyapunov reading
     has no gain to differentiate, and the program should say so rather than search further.
   - For any single axis: the conditions of the mandate §4.5 — the conjecture is settled, or the axis is
     empty in the model classes examined and the search establishing that is written down.

**7. Change log**
   2026-12-25 — cycle 0 — the dossier issued, toy model 1 worked, the ledger seeded, the axes' literature
   status recorded, two dead ends written down.
