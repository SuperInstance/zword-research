# The SuperInstance account landscape — a ten-minute map

> Leg: account-landscape · Model: MiniMax-M3.1-Flash · Date: 2026-12-20 (AKST) / 2026-12-21 (UTC) · zword SHA: 1d2f55f
> Sources: `.scratch/atlas/atlas.json` (`generated_at_utc` 2026-12-21T05:36:40.086Z, `total_repos` 5352); `.scratch/atlas/docs_*.md` (snapshot of the 2026-10-04 run); `.scratch/atlas/NIGHT-SHIFT-REPORT.md`, `.scratch/atlas/RELEASES-STATUS.md` (both 2026-09-30); `.scratch/gh-inventory.txt`, `.scratch/repos.txt`; GitHub REST API via `gh` (read-only, authenticated as SuperInstance), read 2026-12-21 UTC.
> Scope: **the shape of the account** — how many repos, which families, where the recent motion is, what is dormant, what to open first. It does **not** describe the Quilt runtime (see `03-quilt-ecosystem.md`), the fleet's working culture (`02-conventions-and-culture.md`), or the quilt family in depth (leg `quilt-component-catalog`, not yet written when this file was produced).

**Reading conventions.** `[VERIFIED]` read directly from the artifact · `[DOCUMENTED]` stated by a README/docs file only · `[INFERRED]` reasoned from evidence · `[UNVERIFIED]` could not check. Repo short names mean `github.com/SuperInstance/<name>`. "the atlas" = `.scratch/atlas/atlas.json`; "the API" = GitHub REST API via `gh`, read 2026-12-21 UTC.

**Re-check commands** (read-only):

```bash
jq '.generated_at_utc, .total_repos, .pages_fetched, .pagination_cap_hit' .scratch/atlas/atlas.json
jq '.families, .families_by_stage' .scratch/atlas/atlas.json
jq '.top_motion[] | {repo, pushed_at, workflows}' .scratch/atlas/atlas.json
gh api --paginate 'users/SuperInstance/repos?per_page=100&type=owner' --jq '.[] | [.name,.fork,.private,.archived,.license.spdx_id,.pushed_at] | @tsv'
gh api user/orgs --jq '.[] | .login'
```

---

## TL;DR

- `[VERIFIED]` The account holds **5,352 public repos** — both the atlas (`total_repos: 5352`) and the API (`gh api user → public_repos: 5352`, read 2026-12-21 UTC) agree exactly.
- `[VERIFIED]` **7 families** cover the account, and the largest is *residue*: `other` **2,839 (53.0%)**, `fleet` **1,622 (30.3%)**, `qthe` **466 (8.7%)**, `quilt` **321 (6.0%)**, `jev` **60 (1.1%)**, `moth` **25 (0.5%)**, `latent` **19 (0.4%)** (atlas `families`, 2026-12-21).
- `[VERIFIED]` Only **321 repos (6%)** are Quilt-family, and only **6 of the atlas's 24-repo motion slice** are quilt repos — the ecosystem's own surface is a small island in a large account.
- `[VERIFIED]` **43 repos** were pushed in the 30 days to 2026-12-21 (API). Everything else is older.
- `[VERIFIED]` The atlas's motion slice and a freshly computed API top-30 **agree on all 24 atlas repos**; the API adds **6** the atlas had not yet seen (its snapshot is ~3 hours stale).
- `[VERIFIED]` **Rust (2,120) and Python (1,283) dominate**; 620 repos have no detectable primary language.
- `[VERIFIED]` **686 repos (12.8%) carry no licence at all**, and a further **342** carry a licence file GitHub cannot map to an SPDX id (`NOASSERTION`) — 19.2% of the account where the licence is not machine-stated.
- `[VERIFIED]` **829 repos are forks** (15.5%); **17 are archived**; **0 private repos are visible to this token**.
- `[VERIFIED]` **1,166 repos (21.8%)** have not been pushed since 2026-06-01 — but only **5** of those are `qthe` and **3** are `quilt`: the dormant mass sits in `fleet` (502) and `other` (652).
- `[VERIFIED]` The account belongs to **6 organisations**: `purplepincher` (34 repos), `SI-Thor` (12), `patchwork-quilt` (11), `si-ready` (2), `Luciddreamer-ai` (1), `SI-Marine` (1).

---

## 1. The account at a glance

