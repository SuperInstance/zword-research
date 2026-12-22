# Reverse engineer anything: a method, with NoModem as the worked target

> Author: lead (Mavis) · Date: 2026-12-20 · Status: method + worked example, not a build plan
> Sources: `upstream/nomodem` @ `894ad5b`, `upstream/zword` @ `1d2f55f`, and this workspace's
> `docs/nomodem/30-nomodem-architecture.md`, `docs/nomodem/31-nomodem-efficiency.md`, `docs/zword/13-formats-and-isas.md`,
> `docs/strategy/20-zword-as-prize-quilt-as-substrate.md`. Nothing was built, flashed or run.
> Tags: **[VERIFIED]** read from the artifact this session · **[DOCUMENTED]** stated by a README/doc only ·
> **[INFERRED]** reasoned · **[UNVERIFIED]** not checked.

---

## 1. The method in four questions

"Reverse engineer anything" is not a tool. It is a loop — **observe → hypothesise → test → record** — and it
survives or dies on the last step. For any target, the same four questions decide whether the loop converges:

1. **What is the artifact?** A SHA, a format, a toolchain, a build. If you cannot name it exactly, you cannot
   say anything about it later.
2. **What is the ground truth?** Source? A reference implementation? A specification? Your own measurements?
   Everything else is inference.
3. **What is the cheapest observation that could falsify the current hypothesis?** Prefer one that can fail.
4. **What did I not look at?** The blind-spot list is an output, not an omission. `UNMEASURED` is an answer.

The failure mode is not being wrong; it is being wrong **without a record** — a claim with no artifact, no
method, and no way to re-run the check.

---

## 2. The three pieces, and what each is for

| Piece | What it is | What it is good at | What it cannot do |
|---|---|---|---|
| **zword** | Static binary reverse engineering: ELF/PE/Mach-O, 11 hand-written ISA decoders plus `iced-x86` and `yaxpeax`, one shared analysis path behind a 157-command CLI and 171 MCP tools | Turning a binary into typed pseudocode, cross-references and whole-binary sweeps an agent can page through | Runtime behaviour; raw firmware without an ELF; RV32 and R5900 beyond decode; Rust v0 symbols |
| **NoModem** | Not a tool — a **target**: a complete LTE UE in C for an ESP32-S3, ~25k LOC across 8 components | Being a worked example: a real system with a real budget, real deadlines and real trade-offs | Nothing by itself; it is the thing being read |
| **Quilt** | A reactive, typed, cellular runtime with a hash-chained `CellLedger` in its Rust port | Making the record durable, addressable and checkable by someone else | Any heavy computation — no component in the family does binary analysis |

The synergy is that the method's output **is** a chain of observations, and a chain is exactly what a ledger
stores. See `docs/strategy/20-zword-as-prize-quilt-as-substrate.md` §5.

---

## 3. The worked target: what reading NoModem actually produced

**The artifact.** `upstream/nomodem` @ `894ad5b`, 22 commits, AGPL-3.0, no releases, no prebuilt firmware.

**The shape** [VERIFIED by leg, `docs/nomodem/30-nomodem-architecture.md`]: `esp_sdr` 1,559 LOC (the S3's Wi-Fi
radio driven at register level), `lte_phy` 9,107, `phy10` 1,139, `lte20` 2,469, `lte_ue` 9,195, `lte_netif` 790,
`sdr_os` 702, `board_xtal` 54. `third_party/` holds 5,430 lines copied byte-identical from pinned upstream
commits; several srsRAN-derived `.c` files live *inside* `components/lte_phy` and `components/lte20`.

**The mechanism** [VERIFIED this session unless noted]:

- Three hand-written Xtensa PIE kernels carry the uplink render: `pie_pack.S` does **17 instructions per 4 DAC
  words**, `pie_rotate.S` **8 per 4 samples**, `rotate_iq_words.S` **19 per group** — recounted by hand from
  `components/lte_phy/pie_pack.S:47-63`, `pie_rotate.S:31-38`, `rotate_iq_words.S:19-37`.
