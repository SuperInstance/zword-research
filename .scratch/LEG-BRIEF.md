# Research leg brief — zword workspace

You are ONE research leg of a multi-agent effort led by MiniMax-M4, working for
Casey Digennaro (github.com/SuperInstance). The effort has three goals:
1. Learn Casey's software, especially the **Quilt ecosystem**.
2. Research the new open-source Rust tool **zword** (github.com/sai2fast/zword).
3. Leave evidence-backed documentation that future agents can work from.

## Ground truth you can rely on

- **zword clone (READ-ONLY — never edit, never commit, never `git checkout`)**
  `/home/proart/projects/zword/upstream/zword` at commit
  `1d2f55fbc66bf86f6896452122d0f94e26955190` (v0.2.3; 15 commits; 672 `.rs` files;
  ~781k LOC in `src/`; sole commit author "Patrick Saif" / github `sai2fast`).
  Big files: `src/decompile/protos/win32.rs` (3.3 MB), `src/bin/zword-mcp.rs` (1.17 MB),
  `src/sweep.rs` (0.9 MB), `src/analysis.rs` (0.44 MB), `src/main.rs` (0.21 MB).
  Use targeted search (rg / grep / sed -n) on these; do not read them whole.
- **NoModem clone (READ-ONLY — never edit, never commit)**: `/home/proart/projects/zword/upstream/nomodem`
  at commit `894ad5ba5fbcc533729b2a003d1a88e1adf56fc5` (github.com/jonathanmuller/NoModem;
  first public commit 2026-12-17; 22 commits; AGPL-3.0; ~25k LOC C, ~10k LOC headers, ~760 LOC
  assembly; ESP-IDF 6.1.1 project for ESP32-S3). Layout: `apps/` (cell_scan, lte_sockets, mhz20),
  `components/` (esp_sdr 1.6k, lte_phy 10.6k, phy10 1.1k, lte20 3.1k, lte_ue 9.2k, lte_netif 0.8k,
  sdr_os 0.7k, board_xtal), `third_party/` (srsran headers 2.4k, onomondo-uicc 2.4k, esp-dsp 0.5k,
  esp-sdr 0.2k), `docs/` (how-it-works.md, getting-started.md, sockets.md, roadmap.md), `private/`
  (example lab cell + SIM placeholders), `scripts/`. Hand-written Xtensa assembly: `components/lte_phy/pie_pack.S`,
  `pie_rotate.S`, `rotate_iq_words.S`, `components/lte20/lte20_pie.S`, plus esp-dsp FFT asm.
  README states: transmit is OFF by default in every build; connecting needs a shielded lab and a
  test cell the user is authorised to use; licensed frequencies; the project asks AI agents to
  confirm a controlled lab before building/flashing anything that transmits.
- **SuperInstance account map**: `/home/proart/projects/zword/.scratch/atlas/atlas.json`
  (has `generated_at_utc`, `families`, `family_members`, `classification`, `top_motion`),
  plus `docs_ONBOARDING.md`, `docs_KNOWLEDGE-MAP.md`, `docs_CTO-BRIEF.md`,
  `docs_ENGINEERING-NOTES.md`, `docs_DEVELOPER-GUIDE.md`, `docs_USER-GUIDE.md` in the same dir.
- **GitHub CLI** `gh` is authenticated as `SuperInstance` (scopes: repo, read:org, gist, workflow).
  READ-ONLY use only: `gh api`, `gh repo view`, `gh repo list`, `gh release list`.
  NEVER run a gh command that writes (create/edit/delete/merge/comment/secret/workflow).
- **Machine**: Ubuntu 26.04 on WSL2, 24 cores, 15 GB RAM, ~800 GB free; Rust 1.99.1 + rustup;
  node 24; python3; binutils (objdump/readelf/nm/strings). No ghidra, radare2, gdb, lldb.
- Web tools `web_search` / `web_fetch` are available for external facts.

## House rules (Casey's documentation culture: receipts, not vibes)

1. **Evidence for every factual claim.**
   - code claims -> `upstream/zword/<path>:<line>` (line numbers from the clone at the SHA above)
   - account claims -> `atlas.json` field + its `generated_at_utc`, or repo URL + commit SHA
   - external claims -> exact URL + publication date
2. **Tag every finding** with one of:
   `[VERIFIED]` read directly from the artifact · `[DOCUMENTED]` stated by README/docs only ·
   `[INFERRED]` reasoned from evidence · `[UNVERIFIED]` could not check.
   Never upgrade a tag. A README claim is [DOCUMENTED] until you read the code that does it.
3. **"UNMEASURED" is a valid answer.** Absence of evidence is reported as absence, never as zero.
4. **Say how to re-check** each important claim: the exact command or file to open.
5. **No speculation about motives or people. No accusations.** Report facts and measurements.
6. **Own only your assigned file(s).** Do not edit anything else. Do not touch
   `upstream/zword`. No git commits anywhere. No writes outside your assigned path.
7. Never paste more than ~30 lines from any source file into a doc; cite instead.
8. Keep docs tight: tables for enumerable facts, <= ~500 lines per file, no filler prose.
9. Do not run long builds or installs unless your assignment says so.

## Output format for your assigned doc

```markdown
# <Title>

> Leg: <leg id> · Model: <model> · Date: 2026-12-20 · zword SHA: 1d2f55f · Sources: <...>
> Scope: <what this covers, and what it deliberately does not>

## TL;DR
- <= 10 bullets, each tagged

## <sections>

## Evidence ledger
| Claim | Tag | Source |
|---|---|---|

## Gaps / UNMEASURED
- what was not checked, and what it would take to check it
```

## What to return to the lead (your final message)

<= 200 words: file(s) written, the 3 most important findings, anything that contradicts
the README or looks risky, and any blocker. Do not paste the doc back.
