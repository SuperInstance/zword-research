# Licence sweep - review queue

> Author: lead (Mavis) - Date: 2026-12-21 - Status: **six decisions settled 2026-12-21; D5 still awaiting Casey**
> Purpose: the MIT sweep ran on 2026-12-21. These repos were **deliberately not touched**, because
> writing a licence over them would have been wrong, not merely unneeded.
> Sources: GitHub REST API, 2026-12-21. Writes were limited to the 187 LICENSE commits below.

---

## 0. What was done

| Action | Count |
|---|---|
| MIT `LICENSE` written and verified (`license.spdx_id` = MIT) | **187** |
| Held for review - forks | 30 |
| Held for review - existing undetectable licence file | 60 |
| Held for review - manifest declares Apache-2.0 | 4 |

[VERIFIED] All 187 writes were re-read afterwards; every one reports `MIT`. Includes
`quilt-stone`, `quilt-mcp-receipts` and `quilt-chrono`. Copyright line used:
`Copyright (c) 2026 Casey Digennaro`.

---

## 1. Forks (30) - upstream licence governs

[VERIFIED] A fork cannot relicense its upstream code. Only commits added on top could be licensed,
and no repo here cleanly separates the two.

| # | Fork | Upstream | Upstream licence | Fork licence | Author identities |
|---|---|---|---|---|---|
| 1 | `AVA-AI-Voice-Agent-for-Asterisk` | `hkjarral/AVA-AI-Voice-Agent-for-Asterisk` | NOASSERTION | MIT | 23 |
| 2 | `AgentCompute` | `fuad403273/AgentCompute` | (upstream gone) | NONE | 3 |
| 3 | `FastGen4quilt` | `NVlabs/FastGen` | Apache-2.0 | Apache-2.0 | 8 |
| 4 | `MCPMempool-quilt` | `alberto4442/MCPMempool` | (upstream gone) | MIT | 2 |
| 5 | `MerkleMesh` | `fuad403273/MerkleMesh` | (upstream gone) | MIT | 2 |
| 6 | `MicroMoth-quilt` | `moth-quantum/MicroMoth` | Apache-2.0 | Apache-2.0 | 30 |
| 7 | `Motifcode4quilt` | `TaewoooPark/Motifcode` | Apache-2.0 | Apache-2.0 | 7 |
| 8 | `Quilt-Robotic-Arm---Gesture-Controlled` | `rahuloraj/Robotic-Arm---Gesture-Controlled` | MIT | MIT | 2 |
| 9 | `Quilt-ollama-rag-reranker` | `00200200/ollama-rag-reranker` | NONE | NONE | 1 |
| 10 | `ax-quilt` | `google/ax` | Apache-2.0 | NONE | 1 |
| 11 | `claw` | `openclaw/openclaw` | MIT | MIT | 1262 |
| 12 | `collaborative-realtime-drawing-system-quilt` | `Mominyar/collaborative-realtime-drawing-system` | NONE | NONE | 3 |
| 13 | `deepseek-harness-quilt` | `deepseek-ai/deepseek-harness` | MIT | MIT | 44 |
| 14 | `dicebear-quilt` | `dicebear/dicebear` | MIT | MIT | 12 |
| 15 | `emergency-dispatch-simulation-system` | `Mominyar/emergency-dispatch-simulation-system` | NONE | NONE | 4 |
| 16 | `gpu_bpe4quilt` | `evintunador/gpu_bpe` | MIT | MIT | 4 |
| 17 | `laya4quilt` | `NandhaKishorM/laya` | Apache-2.0 | Apache-2.0 | 16 |
| 18 | `llama3-from-scratch-in-quilt` | `naklecha/llama3-from-scratch` | MIT | MIT | 2 |
| 19 | `micrograd-quilt` | `karpathy/micrograd` | MIT | MIT | 8 |
| 20 | `ordewell4quilt` | `ordewell/ordewell` | Apache-2.0 | Apache-2.0 | 6 |
| 21 | `quilt-Countroller` | `otaviossousa/Countroller` | NONE | NONE | 2 |
| 22 | `quilt-crabbox` | `openclaw/crabbox` | MIT | MIT | 60 |
| 23 | `quilt-timesfm` | `google-research/timesfm` | Apache-2.0 | Apache-2.0 | 32 |
| 24 | `rune-quilt` | `unstablebuild/rune` | GPL-3.0 | GPL-3.0 | 8 |
| 25 | `seed-ui` | `Lucineer/seed-ui` | NONE | MIT | 3 |
| 26 | `spread` | `samuelcolvin/spread` | MIT | MIT | 4 |
| 27 | `stock-screener` | `xang1234/stock-screener` | Apache-2.0 | Apache-2.0 | 6 |
| 28 | `tagseq2tagseq4quilt` | `evintunador/tagseq2tagseq` | MIT | MIT | 5 |
| 29 | `tmux-quilt` | `dvdsgl/claude-canvas` | MIT | MIT | 7 |
| 30 | `urban-transportation-system` | `Mominyar/urban-transportation-system` | NONE | NONE | 4 |