| Measure | Value | Source · date |
|---|---|---|
| Public repos | 5,352 | atlas `total_repos` (2026-12-21T05:36:40Z) · API `public_repos` (2026-12-21 UTC) |
| Account created | 2024-12-29 | API `gh api user → created_at` (2026-12-21 UTC) |
| Atlas pages fetched | 54 (hard cap 120; **cap not hit**) | atlas `pages_fetched` / `pagination_cap` / `pagination_cap_hit` (2026-12-21) |
| Repos with a fork | 829 (15.5%) | API `fork: true` over all 5,352 (2026-12-21 UTC) |
| Private repos visible to this token | **0** | API `private: true` count (2026-12-21 UTC) |
| Archived repos | 17 | API `archived: true` (2026-12-21 UTC) |
| Repos pushed in the 30 days to 2026-12-21 | 43 | API `pushed_at >= 2026-11-21T05:36:40Z` (2026-12-21 UTC) |
| Repos not pushed since 2026-06-01 | 1,166 (21.8%) | API `pushed_at < 2026-06-01` (2026-12-21 UTC) |
| Organisations | 6 | API `gh api user/orgs` (2026-12-21 UTC) |
| Top stars on any repo | 7 (`SuperInstance`) | API `stargazers_count` (2026-12-21 UTC) |

The account's own profile repo, `SuperInstance`, holds **7 stars**; the account is not built around public popularity, and stars are not a useful way to find the important work `[INFERRED]`.

**Growth, as the account's own artifacts report it** (all `[DOCUMENTED]`, all dated):

| Date | Reported total | Source |
|---|---|---|
| 2026-09-30 | 5,106 repos | `.scratch/atlas/RELEASES-STATUS.md` "Scale" (`/user/repos` pagination, 52 pages) |
| 2026-10-04 | 5,168 repos | `.scratch/atlas/docs_ONBOARDING.md:6-7`; `docs_CTO-BRIEF.md`; `docs_KNOWLEDGE-MAP.md:123` (`generated_at_utc: 2026-10-04T12:20:07.272Z`) |
| 2026-12-21 | 5,352 repos | atlas `total_repos` / API |

That is **+184 repos in 78 days** ≈ 2.4/day `[INFERRED]` — the account is still growing, so any snapshot ages quickly.

---

## 2. Families

The atlas assigns a family by a two-stage rule, and records the evidence per repo `[VERIFIED]` (`atlas.json` `notes[1]`):

> per-repo evidence lives in classification: `[family, stage in {name,description,none}, matched keywords "|" joined, language]`

Stage 1 matches the **repo name**; stage 2 scores the **description** against a small synonym table. Precedence on ties: `jev > latent > moth > qthe > quilt > fleet`; anything unmatched stays in `other` `[VERIFIED]` (`atlas.json` `notes[0]`). The atlas states its own accuracy: a hand-read 30-repo sample put fleet precision at 83% and qthe at 87% `[DOCUMENTED]` (`notes[5]`, `docs_CTO-BRIEF.md` "Maturity assessment"). Treat the family labels as a good first cut, not ground truth.

| Family | Repos | Share of 5,352 | Assigned by name | Assigned by description | Unassigned ("other") |
|---|---|---|---|---|---|
| other | 2,839 | 53.0% | — | — | 2,839 |
| fleet | 1,622 | 30.3% | 412 | 1,210 | — |
| qthe | 466 | 8.7% | 35 | 431 | — |
| quilt | 321 | 6.0% | 266 | 55 | — |
| jev | 60 | 1.1% | 30 | 30 | — |
| moth | 25 | 0.5% | 22 | 3 | — |
| latent | 19 | 0.4% | 13 | 6 | — |

Counts and stage split: atlas `families`, `families_by_stage` (2026-12-21). Shares are arithmetic on those counts `[INFERRED]`.

**Reading the shape** `[INFERRED]`:

- `other` at 53% is the single biggest fact. The atlas calls it "honest residue, not failure" `[DOCUMENTED]` (`docs_ONBOARDING.md:87`). It is where flagships live (`neon-brass`, `SuperInstance`, `SmartCRDT`, `knowledge-vault-rs`, `AI-Writings`) — family labels capture *themes*, and much of this account is themed work the classifier cannot name.
- `quilt` is small: 321 repos, 266 of them by name — the ecosystem is mostly recognised by its own prefix `[INFERRED]`.
- The three smallest families (`jev` 60, `moth` 25, `latent` 19 = 104 repos, 1.9%) are research lines: JEV soft-deformation models, the MOTH quantum/cellular kernel, and JEPA/latent world models `[INFERRED]` from the atlas `family_members` lists.

**Family drift since the 2026-10-04 run** `[VERIFIED]` from `docs_CTO-BRIEF.md` family line (5,168-repo run) vs atlas (5,352-repo run):

| Family | 2026-10-04 | 2026-12-21 | Δ |
|---|---|---|---|
| other | 2,717 | 2,839 | +122 |
| fleet | 1,591 | 1,622 | +31 |
| qthe | 464 | 466 | +2 |
| quilt | 299 | 321 | +22 |
| jev | 54 | 60 | +6 |
| moth | 25 | 25 | 0 |
| latent | 18 | 19 | +1 |

Growth is concentrated in `other` (+122) and `quilt` (+22) `[INFERRED]`. Because the classifier is rule-based, a Δ also reflects keyword drift, not only new repos `[INFERRED]`.

---

## 3. Where the motion is (two views, compared)