- The pack is 4.56× the C path: 59 µs vs 269 µs per symbol (`msg3_real_encode.c:534`) [DOCUMENTED].
- Everything is timed in cycles, not milliseconds: 240 cycles/µs (`sdr_os.h:40`), 240,000 cycles per 1 ms
  subframe (`lte_ue_priv.h:148`).
- 192 KiB of internal DRAM is reserved for the radio banks before any LTE code runs (`esp_sdr.c:23`); the turbo
  decoder's bump arena is 27 KiB (`vecstub.c:18`); PSRAM is never used.

**"A backend idea with frontend results."** The backend is the PHY, the PIE kernels and the cycle-exact deadlines.
The frontend is an ordinary socket: sign-in 6,117 ms, DNS lookup 766 ms, UDP round trip 1,538 ms, TCP 2,337 ms,
lowest free internal heap 59,920 bytes (`README.md:238-244`) [VERIFIED]. The same shape holds for zword: the
backend is the IR, the decoders and the sweep; the frontend is one JSON document on stdout, 171 MCP tools and a
preview GUI.

**What the method found that the project's own docs do not say** — the residue is the point:

1. A **7.4× pessimistic budget constant**: the code budgets 625 µs per symbol (`lte_ue_priv.h:214`) against
   ~85 µs observed (`:210`), so it abandons rows it could have completed.
2. **The two hottest PIE kernels are in flash, not IRAM** (`pie_pack.S:11`, `pie_rotate.S:11`), while
   `docs/how-it-works.md:19` says the hot code is "placed in fast internal RAM" — true for the C transform, the
   render loop and the precoder, not for pack and rotate.
3. **The uplink only fits its 4 ms window on two cores and only behind a 4,900 µs grant-lead gate**
   (`lte_ue_priv.h:202`, used at `lte_ue_setup.c:552`).
4. **Status reporting disagrees with itself**: the README marks 20 MHz as "connects on most tries"
   (`README.md:162`) while the roadmap lists "20 MHz: DNS answered every time" as in progress
   (`docs/roadmap.md:24`) [VERIFIED by leg].

None of these is an accusation; all four are observations with a citation and a stated limit.

---

## 4. What it would take to do the same *with zword* — and why it stops here

The honest answer is that on this machine the zword route is blocked at the artifact, not at the analysis.

| Requirement | State | Evidence |
|---|---|---|
| An ELF to analyse | **Absent.** NoModem has no GitHub releases and no prebuilt firmware; `docs/flash/manifest.json` names `bootloader.bin`, `partition-table.bin`, `cell_scan.bin`, none of which are in the tree | [VERIFIED] repo inspection |
| A toolchain to build one | **Absent.** ESP-IDF 6.1.1 is not installed; building the receive-only scanner is a heavy, separate step | [VERIFIED] this machine |
| Permission to build/flash | **Withheld by policy.** Transmit is off by default; connecting needs a shielded lab and an authorised test cell; the project asks AI agents to confirm a controlled lab first (`README.md:169-175`); the scanner firmware is checked after linking to contain no transmit symbol (`apps/cell_scan/no_tx.cmake:9`) | [DOCUMENTED] + [VERIFIED by leg] |
| zword support for the target ISA | **Partial.** zword's Xtensa path is ELF-only: decoder `src/xtensa/decode.rs` (1,228 lines) and lifter `src/xtensa_ir.rs` (613 lines); FP, MAC16, special/user registers and zero-overhead loops are opaque or force `partial`; there is no raw-firmware Xtensa view in `firmware select` | `docs/zword/13-formats-and-isas.md` + first-hand reading |

**So the worked example stays a source reading.** What *would* become possible with a built scanner ELF:
decompiling the receive path and comparing it against the source; checking the linker asserts in
`components/esp_sdr/radio_guard.ld:8-10` against a real map file; measuring the in-link downlink decode cost,
which no document in the repo states [UNMEASURED].

---

## 5. The checklist, generalised

1. **Fix the artifact** — SHA, format, toolchain, build flags. Everything downstream cites it.
2. **Fix the ground truth** — say what you already have (source, spec, reference implementation) and what you do
   not.
3. **Choose a falsifiable observation** — one that can come out the other way.
4. **Measure before you claim** — and when you cannot, write `UNMEASURED` instead of an estimate dressed as a
   fact.