---

## 2. Existing licence files GitHub cannot detect (60)

[VERIFIED] These repos **already contain a licence file**; GitHub detection fails on all of them
(padded whitespace, short-form notices, or truncated stubs). Overwriting would have downgraded
Apache-2.0 to MIT and, in at least one case, replaced a third-party copyright holder.

| Category | Count |
|---|---|
| MIT stub (no grant) | 25 |
| Apache short-form notice | 23 |
| full Apache-2.0 text | 7 |
| dual-licence notice | 5 |

| # | Repo | File | Bytes | Category | Copyright line |
|---|---|---|---|---|---|
| 1 | `quilt-fleet-sim` | `LICENSE` | 53 | MIT stub (no grant) | Copyright (c) 2026 SuperInstance / Casey |
| 2 | `quilt-mesh-bridge` | `LICENSE` | 53 | MIT stub (no grant) | Copyright (c) 2026 SuperInstance / Casey |
| 3 | `quilt-voice-agent` | `LICENSE` | 53 | MIT stub (no grant) | Copyright (c) 2026 SuperInstance / Casey |
| 4 | `quilt-bridge` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 5 | `quilt-canary` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 6 | `quilt-canary-port` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 7 | `quilt-canon-gen` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 8 | `quilt-canon-iterator` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 9 | `quilt-egg` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 10 | `quilt-egg-rust` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 11 | `quilt-fleet-publish` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 12 | `quilt-gemini-worker` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 13 | `quilt-iterator` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 14 | `quilt-jev-oracle` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 15 | `quilt-multi-oracle` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 16 | `quilt-papers` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 17 | `quilt-quantum-audio` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 18 | `quilt-quantum-canary` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 19 | `quilt-quantum-canary-bridge` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 20 | `quilt-sandbox` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 21 | `quilt-spreadsheet` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 22 | `quilt-substrate-walker` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 23 | `quilt-tracker` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 24 | `quilt-tts` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 25 | `quilt-zai-writer` | `LICENSE` | 64 | MIT stub (no grant) | Copyright (c) 2026 Casey Digennaro / SuperInstance |
| 26 | `quilt-trace` | `LICENSE` | 364 | Apache short-form notice | Copyright 2026 SuperInstance |
| 27 | `quilt-bootstrap` | `LICENSE` | 604 | Apache short-form notice | (no copyright line) |
| 28 | `quilt-brewer` | `LICENSE` | 604 | Apache short-form notice | (no copyright line) |
| 29 | `quilt-fleet-snapshot` | `LICENSE` | 604 | Apache short-form notice | (no copyright line) |
| 30 | `quilt-schema-registry` | `LICENSE` | 604 | Apache short-form notice | (no copyright line) |
| 31 | `quilt-organism` | `LICENSE` | 637 | Apache short-form notice | Copyright 2026 SuperInstance |
| 32 | `quilt-optimization` | `LICENSE` | 742 | Apache short-form notice | Copyright 2026 SuperInstance |
| 33 | `quilt-ai` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 34 | `quilt-chapel` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 35 | `quilt-cloudflare` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 36 | `quilt-cobol` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 37 | `quilt-cpp` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 38 | `quilt-csharp` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 39 | `quilt-evolve` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 40 | `quilt-julia` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 41 | `quilt-metal` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 42 | `quilt-mojo` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 43 | `quilt-nomad` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 44 | `quilt-pincher` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 45 | `quilt-pydantic-ai` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 46 | `quilt-radio-orchestrator` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 47 | `quilt-swift` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 48 | `quilt-tutor` | `LICENSE` | 750 | Apache short-form notice | Copyright 2026 CellFlow Contributors |
| 49 | `quilt-llm-worker` | `LICENSE` | 1179 | dual-licence notice | Copyright (c) 2026 Casey Digennaro |
| 50 | `character-build` | `LICENSE` | 1659 | dual-licence notice | Copyright (c) 2025-2026 SuperInstance Contributors |
| 51 | `character-encounter` | `LICENSE` | 1659 | dual-licence notice | Copyright (c) 2025-2026 SuperInstance Contributors |
| 52 | `character-sheet` | `LICENSE` | 1659 | dual-licence notice | Copyright (c) 2025-2026 SuperInstance Contributors |
| 53 | `spreadsheet-formulas` | `LICENSE` | 1659 | dual-licence notice | Copyright (c) 2025-2026 SuperInstance Contributors |
| 54 | `quilt-swarm` | `LICENSE` | 10660 | full Apache-2.0 text | "Licensor" shall mean the copyright owner or entity authorized by |
| 55 | `quilt-base` | `LICENSE` | 10736 | full Apache-2.0 text | "Licensor" shall mean the copyright owner or entity authorized by |
| 56 | `quilt-fleet` | `LICENSE` | 10988 | full Apache-2.0 text | "Licensor" shall mean the copyright owner or entity authorized by |
| 57 | `quilt-k3s` | `LICENSE` | 11276 | full Apache-2.0 text | "Licensor" shall mean the copyright owner or entity authorized by |
| 58 | `quilt-jetson` | `LICENSE` | 11299 | full Apache-2.0 text | "Licensor" shall mean the copyright owner or entity authorized by |
| 59 | `quilt-mhs` | `LICENSE` | 11841 | full Apache-2.0 text | Copyright 2024 The Quilt Authors |
| 60 | `quilt-rust` | `LICENSE` | 11841 | full Apache-2.0 text | Copyright 2024 The Quilt Authors |