### View A — the atlas `top_motion` slice

`[VERIFIED]` The atlas's `top_motion` is the **24 most-recently-pushed repos** (measure: `pushed_at` descending), each with its GitHub Actions workflow names `[DOCUMENTED]` (`docs_CTO-BRIEF.md` "What it does & for whom"). The atlas snapshot is dated `generated_at_utc` **2026-12-21T05:36:40.086Z**.

| # | Repo | Atlas `pushed_at` (2026-12-21Z) | CI workflows | Family |
|---|---|---|---|---|
| 1 | agent-inbox | 05:01:24 | 0 | fleet |
| 2 | quilt-ai | 04:44:29 | 1 | quilt |
| 3 | neon-brass-thor | 04:41:12 | 0 | other |
| 4 | quilt-swarm | 04:11:38 | 1 | quilt |
| 5 | pm-ar | 03:51:20 | 0 | fleet |
| 6 | zero-poc | 01:35:39 | 3 | fleet |
| 7 | SuperInstance | 00:44:07 | 6 | other |
| 8 | gitpp-oracle | 2026-12-20 21:46:11 | 1 | other |
| 9 | quilt-atlas | 2026-12-20 21:34:47 | 1 | quilt |
| 10 | plato-portal | 2026-12-20 10:34:43 | 4 | fleet |
| 11 | polln | 2026-12-20 03:42:22 | 1 | quilt |
| 12 | neon-brass | 2026-12-20 01:32:41 | 4 | other |
| 13 | holonomy-consensus | 2026-12-18 10:12:52 | 1 | other |
| 14 | CognitiveEngine | 2026-12-18 07:33:33 | 3 | other |
| 15 | quilt-rag | 2026-12-17 16:23:55 | 1 | quilt |
| 16 | quilt-elf | 2026-12-17 04:33:41 | 1 | quilt |
| 17 | quilt-nomad | 2026-12-17 01:33:39 | 1 | quilt |
| 18 | gen3d-thor | 2026-12-16 10:17:26 | 0 | other |
| 19 | freefall-thor | 2026-12-16 10:05:23 | 0 | other |
| 20 | thor-night-programme | 2026-12-16 10:05:20 | 0 | other |
| 21 | knowledge-vault-rs | 2026-12-15 19:04:33 | 2 | other |
| 22 | knowledge-vault | 2026-12-14 20:14:32 | 1 | other |
| 23 | webgpu-profiler | 2026-12-14 09:11:47 | 2 | other |
| 24 | SmartCRDT | 2026-12-14 09:11:23 | 12 | other |

Atlas `top_motion` (2026-12-21). Family column from atlas `classification`. **CI coverage is measured only on this slice**: 18 of 24 repos carry ≥1 workflow, 46 workflow files in total `[VERIFIED]` (arithmetic on `top_motion[].workflows`). Absence of CI elsewhere is **UNMEASURED, not zero** `[DOCUMENTED]` (`atlas.json` `notes[2]`).

The slice falls into four visible clusters `[INFERRED]`: the **Quilt deployment lane** (`quilt-ai`, `quilt-swarm`, `quilt-rag`, `quilt-elf`, `quilt-nomad`, `quilt-atlas`, `polln`), the **agent-tooling lane** (`agent-inbox`, `pm-ar`, `zero-poc`, `plato-portal`), the **Jetson Thor / game lane** (`neon-brass`, `neon-brass-thor`, `gen3d-thor`, `freefall-thor`, `thor-night-programme`, `holonomy-consensus`), and the **knowledge/RAG lane** (`knowledge-vault`, `knowledge-vault-rs`, `webgpu-profiler`, `SmartCRDT`).

### View B — computed from `gh`, independent of the atlas

`[VERIFIED]` Read 2026-12-21 UTC from the GitHub API over **all 5,352 owner repos** (paginated `users/SuperInstance/repos?per_page=100&type=owner&sort=pushed&direction=desc`). Measure: `pushed_at` descending. **43** repos were pushed in the 30 days to 2026-12-21.

Top 30 by `pushed_at` (2026-12-21 UTC), with family from the atlas `classification`:

| # | Repo | `pushed_at` (UTC) | Family | Licence | Language |
|---|---|---|---|---|---|
| 1 | neon-brass-thor | 2026-12-21 08:21:39 | other | MIT | Python |
| 2 | agent-inbox | 2026-12-21 08:05:54 | fleet | NONE | Python |
| 3 | zero-poc | 2026-12-21 07:56:43 | fleet | MIT | Python |
| 4 | pm-ar | 2026-12-21 06:59:09 | fleet | MIT | Python |
| 5 | AI-Writings | 2026-12-21 06:41:28 | other | GPL-3.0 | HTML |
| 6 | gitpp-oracle | 2026-12-21 05:53:49 | other | MIT | JavaScript |
| 7 | quilt-atlas | 2026-12-21 05:36:41 | quilt | NONE | JavaScript |
| 8 | quilt-ai | 2026-12-21 04:44:29 | quilt | NOASSERTION | TypeScript |
| 9 | quilt-swarm | 2026-12-21 04:11:38 | quilt | NOASSERTION | TypeScript |
| 10 | SuperInstance | 2026-12-21 00:44:07 | other | MIT | HTML |
| 11 | plato-portal | 2026-12-20 10:34:43 | fleet | MIT | Python |
| 12 | polln | 2026-12-20 03:42:22 | quilt | MIT | TypeScript |
| 13 | neon-brass | 2026-12-20 01:32:41 | other | MIT | — |
| 14 | holonomy-consensus | 2026-12-18 10:12:52 | other | NOASSERTION | Rust |
| 15 | CognitiveEngine | 2026-12-18 07:33:33 | other | MIT | Python |
| 16 | quilt-rag | 2026-12-17 16:23:55 | quilt | NONE | TypeScript |
| 17 | quilt-elf | 2026-12-17 04:33:41 | quilt | NONE | TypeScript |
| 18 | quilt-nomad | 2026-12-17 01:33:39 | quilt | NOASSERTION | TypeScript |
| 19 | gen3d-thor | 2026-12-16 10:17:26 | other | NONE | Python |
| 20 | freefall-thor | 2026-12-16 10:05:23 | other | NONE | Python |
| 21 | thor-night-programme | 2026-12-16 10:05:20 | other | NONE | Python |
| 22 | knowledge-vault-rs | 2026-12-15 19:04:33 | other | MIT | Rust |
| 23 | knowledge-vault | 2026-12-14 20:14:32 | other | Apache-2.0 | Rust |
| 24 | webgpu-profiler | 2026-12-14 09:11:47 | other | MIT | Python |
| 25 | SmartCRDT | 2026-12-14 09:11:23 | other | MIT | TypeScript |
| 26 | quilt-pincher | 2026-12-03 03:52:19 | quilt | NOASSERTION | TypeScript |
| 27 | Yard-project | 2026-12-01 21:01:40 | other | MIT | — |
| 28 | model-registry-archive | 2026-12-01 00:27:56 | other | MIT | Rust |
| 29 | hwscan | 2026-11-30 20:14:53 | other | Apache-2.0 | Rust |
| 30 | quilt-cloudflare | 2026-11-30 12:46:14 | quilt | NOASSERTION | TypeScript |

### Where the two views agree and disagree

`[VERIFIED]` **Agreement.** All **24** atlas slice repos appear in the API top-30 — the atlas's "most recently pushed" claim holds. 18 of the 24 have *byte-identical* `pushed_at` in both sources.

`[VERIFIED]` **Disagreement 1 — staleness, not error.** 6 of the 24 have a *newer* `pushed_at` in the API than in the atlas, because pushes landed in the ~3 hours after the atlas snapshot (05:36:40Z): `agent-inbox` (05:01→08:05), `neon-brass-thor` (04:41→08:21), `pm-ar` (03:51→06:59), `zero-poc` (01:35→07:56), `gitpp-oracle` (21:46→05:53), `quilt-atlas` (21:34→05:36). The atlas is a snapshot, refreshed every 6 hours by its own workflow `[DOCUMENTED]` (`docs_ONBOARDING.md:6-7`).

`[VERIFIED]` **Disagreement 2 — the API view is strictly wider.** Six repos are in the API top-30 but not in the atlas slice: `AI-Writings`, `Yard-project`, `hwscan`, `model-registry-archive`, `quilt-cloudflare`, `quilt-pincher`. These are repos whose last push fell between the atlas run and the read, or that the atlas's own selection did not include.

`[INFERRED]` **Same frontier, different window.** The two views measure the same thing — push recency — over a moving window. The atlas slice is "24 most recent as of 05:36Z"; the API view is "everything pushed since 2026-11-21". They agree on the frontier and diverge only at the edge. A newcomer should treat **43 repos in 30 days** as the working set, not 24.

---

## 4. Languages, licences, forks

### Primary language (API, all 5,352 repos, 2026-12-21 UTC)