5. **Record the blind spots** — what this run could not see is a result.
6. **Keep the residue** — contradictions you found and did not resolve, listed with citations.
7. **Prefer the smallest experiment that could change your mind.**

---

## 6. Why the substrate matters to the method

The method's product is a chain: artifact → observation → hypothesis → test → conclusion. Today that chain lives
in prose and JSON documents. A ledger entry per observation would make the chain **checkable by someone who was
not there** — which is the difference between "we read the code" and "here is the evidence, re-verify it".

That is the join called **J1/J2** in `docs/strategy/20-...`. It is also the reason the substrate question is not
cosmetic: a reversing method without a durable record does not compound across agents.

---

## 7. Experiments that would move the method forward

Target-independent, cheap, and each one can fail:

1. **Ledger cost.** Hash one real sweep slice's JSON payload into a `CellLedger` entry and measure it against
   the 2.36 s / 116.5 MiB sweep of `/bin/bash`. If the entry costs more than a few percent, the substrate story
   changes shape.
2. **Payload fidelity.** Round-trip one `decompile` reply and one `read_sweep_page` reply through the ledger's
   canonical JSON form; check for loss.
3. **Blind-spot receipt.** Write a "what this run could not see" record for one sweep (Xtensa-without-ELF, RV32,
   R5900, Rust v0 symbols) and see whether it changes what a reader concludes.
4. **Two-installation check.** Produce a capsule receipt on one store, verify it from a second installation, and
   record what fails.
5. **Budget honesty.** Run the same sweep with the per-call budget at 2,000 ms and at 600,000 ms and record what
   changes in the answer — the difference is what "preparing" hides.

---

## 8. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 17 / 8 / 19 instructions per group in the PIE kernels | [VERIFIED] | `pie_pack.S:47-63`, `pie_rotate.S:31-38`, `rotate_iq_words.S:19-37` (recounted) |
| PIE pack 59 µs vs 269 µs per symbol | [DOCUMENTED] | `msg3_real_encode.c:534` |
| 192 KiB radio-bank reservation; 27 KiB arena | [VERIFIED] | `esp_sdr.c:23`, `vecstub.c:18` |
| 240 cycles/µs; 240,000 cycles per subframe | [VERIFIED by leg] | `sdr_os.h:40`, `lte_ue_priv.h:148` |
| 625 µs budget vs ~85 µs observed; 4,900 µs grant lead | [VERIFIED] | `lte_ue_priv.h:214`, `:210`, `:202`; `lte_ue_setup.c:552` |
| Sign-in 6,117 ms; lookup 766 ms; UDP 1,538 ms; TCP 2,337 ms; heap 59,920 B | [VERIFIED] | `README.md:238-244` |
| Scanner: search 41 ms, identify 534 ms; 3,005 points in 455 s | [VERIFIED] | `README.md:72`, `README.md:111` |
| Two PIE kernels in flash, contradicting `how-it-works.md:19` | [VERIFIED] | `pie_pack.S:11`, `pie_rotate.S:11`, `docs/how-it-works.md:19` |
| Component LOC and third-party inventory | [VERIFIED by leg] | `docs/nomodem/30-nomodem-architecture.md` |
| No releases, no prebuilt firmware, no ESP-IDF | [VERIFIED] | repo + machine inspection |
| zword Xtensa is ELF-only; RV32/R5900 decode-not-lift; no Rust v0 demangling | [VERIFIED by leg] | `docs/zword/13-formats-and-isas.md` |
| Transmit off; lab required; scanner has no transmit symbol | [DOCUMENTED] + [VERIFIED by leg] | `README.md:169-175`, `apps/cell_scan/no_tx.cmake:9` |

## 9. UNMEASURED

- The in-link downlink decode cost — stated nowhere in NoModem (`docs/nomodem/31-nomodem-efficiency.md` §10).
- Flash/RAM occupancy of a built NoModem image; no build was run, no map file exists.
- Any zword analysis of NoModem code — blocked at the artifact (§4).
- Whether a ledger entry per observation is affordable at sweep scale (§7.1).