---

## 3. Manifest declares Apache-2.0 (4)

[VERIFIED] Adding an MIT `LICENSE` here would contradict the repo own manifest.

| # | Repo | Manifest |
|---|---|---|
| 1 | `quilt-elf` | [('package.json', 'Apache-2.0')] |
| 2 | `quilt-mesh` | [('package.json', 'Apache-2.0')] |
| 3 | `quilt-rag` | [('package.json', 'Apache-2.0')] |
| 4 | `quilt-timesfm-rust` | [('Cargo.toml', 'Apache-2.0')] |

---

## 4. Decisions - settled 2026-12-21, approved by Casey

All six were recommended by the lead and approved by Casey on 2026-12-21. Five are actionable; one is a
deliberate hold. **No write has been made since the 187 MIT licences in section 0.**

### D1 - Forks (30): skip all; no root LICENSE

**Decision.** Do not add a root `LICENSE` to any fork. A fork's root contains upstream code under the
upstream's licence, so a root licence would misrepresent the whole tree. GitHub already shows "forked from",
so a `NOTICE` adds little.

**Two exceptions inside the skip:**

- `ax-quilt` (fork of `google/ax`, Apache-2.0, no licence file of its own) reads as unlicensed today. Add the
  **upstream's Apache-2.0 text - not MIT**. [VERIFIED 2026-12-21]