| Language | Repos | Share |
|---|---|---|
| Rust | 2,120 | 39.6% |
| Python | 1,283 | 24.0% |
| *(none reported)* | 620 | 11.6% |
| TypeScript | 429 | 8.0% |
| JavaScript | 266 | 5.0% |
| HTML | 144 | 2.7% |
| C | 141 | 2.6% |
| Go | 59 | 1.1% |
| Shell | 52 | 1.0% |
| Cuda | 39 | 0.7% |
| Makefile | 35 | 0.7% |
| C++ | 20 | 0.4% |
| Lua / Luau / Zig | 15 / 13 / 12 | 0.8% combined |
| everything else (Ruby, Java, Fortran, C#, Chapel, Mojo, PHP, TeX, Julia, Jupyter, …) | ≤8 each | <2% combined |

The atlas's own language field (its `classification[name][3]`) independently gives Rust 2,119, Python 1,283, empty 621, TypeScript 429, JavaScript 266 `[VERIFIED]` — one repo differs from the API count, consistent with a snapshot three hours apart.

**Rust is the substrate** of this account `[INFERRED]` — 39.6% of all repos, plus C (141) and CUDA (39) for the Jetson/robotics lanes.

### Licences (API, 2026-12-21 UTC)

| SPDX id | Repos | Share |
|---|---|---|
| MIT | 4,032 | 75.3% |
| **no licence field** | **686** | **12.8%** |
| NOASSERTION (licence file present, no SPDX match) | 342 | 6.4% |
| Apache-2.0 | 253 | 4.7% |
| AGPL-3.0 | 12 | 0.2% |
| GPL-3.0 | 9 | 0.2% |
| BSD-3-Clause | 8 | 0.1% |
| GPL-2.0 / BSD-2-Clause / ISC / CC-BY-4.0 / EPL-2.0 / CC0-1.0 / MIT-0 | ≤3 each | <0.2% combined |

**This matters for dependency.** **686 repos (12.8%) have no licence at all**, and a further 342 are `NOASSERTION` — so for **1,028 repos (19.2%)** the licence is not machine-stated, and "no licence" is legally "all rights reserved" `[INFERRED]`. Several of the *most active* repos are in that set: `quilt-atlas`, `quilt-rag`, `quilt-elf`, `agent-inbox`, `git.pp`, `gen3d-thor`, `freefall-thor`, `thor-night-programme` `[VERIFIED]` (API `license.spdx_id` null on each). `quilt-ai`, `quilt-swarm`, `quilt-nomad`, `quilt-pincher`, `quilt-cloudflare` are `NOASSERTION`.

A newcomer wanting to depend on a substrate repo should check the licence **first**: `quilt` itself is **Apache-2.0**, `knowledge-vault` Apache-2.0, `plato-portal` / `zero-poc` / `pm-ar` / `neon-brass` / `knowledge-vault-rs` MIT `[VERIFIED]`.

### Forks, privates, archived

- **829 forks (15.5%)** `[VERIFIED]` (API `fork: true` over all 5,352, 2026-12-21 UTC). The atlas does not track forks as a separate axis `[UNVERIFIED]` whether the 829 sit inside the `other` residue or the named families.
- **0 private repos visible to this token** `[VERIFIED]` (API `private: true` count = 0). The token carries the `repo` scope, but no private repository of this account was returned by `users/SuperInstance/repos?type=owner`; private-repo contents were not read and are not named here.
- **17 archived repos** `[VERIFIED]`: `falcon-hash`, `adaptive-plato-early-version`, `sketch-workspace-sketchbook-pattern`, `sketch-forgemaster-experiments`, `repos`, `proofs`, `migrations`, `galois_retrieval`, `flux-isa-thor`, `flux-contracts`, `flux-check`, `dojo`, `discussions`, `constraints`, `comms-experiment`, `cocapn-archives`, `archives` (API, 2026-12-21 UTC). The naming pattern suggests earlier versions kept as records `[INFERRED]`.

---

## 5. Dormancy

`[VERIFIED]` **1,166 repos (21.8%)** have not been pushed since **2026-06-01** (API, all 5,352 repos, 2026-12-21 UTC).

By family (cross-tab of the atlas `classification` against API `pushed_at`):

| Family | Total | Not pushed since 2026-06-01 | Dormant share |
|---|---|---|---|
| fleet | 1,622 | 502 | 31% |
| other | 2,838 | 652 | 23% |
| qthe | 467 | 5 | 1% |
| quilt | 321 | 3 | 0.9% |
| jev | 60 | 2 | 3% |
| moth | 25 | 0 | 0% |
| latent | 19 | 2 | 10% |
| **total** | **5,352** | **1,166** | **21.8%** |

Cross-tab arithmetic on atlas `classification` + API `pushed_at` (2026-12-21 UTC). The `other`/`qthe` totals differ by one repo from the atlas's own family counts (2,838 vs 2,839; 467 vs 466) because one classification key, `multi-model-adversarial-testing`, has no matching entry in the API listing `[VERIFIED]` — a one-repo reconciliation gap, not a measurement of 1 repo's worth of drift.

**Dormancy by last-push year** `[VERIFIED]` (API, 2026-12-21 UTC): 2026 → 1,146; 2025 → 10; 2024 → 5; 2021 → 2; 2019 → 1; 2017 → 1; 2015 → 1. Almost all dormancy is *this year* — the account is a 2026 project with a thin older tail `[INFERRED]`.

**What the atlas says about abandoned or archived work** `[DOCUMENTED]`:

- The atlas records **17 archived repos** only through the API's `archived` flag; the atlas's own schema has no "abandoned" concept `[UNVERIFIED]`.
- The account's own doctrine treats residue as data, not failure: "**'other' is honest residue, not failure**" (`docs_ONBOARDING.md:87`).
- Releases are gated on receipts, and *flagships are explicitly left unreleased* rather than published unverified (`RELEASES-STATUS.md`, "Where-ready queue", 2026-09-30) — so "no release" is not evidence of abandonment `[INFERRED]`.
- The most recent wave report (wave-67, 2026-09-30) lists eight quilt releases with test counts, and states the account "was at ZERO Actions 12h ago" `[DOCUMENTED]` (`NIGHT-SHIFT-REPORT.md`). CI on non-slice repos remains **UNMEASURED**.

**Practical read** `[INFERRED]`: dormancy is a *fleet* and *other* phenomenon (scaffold, one-off spikes, game projects), not a *quilt* phenomenon. If you are here to learn the ecosystem, the quilt/qthe/jev/moth lines are all recent.

---

## 6. Organisations

`[VERIFIED]` `gh api user/orgs` (2026-12-21 UTC) returns **6** organisations. Repo counts are `orgs/<login>/repos?per_page=100&type=all` (2026-12-21 UTC).

| Org | Repos | What it holds (one line) |
|---|---|---|
| `purplepincher` | 34 | "Hardened output of the SuperInstance research sketchbook. One shipped product, a small infrastructure tier, and a rule: every README claim is literally true." — modular/distributed edge development, incl. the `purplepincher` and `deckboss` products, `zero` (the git-native agent template), and the `constraint-theory-*` constraint maths (org description + repo list, 2026-12-21 UTC) |
| `SI-Thor` | 12 | The **Jetson AGX Thor** line: `thor-arena` (agent tank-bot ladder), `thor-portal`, `thor-agent` (`Forge`, the Thor resident session agent), `builder-ide`, `infinigen-thor`, `rolling-perception` (repo list, 2026-12-21 UTC) |
| `patchwork-quilt` | 11 | The **git.pp** substrate and shared-state line: `stitch` (the ledger primitive), `stitch-dogfood` (the live booking board), `gitpp-app`, `gitpp-action`, `git.pp-ng`, `gitpp-beam` (Elixir port), plus `cloudflare-next-git-rd` (private R&D lab, per its own description) (repo list, 2026-12-21 UTC) |
| `si-ready` | 2 | "SI Ready org profile: the curated shelf for ready-to-use applications" — currently `wsl-npu-bridge` (Ryzen AI NPU from WSL2) and the org `.github` profile (repo list + org `.github` description, 2026-12-21 UTC) |
| `Luciddreamer-ai` | 1 | `OpenSkyFlight` — a browser 3D flight simulator over real terrain with Three.js and satellite imagery (repo list, 2026-12-21 UTC) |
| `SI-Marine` | 1 | Only the org `.github` profile repo — no application repos visible (repo list, 2026-12-21 UTC) |

Two observations `[INFERRED]`: the orgs split cleanly along *deployment* (purplepincher = products, SI-Thor = hardware, si-ready = curated apps) and *substrate* (patchwork-quilt = git.pp). `SI-Marine` and `Luciddreamer-ai` are near-empty shells — a `.github` profile and one demo app respectively.

Note the overlap: `git.pp` work exists **both** in the personal account (`git.pp`, `gitpp-oracle`, fleet family) and in the `patchwork-quilt` org (`gitpp-app`, `gitpp-action`, `git.pp-ng`) `[VERIFIED]` from the two listings.

---

## 7. Ten repos to open first

Chosen for **breadth across families**, recency, and licence clarity. Each line: what it is, and why a newcomer should open it. All facts from the API listing read 2026-12-21 UTC and the atlas `classification`.

1. **`quilt-atlas`** (family `quilt`, name-matched; JS; **no licence**; pushed 2026-12-21 05:36Z) — the account's own living map, regenerated every 6 hours by a scheduled workflow; it is the cheapest way to learn the taxonomy this document uses, and its README block is itself the receipt `[VERIFIED]` (`quilt-atlas` description; `docs_ONBOARDING.md`).
2. **`quilt`** (family `quilt`; HTML; **Apache-2.0**; pushed 2026-11-30) — "A spreadsheet where every cell is a live, addressable capability. The grid is the runtime." The root of the ecosystem, and the one quilt repo with a standard OSS licence `[VERIFIED]`.
3. **`plato-portal`** (family `fleet`, description-matched; Python; MIT; pushed 2026-12-20) — a Python SDK for persistent multi-agent systems with markdown memory, in-memory fleet and thread-safe LRU cache: the most concrete, conventional-looking multi-agent codebase in the account `[VERIFIED]`.
4. **`git.pp`** (family `fleet`; Python; **no licence**; pushed 2026-11-26) — "git projected as an agent substrate: the tick, the projector, the bodies. Git is the database; this is the projection" — the substrate idea behind the `patchwork-quilt` org `[VERIFIED]`.
5. **`neon-brass`** (family `other`; Godot; MIT; pushed 2026-12-20) — the steampunk-neon 1v1 RTS where any player can be a local LLM, with a data-collection harness for post-training: the account's flagship non-ecosystem project and the target of the `neon-brass-thor` / `pm-ar` motion `[VERIFIED]`.
6. **`cell-runtime`** (family `qthe`; MIT; pushed 2026-09-20) — "The Quilt canon as code: cell-runtime": the clearest entry to the largest *named* theme after fleet, and one of the few `qthe` repos with a machine-readable licence `[VERIFIED]`.
7. **`exoj`** (family `jev`; MIT; pushed 2026-11-02) — ExoJ, "external non-collapsing vectorized scratch-paper": the JEV family's clearest single-repo statement `[VERIFIED]`.
8. **`moth-ledger`** (family `moth`; JS; **no licence**; pushed 2026-09-23) — "MOTH findings as quilt-native receipted cells — the receipt spine of the moth family": the smallest family, and the place the receipt idiom is most explicit `[VERIFIED]`.
9. **`jepa-core`** (family `latent`; MIT; pushed 2026-07-12) — a pluggable JEPA predictor trait (weighted moving average, exponential smoothing, inverse-error reinforcement): the smallest family (19 repos) at its most readable `[VERIFIED]`.
10. **`constraint-theory-core`** (family `other`; **83 tests, zero deps**; MIT; 3 stars; pushed 2026-09-30) — unified geometric constraint theory (Eisenstein lattices, deadband funnels, Laman rigidity, holonomy verification): the most conventionally engineered repo in the account and the only candidate above with a stated test count `[VERIFIED]` (repo description).

Alternates if a Quilt-runtime view is wanted instead of breadth: `quilt-ai`, `quilt-rag`, `quilt-elf`, `quilt-nomad` (all quilt, all pushed 2026-12-17 or later, all `NOASSERTION`-licensed or unlicensed) `[VERIFIED]`.

**Deliberately excluded:** `agent-inbox` — it is first in the motion slice, but the workspace rules state that Casey's own sessions live under `agent-inbox/schedule/` and must never be entered `[DOCUMENTED]` (workspace `AGENTS.md`; `02-conventions-and-culture.md`). Read the protocol, not the schedule.

---

## 8. Caveats and UNMEASURED

1. **The atlas is a snapshot with its own rules.** Generated 2026-12-21T05:36:40.086Z, `pages_fetched: 54`, `pagination_cap: 120`, `pagination_cap_hit: false` — so the count was not cap-bound `[VERIFIED]`. Its families are **rule-based** (name match, then description keyword scoring, precedence `jev>latent>moth>qthe>quilt>fleet`), with audited precision of 83% (fleet) and 87% (qthe) on 30-repo hand-read samples `[DOCUMENTED]` (`atlas.json` `notes[0]`, `notes[5]`). Expect ~1 in 8 `fleet` labels to be arguable.
2. **The prose doc package describes an earlier run.** `.scratch/atlas/docs_*.md` (ONBOARDING, KNOWLEDGE-MAP, CTO-BRIEF, ENGINEERING-NOTES, DEVELOPER-GUIDE, USER-GUIDE) quote **5,168 repos at the 2026-10-04 run** (`docs_ONBOARDING.md:6-7`; `docs_KNOWLEDGE-MAP.md:123`). Their family counts (fleet 1,591, qthe 464, quilt 299, jev 54, moth 25, latent 18, other 2,717 — `docs_CTO-BRIEF.md`) are **not** the current numbers; use the table in `2.
3. **Two older local captures exist and are dated.** `.scratch/gh-inventory.txt` (225 repos, `pushed_at` values 2026-12-21) and `.scratch/repos.txt` (75 lines, mixed 2026-10-29 … 2026-11-02 dates, one entry pointing at `SI-Thor/builder-ide`). Both are partial and stale; neither was used for a number in this document.
4. **CI coverage is UNMEASURED outside the atlas's 24-repo slice** `[DOCUMENTED]` (`atlas.json` `notes[2]`). The 18-of-24 figure says nothing about the other 5,328 repos.
5. **Repo descriptions and licences were not opened.** Every description quoted here is the API's one-line `description` field and every licence is the API's SPDX detection. Neither a README nor a `LICENSE` file was read, so "has a licence" means "GitHub detected one", not "the licence is what the maintainer intended".
6. **Fork placement is unclassified.** 829 forks are counted, but their family placement was not cross-tabbed.
7. **Private repositories: count only.** Zero were visible via this token's owner listing; nothing about private content is stated.
8. **No repo was cloned, built, or executed.** All data is API metadata plus the atlas's own JSON and docs.
9. **Family assignment for any single repo is a claim to check, not a fact.** Re-check with `jq '.classification["<repo>"]' .scratch/atlas/atlas.json`, which returns the family, the stage (name/description/none), the matched keywords, and the language.
10. **`gh repo list` is capped and sorted; this document does not use it for totals.** `gh repo list SuperInstance --limit 400` returns at most 400 of 5,352 repos, sorted by the client's default (most-recently-pushed first for the default `--json` listing); `.scratch/gh-inventory.txt` shows the same shape, with 225 rows and 2026-12-21 pushes. For full-coverage counts this leg paginated `gh api --paginate 'users/SuperInstance/repos?per_page=100&type=owner'` (54 pages, 5,352 rows) instead, and every count above comes from that full set.

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 5,352 public repos | VERIFIED | atlas `total_repos`; API `public_repos` (2026-12-21 UTC) |
| Family counts and shares | VERIFIED | atlas `families`, `families_by_stage` (2026-12-21); shares computed |
| Family assignment rule and precedence | VERIFIED | atlas `notes[0]`, `notes[1]` |
| Family precision 83% / 87% | DOCUMENTED | atlas `notes[5]`; `docs_CTO-BRIEF.md` "Maturity assessment" |
| 5,168-repo earlier run | DOCUMENTED | `docs_ONBOARDING.md:6-7`; `docs_KNOWLEDGE-MAP.md:123` |
| 5,106-repo census 2026-09-30 | DOCUMENTED | `RELEASES-STATUS.md` "Scale" |
| Motion slice = 24 most-recently-pushed | DOCUMENTED | atlas `top_motion`; `docs_CTO-BRIEF.md` |
| 18/24 with CI, 46 workflows | VERIFIED | atlas `top_motion[].workflows` (arithmetic) |
| CI elsewhere UNMEASURED | DOCUMENTED | atlas `notes[2]` |
| 43 repos pushed in 30 days | VERIFIED | API `pushed_at` (2026-12-21 UTC) |
| API top-30 listing | VERIFIED | API `users/SuperInstance/repos` paginated, 5,352 rows (2026-12-21 UTC) |
| 24/24 atlas repos in API top-30; 6 API-only | VERIFIED | set comparison of the two lists |
| Language distribution | VERIFIED | API `language` over 5,352; cross-checked against atlas `classification[].language` |
| Licence distribution, 686 unlicensed, 342 NOASSERTION | VERIFIED | API `license.spdx_id` (2026-12-21 UTC) |
| 829 forks, 0 private, 17 archived | VERIFIED | API flags over 5,352 (2026-12-21 UTC) |
| 1,166 repos dormant since 2026-06-01 | VERIFIED | API `pushed_at` (2026-12-21 UTC) |
| Dormancy by family | VERIFIED | API × atlas `classification` cross-tab (2026-12-21 UTC) |
| Dormant-by-year histogram | VERIFIED | API `pushed_at` year prefix (2026-12-21 UTC) |
| One-repo reconciliation gap | VERIFIED | atlas `classification` key `multi-model-adversarial-testing` absent from API listing |
| 6 orgs and their contents | VERIFIED | API `user/orgs`, `orgs/<login>/repos` (2026-12-21 UTC) |
| "other is honest residue, not failure" | DOCUMENTED | `docs_ONBOARDING.md:87` |
| Wave-67 shipped releases + zero-Actions note | DOCUMENTED | `NIGHT-SHIFT-REPORT.md` (2026-09-30) |
| Flagstones left unreleased on purpose | DOCUMENTED | `RELEASES-STATUS.md` "Where-ready queue" |
| Account growth ≈ 2.4 repos/day | INFERRED | arithmetic on 5,106 (2026-09-30) → 5,352 (2026-12-21) |
| Rust is the substrate | INFERRED | language distribution |
| Dormancy is a fleet/other phenomenon | INFERRED | dormancy-by-family table |
| Star counts are not a discovery signal | INFERRED | max 7 stars account-wide |

## Gaps / UNMEASURED

- **Whether any private repo exists** for this account: the owner listing returned 0 private entries for this token. Measuring the true private count would need an org-level listing that is not visible here.
- **Fork family placement** (829 repos): would need a cross-tab of `fork: true` against atlas `classification`, plus a decision on whether forks should count as a separate axis.
- **CI coverage account-wide**: the atlas probes only 24 repos per run for API economy; a full census would need a per-repo workflows read across 5,352 repos.
- **Whether the 686 unlicensed repos carry a licence file GitHub failed to parse**: would need a per-repo `LICENSE` read (or `licenseInfo` on the contents endpoint) for each of the 686.
- **Actual README accuracy** for the repos recommended in `7: descriptions are API one-liners; only `quilt` and `neon-brass` quotes are the repos' own description text.
- **Repo quality or completeness**: this leg measured shape and recency only. Whether a repo builds, has tests, or is coherent was not checked.
- **What `git.pp` / `stitch` are in full**: the patchwork-quilt org is listed from repo descriptions only; leg `quilt-component-catalog` or a dedicated substrate leg would be needed.
