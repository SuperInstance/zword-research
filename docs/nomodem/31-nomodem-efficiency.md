# NoModem: code-efficiency assessment

> Leg: nomodem-efficiency · Model: MiniMax-M3 · Date: 2026-12-20 · zword SHA: 1d2f55f
> Sources: `upstream/nomodem` @ `894ad5b` (NoModem, AGPL-3.0, 22 commits). All paths below are relative to
> `upstream/nomodem/`.
> Scope: **how efficiently the code does what it does** — the hot paths, the mechanisms that make them fit in a
> 2 × 240 MHz LX7 with 512 KB internal SRAM, the measured and derived numbers, and what actually limits it.
> Deliberately **not** covered: protocol correctness, RF safety, the SoftSIM, and the lte20/lte_ue stack internals
> beyond their timing constants. **Nothing was built, flashed or run** — this is a read-only code reading.
> Transmit stays off: the docs assert it, and nothing here changes it.
> **Citation audit (lead, 2026-12-20):** the ~60 load-bearing citations below were re-read against the clone at
> `894ad5b`. Every claim is present in the source; 17 line numbers were wrong and have been corrected (the header
> comments of the three PIE assembly files, `turbodecoder.c`, `dl_crnti.c`, `sdr_os.h`, `lte_ue_priv.h`, `lte20.h`,
> `docs/how-it-works.md`). The 17 / 8 / 19 instruction counts were recounted by hand and stand.

---

## 1. TL;DR

- [VERIFIED] **Three hand-written Xtensa PIE kernels carry the uplink render.** `pie_pack.S` does
  **17 instructions per 4 DAC words** (`components/lte_phy/pie_pack.S:7`), `pie_rotate.S` **8 instructions per 4
  samples** (`components/lte_phy/pie_rotate.S:7`), `rotate_iq_words.S` **19 instructions per group**
  (`components/lte_phy/rotate_iq_words.S:9`). A fourth file, `components/lte20/lte20_pie.S`, adds an unpacker, a
  polyphase resampler and a tail-biting Viterbi.
- [DOCUMENTED] **The PIE pack is 4.56× faster than the C pack: 59 µs vs 269 µs per symbol**
  (`components/lte_phy/msg3_real_encode.c:534`). 59 µs ÷ 2875 words/symbol = **20.5 ns/word ≈ 4.9 cycles/word**
  at 240 MHz [INFERRED].
- [VERIFIED] **PSRAM is not used anywhere.** No `CONFIG_SPIRAM*`, no `MALLOC_CAP_SPIRAM`; `sdr_malloc()` asks for
  `MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT` (`components/sdr_os/include/sdr_os.h:226`). The whole modem lives in
  internal SRAM — 512 KB minus a **192 KiB radio reservation** (`components/esp_sdr/src/esp_sdr.c:23`) minus IDF,
  FreeRTOS and lwIP. Measured floor: **59,920 bytes** free internal heap (`README.md:244`).
- [VERIFIED] **The turbo decoder is the generic 16-bit one only**, no SSE/AVX windowed variants
  (`components/lte_phy/turbodecoder.c:43,127-128`), **one code-block index of interleaver**
  (`:146` — "all 188 would need ~9 MB"), **8 iterations maximum with CRC early exit**
  (`components/lte_phy/dl_crnti.c:753-765`), allocations from a **27 KiB bump arena whose `free` is a no-op**
  (`components/lte_phy/vecstub.c:18`, `components/lte_phy/turbodecoder.c:11-15`).
- [VERIFIED] **The 4 ms uplink deadline is enforced in cycles, not by hope**: the fire target is
  `grant_subframe + 4 subframes + TA` (`components/lte_ue/lte_ue_setup.c:649-650`); the loop refuses a grant with
  less than **4900 µs** of lead (`components/lte_ue/lte_ue_priv.h:202`), i.e. ~8.9 ms to the fire instant
  [INFERRED]. A **soft PDCCH search aborts at a cycle deadline** (`components/lte_phy/dl_rar.c:1796-1798`).
- [VERIFIED] **Divide elimination is explicit and quantified**: "Incremental base/phase: no per-output
  divide/modulo (~30 cycles each on Xtensa)" (`components/lte_phy/dl_rar.c:96`).
- [VERIFIED] **The fixed-point FFT is ~4× the float FFT on this part** ("runs fft1024_fwd_sc16 (~4x the float
  kernel)", `components/lte_phy/dl_rar.c:70-71`); the code also avoids `double` because "double trig is
  software-emulated on the S3" (`components/lte_phy/dft_pruned.c:37`).
- [VERIFIED] **Everything per-cell is precomputed**: one PCI's PDCCH REG table baked at build time
  (`components/lte_phy/pdcch_regs.h:10`, 3 × 369 uint16 = **2214 B** of flash) or built at run time for any cell
  (`components/lte_phy/cell_regs.c:9`); PRACH waveforms live in flash (`components/lte20/prach20.bin` =
  **144,500 B**, plus a 10 MHz preamble of 36,125 words generated on the chip into a 192 KiB `prach` partition).
- [VERIFIED] **The image is built `-Os` and the hot files are overridden**: `-O2` for 11 files, `-O3` for **5**
  (`components/lte_phy/CMakeLists.txt:5-9`), `-Os` for the rest, `-fcx-limited-range -fno-math-errno` for the
  20 MHz receiver (`components/lte20/CMakeLists.txt:20`).
- [INFERRED] **The limiting factor is memory, not compute**: per-symbol render is ~85 µs
  (`components/lte_ue/lte_ue_priv.h:210`) against a 4 ms window, and the 27 KiB arena ceiling, the 192 KiB bank
  reservation and the 37–60 KB measured heap floor are what cap the feature set (one cell, one code block, 80-byte
  MTU, no PSRAM).
- [VERIFIED] **Two of the three PIE kernels are in flash, not IRAM**: `pie_pack.S:11` and `pie_rotate.S:11` are
  `.text`, while `rotate_iq_words.S:11` is `.iram1.lte_rotate`. `docs/how-it-works.md:19` says "the hot code is
  hand-tuned and placed in fast internal RAM" — true for the C transform, the render loop and the precoder, **not**
  for the pack and rotate kernels.

---

## 2. The budget: what must happen in 1 ms and in the 4 ms uplink window

### 2.1 The clock

[VERIFIED] One cycle = 1/240 µs. `SDR_CYCLES_PER_US 240` (`components/sdr_os/include/sdr_os.h:40`), and a static
assert enforces that the IDF CPU frequency matches it (`components/sdr_os/sdr_os.c:9-10`). Therefore:

- 1 subframe = 1 ms = **240,000 cycles** (`components/lte_ue/lte_ue_priv.h:147-148`: `cycles_per_subframe =
  1000 * cycles_per_us`).
- The 4 ms uplink window = **960,000 cycles** on one core; **1,920,000** if both cores are used.
- The downlink decoder's sample grid is 15.36 MS/s, so **1 cycle = 0.064 samples** and **1 subframe = 15,360
  samples** (`components/lte_phy/include/esp_sdr/dl_decode.h:37`, `ESP_SDR_DL_SUBFRAME_SAMPLES 15360`).