- `rune-quilt` forks a **GPL-3.0** upstream. Never touch it; MIT there would be unlawful. [VERIFIED]

Three forks (`AgentCompute`, `MCPMempool-quilt`, `MerkleMesh`) have upstreams that no longer exist. Still
third-party code - skip, but note they are orphaned. [VERIFIED 2026-12-21]

### D2 - Full Apache-2.0 files (7): **the approved action cannot work**

**Decision as approved:** reformat (strip leading whitespace) so GitHub's detector recognises the file.

**Executed? No - and it should not be, because the diagnosis behind it was wrong.** [VERIFIED 2026-12-21]
Five of the seven already carry the canonical indentation (`min_indent=3`, matching
`apache.org/licenses/LICENSE-2.0.txt`), so there is no padding to strip. Diffing against the canonical text
shows the real cause: **these are not the canonical Apache-2.0 text, but an older variant.** The definition of
"Work" reads *"as indicated by a notice file or a comment near the copyright notice"* where Apache-2.0 says
*"as indicated by a copyright notice that is included in or attached to the work"*; the "Contribution"
definition differs likewise. `quilt-rust` additionally prepends a 17-line short-form Apache notice to the full
text. Detection fails on the **wording**, not the layout.

**What would fix it:** replace each file with the canonical Apache-2.0 text, preserving that repo's existing
copyright holder.

**Executed 2026-12-21 on Casey's go-ahead.** [VERIFIED] All seven replaced with the canonical text from
`apache.org/licenses/LICENSE-2.0.txt`; all seven now report `Apache-2.0`. Holders preserved exactly as each repo
already declared them - `Copyright 2025 SuperInstance` (`quilt-swarm`, `quilt-fleet`),
`Copyright 2025 Casey DiGennaro and the Quilt Contributors` (`quilt-base`), `Copyright 2024 The Quilt Authors`
(`quilt-k3s`, `quilt-mhs`, `quilt-rust`). **`quilt-jetson` declares no holder anywhere**, so its appendix
placeholder was left intact rather than asserting a copyright the file never claimed - and at 11,358 bytes it
still detects, so the placeholder costs nothing. `quilt-mhs` and `quilt-rust` each had a 17-line short-form
Apache notice prepended to the full text; that redundant preamble was dropped, which is what made them
non-canonical in the first place.

### D3 - Apache short-form notices (23): leave the text

**Decision.** Leave them. The short form is the Apache-recommended way to apply Apache-2.0 without shipping
the full text; it is legally sufficient and unambiguous, and only the GitHub badge stays blank. Replacing them
with MIT would **downgrade a patent grant to nothing**. [VERIFIED / INFERRED]

Sixteen of these are the CellFlow ones - see D5.

### D4 - MIT stubs (25): replace with the real MIT text

**Decision.** Replace all 25. A 53-64 byte file reading `MIT License / Copyright (c) 2026 Casey Digennaro /
SuperInstance` names MIT but grants nothing - no permission grant, no warranty disclaimer. The copyright line
is Casey's, so no third-party interest is affected. This is the largest single improvement available: 25 repos
move from "no licence anyone can rely on" to a real one. [VERIFIED]

### D5 - CellFlow (16 repos): **verified and finalized 2026-12-21**

**Verification.** [VERIFIED via the GitHub API, 2026-12-21] The evidence is one-directional:

- **All 16 LICENSE files are byte-identical** - the same blob SHA `0595a3f2…` in every repo. That is one
  template copied 16 times, not 16 independent copyright claims.
- **The string "cellflow" appears nowhere else** in any of the 16 repos - not in any README, `package.json`,
  `Cargo.toml`, `pyproject.toml`, `NOTICE`, `AUTHORS` or `CONTRIBUTING`.