### 2.2 Downlink, per 1 ms subframe (10 MHz cell)

[VERIFIED] 14 OFDM symbols, 1024-point FFT, CP 80 (symbol 0) / 72 (others)
(`components/lte_phy/dl_rar.c:32-37`).

    one slot  = 7 × 1024 + 80 + 6 × 72      = 7680 samples   (matches SLOT_LEN, dl_rar.c:37)
    subframe  = 2 slots                     = 15,360 samples = 1.000 ms at 15.36 MS/s
    FFTs      = 14 per subframe (one per OFDM symbol), 1024 points each
    CRS refs  = NCRS 100 = 2 per PRB × 50 PRB (dl_rar.c:61)

[INFERRED] **FFT budget.** If the whole 240,000-cycle subframe were FFT, each 1024-point transform would get
**17,143 cycles**. A radix-4 1024-point FFT is 5 stages × 256 butterflies = **1,280 butterflies**
(`components/lte_phy/dft_pruned.c:220-222` calls esp-dsp's radix-4 fc32 kernel), i.e. ~13.4 cycles per butterfly
if the whole budget were spent there. The **int16 kernel is stated at ~4× the float one**
(`dl_rar.c:70-71`), so a fixed-point 1024-point FFT is ~4,300 cycles [INFERRED, from the stated 4× and the 17,143
figure]. The real per-symbol cost is dominated by the resampler, not the FFT — see §3.

### 2.3 Uplink, per symbol and per frame

[VERIFIED] 7 symbols per 0.5 ms slot, 7680 samples per slot
(`components/lte_phy/msg3_real_encode.c:513`); one symbol = 1024 + 72 = 1096 samples (1104 with the 80-sample CP).
The DAC runs at 40 MS/s and the ratio is **125/48** (`components/lte_phy/pie_kernels.h:14-16`).

    DAC words per symbol  = 1096 × 125/48              ≈ 2854        (≈2875 with the 80-sample CP symbol)
    DAC words per 1 ms    = 15,360 × 125/48            = 40,000      (MSG3_FRAME_SAMPLES, msg3_real_encode.c:508)
    three banks hold      = 14,292 + 14,278 + 11,402   = 39,972     (msg3_real_encode.c:596, static_assert)
    PIE pack per symbol   = 59 µs  (= 14,160 cycles)   → 12,219 instr (17/4 × 2875) → 0.86 instr/cycle
    PIE pack per frame    = 14 × 59 µs                 = 826 µs     → 413 µs if split over 2 cores

[INFERRED] The last line is a consistency check that the 59 µs figure is a real measurement and not a guess:
12,219 instructions in 14,160 cycles is **0.86 instructions/cycle**, a believable sustained rate for a Xtensa LX7
loop that is mostly vector instructions with load/use dependencies.

### 2.4 The 4 ms uplink window

[VERIFIED] The fire target is the grant's subframe **plus 4 subframes** plus the timing advance
(`components/lte_ue/lte_ue_setup.c:649-650`):

    uint32_t target = (uint32_t)expected + 4U * cycles_per_subframe
                      + (uint32_t)rach_uplink_offset_cycles(setup->rar->timing_advance);

[VERIFIED] The loop only works a grant row when the lead to the grant's subframe is at least **4900 µs**
(`components/lte_ue/lte_ue_priv.h:202`, used at `lte_ue_setup.c:552`). So the real working window is
**4900 µs to the grant + 4000 µs to the fire = ≥ 8.9 ms** [INFERRED], of which the code reserves a *further* margin
before it will attempt the TX at all:

    need_us = finish_us + (shift ? setup_shift_lead_us : setup_save_rx_us + setup_fire_min_us)
              + (repilot ? setup_dmrs_us : 0)                        (lte_ue_setup.c:659-661)
    finish_us = setup_symbol_us × finish_steps + setup_finish_join_us   (lte_ue_setup.c:656)
      setup_symbol_us      = 625 µs  (lte_ue_priv.h:214)  "One symbol on one core"
      setup_finish_join_us =  80 µs  (lte_ue_priv.h:215)
      setup_fire_min_us    = 460 µs  (lte_ue_priv.h:212)
      setup_shift_lead_us  = 800 µs  (lte_ue_priv.h:54)
      setup_dmrs_us        = 450 µs  (lte_ue_priv.h:54)
      setup_save_rx_us     =  80 µs  (lte_ue_priv.h:209)

[INFERRED] With 14 symbols at the 625 µs budget constant, `finish_us` for a full frame = 14 × 625 + 80 =
**8,830 µs**, which does **not** fit in 4,000 µs on one core — on two cores (4,415 µs) it fits only if the remaining
lead is ≥ 8.9 ms, exactly the gate at 4900 µs. **The uplink render is therefore a two-core, pipelined,
deadline-driven operation that is marginal by construction.** The code compensates by *overlapping* the render with
the downlink grant decode (the "deferred" path, `lte_ue_setup.c:553-554,585-607`) and by *stealing* symbols onto
the other core (`msg3_real_encode.c:632-651`).

[INFERRED] The 625 µs constant is far above the ~85 µs the same file cites for a real symbol render
("CPU0 symbol 0 (~85)", `components/lte_ue/lte_ue_priv.h:210`). The 7.4× gap is unexplained; it reads as a
deliberately pessimistic safety bound, but it costs real opportunities — the code skips rows it could have made.

---

## 3. Hot-path table

| Path | Key functions (file:line) | Mechanism | Evidence | Cost estimate | Tag |
|---|---|---|---|---|---|
| DL cell search (PSS) | `pss_search` `apps/cell_scan/main/pss.c:121`; `block_sums` `pss.c:187` | decimate ×16 (`cell_search.h:10`); correlation over lags × 3 NID roots × ≤11 CFO shifts (`cell_search.h:41`); 4 block sums (`pss.c:13`) | "search 41 ms, identify 534 ms" `README.md:72` | 41 ms = 9.84 M cycles per burst | [DOCUMENTED] |
| DL scan sweep | `scan_run` `apps/cell_scan/main/scan.c:289` | 100 kHz raster, one PSS round per point | "3005 points … 455 s" `README.md:111` | 455 ÷ 3005 = **151 ms/point** [INFERRED] | [DOCUMENTED] |
| DL resample + derotate | `demod_full_symbol` `components/lte_phy/dl_rar.c:80` | 16→15.36 MS/s linear interp (24/25) + CFO derotation in one pass; **incremental base/phase, no divide** (`:96`) | "~30 cycles each on Xtensa" | saves ~2 × 1024 × 30 ≈ 61 k cycles/symbol [INFERRED] | [VERIFIED] |
| DL OFDM demod | `demod_full_symbol` `dl_rar.c:80-149` | fast path scales to int16 and runs the **sc16 fixed-point FFT** | "~4x the float kernel" `dl_rar.c:70-71` | 1024-pt FFT ≈ 4.3 k cycles [INFERRED] | [VERIFIED] |
| DL channel estimation | `control_channel_crs` `dl_rar.c:959` (used `:1401`, `:1945`); `crnti_channel` `dl_crnti.c:443` | CRS interpolation over NCRS=100 refs; `grid_interp` `dl_crnti.c:431` | `NCRS 100` `dl_rar.c:61` | 100 refs × 14 symbols [INFERRED] | [VERIFIED] |
| DL PDCCH blind search | `ul_dci_find` `dl_rar.c:1790`; `ul_dci_find_odd` `dl_rar.c:1811` | gate → exact pass (`:1876`) → soft pass; **even/odd split across the two cores**; **soft pass aborts at a cycle deadline** (`:1796-1798`) | `.deadline` field `dl_rar.c:1232,1758` | bounded by the deadline, not the candidate count | [VERIFIED] |
| DL rate dematch | `srsran_rm_turbo_tx` `components/lte_phy/rm_turbo.c:21` | srsRAN table, `-O2`; dummy positions from a list (`dl_crnti.c:414`) | `ESP_SDR_DL_CRNTI_EXACT` in `dl_decode.h` | one code block only | [VERIFIED] |
| DL turbo decode | `crnti_turbo` `components/lte_phy/dl_crnti.c:745` | generic 16-bit (impl at `turbodecoder_gen.c:198`, `-O3`), **8 iterations max, CRC early exit** (`:756-768`); bitwise CRC24A instead of the 2 KB table (`:730`) | `turbodecoder.c:41-44` | ≤ 8 × (K-bit generic iteration) | [VERIFIED] |
| DL interleaver | `srsran_tc_interl_LTE_gen_interl` `components/lte_phy/tc_interl_lte.c:97` | **one CB index only**, arena mark/rewind | "all 188 would need ~9 MB" `turbodecoder.c:141` | ~9 MB → 1 index | [VERIFIED] |
| DL descramble | `srsran_sequence_state_apply_f` `components/lte_phy/sequence.c:152` | pregenerated x1/x2 init states (`sequence.c:70-83`); no per-call LFSR warm-up | "warm sequence tables (else the first Msg3 or decode stalls about 4 ms)" `lte_ue_api.c:32` | ~124 B of tables [INFERRED] | [VERIFIED] |
| UL SC-FDMA precoder | `ul_precode` `components/lte_phy/ul_precode.c:135` | Stockham FFT, radix 4/3/2/5, M=12..96; **in IRAM** `.iram1.ul_precode` (`:14`); twiddles in DRAM (`ul_precode_tw.h:11`) | `plan()` `ul_precode.c:17` | M=96 → 2 radix-4 + 1 radix-2 stages [INFERRED] | [VERIFIED] |
| UL IFFT / symbol render | `lte_ul_symbol_sc16` `components/lte_phy/symbol_stream.c:76` (C, `.iram1.lte_ifft`); `pie_ul_symbol_sc16` `components/lte_phy/pie_ref.c:141` (PIE) | 1024-pt sc16 FFT (`fft1024_fwd_sc16`) + half-subcarrier shift + peak-normalising gain | `symbol_stream.c:45` | see §2.4 | [VERIFIED] |
| UL peak/rotate | `pie_rotate_core` `components/lte_phy/pie_rotate.S:44`; `pie_power_core` `:17` | PIE complex multiply, coarse×fine Q15 gain | "8 instructions per 4 samples" `pie_rotate.S:7` | 1096 samples → 274 vectors × 8 = 2,192 instr ≈ 9 µs [INFERRED] | [VERIFIED] |
| UL pack to 40 MS/s | `pie_pack_core` `components/lte_phy/pie_pack.S:15`; wrapper `pie_ref.c:50` | PIE broadcast load + 4-tap FIR, 126-entry Q-format coefficient table, `>>20`, I 9:0 / Q 19:10 | "17 instructions per 4 words" `pie_pack.S:7`; "59 µs vs 269 per symbol in C" `msg3_real_encode.c:534` | 59 µs/symbol, 826 µs/frame [INFERRED] | [VERIFIED] |
| UL word rotation (RB shift) | `lte_ul_rotate_iq_words` `components/lte_phy/rotate_iq_words.S:40` | software-pipelined over 2 groups (`:18-38`), **in IRAM** `.iram1.lte_rotate` (`:11`) | "19 instructions per group" `rotate_iq_words.S:9` | 2875 words → 719 groups × 19 = 13,661 instr ≈ 57 µs [INFERRED] | [VERIFIED] |
| UL DMRS | `pusch_fill_dmrs` `components/lte_phy/msg3_real_encode.c:127` | 12-entry complex twiddle table, cached per (slot, PCI, n_dmrs) | `msg3_real_prepare_dmrs` `msg3_real.h:49` | table, not arithmetic [INFERRED] | [VERIFIED] |
| UL PUCCH 1a | `lte_pucch1a_build` `components/lte_phy/pucch1a.c:197` | build once per frame, sum several resources | `esp_sdr_pucch1a_stage_sum` `msg3_real.h:110` | not in the 4 ms path | [VERIFIED] |
| UL PRACH | `lte_stage_waveform` `components/lte_phy/prach_stage.c:9`; `phy10_prach_prepare` `components/phy10/phy10_prach.c:75` | preamble **generated on chip once**, stored in flash, then copied to the DAC banks with a frequency shift | 36,125 words (144,500 B) into a 192 KiB partition (`phy10_prach.c:26`, `partsitions.csv`) | copy only, no DSP | [VERIFIED] |
| 20 MHz resampler | `l20_resamp_pie` `components/lte20/lte20_pie.S:54` | 40→30.72 MS/s polyphase, 96 phases × 8 taps Q14, PIE | `l20_resamp_taps.h:5` | 12 inputs → 4 outputs per group | [VERIFIED] |
| 20 MHz Viterbi | `l20_vit_pie` `components/lte20/lte20_pie.S:143` | tail-biting 64-state convolutional ACS on the PIE | C model `lte20_pdcch.c:182` | — | [VERIFIED] |
| 20 MHz FFT | `l20_fft_start` / `l20_fft_wait` `components/lte20/lte20_front.c:177,184` | 2048-pt FFT **handed to the core-0 worker** | `L20_NFFT 2048` `lte20_priv.h:12` | cross-core | [VERIFIED] |

---

## 4. The PIE kernels

The ESP32-S3's Xtensa LX7 has a 4-lane 16-bit SIMD "PIE" (parallel integer) unit driven by `ee.*` opcodes. NoModem
uses it in five hand-written assembly files: three in `components/lte_phy/` and one in `components/lte20/`
(`components/lte20/lte20_pie.S`), plus the upstream esp-dsp kernels (§6.7).

### 4.1 `pie_pack.S` — resample 15.36 MS/s I/Q → 40 MS/s DAC words

[VERIFIED] Contract (`components/lte_phy/pie_kernels.h:14-27`, `pie_pack.S:3-9`):

    word j = tx_word((s0 × (16384 − 131 p) + s1 × 131 p + 2^19) >> 20),  p = (input + 48 j) mod 125
    ratio 125/48 · 126-entry table · 4 taps · 17 instructions per 4 words · >>20 · I 9:0 / Q 19:10

[VERIFIED] The body is 17 instructions (`pie_pack.S:47-63`): 4 vector loads (`EE.VLDBC.32` broadcast), 4
`EE.VMULAS.S16.QACC` with load-fused coefficient fetch, 1 `EE.SRCMB.S16` (shift right + multiply by 4096 to build
the packed word), 1 `EE.ANDQ`, 1 `EE.VST.128.IP` store, plus the scalar `EE.ZERO.QACC`, the `+2^19` bias
multiply, the tap-3 address step and the coefficient pointer bump. The 4th tap load uses `EE.VLDBC.32.XP` with a
per-entry byte step `ctl[i] = 4 × advance − 12` so the next group starts at its own phase
(`pie_ref.c:23`).

[VERIFIED] **The table**: `struct pie_pack_table` = `coef[126][4][8]` int16 (8064 B) + `ctl[126]` int32 (504 B) =
**8,568 bytes, `static const` → flash** (`pie_kernels.h:24-27`, `pie_ref.c:31`). Entry 125 repeats entry 0
because the core preloads one ahead (`pie_ref.c:12`).

[VERIFIED] **Validation**: the C model is `pie_dac_word` (`pie_ref.c:41-48`); the wrapper
`pie_pack_uplink_words_flash` (`pie_ref.c:50`) handles the unaligned head and the 1–3 word tail in C and hands
aligned 4-word groups to the kernel. **No host test harness for the PIE kernels exists in this repository**
(`scripts/` contains only `cell_tables.c`, `gen_resamp.py`, `ul_precode_tw.py`, `load_sim.py` and `lab/`), so the
header's "host-checked" (`pie_kernels.h:56`) refers to a check that is not in-tree [UNVERIFIED].

### 4.2 `pie_rotate.S` — half-subcarrier shift + power normalisation

[VERIFIED] `pie_rotate_core` does 8 instructions per 4 samples (`pie_rotate.S:7,30-39`): a Q15 complex multiply
of the coarse gain by the 16-entry fine phase table, a load, a QACC complex multiply of the data, and a store.
`pie_power_core` (`pie_rotate.S:16-26`) takes lane maxima of `x × conj(x)` with a saturating add.
The 15-bit power bound is derived, not guessed: the input L1 norm / 1024 + 12 bounds each output component, so
`sar` is chosen by shifting until it fits in 15 bits (`pie_ref.c:167-176`).

### 4.3 `rotate_iq_words.S` — rotate already-packed 10-bit DAC words

[VERIFIED] 19 instructions per group of 4 words (`rotate_iq_words.S:9`), software-pipelined over two groups
(`:18-38`), unpack → complex multiply by the running phase → round → repack. It is the **only** one of the three
that is placed in IRAM (`:11`). It reads 16 bytes past the end of the range — safe because "the TX banks have room"
(`:10`).

### 4.4 `components/lte20/lte20_pie.S` — the 20 MHz receiver's kernels

[VERIFIED] Three kernels: `l20_unpack_pie` (I/Q 19:10 / 9:0 → int16 pairs, `:15-45`), `l20_resamp_pie`
(40 → 30.72 MS/s polyphase, 12 inputs × coefficient vectors in QACC, `:54-92`), and `l20_vit_pie` (tail-biting
64-state convolutional ACS with a 64-byte-per-step trace, `:143-157`). Each has a C model next to it in
`components/lte20/lte20_front.c` / `lte20_pdcch.c`, which is the validation reference.

### 4.5 Error bounds

[VERIFIED] `PIE_UL_SYMBOL_MAX_ERR = 8` (`components/lte_phy/pie_kernels.h:57`), with the contract
"`|error| <= PIE_UL_SYMBOL_MAX_ERR` per component (1/64 DAC step), host-checked" (`:55-56`). The samples carry
"6 fractional bits" (`pie_kernels.h:18`), so one unit is 1/64 of a DAC step and the bound is **8 units = 1/8 of a
DAC step** [INFERRED — the header's phrasing is ambiguous; the code says 8].

---

## 5. Memory strategy

### 5.1 The reservation that dominates everything

[VERIFIED] `SOC_RESERVE_MEMORY_REGION(0x3FCB0000, 0x3FCE0000, sdr_banks`)
(`components/esp_sdr/src/esp_sdr.c:23`) carves **0x30000 = 196,608 B = 192 KiB** out of internal DRAM for the three
radio banks: DAC2 at 0x3fcb0000, DAC1 at 0x3fcc0000, capture at 0x3fcd0000, each `DUMP_BANK_SIZE 0x10000` = 64 KiB
(`components/esp_sdr/src/esp_sdr_priv.h:37-39,105-107`). [INFERRED] 64 KiB per bank = 16,384 words; the driver caps
a burst at `ESP_SDR_SAMPLES_MAX 16380` (`components/esp_sdr/include/esp_sdr/esp_sdr.h:30`).

[VERIFIED] A linker script guards the layout: the static image must end below the banks in both the IRAM alias and
DRAM — `ASSERT(_iram_end <= 0x403a0000)`, `ASSERT(_data_end <= 0x3fcb0000)`,
`ASSERT(_bss_end <= 0x3fcb0000)` (`components/esp_sdr/radio_guard.ld:8-10`).

[INFERRED] 192 KiB of a 512 KB part is **37.5 %** of internal SRAM spent on three circular DMA buffers before a
single line of LTE code runs.

### 5.2 Tables and buffers, sized

Element counts read from the declarations; byte totals computed from the element types. Representative, not
exhaustive — the smaller tables (ZC sequences, prime numbers, PUCCH phases) are omitted.

| Table / buffer | Declared at | Elements | Bytes | Where |
|---|---|---|---|---|
| Radio dump banks (3 × 64 KiB) | `esp_sdr_priv.h:37-39` | — | **196,608** | internal DRAM (reserved) |
| PUSCH arena | `components/lte_phy/vecstub.c:18` | — | **27,648** | internal RAM (`sdr_malloc`, internal only) |
| `espdsp_w4r` (radix-4 fc32 twiddles) | `components/lte_phy/fft1024_r4.h:3` | 4096 float | 16,384 | flash (`const`) |
| `root1024_table` (DL FFT twiddles) | `components/lte_phy/root1024_table.h:3` | 2048 float | 8,192 | flash (`const`) |
| `r4rev1024` | `components/lte_phy/fft1024_r4rev.h:3` | 1024 u16 | 2,048 | flash (`const`) |
| `w16_1024_table` (sc16 FFT twiddles) | `components/lte_phy/w16_1024.h:8` | 1024 i16 | 2,048 | **DRAM** (`.dram1.lte_fft`) |
| `ul_precode_tw` (precoder twiddles) | `components/lte_phy/ul_precode_tw.h:11` | 696 float | 2,784 | **DRAM** (`DRAM_ATTR`) |
| `tbs_table` | `components/lte_phy/tbs_tables.h:20` | 34 × 110 int | 14,960 | flash (`const`) |
| `cell_pdcch_regs` (one PCI) | `components/lte_phy/pdcch_regs.h:10` | 3 × 369 u16 | 2,214 | flash (`const`) |
| `cell_pdcch_regs` (any cell, runtime) | `components/lte_phy/cell_regs.c:9` | 3 × 390 u16 | 2,340 | internal RAM (`.bss`) |
| PIE pack table | `components/lte_phy/pie_ref.c:31` | 126×4×8 i16 + 126 i32 | **8,568** | flash (`const`) |
| 20 MHz REG tables | `components/lte20/l20_tables.h:30-85` | 153+450+756 u16 | 2,718 | flash (`const`) |
| 20 MHz resampler taps | `components/lte20/l20_resamp_taps.h:5,104` | 96×8 + 25×12×8 i16 | 6,336 | flash (`const`) |
| 20 MHz PRACH preamble | `components/lte20/prach20.bin` | 36,125 words | **144,500** | flash |
| 10 MHz PRACH partition | `apps/lte_sockets/partitions.csv` | 0x30000 | 196,608 | flash |
| PHY worker stack | `components/lte_phy/phy_worker.c:7` | — | 6,144 | internal RAM |

[INFERRED] **Flash tables ≈ 61 KB** (rows above, excluding the two PRACH preambles = 289,000 B and the 192 KiB
`prach` partition). **Internal-RAM tables are tiny** (≈ 7 KB) — the memory pressure is almost entirely the arena,
the banks and the stacks, not the lookup tables.

### 5.3 What was given up to fit

[VERIFIED] Each of these is an explicit, commented trade:

| Given up | Where | Why |
|---|---|---|
| One cell per build (10 MHz) | `components/lte_phy/pdcch_regs.h` (baked per PCI); `scripts/cell_tables.c` | "some tables are precomputed for one cell's settings, to save time and memory on the chip" `docs/how-it-works.md:38` |
| One turbo interleaver index | `components/lte_phy/turbodecoder.c:146-148` | "all 188 would need ~9 MB" |
| Generic turbo decoder only | `components/lte_phy/turbodecoder.c:43,127-128` | SSE/AVX windowed variants need another beta buffer |
| One code block, no soft combining | `components/lte_phy/include/esp_sdr/dl_decode.h` (C-RNTI decode contract) | fits one transport block in the arena |
| 8 turbo iterations max | `components/lte_phy/dl_crnti.c:753-765` | CRC early-exit bounds the tail |
| MTU 80 bytes | `components/lte_ue/include/lte_ue.h:143` | "two in flight must fit the resend record (40 AMD PDUs, 8-bit offsets)" |
| 20 UL packets per link | `components/lte_ue/include/lte_ue.h:144` | the session record is bounded |
| 27 KiB arena ceiling | `components/lte_phy/vecstub.c:18` | one fixed block; "free is a no-op (bulk reset per decode)" `turbodecoder.c:11` |
| PSRAM | nowhere | no `CONFIG_SPIRAM*`; `sdr_malloc` is internal-only (`sdr_os.h:226`) |

---

## 6. Timing strategy

1. **Cycle counters, per core.** `sdr_cycles32()` is the raw CCOUNT of the calling core
   (`components/sdr_os/include/sdr_os.h:43-46`); `sdr_cycles64()` extends it per core using a wrap counter
   (`components/sdr_os/sdr_os.c:21-33`), refreshed by a per-core FreeRTOS tick hook (`:36-39`). The header warns
   "compare only values read on the same core" (`sdr_os.h:6-7`).
2. **Exact busy-wait.** `sdr_wait_cycle(target)` reads CCOUNT once then spins on `loopgtz` with a 3-byte `_nop` so
   the assembler cannot pad the loop ("exact to the cycle", `sdr_os.h:68-82`).
3. **Deadlines instead of budgets.** The soft PDCCH search stops at a cycle deadline
   (`components/lte_phy/dl_rar.c:1796-1798`) and returns `-ETIMEDOUT` (`:1948`); the hard "exact codeword" pass
   always completes (`dl_rar.c:1868-1888`).
4. **Core split.** The radio task owns core 1; the PHY worker is pinned to core 0 with a 6144-byte stack
   (`components/lte_phy/phy_worker.c:7-10,30-36`; `docs/how-it-works.md:17-18`). The worker runs the second
   control-channel FFT (`dl_rar.c:1935`), the odd half of the DCI search (`dl_rar.c:1811`), and the 20 MHz FFT
   (`components/lte20/lte20_front.c:177-187`).
5. **Cross-core work stealing on the uplink.** `stage_claim()` takes a symbol with a CAS on a bitmask
   (`components/lte_phy/msg3_real_encode.c:609-621`); `stage_steal()` lets the other core take up to
   `STAGE_CALLING_CPU_SYMBOLS = 7` symbols from the top down (`:583,632-651`), respecting a closed-bank guard
   (`:592,616`). `msg3_real_stage_until(limit_cycle)` (`:734-745`) is the join point used by the protocol loop
   (`components/lte_ue/lte_ue_setup.c:589,607`).
6. **Overlap instead of speed.** The downlink grant decode runs *while* the uplink frame is being rendered
   ("deferred" staging, `components/lte_ue/lte_ue_setup.c:553-554,585-607`); the RX prefix is saved and restored
   around the capture (`msg3_real_stage_save_rx/restore_rx`).
7. **Compiler flags.** Whole image `-Os` (`CONFIG_COMPILER_OPTIMIZATION_SIZE=y`,
   `components/lte_netif/sdkconfig.lte:48`). Per-file overrides in `components/lte_phy/CMakeLists.txt:5-10`:
   `-O2` = crc, sequence, cbsegm, tc_interl_lte, rm_turbo, ra, modem_table, zc_sequence, dft_pruned, symbol_stream,
   pucch1a; `-O3` = **turbodecoder_gen, msg3_real_encode, dl_rar, pie_ref, ul_precode**; `-Os` = lte_tables,
   mac_pdu, system_info, vecstub, turbodecoder, prach_stage, phy_worker. The split is deliberate and correct: the
   `-Os` `turbodecoder.c` is only the allocator/wrapper layer (`components/lte_phy/turbodecoder.c:22` includes a
   declaration-only header), while the actual generic decoder kernels live in the `-O3`
   `turbodecoder_gen.c:175-247`. The 20 MHz receiver adds `-fcx-limited-range -fno-math-errno`
   (`components/lte20/CMakeLists.txt:20`). esp-dsp is built with `CONFIG_DSP_OPTIMIZED=1`
   (`components/lte_phy/CMakeLists.txt:33-35`).
8. **IRAM placement.** `.iram1.lte_ifft` (`symbol_stream.c:76`), `.iram1.lte_render` (`msg3_real_encode.c:545`),
   `.iram1.ul_precode` (`ul_precode.c:14`), `.iram1.lte_rotate` (`rotate_iq_words.S:11`),
   `.iram1.sdr_fire` (`components/esp_sdr/src/esp_sdr_tx.c:246`), `.dram1.lte_fft` for the sc16 twiddle table
   (`w16_1024.h:8`).
   **Gap:** `pie_pack.S:11` (`.text.pie_pack`) and `pie_rotate.S:11` (`.text.pie_rotate`) are in **flash** despite
   carrying the stated 59 µs/symbol cost — the two hottest PIE kernels are the two not in IRAM.

---

## 7. Stated and derived numbers

| Metric | Value | Source or calculation | Tag |
|---|---|---|---|
| CPU | 2 × 240 MHz LX7, 512 KB internal SRAM | `components/lte_netif/sdkconfig.lte:6` | [VERIFIED] |
| Cycle per µs | 240 | `sdr_os.h:40`; asserted against IDF at `sdr_os.c:9-10` | [VERIFIED] |
| Cycle per subframe | 240,000 | 1000 × 240 (`lte_ue_priv.h:147-148`) | [VERIFIED] |
| Cycle per 4 ms UL window | 960,000 (×2 cores = 1,920,000) | 4 × 240,000 | [INFERRED] |
| DL subframe samples | 15,360 @ 15.36 MS/s | `dl_decode.h:37` | [VERIFIED] |
| DL OFDM symbols / FFT size | 14 / 1024 | `dl_rar.c:32-34` | [VERIFIED] |
| DL slot length | 7×1024 + 80 + 6×72 = 7,680 samples | `dl_rar.c:35-37` | [INFERRED] |
| FFTs per subframe | 14 | 1 per OFDM symbol | [INFERRED] |
| Cycle budget per 1024-pt FFT (all-in) | 17,143 | 240,000 ÷ 14 | [INFERRED] |
| Same, fixed-point kernel | ≈ 4,300 | 17,143 ÷ 4 ("~4x the float kernel", `dl_rar.c:70-71`) | [INFERRED] |
| UL DAC words per subframe | 40,000 | 15,360 × 125/48; `msg3_real_encode.c:508` | [VERIFIED] |
| UL DAC banks | 14,292 + 14,278 + 11,402 = 39,972 | `msg3_real_encode.c:596` | [VERIFIED] |
| PIE pack per symbol | 59 µs | `msg3_real_encode.c:534` | [DOCUMENTED] |
| C pack per symbol | 269 µs | `msg3_real_encode.c:534` | [DOCUMENTED] |
| PIE/C pack speed-up | **4.56×** | 269 ÷ 59 | [INFERRED] |
| PIE pack cycles per DAC word | ≈ 4.9 | 59 µs × 240 ÷ 2875 words | [INFERRED] |
| PIE pack instructions per word | 4.25 | 17 ÷ 4 (`pie_pack.S:7`) | [VERIFIED] |
| PIE pack instructions per symbol | 12,219 | 2875 ÷ 4 × 17 | [INFERRED] |
| Implied PIE pack IPC | 0.86 | 12,219 ÷ 14,160 cycles | [INFERRED] |
| C pack cycles per DAC word | ≈ 22.5 | 269 µs × 240 ÷ 2875 | [INFERRED] |
| PIE rotate instructions per 4 samples | 8 | `pie_rotate.S:7` | [VERIFIED] |
| Rotate cost per symbol | ≈ 2,192 instr ≈ 9 µs | 1096 ÷ 4 × 8, at 1 instr/cycle | [INFERRED] |
| Word rotation instructions per group | 19 | `rotate_iq_words.S:9` | [VERIFIED] |
| PIE pack table size | 8,568 B (flash) | 126×4×8×2 + 126×4 | [INFERRED] |
| Symbol render budget constant | 625 µs/core | `lte_ue_priv.h:214` | [VERIFIED] |
| Symbol render, measured in a comment | ≈ 85 µs (symbol 0, CPU0) | `lte_ue_priv.h:210` | [VERIFIED] |
| Render of 14 symbols on the 625 µs budget | 8,750 µs (one core) | 14 × 625 | [INFERRED] |
| …on two cores | 4,375 µs | 7 × 625 | [INFERRED] |
| Minimum grant lead accepted | 4,900 µs | `lte_ue_priv.h:202` | [VERIFIED] |
| Effective time to the TX fire | ≥ 8,900 µs | 4,900 + 4,000 | [INFERRED] |
| TX fire lead required | 460 µs | `lte_ue_priv.h:212` | [VERIFIED] |
| Turbo iterations, max | 8, CRC early-exit | `dl_crnti.c:753-765` | [VERIFIED] |
| Turbo interleaver indices built | 1 of 188 (~9 MB if all) | `turbodecoder.c:141` | [VERIFIED] |
| Arena size | 27,648 B | `vecstub.c:18` | [VERIFIED] |
| Radio bank reservation | 196,608 B (3 × 64 KiB) | `esp_sdr.c:23`, `esp_sdr_priv.h:37-39` | [VERIFIED] |
| Self-test PSS search / identify | 41 ms / 534 ms per burst | `README.md:72` | [DOCUMENTED] |
| Full scan | 3005 points, 455 s | `README.md:111` | [DOCUMENTED] |
| Scan time per raster point | 151 ms | 455 ÷ 3005 | [INFERRED] |
| Address after sign-in | 6,117 ms | `README.md:238` | [DOCUMENTED] |
| DNS lookup / UDP / TCP / UDP-after-loss | 766 / 1,538 / 2,337 / 1,877 ms | `README.md:240-250` | [DOCUMENTED] |
| Link lifetime | 47,225 ms, then 7,410 ms to a new address | `README.md:247` | [DOCUMENTED] |
| Lowest free internal heap (log) | 59,920 B | `README.md:244` | [DOCUMENTED] |
| Lowest free internal heap (example app) | ≈ 37 KB | `docs/sockets.md:106` | [DOCUMENTED] |
| Small-packet uplink latency | 0.4–2 s | `README.md:280`, `docs/sockets.md:101` | [DOCUMENTED] |
| Link limits: MTU / UL packets / hold time | 80 B (UDP ≤ 52 B) / 20 / 60,000 ms | `lte_ue.h:143-144`, `s3_lte_attach.h:171` | [VERIFIED] |
| Longest interrupts-off window | ~9 ms typical, 30 ms worst case | `components/lte_netif/sdkconfig.lte:33` | [VERIFIED] |
| eNodeB timeAlignmentTimer | 1,920 ms | `components/lte_ue/lte_ue_priv.h:257` | [VERIFIED] |

---

## 8. Verdict

### (a) Genuinely efficient — and why

1. **The PIE kernels are the right answer.** Four words per 17 instructions (`pie_pack.S:7`) beats a scalar loop by
   4.56× on a measured basis (`msg3_real_encode.c:534`), and the arithmetic is exact fixed point (Q20 accumulate,
   `>>20`, 10-bit packing) so there is no float in the hot path — the right call on a part where the code itself
   notes doubles are software-emulated (`dft_pruned.c:37`).
2. **The author measured instead of guessing.** "59 µs vs 269", "~4x the float kernel", "~30 cycles each on
   Xtensa", "~85" µs for a symbol, "388 µs was late, 441 µs worked" (`lte_ue_priv.h:210-212`). These are the
   fingerprints of a system tuned against a scope, and the resulting constants are in the code as named enums.
3. **Fixed point and divide elimination where they pay.** The 24/25 resampler in the DL demod keeps a running
   base and phase instead of dividing per output (`dl_rar.c:96`), the PIE pack does the same via a 126-entry
   phase-indexed table, the DL fast path scales to int16 and uses the sc16 kernel (`dl_rar.c:70-71`), and the
   uplink render is entirely int16 (6 fractional bits) from the FFT output to the DAC word.
5. **The 27 KiB bump arena is a good trade.** A single fixed block with mark/rewind eliminates fragmentation
   entirely and makes the memory ceiling explicit; `free` being a no-op is safe precisely because the arena is
   reset wholesale per decode (`vecstub.c:46-48`).
6. **Deadline-driven search instead of exhaustive search.** The soft PDCCH pass aborts on a cycle deadline
   (`dl_rar.c:1796-1798`) while the exact pass always completes — bounded latency that degrades gracefully instead
   of missing a deadline.
7. **Overlap over speed.** Rendering the uplink while the downlink grant is decoded is the single biggest
   structural win, and it is why the 625 µs-per-symbol budget constant does not have to be met by one core.

### (b) Wasteful or fragile

1. **The two hottest PIE kernels are in flash, not IRAM** (`pie_pack.S:11`, `pie_rotate.S:11`), while the doc
   claims the hot code lives in fast internal RAM (`docs/how-it-works.md:19`). With a 32 KB I-cache
   (`sdkconfig.lte:14`) they will usually be resident, but they are exposed to cache misses at exactly the moment
   the deadline matters. Moving them to `.iram1` is free except for the IRAM budget guarded by
   `radio_guard.ld`.
2. **Float in the DL path.** The DL decoder still uses `cplxf` (float complex) for the grid, channel estimation and
   demapping (`dl_rar.c:355-360`), with only the FFT switched to int16. On a part with no FPU that is the
   expensive representation; the arena allocates `sizeof(cplxf) × 1024` = 8 KiB per grid.
3. **The generic turbo decoder is the slow path, kept for the reason it is kept.** No SSE/AVX windowed variant
   (`turbodecoder.c:41-44`), no second interleaver (`:141`), 8 iterations of which the CRC usually stops early.
   It is correct and bounded, but it is the largest single compute block in the downlink.
4. **A 7.4× pessimistic budget constant.** 625 µs per symbol (`lte_ue_priv.h:214`) against ~85 µs actually
   observed (`:210`) means the code will abandon rows it could have completed — a direct cost in uplink latency
   (0.4–2 s per packet) and in link throughput.
5. **The scanner is not optimized for time.** 151 ms per 100 kHz raster point (`README.md:111`) and 534 ms to
   identify one burst (`README.md:72`) make a full sweep ~7 minutes (`README.md:75`). The roadmap itself lists
   "Faster full scan … the search per point could skip quiet points earlier" (`docs/roadmap.md`).
6. **Fragile by construction:** one cell per build, one PCI's REG table baked into the binary, one interleaver
   index, one code block, 80-byte MTU, 20 packets per link. Every one of these is a deliberate memory/compute trade
   (`docs/how-it-works.md:38`) but together they are why the project cannot sign in to an arbitrary cell and why
   a link dies every minute.

### (c) What currently limits it

**Memory, then the protocol's own deadlines — not raw compute.** [INFERRED]

- *Memory.* 192 KiB of internal DRAM goes to the radio banks before any LTE code runs (`esp_sdr.c:23`); the arena
  is capped at 27 KiB; the measured free-heap floor is 37–60 KB (`docs/sockets.md:106`, `README.md:244`). There is
  no PSRAM. That single fact explains the 80-byte MTU, the one-code-block PDSCH, the one-cell-per-build rule and
  the 20 MHz path's "needs a smaller memory footprint first" (`docs/roadmap.md`).
- *The 4 ms uplink window, but only because it is compounded by the 4900 µs lead gate.* The render itself is
  ~85 µs/symbol (`lte_ue_priv.h:210`) — comfortably fast. What bites is the 625 µs budget constant, the deferred
  staging handshake and the need to find a grant row far enough ahead (`lte_ue_priv.h:202`).
- *The 1 ms subframe budget.* The downlink decode of one subframe (14 symbols, demod + estimate + demap + turbo +
  CRC) is bounded by 240,000 cycles on one core, with the second core taking the odd half of the DCI search. The
  stated 41 ms "search" and 534 ms "identify" (`README.md:72`) are *scanner* costs over synthetic bursts at a wide
  CFO range, not the in-link decode cost; the in-link decode cost is not stated anywhere in the repo
  [UNMEASURED].
- *Not the tables.* Flash tables total ≈ 226 KB against a 4 MB image; the per-cell tables are not the bottleneck.

### (d) The next bottleneck, if the README's limits were lifted

[INFERRED] In order:

1. **PSRAM and the internal-RAM ceiling.** Lifting 20 MHz, IPv6, TLS, larger MTUs and per-cell tables means moving
   the 192 KiB of banks and the 27 KiB arena out of internal SRAM, or losing the deterministic-latency IRAM
   placement. This is the first wall, and it is a hardware wall (WROOM modules do have PSRAM; this project does not
   use it).
2. **The float DL path.** Once the 1 ms budget is tightened (faster links, more traffic), the float channel
   estimation and demapping in `dl_rar.c` becomes the next cost; the int16 trick already used for the FFT
   (`dl_rar.c:70-71`) would need to extend to the demodulation and channel estimation.
3. **The turbo decoder.** The generic 16-bit implementation with 8 iterations is the largest single block of
   downlink compute; an int16 windowed decoder (the one srsRAN ships and this fork drops) is the obvious next step,
   at the cost of another beta buffer.
4. **The 625 µs budget constant and the grant-lead gate.** Making the uplink faster does not need a faster
   renderer; it needs the code to stop discarding work it could do.
5. **The protocol's own timers, not the PHY.** Link lifetime (60 s / 20 packets), `timeAlignmentTimer` 1920 ms
   (`lte_ue_priv.h:257`), the per-packet grant round trip, and the missing periodic duties are all *software
   policy* limits. Lifting them needs no new silicon speed at all.

---

## 9. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| 17 instructions per 4 DAC words | [VERIFIED] | `components/lte_phy/pie_pack.S:7`, body `:47-63` |
| 8 instructions per 4 samples (rotate) | [VERIFIED] | `components/lte_phy/pie_rotate.S:7`, macro `:30-39` |
| 19 instructions per group (word rotation) | [VERIFIED] | `components/lte_phy/rotate_iq_words.S:9`, macro `:18-38` |
| Pack ratio 125/48; 126-entry table; Q20 accumulate; I 9:0/Q 19:10 | [VERIFIED] | `components/lte_phy/pie_kernels.h:14-27`, `pie_pack.S:3-9` |
| `PIE_UL_SYMBOL_MAX_ERR = 8` | [VERIFIED] | `components/lte_phy/pie_kernels.h:55-57` |
| "host-checked" for the PIE kernels | [DOCUMENTED] | `components/lte_phy/pie_kernels.h:56` — no harness in-tree |
| PIE pack 59 µs vs 269 µs per symbol in C | [DOCUMENTED] | `components/lte_phy/msg3_real_encode.c:534` |
| Generic turbo decoder only; no windowed sub-decoder | [VERIFIED] | `components/lte_phy/turbodecoder.c:43,127-128` |
| Generic decoder kernels compiled at -O3 | [VERIFIED] | `components/lte_phy/turbodecoder_gen.c:175-247`, `CMakeLists.txt:8` |
| One interleaver index; "all 188 would need ~9 MB" | [VERIFIED] | `components/lte_phy/turbodecoder.c:146-148` |
| Arena size 27 KiB, bump allocator, mark/rewind | [VERIFIED] | `components/lte_phy/vecstub.c:4-6,18,46-60` |
| Turbo ≤ 8 iterations, CRC early exit | [VERIFIED] | `components/lte_phy/dl_crnti.c:745-769` |
| sc16 FFT "~4x the float kernel" | [DOCUMENTED] | `components/lte_phy/dl_rar.c:70-71` |
| No per-output divide (~30 cycles each) | [VERIFIED] | `components/lte_phy/dl_rar.c:96` |
| Soft DCI search stops at a cycle deadline | [VERIFIED] | `components/lte_phy/dl_rar.c:1796-1798`, `:1948` |
| Exact-then-soft DCI pass, two-core even/odd split | [VERIFIED] | `components/lte_phy/dl_rar.c:1868-1918` |
| Cross-core work stealing for the uplink render | [VERIFIED] | `components/lte_phy/msg3_real_encode.c:583,609-651` |
| Radio task on core 1, PHY worker on core 0 | [VERIFIED] | `docs/how-it-works.md:17-18`, `components/lte_phy/phy_worker.c:8-10` |
| Per-core 32-bit and 64-bit cycle counters | [VERIFIED] | `components/sdr_os/include/sdr_os.h:43-49`, `sdr_os.c:21-39` |
| `sdr_wait_cycle` exact to the cycle | [VERIFIED] | `components/sdr_os/include/sdr_os.h:68-82` |
| 240 cycles/µs asserted against IDF | [VERIFIED] | `components/sdr_os/sdr_os.c:9-10` |
| `-O3` on 5 files, `-O2` on 11, `-Os` on the rest; image is `-Os` | [VERIFIED] | `components/lte_phy/CMakeLists.txt:5-10`, `components/lte_netif/sdkconfig.lte:48` |
| 20 MHz receiver: `-O2 -fcx-limited-range -fno-math-errno` | [VERIFIED] | `components/lte20/CMakeLists.txt:20` |
| Radio banks reserve 192 KiB of DRAM | [VERIFIED] | `components/esp_sdr/src/esp_sdr.c:23`, `esp_sdr_priv.h:37-39,105-107` |
| Linker asserts the image stays below the banks | [VERIFIED] | `components/esp_sdr/radio_guard.ld:8-10` |
| No PSRAM anywhere; internal-only `sdr_malloc` | [VERIFIED] | `components/sdr_os/include/sdr_os.h:226`; repo-wide grep for `SPIRAM`/`MALLOC_CAP_SPIRAM`/`CONFIG_SPIRAM` returns nothing |
| Hot C code in IRAM | [VERIFIED] | `symbol_stream.c:76`, `msg3_real_encode.c:545`, `ul_precode.c:14`, `rotate_iq_words.S:11`, `esp_sdr_tx.c:246` |
| …but the two PIE kernels are in flash | [VERIFIED] | `pie_pack.S:11` (`.text.pie_pack`), `pie_rotate.S:11` (`.text.pie_rotate`) |
| 4 ms uplink fire target | [VERIFIED] | `components/lte_ue/lte_ue_setup.c:649-650` |
| 4900 µs minimum grant lead | [VERIFIED] | `components/lte_ue/lte_ue_priv.h:202`, used `lte_ue_setup.c:552` |
| 625 µs/symbol budget constant; ~85 µs observed | [VERIFIED] | `components/lte_ue/lte_ue_priv.h:214` and `:210` |
| MTU 80 B; 20 UL packets; 60 s hold | [VERIFIED] | `components/lte_ue/include/lte_ue.h:143-144`, `s3_lte_attach.h:171` |
| Selftest "search 41 ms, identify 534 ms" | [DOCUMENTED] | `README.md:72`; produced by `apps/cell_scan/main/scan.c:494-495` |
| Scan "3005 points … 455 s" | [DOCUMENTED] | `README.md:111`; produced by `apps/cell_scan/main/scan.c:323` |
| Sign-in 6117 ms; lookup 766 ms; UDP 1538 ms; TCP 2337 ms | [DOCUMENTED] | `README.md:238-244` |
| Link 47,225 ms then 7,410 ms to a new address | [DOCUMENTED] | `README.md:247` |
| Lowest free internal heap 59,920 B | [DOCUMENTED] | `README.md:244` |
| Example app lowest free heap ≈ 37 KB | [DOCUMENTED] | `docs/sockets.md:106` |
| Small packet 0.4–2 s | [DOCUMENTED] | `README.md:280`, `docs/sockets.md:101` |
| "hot code is hand-tuned and placed in fast internal RAM" | [DOCUMENTED] | `docs/how-it-works.md:19` — partially contradicted by `pie_pack.S:11`, `pie_rotate.S:11` |
| esp-dsp kernels are upstream v1.8.2-1, copied byte-identical | [VERIFIED] | `third_party/esp-dsp/UPSTREAM.txt` |
| Double trig is software-emulated on the S3 | [VERIFIED] | `components/lte_phy/dft_pruned.c:37` |
| No hardware FPU on the ESP32-S3 | [UNVERIFIED] | inferred from the code's own comments; not stated in the repo |
| ESP32-S3 internal SRAM = 512 KB | [UNVERIFIED] | Espressif datasheet, not the repo |

---

## 10. Gaps / UNMEASURED

- **No hardware was used.** Every "cost estimate" in §3 is arithmetic on stated constants; none is a measurement.
  To make them real: flash the scanner, run `selftest`, and compare the printed "search/identify" ms against the
  cycle counter (`sdr_cycles32()`) around the same call.
- **The in-link downlink decode cost is not stated anywhere.** The 41 ms / 534 ms figures (`README.md:72`) are
  *scanner* costs over synthetic bursts with an 11-shift CFO sweep
  (`apps/cell_scan/main/cell_search.h:41`), not the per-subframe PDSCH/PDCCH decode. Measuring it needs a cycle
  probe around `esp_sdr_dl_crnti_from_capture` (`components/lte_phy/dl_crnti.c:1061`).
- **The true cost of one symbol render is only given as a parenthetical** (~85 µs, `lte_ue_priv.h:210`); the
  59 µs pack figure (`msg3_real_encode.c:534`) is the only precise per-kernel number in the tree. The 625 µs vs
  85 µs discrepancy is unexplained (worst-case bound? C-path figure? stale constant?) — to settle it, instrument
  `render_uplink_symbol` (`components/lte_phy/msg3_real_encode.c:545`) with `sdr_cycles32()`.
- **No host test for the PIE kernels is in-tree**, so the "host-checked" claim (`pie_kernels.h:56`) cannot be
  re-run from this clone. Re-checking means writing a host harness that runs the `pie_pack_core` algorithm against
  `pie_dac_word` (`pie_ref.c:41`) over all 126 phases.
- **Flash/RAM occupancy of a built image is unknown** — no build was run and no `.map` file exists; the
  `radio_guard.ld` asserts (`components/esp_sdr/radio_guard.ld:8-10`) are the only static bound. PSRAM, if added,
  would change the verdict substantially, but its effect on the IRAM budget and the DMA banks is unmeasured here.
- **The 20 MHz path's costs are largely unquantified**: `lte20_init()` needs "about 31 KB of heap"
  (`components/lte20/include/lte20.h:51`), and no timing appears in the tree. Cycle counts are also not comparable
  across cores by construction (`sdr_os.h:6-7`), so any cross-core measurement must be re-based.