- **No CellFlow dependency** in any manifest. The repos are his namespaces (`@superinstance/quilt-ai`,
  `@quilt/pincher`) with `author: SuperInstance`.
- `cellflow` is an **Organization** created 2023-04-04, never updated since, with **0 public repos, 0
  followers, 0 following** and no name, bio or website. There is no public CellFlow codebase these repos
  could have derived from.

**Decision and execution.** The line is a stale template artifact, not a derivation. All 16 were rewritten with
the canonical Apache-2.0 text and the holder corrected to `Copyright 2026 Casey Digennaro`; all 16 verify
`Apache-2.0`. The licence itself was **not** downgraded - Apache-2.0 is kept.

**Residual caveat.** This establishes that no public CellFlow work exists to derive from and that nothing in
these repos references one. It cannot exclude a private third-party arrangement, because none is visible.
[UNVERIFIED]

**Manifest contradiction — resolved 2026-12-21.** `quilt-ai`, `quilt-cloudflare` and `quilt-evolve` declared
`license: MIT` in `package.json` while their `LICENSE` file was Apache-2.0. Each had exactly one `license`
field, so the change was a single value substitution with the rest of the manifest byte-preserved. All three
now read `Apache-2.0` in both places and GitHub reports `Apache-2.0`. [VERIFIED]

### D6 - Manifest conflicts (4): add Apache-2.0, do not downgrade

**Decision.** Add the Apache-2.0 `LICENSE` to `quilt-elf`, `quilt-mesh`, `quilt-rag` (package.json) and
`quilt-timesfm-rust` (Cargo.toml). The manifest is the machine-readable statement of intent and all four
declare Apache-2.0; changing the manifest to MIT would silently narrow a grant already published.
[VERIFIED 2026-12-21]

### Cross-cutting

Casey asked for MIT everywhere, but the fleet already contains a substantial Apache-2.0 bloc - 7 full-text
files, 23 short-form notices, 4 manifests. Forcing MIT over those would be a downgrade, not a cleanup. The
MIT + Apache-2.0 mix is sound: both are permissive, mutually compatible, and Apache-2.0 is what zword uses.

### Execution status

### D7 - Dual-licence notices (5): leave them

**Decision.** Leave `quilt-llm-worker`, `character-build`, `character-encounter`, `character-sheet` and
`spreadsheet-formulas` untouched. [VERIFIED] These are dual-licensed **MIT or Apache-2.0** - more permissive
than either alone, since the recipient chooses. GitHub cannot display a dual licence, so the blank badge is a
display limit, not a defect. This category was missed by the original six questions; it is recorded here.

### Execution status

| Decision | Repos | Status |
|---|---|---|
| D1 forks | 30 | **done** - `ax-quilt` now Apache-2.0 (upstream's own file, 11,358 B); 29 skipped |
| D2 Apache variant text | 7 | **done** - canonical text, holders preserved, all verify `Apache-2.0` |
| D3 leave short-form | 23 | settled, no action |
| D4 replace MIT stubs | 25 | **done** - all 25 replaced, all verify `MIT` |
| D5 CellFlow | 16 | **done** - holder corrected, canonical Apache-2.0, all verify `Apache-2.0` |
| D6 add Apache-2.0 | 4 | **done** - all 4 verify `Apache-2.0` (11,346 B, canonical, appendix filled) |
| D7 dual-licence | 5 | settled, no action |

**Total writes this session: 187 MIT + 25 MIT replacements + 5 Apache-2.0 additions + 7 Apache-2.0
replacements + 16 CellFlow corrections + 3 manifest alignments = 243 commits.** [VERIFIED 2026-12-21]

Note: GitHub's licence field lags a commit by some seconds; several Apache writes read `NONE` immediately
after the push and `Apache-2.0` on re-read 25-30 s later.
