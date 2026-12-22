# NoModem architecture: the code map

> Leg: nomodem-arch · Model: MiniMax-M3 · Date: 2026-12-20 · zword SHA: 1d2f55f · Sources: `upstream/nomodem` @ `894ad5b` (github.com/jonathanmuller/NoModem), read-only clone
> Scope: what each component does, how a sign-in and the 1 ms link loop flow through the code, what is borrowed versus written, and where the seams are. Deliberately **not** here: cost/throughput arithmetic (sibling leg), anything built or run (no toolchain was installed and no firmware was built, flashed or executed), and any judgement of the regulatory position beyond quoting what the project itself states.

## TL;DR

- [VERIFIED] NoModem is a complete LTE UE written in C for an ESP32-S3: radio driver `components/esp_sdr` (1 559 LOC), shared PHY `components/lte_phy` (9 107 LOC), a 10 MHz PHY backend `components/phy10` (1 139), an experimental 20 MHz one `components/lte20` (2 469), the MAC/RLC/PDCP/RRC/NAS stack plus SoftSIM `components/lte_ue` (9 195), the lwIP interface `components/lte_netif` (790), and OS glue `components/sdr_os` (702). LOC excludes generated tables (see §9).
- [VERIFIED] Borrowed code is 5 430 lines in `third_party/` (srsRAN headers 2 359, onomondo-uicc 2 380, esp-dsp 503, esp-sdr 188) plus srsRAN-derived `.c` files living *inside* `components/lte_phy` and `components/lte20`; everything else is written for this project.
- [VERIFIED] The radio is the S3's Wi-Fi radio driven at register level (`DUMP_CTRL_REG 0x60033d5c`, `components/esp_sdr/src/esp_sdr_priv.h:18`); raw I/Q enters at `esp_sdr_rx_capture_at()` (`components/esp_sdr/src/esp_sdr_rx.c:244`) and leaves at `esp_sdr_tx_fire_frame()` (`components/esp_sdr/src/esp_sdr_tx.c:288`).
- [VERIFIED] The whole stack is timed in CPU cycles, not milliseconds: 240 cycles/µs (`components/sdr_os/include/sdr_os.h:40`), 240 000 cycles per 1 ms subframe (`components/lte_ue/lte_ue_priv.h:148`).
- [VERIFIED] A sign-in is: MIB → SIB1 → SIB2 → PRACH preamble → RAR → Msg3 → Msg4 → SetupComplete → NAS Authentication Request/Response (Milenage) → Security Mode Command → Attach Accept (IP + DNS from PCO) → Attach Complete.
- [VERIFIED] The link loop is one function, `rach_dl_listen()` (`components/lte_ue/lte_ue_session.c:655`): per subframe it captures 16 MS/s I/Q, decodes DCI/PDSCH for the C-RNTI, demuxes MAC, reassembles RLC, answers NAS/RLC, and transmits what is queued — all before the next subframe.
- [VERIFIED] One build serves one cell: the PDCCH REG order table is precomputed per PCI by `scripts/cell_tables.c` (`scripts/cell_tables.c:52`), and the PRACH preamble is generated once for the cell's root sequence and kept in a flash partition.
- [VERIFIED] The scanner firmware is checked after linking to contain no transmit symbol (`apps/cell_scan/no_tx.cmake:9`, wired at `apps/cell_scan/CMakeLists.txt:33`); `lte_netif_start()` refuses without `allow_tx` (`components/lte_netif/lte_netif.c:572`).
- [DOCUMENTED] The project states transmit is off by default in every build (`README.md:173`), that connecting requires a shielded lab and an authorised test cell (`README.md:169`), and asks AI agents to confirm a controlled lab before building or flashing anything that transmits (`README.md:175`).
- [INFERRED] What the $5 chip does not change: a modem's *protocol* obligations. NoModem's limits (one cell per build, ~60 s links, 80-byte MTU, short links, one-ask-per-packet uplink) are protocol/architecture choices in this codebase, not silicon limits — the compute budget is not the binding constraint. The efficiency leg measures that separately.

## 2. Layer map

**Radio — `components/esp_sdr` (GPL-3.0-or-later, based on ESPARGOS esp-sdr).**
The lowest layer drives the ESP32-S3 Wi-Fi radio as a software-defined radio. `esp_sdr_init()` (`components/esp_sdr/src/esp_sdr.c:218`) brings the PHY up and reserves three 64 KiB dump banks out of internal SRAM (`components/esp_sdr/src/esp_sdr_priv.h:37`); `esp_sdr_set_freq_corr_ppb()` (`components/esp_sdr/src/esp_sdr.c:304`) applies the board's crystal error to every subsequent tune, and a PLL fast-lock cache (`components/esp_sdr/src/esp_sdr.c:94`) makes the DL↔UL↔PRACH retunes cheap enough for a 1 ms budget. Raw baseband I/Q comes out of the undocumented Wi-Fi "dump engine" in packed words, Q in bits 9:0 and I in bits 19:10 (`components/esp_sdr/include/esp_sdr/esp_sdr_rx.h:28`). The hardware abstraction is deliberately thin: capture a burst of up to 16 380 complex samples at a chosen cycle (`components/esp_sdr/src/esp_sdr_rx.c:244`), or capture gapless across three banks with sentinel-checked seams (`components/esp_sdr/src/esp_sdr_rx_span.c:152`); on transmit, three pre-filled DAC banks are fired with 14-sample holes at the bank seams (`components/esp_sdr/include/esp_sdr/esp_sdr_tx.h:51`). No LTE knowledge lives here.

**PHY — `components/lte_phy` (shared), `components/phy10` (10 MHz), `components/lte20` (20 MHz, experimental).**
The shared PHY is the codec: 16 MS/s captures resampled to the 15.36 MS/s LTE grid, CP removal, 1024-point FFTs, demodulation, channel estimation, turbo decoding, rate matching, and the uplink encoders. Public entry points are declared in `components/lte_phy/include/esp_sdr/dl_decode.h` (cell sync `esp_sdr_dl_sync()` at `components/lte_phy/dl_rar.c:705`; RAR `esp_sdr_rar_from_ra_capture()` at `components/lte_phy/dl_rar.c:894`; MIB `esp_sdr_mib_decode()` at `components/lte_phy/dl_rar.c:2180`; SI `esp_sdr_si_from_capture()` at `components/lte_phy/dl_rar.c:2089`; Msg4 DCI 1A/PDSCH `esp_sdr_msg4_from_capture()` at `components/lte_phy/dl_rar.c:2139`; C-RNTI PDSCH `esp_sdr_dl_crnti_from_capture()` at `components/lte_phy/dl_crnti.c:1061`; DCI 0 UL grant `esp_sdr_ul_grant_from_capture_until()` at `components/lte_phy/dl_rar.c:1918`; PHICH `esp_sdr_phich_ack()` at `components/lte_phy/dl_rar.c:1435`) and in `components/lte_phy/include/esp_sdr/msg3_real.h` (the on-device PUSCH encoder: `msg3_real_prepare_rach_request()` at `components/lte_phy/msg3_real_encode.c:347`, `msg3_real_encode_request()` at `:500`, `msg3_real_stage_begin()` at `:703`, `msg3_real_stage_finish()` at `:836`, `msg3_real_fire_staged_at()` at `:1256`). `components/phy10` is the *10 MHz backend*: it owns the radio timing and cell parameters of that bandwidth — PRACH occasion search (`components/phy10/phy10_rach.c:74`), preamble transmission (`:169`), RAR capture (`:205`), MIB/SIB1/SIB2 reading (`components/phy10/phy10_si.c:120`, `:45`, `:77`, `:95`), PUSCH/PUCCH firing (`components/phy10/phy10_ul.c:18`, `:48`). `components/lte20` is a separate, parallel 20 MHz backend that captures at 40 MS/s, resamples to 30.72 MS/s and runs a 2048-point FFT (`components/lte20/lte20_front.c:3`, `:36`, `components/lte20/lte20_rx.c:44`, `components/lte20/lte20_pdcch.c:499`, `components/lte20/lte20_pdsch.c:222`).

**MAC / RLC / PDCP / RRC / NAS — `components/lte_ue`.**
This is the protocol stack, written for this project. `lte_ue_connect()` (`components/lte_ue/lte_ue_api.c:192`) runs one sign-in attempt; `lte_ue_hold()` (`:247`) adds the held-link behaviour on top. The access chain lives in `components/lte_ue/lte_ue_access.c` (`rach_run()` at `:388`), the setup and uplink-grant handling in `components/lte_ue/lte_ue_setup.c` (`rach_probe_staged_setup()` at `:780`), and the downlink loop in `components/lte_ue/lte_ue_session.c` (`rach_dl_session()` at `:1140`, `rach_dl_listen()` at `:655`). The protocol itself is split: MAC demux and RLC AM reassembly in `components/lte_ue/s3_lte_dl.c` (`s3_lte_dl_mac_demux()` at `:33`, `s3_lte_rlc_am_rx_pdu()` at `:221`), RRC DL parsing and NAS in `components/lte_ue/s3_lte_nas.c` (`s3_lte_nas_parse()` at `:23`, `s3_lte_srb1_answer()` at `:699`, `s3_lte_nas_attach_accept()` at `:341`), NAS/AS security (SHA-256, HMAC, KASME, EIA2, EEA2) in `components/lte_ue/s3_lte_sec.c` (`:142`, `:178`, `:206`, `:298`, `:318`), the user plane (PDCP/RLC/IP/UDP/DNS) in `components/lte_ue/s3_lte_up.c` (`s3_lte_up_start()` at `:198`, `s3_lte_up_ip_first()` at `:426`, `s3_lte_dns_query()` at `:101`), and the SoftSIM (profile decode, Milenage authentication, SQN management) in `components/lte_ue/s3_softsim.c` (`s3_softsim_decode()` at `:106`, `s3_softsim_authenticate()` at `:131`) and `components/lte_ue/s3_softsim_provision.c` (`s3_softsim_answer_srb1()` at `:240`, `s3_softsim_prepare_attach()` at `:269`).

**Network interface — `components/lte_netif`.**
One `esp_netif` with no L2: raw IPv4 point-to-point, no ARP, MTU 80 (`components/lte_netif/lte_netif.c:223`). Outbound packets go through `lte_output()` (`:205`) → `lte_transmit()` (`:250`) → a FreeRTOS queue; inbound packets arrive through the `lte_ue_hold` callback `hold_dl()` (`:336`) → `lte_netif_input()` (`:229`). The address and DNS server arrive through `hold_up()` (`:309`) → `link_up()` (`:288`), which sets them on the interface and posts `IP_EVENT_PPP_GOT_IP`.

**lwIP / ESP-IDF.**
Nothing of NoModem's own: lwIP is ESP-IDF's, trimmed for a slow raw-IP link — IPv4 only, no DHCP server, 4 sockets, lwIP's task pinned to core 0 (`components/lte_netif/sdkconfig.lte:55`, `:57`, `:58`). An application sees an ordinary `esp_netif_t` and uses `getaddrinfo`/`socket`/`sendto`/`connect` unchanged (`docs/sockets.md:5`).

## 3. Component table

LOC = C/asm/header lines, generated tables excluded (see §9).

| Component | Files (main) | LOC | Responsibility | Key entry points | Origin |
|---|---|---|---|---|---|
| `esp_sdr` | esp_sdr.c, esp_sdr_rx.c, esp_sdr_rx_span.c, esp_sdr_tx.c | 1 559 | S3 Wi-Fi radio as SDR: bring-up, LO + crystal correction, gain/LPF, burst & span RX, staged DAC TX | `esp_sdr_init()`, `esp_sdr_rx_capture_at()`, `esp_sdr_rx_capture_span_at()`, `esp_sdr_tx_loop_begin_on()`, `esp_sdr_tx_fire_frame()` | **Borrowed+rewritten** from ESPARGOS esp-sdr via esp-sdr-zephyr; GPL-3.0-or-later |
| `lte_phy` | dl_rar.c, dl_crnti.c, msg3_real_encode.c, sequence.c, zc_sequence.c, turbodecoder*.c, rm_turbo.c, tc_interl_lte.c, cbsegm.c, crc.c, dft_pruned.c, ul_precode.c, pucch1a.c, prach_stage.c, system_info.c, mac_pdu.c, symbol_stream.c, ra.c, cell_regs.c, lte_tables.c, modem_table.c, vecstub.c, pie_ref.c, phy_worker.c | 9 107 | Shared PHY: DL decoders (sync, MIB, SI, RAR, Msg4, C-RNTI PDSCH), UL encoders (PUSCH/PUCCH/PRACH), FFT/DFT, turbo FEC, second-core worker | `esp_sdr_dl_sync()`, `esp_sdr_msg4_from_capture()`, `esp_sdr_dl_crnti_from_capture()`, `msg3_real_fire_staged_at()`, `sdr_phy_worker_start_on()` | **Mixed**: srsRAN-derived files carry "Copyright (C) Software Radio Systems Limited" + AGPL-3.0; the rest written here |
| `phy10` | phy10.c, phy10_rach.c, phy10_si.c, phy10_prach.c, phy10_ul.c, prach_gen.c | 1 139 | 10 MHz radio backend: cell PCI/50 PRB, PRACH occasion, preamble in flash, RAR timing, SI read, UL firing | `s3_lte_read_system_info()`, `rach_find_occasion()`, `rach_send_preamble()`, `rach_capture_response()`, `rach_apply_system_info()` | **Written here** (moved out of `lte_ue`; see `components/phy10/CMakeLists.txt:3`) |
| `lte20` | lte20_front.c, lte20_rx.c, lte20_pdcch.c, lte20_pdsch.c, lte20_ul.c, lte20_pie.S | 2 469 | 20 MHz (100 PRB) radio backend at 40 MS/s: resample to 30.72 MS/s, 2048-pt FFT, own PDCCH search, own PUSCH/PUCCH placement, PRACH from flash | `lte20_init()`, `lte20_rx_sync()`, `lte20_control()`, `lte20_pdsch()`, `lte20_prach_send()` | **Mixed**: written here, except the PDSCH file carries srsRAN's copyright (AGPL-3.0) |
| `lte_ue` | lte_ue_api.c, lte_ue_access.c, lte_ue_setup.c, lte_ue_session.c, lte_ue_outcome.c, s3_lte_attach.c, s3_lte_dl.c, s3_lte_nas.c, s3_lte_sec.c, s3_lte_up.c, s3_softsim.c, s3_softsim_provision.c | 9 195 | MAC/RLC/PDCP/RRC/NAS + SoftSIM: access chain, setup, held link, authentication, security, user plane | `lte_ue_connect()`, `lte_ue_hold()`, `rach_run()`, `rach_probe_staged_setup()`, `rach_dl_session()`, `s3_lte_srb1_answer()` | **Written here** (plus onomondo-uicc/Milenage compiled in from `third_party/`) |
| `lte_netif` | lte_netif.c, include/lte_netif.h | 790 | esp_netif + lwIP interface, uplink queue, duplicate suppression, silent-link watch, radio task, retry policy | `lte_netif_create()`, `lte_netif_set_sim()`, `lte_netif_start()`, `lte_netif_stop()`, `lte_netif_stats()` | **Written here** |
| `sdr_os` | sdr_os.c, sdr_console.c, include/sdr_os.h | 702 | The only OS door: cycle counter, IRAM spin-wait, tasks, semaphores, mutexes, USB/UART console | `sdr_cycles64()`, `sdr_wait_cycle()`, `sdr_task_start_pinned()`, `sdr_console_write()` | **Written here** |
| `board_xtal` | board_xtal.c | 54 | Per-board crystal correction in NVS (scanner writes, connecting firmware reads) | `board_xtal_load()`, `board_xtal_store()` | **Written here** |
| `apps` | cell_scan, lte_sockets, mhz20, lab_shell.c | 3 088 | Three firmwares: receive-only scanner, 10 MHz sockets demo, 20 MHz test console | `app_main()` in each app | **Written here** |
| `third_party/srsran` | 22 headers | 2 359 | srsRAN 4G PHY API headers (types, tables, inline maths) the ported code compiles against | `srsran/config.h`, `srsran/phy/...` | **Borrowed, byte-identical** (AGPL-3.0) |
| `third_party/onomondo-uicc` | ss_profile.c, milenage*.c, aes-internal*.c | 2 380 | SoftSIM profile parsing, Milenage (MILENAGE3), AES-128 | `ss_profile_from_string()`, `milenage_usim_check()` | **Borrowed, byte-identical** (GPL-3.0 / BSD-3-Clause) |
| `third_party/esp-dsp` | 2 FFT kernels + 3 headers | 503 | S3 vector-unit FFT kernels used by the shared PHY | `dsps_fft4r_fc32_aes3_.S`, `dsps_fft2r_sc16_aes3.S` | **Borrowed, byte-identical** (Apache-2.0) |
| `third_party/esp-sdr` | rx_lo.h, rx_tuning.h, rx_bandwidth.h | 188 | Radio LO/bandwidth tuning tables | `rx_lo.h` | **Borrowed, byte-identical** (GPL-3.0) |
| `scripts` | cell_tables.c, load_sim.py, lab/ | 576 | PC-side generators: per-cell REG tables, PRACH preamble; SoftSIM loader; lab helpers | `cell_tables regs`, `cell_tables prach` | **Written here** |

## 4. Borrowed vs written

Every `third_party/` folder is a byte-identical copy of an upstream commit, with the commit and file list pinned in that folder's `UPSTREAM.txt`; none of them is edited.

| Folder | Upstream + commit | Licence | What is copied | How it was modified for the S3 |
|---|---|---|---|---|
| `third_party/srsran` | srsRAN 4G @ `cc8f48a78464c4f1ac70201073279296caa827fd` (`third_party/srsran/UPSTREAM.txt:2`) | AGPL-3.0 | The 22 headers of `lib/include/srsran/` that `lte_phy` includes, copied byte-identical (`third_party/srsran/UPSTREAM.txt:3`) | Not modified. The *implementations* were ported separately: `components/lte_phy/cbsegm.c`, `crc.c`, `lte_tables.c`, `modem_table.c`, `rm_turbo.c`, `sequence.c`, `tc_interl_lte.c`, `turbodecoder.c`, `turbodecoder_gen.c`, `zc_sequence.c` carry `SPDX-FileCopyrightText: Copyright (C) 2013-2026 Software Radio Systems Limited` and AGPL-3.0 — i.e. srsRAN code inside the project tree |
| `third_party/onomondo-uicc` | onomondo-uicc @ `74886dcd73e3b0a3a5431cf1def06006e854de1c` (v2.5.1) (`third_party/onomondo-uicc/UPSTREAM.txt:2`) | GPL-3.0; Milenage/AES also BSD-3-Clause | `utils/ss_profile.c`, `src/softsim/milenage/milenage{,_usim}.{c,h}`, `src/softsim/crypto/aes-internal{,-enc}.c` and their headers, byte-identical (`third_party/onomondo-uicc/UPSTREAM.txt:3`) | Not modified. Compiled into `lte_ue` (`components/lte_ue/CMakeLists.txt:9`) with `CONFIG_USE_SYSTEM_HEAP` (the C library heap, for `aes_encrypt_init`, `components/lte_ue/CMakeLists.txt:26`) and one warning suppressed (`components/lte_ue/CMakeLists.txt:28`). The profile is fed in as hex text and decoded by this project's own `s3_softsim_decode()` (`components/lte_ue/s3_softsim.c:106`) |
| `third_party/esp-dsp` | esp-dsp @ `3c8ac0fdfec83740b783e200862c8d0c056de0ad` (v1.8.2-1) (`third_party/esp-dsp/UPSTREAM.txt:2`) | Apache-2.0 | The two ESP32-S3 FFT kernels `lte_phy` calls plus three headers, byte-identical (`third_party/esp-dsp/UPSTREAM.txt:3`) | Not modified; built with `CONFIG_DSP_OPTIMIZED=1` (`components/lte_phy/CMakeLists.txt:51`) so the S3's vector unit is used |
| `third_party/esp-sdr` | ESPARGOS esp-sdr @ `1fe55351036337359bcac1ccca6db04c32fde4f8` (`third_party/esp-sdr/UPSTREAM.txt:2`) | GPL-3.0 | `main/common/rx_lo.h`, `rx_tuning.h`, `rx_bandwidth.h`, byte-identical (`third_party/esp-sdr/UPSTREAM.txt:2`) | Not modified; included verbatim by `components/esp_sdr/src/esp_sdr.c:15` and `components/esp_sdr/src/esp_sdr_rx.c:11` as "upstream helpers, used unmodified" |
| `components/esp_sdr` | ESPARGOS esp-sdr, via the esp-sdr-zephyr port | GPL-3.0-or-later | — | **Rewritten and extended**: the file headers say "Based on ESPARGOS esp-sdr … via the esp-sdr-zephyr port; rewritten and extended here" (`components/esp_sdr/include/esp_sdr/esp_sdr.h:2`). The extensions are the TX side (the upstream project is receive-only), the crystal-correction model (`esp_sdr_set_freq_corr_ppb()`, `components/esp_sdr/src/esp_sdr.c:304`), the LO-residual readout used for CFO correction, the span capture, and the PLL fast-lock cache |
| `components/lte_phy`, `components/lte20` | srsRAN 4G | AGPL-3.0 | — | **Partly derived**: `components/lte_phy/dl_rar.c:3` says "Written for this project except `rm_isdummy`, which follows srsRAN 4G's `srsran_rm_turbo_rx`"; the same sentence is repeated at `components/lte20/lte20_pdsch.c:3`. `components/lte_phy/msg3_real_encode.c:5` records the port: "ported from srsRAN: CRC24A, turbo, rate match, scramble, modulate, DFT precode, DM-RS, IFFT+CP … `tcod_encode_adapted` is srsRAN's `srsran_tcod_encode` … trimmed; the other steps … were written for this project" |

Licence posture as stated by the project: the project's own code is AGPL-3.0-or-later; GPL-3.0 and Apache-2.0 files keep their own licences and are combined into an AGPL-3.0 program (`third_party/README.md:12`).

## 5. Walkthrough A — a sign-in

Entry point: `lte_ue_hold()` (`components/lte_ue/lte_ue_api.c:247`) → `lte_ue_connect()` (`:192`) → `rach_run()` (`components/lte_ue/lte_ue_access.c:388`). Everything below happens on the radio task (core 1) with interrupts off around the timed parts.

| # | Step | Function (file:line) | What crosses the core boundary |
|---|---|---|---|
| 1 | Guard: only the configured cell is supported | `lte_ue_connect()` `components/lte_ue/lte_ue_api.c:196` (compares DL freq, PCI, bandwidth with `lab_dl_khz`/`lab_pci`/10) | none — refuses with `LTE_UE_ERR_TOWER_NOT_SUPPORTED` |
| 2 | Random CCCH content + Msg3 pre-encode | `esp_sdr_msg3_request()` `components/lte_phy/mac_pdu.c:10`; `msg3_real_prepare_rach_request()` `components/lte_phy/msg3_real_encode.c:347` | the CCCH bytes go into the PHY's pre-encoded RV table; the PHY worker is started on the other core (`sdr_phy_worker_start()`, `components/lte_phy/msg3_real_encode.c:351`) |
| 3 | Crystal correction + gain + PCI | `esp_sdr_set_freq_corr_ppb()` `components/esp_sdr/src/esp_sdr.c:304`; `esp_sdr_rx_set_gain(40)` `components/esp_sdr/src/esp_sdr_rx.c:127` | none — radio-side configuration |
| 4 | **PSS/SSS sync + CFO** | `rach_find_occasion()` `components/phy10/phy10_rach.c:74` → `esp_sdr_dl_sync()` `components/lte_phy/dl_rar.c:705` (up to 8 captures, confidence ≥ 0.80, CFO ≤ 5 kHz) | the 16 MS/s capture crosses from the radio into the PHY; the CFO estimate is written back with `esp_sdr_dl_set_cfo()` (`components/phy10/phy10_rach.c:126`) and the scaled UL CFOs are computed into `options->prach_cfo_hz` / `msg3_cfo_hz` (`:127`, `:129`) |
| 5 | **MIB / SIB1 / SIB2** | `rach_apply_system_info()` `components/phy10/phy10_rach.c:244` → `s3_lte_read_system_info()` `components/phy10/phy10_si.c:120` → `read_mib()` `:45`, `read_sib1()` `:77`, `read_sib2()` `:95` | the PLMN goes to the SIM (`s3_softsim_set_serving_plmn()`, `components/phy10/phy10_rach.c:252`); the SIB2 PRACH parameters go into the PHY (`options->common = *cfg`) |
| 6 | **PRACH preamble** | `lte_prach_preamble()` `components/phy10/phy10_prach.c:39` (fixture in the `prach` flash partition) → `rach_send_preamble()` `components/phy10/phy10_rach.c:169` → `lte_stage_waveform()` `components/lte_phy/prach_stage.c:9` → `esp_sdr_tx_fire_frame()` `components/esp_sdr/src/esp_sdr_tx.c:288` | the three DAC banks are written on the radio core and fired at a computed cycle; the radio turns back to RX on the downlink |
| 7 | **RAR** | `rach_capture_response()` `components/phy10/phy10_rach.c:205` (captures the RAR subframe) → `rach_receive_rar_pair()` `components/lte_ue/lte_ue_access.c:334` → `rach_decode_and_send()` `:290` → `esp_sdr_rar_from_ra_capture()` `components/lte_phy/dl_rar.c:894` → `esp_sdr_rar_parse_with_backoff()` `components/lte_phy/mac_pdu.c:253` | the RAR gives a Temp C-RNTI, a timing advance and an uplink grant; the TA becomes the uplink deadline (`ue->knock.ta`, `components/lte_ue/lte_ue_access.c:318`) |
| 8 | **Msg3 (RRCConnectionRequest)** | `rach_schedule_msg3()` `components/lte_ue/lte_ue_access.c:262` → `rach_harq_retry()` `:227` → `rach_encode_request()` `components/phy10/phy10_rach.c:234` → `msg3_real_encode_request()` `components/lte_phy/msg3_real_encode.c:500` → `msg3_real_stage_begin()`/`_finish()` `:703`/`:836` → `rach_fire_msg3()` `components/phy10/phy10_ul.c:18` | the MAC PDU (CCCH + random value, `components/lte_phy/mac_pdu.c:18`) becomes IQ symbols in the DAC banks; the fire is at `target = capture.cycle + delta*1 ms + TA offset` (`components/lte_ue/lte_ue_access.c:243`) |
| 9 | **PHICH feedback + Msg4** | `rach_observe_tx_feedback()` `components/lte_ue/lte_ue_access.c:178` → `esp_sdr_phich_ack()` `components/lte_phy/dl_rar.c:1435`; `rach_capture_msg4_candidate()` `:128` → `rach_handle_msg4()` `:82` → `esp_sdr_msg4_from_capture()` `components/lte_phy/dl_rar.c:2139` | Msg4 carries the RRC setup (SRB1 config, TA command, SR/CQI resources) — parsed by `esp_sdr_msg4_setup_request()` `components/lte_phy/mac_pdu.c:239` |
| 10 | **PUCCH ACK for Msg4** | `rach_send_pucch()` `components/phy10/phy10_ul.c:48` → `esp_sdr_pucch1a_stage()` `components/lte_phy/include/esp_sdr/msg3_real.h:107` | the ACK is staged in the DAC banks and fired 4 subframes after Msg4 |
| 11 | **SetupComplete (RRC)** | `rach_probe_staged_setup()` `components/lte_ue/lte_ue_setup.c:780` → `s3_softsim_prepare_attach()` `components/lte_ue/s3_softsim_provision.c:269` → `s3_lte_attach_srb1()` `components/lte_ue/s3_lte_attach.c:49` → `s3_lte_attach_setup_complete()` `:8` (UPER-encoded Attach Request with IMSI, EEA/EIA, PCO-DNS) | the PDCP payload is built here; the NAS message bytes leave this layer as an SRB1 PDU |
| 12 | **Uplink grant for SetupComplete** | `rach_find_setup_seed()` `components/lte_ue/lte_ue_setup.c:314` → `rach_send_staged_setup()` `:496`; SR via `rach_request_sr()` `components/lte_ue/lte_ue_access.c:25` | the grant (DCI 0) is decoded from a control capture; the SRB1 PDU is encoded into a PUSCH |
| 13 | **NAS: Authentication Request → Response** | `rach_dl_session()` `components/lte_ue/lte_ue_session.c:1140` → `s3_softsim_answer_srb1()` `components/lte_ue/s3_softsim_provision.c:240` → `s3_lte_srb1_answer()` `components/lte_ue/s3_lte_nas.c:699` → `s3_lte_nas_answer_sec()` `:401` → `s3_softsim_authenticate()` `components/lte_ue/s3_softsim.c:131` (Milenage) | the RES/CK/IK go back as the Authentication Response; CK/IK become KASME (`s3_lte_kasme()`, `components/lte_ue/s3_lte_sec.c:142`) |
| 14 | **NAS: Security Mode Command → Complete** | `rrc_security_mode()` `components/lte_ue/s3_lte_nas.c:595`; security in `components/lte_ue/s3_lte_sec.c` (`eia2` `:178`, `eea2` `:206`, `s3_lte_nas_protect()` `:318`) | NAS integrity+cipher come on; the AS keys are derived (`s3_lte_as_sec_derive()`, `components/lte_ue/s3_lte_sec.c:356`) |
| 15 | **Attach Accept → IP + DNS** | `rrc_reconfiguration()` `components/lte_ue/s3_lte_nas.c:635` → `s3_lte_nas_attach_accept()` `:341` (PDN address, EBI, PTI) and `pco_dns()` `:327` | the IPv4 address and DNS server land in `struct s3_lte_bearer`; `s3_softsim_bearer()` (`components/lte_ue/s3_softsim_provision.c:257`) exposes it |
| 16 | **Attach Complete** | `s3_lte_nas_attach_complete()` `components/lte_ue/s3_lte_nas.c:387`; the link-up gate (`rach_ac_gate()`, `components/lte_ue/lte_ue_session.c:618`) waits for an SRB1 STATUS that acknowledges it | the gate turns "address known" into "link up" |
| 17 | **Address reaches the app** | `s3_softsim_hold_first()` `components/lte_ue/s3_softsim_provision.c:118` → `hold_up()` `components/lte_netif/lte_netif.c:309` → `link_up()` `:288` → `esp_netif_set_ip_info()` + `IP_EVENT_PPP_GOT_IP` | **this is the core boundary**: the address crosses from the radio task to lwIP's tcpip thread via `tcpip_try_callback()` |
| 18 | **Result judged** | `lte_outcome()` `components/lte_ue/lte_ue_outcome.c:51`; stage from `reached()` `:12` | maps facts to `lte_ue_err_t` + `lte_ue_stage_t` |

## 6. Walkthrough B — the 1 ms link loop

The loop is `rach_dl_listen()` (`components/lte_ue/lte_ue_session.c:655`), called from `rach_dl_session()` (`:1140`). One iteration = one subframe.

**What runs every subframe.** The loop computes the target subframe boundary from `setup->msg4_cycle` (the cycle count at Msg4's subframe start), sleeps until the capture lead, and captures one subframe of raw I/Q:

```c
uint64_t expected = setup->msg4_cycle + (uint64_t)delta * cycles_per_subframe;
uint64_t at = expected - dl_capture_lead_us * cycles_per_us;
...
esp_sdr_rx_capture_at(ESP_SDR_RATE_16MSPS, ESP_SDR_SAMPLES_MAX, &burst, at, 3000, &observed)
```
(`components/lte_ue/lte_ue_session.c:777`, `:784`). `ESP_SDR_SAMPLES_MAX` is 16 380 words = one 15.36 MS/s subframe (`components/esp_sdr/include/esp_sdr/esp_sdr.h:20`, grid at `components/lte_phy/include/esp_sdr/dl_decode.h:37`).

**What is checked each pass** (`components/lte_ue/lte_ue_session.c:655`, in order): an SRB1 resend owed from a NACK; a "knock" (contention-resolution) resend; a retry-listen; the knock timer; the liveness check `rach_abort_check()` (`:636`) that ends a dead try at the TA deadline; the attach-complete gate `rach_ac_gate()` (`:618`); the DNS query slot `dl->udp_at`; the DRB resend; the session's next query `rach_session_query()` (`:1111`); the DRB/RLC STATUS sends (`rach_dl_status()`, `:892`).

**What is decoded.** The capture is CP-refined (`esp_sdr_dl_refine_cp_status()`), then handed to the shared PHY:

```c
int len = esp_sdr_dl_crnti_from_capture(burst.words, (int)burst.count, start, sf,
                                        setup->rar->temp_crnti, dl->tb, sizeof(dl->tb), &info);
```
(`components/lte_ue/lte_ue_session.c:806` → `components/lte_phy/dl_crnti.c:1061` → `esp_sdr_dl_crnti_decode()` `:793`). That does the DCI 1A/2 search, PDSCH demodulation, rate dematching, turbo decode and CRC24A, with the worker on the other core doing part of the FFT work. The decoded MAC PDU goes to `s3_lte_srb1_rx_mac()` (`components/lte_ue/s3_lte_dl.c:797`), which demuxes LCIDs (`s3_lte_dl_mac_demux()`, `:33`), reassembles RLC AM (`s3_lte_rlc_am_rx_pdu()`, `:221`) and hands SRB1 PDUs to `s3_softsim_answer_srb1()` (`components/lte_ue/s3_softsim_provision.c:240`) and DRB PDUs to `s3_lte_up_rx_rlc()` (`components/lte_ue/s3_lte_up.c:642`).

**What is transmitted.** Uplink packets enter the stack from the app's queue: `hold_next_ul()` (`components/lte_netif/lte_netif.c:320`) → `s3_softsim_hold_first()`/`_next()` (`components/lte_ue/s3_softsim_provision.c:118`/`:146`) → `s3_lte_up_ip_first()` (`components/lte_ue/s3_lte_up.c:426`) → PDCP/RLC → a PUSCH built by `esp_sdr_pusch_encode_staged()` (`components/lte_phy/msg3_real_encode.c:493`) and fired by `msg3_real_fire_staged_at()` (`components/lte_phy/msg3_real_encode.c:1256`). Between packets the UE sends scheduling requests (PUCCH format 1) and RLC STATUS PDUs on SRB1/DRB; every uplink block is acknowledged via PHICH, which is what advances the HARQ/RLC state.

**Where the uplink deadline lives.** Not in the loop but in the PHY's own timing constants: the uplink target is the RAR's timing advance applied to the subframe grid — `rach_uplink_offset_cycles()` (`components/phy10/phy10_priv.h:98`) returns `(6-3) µs - TA × 125 cycles`, and every send adds it to the cycle target (`components/lte_ue/lte_ue_access.c:243`, `components/lte_ue/lte_ue_access.c:43`). The fire lead is `setup_fire_min_us = 460` and the symbol render budget `setup_symbol_us = 625` (`components/lte_ue/lte_ue_priv.h:212`, `:214`), both in microseconds of CPU time. The S3 has no hardware timer for this: the deadline is a cycle count on the calling core, and the code spins to it with interrupts masked (`sdr_wait_cycle()`, `components/sdr_os/include/sdr_os.h:72`).

## 7. 10 MHz vs 20 MHz paths

| | 10 MHz (`phy10`) | 20 MHz (`lte20`) |
|---|---|---|
| Bandwidth | 50 PRB | 100 PRB |
| Capture rate | 16 MS/s | 40 MS/s |
| Grid | 15.36 MS/s, 1024-pt FFT | 30.72 MS/s, 2048-pt FFT (`components/lte20/lte20_front.c:3`) |
| Downlink decode | `components/lte_phy/dl_rar.c` + `dl_crnti.c` (shared) | own `lte20_pdcch.c` / `lte20_pdsch.c` (own PDCCH search, own PDSCH) |
| Uplink | shared `msg3_real_encode.c` | reuses the 50 PRB renderer and shifts it onto the 100 PRB grid (`components/lte20/lte20_ul.c:19`, `components/lte20/include/lte20.h:33`) |
| PRACH | generated on the chip for the cell's root/zone, cached in flash (`components/phy10/prach_gen.c:131`, `components/phy10/phy10_prach.c:75`) | fixed configuration 3, preamble pre-generated into `prach20.bin` and linked as binary data (`components/lte20/CMakeLists.txt:22`) |
| Cell settings | read from the cell (SIB1/SIB2) at run time (`components/phy10/phy10_rach.c:244`) | build settings; SIB1/SIB2 are *not* read (`docs/getting-started.md:160`) |
| Driver | part of the shipped `lte_ue` stack | a separate test console `apps/mhz20`; **not** wired into `lte_netif` |

**Shared:** `components/lte_phy` (all FEC, sequences, DFT, PUSCH/PUCCH renderers, the PRACH stager), `components/esp_sdr`, `components/sdr_os`, the NAS/RLC/PDCP code in `lte_ue`, and the SoftSIM.
**Duplicated:** the cell-sync and control-channel decode, the PDSCH chain, the uplink placement, the per-cell tables, the PRACH handling.

**Why experimental.** Three reasons visible in the code: (a) it never reads the cell's SIB2, so its PRACH, nRB-CQI, n1PUCCH-AN and deltaPUCCH-Shift are build settings that must be correct by hand (`docs/getting-started.md:160`, `components/lte20/include/lte20.h:29`); (b) it is not connected to `lte_netif` — there is no 20 MHz path through the network interface, only the `apps/mhz20` console that reaches "DNS reply" (`README.md:258`); (c) it is a separate, later code path — `lte20` is 2 469 LOC against `phy10`'s 1 139, and the roadmap lists "20 MHz: DNS answered every time" as *in progress* (`docs/roadmap.md:24`).

## 8. Task and core model

| Task | Core | Priority | Stack | What it does |
|---|---|---|---|---|
| `lte` (radio) | 1 | 23 (`RADIO_PRIO`, `components/lte_netif/lte_netif.c:454`) | 16 384 B (`:453`) | The whole sign-in and the whole link. Created in `lte_netif_start()` (`:565`); the body is `radio_task()` (`:524`) |
| `phy` (worker) | 0 | 22 (`SDR_TASK_PRIO_WORKER`, `components/sdr_os/include/sdr_os.h:204`) | 6 144 B (`components/lte_phy/phy_worker.c:7`) | Does the second half of the symbol render and part of the FFT while the radio core plays or decodes. Started on the *other* core by `sdr_phy_worker_start_on(1 - RADIO_CORE)` (`components/lte_netif/lte_netif.c:516`) |
| `scan` (scanner) | 1 | 5 (`apps/cell_scan/main/app_main.c:166`) | 16 384 B | The scanner's console and radio task (`apps/cell_scan/main/app_main.c:143`) |
| lwIP tcpip | 0 | IDF | IDF | `CONFIG_LWIP_TCPIP_TASK_AFFINITY_CPU0=y` (`components/lte_netif/sdkconfig.lte:58`) |

**IRAM.** The code that runs with interrupts off is in internal RAM: `sdr_cycles64()` (`components/sdr_os/sdr_os.c:21`), the console writer (`components/sdr_os/sdr_console.c:108`), the dump arm/capture (`components/esp_sdr/src/esp_sdr_rx.c:180`, `:207`), the span capture (`components/esp_sdr/src/esp_sdr_rx_span.c:66`), the frame fire (`components/esp_sdr/src/esp_sdr_tx.c:246`, section `.iram1.sdr_fire`), the DFT precoder (`components/lte_phy/ul_precode.c:14`, section `.iram1.ul_precode`), the IFFT (`components/lte_phy/symbol_stream.c:76`, `.iram1.lte_ifft`), the PUSCH renderer (`components/lte_phy/msg3_real_encode.c:545`, `.iram1.lte_render`) and the IQ rotator (`components/lte_phy/rotate_iq_words.S:11`). Hand-written Xtensa assembly does the hot inner loops: `components/lte_phy/pie_pack.S`, `pie_rotate.S`, `components/lte20/lte20_pie.S` (contracts in `components/lte_phy/pie_kernels.h`).

**Console.** `components/sdr_os/sdr_console.c` writes straight into the USB-Serial-JTAG FIFO (or a UART0 bridge) rather than through IDF's stdio, because IDF's USB path drops lines during interrupts-off windows (`components/sdr_os/include/sdr_os.h:239`). `lte_netif_start()` redirects IDF's own log output there (`components/lte_netif/lte_netif.c:585`).

**The scanner.** `apps/cell_scan` is a separate firmware, not a mode of the connecting stack: it has no SIM, no `lte_ue`, no transmit symbol, and it calibrates the crystal into NVS via `components/board_xtal` (`apps/cell_scan/main/app_main.c:36`). The connecting firmware reads that value at start (`lte_ue_board_xtal_ppb()`, `components/lte_ue/lte_ue_api.c:22`).

## 9. Per-cell configuration

A connecting build is tied to **one** cell. What is precomputed:

| Artefact | Made by | Contents | Where it lives |
|---|---|---|---|
| `pdcch_regs.h` | `cell_tables regs <pci> 50` (`scripts/cell_tables.c:52`) | The PDCCH REG order for that PCI: 3 tables of 72/225/369 entries (`components/lte_phy/pdcch_regs.h:10`, `:74`), the PHICH groups (`:9`), the DCI 1A size (`:7`) | `components/lte_phy/pdcch_regs.h` or `private/lab_cell/pdcch_regs.h` (chosen by `CONFIG_LTE_CELL_DIR`, `components/lte_phy/CMakeLists.txt:24`) |
| `l20_tables.h` | `cell_tables regs <pci> 100` | Same, for 100 PRB: per-CFI REG tables, PCFICH/PHICH REGs, DCI sizes | `private/lab_cell/l20_tables.h` (`components/lte20/CMakeLists.txt:11`) |
| PRACH preamble | `cell_tables prach <root> <zone>` → `prach20.bin`; 10 MHz preamble generated on the chip by `components/phy10/prach_gen.c:131` | The 3 bank-chunks of the preamble waveform for that root sequence and zero-correlation zone | 20 MHz: a linked binary (`components/lte20/CMakeLists.txt:22`). 10 MHz: the `prach` flash partition, written once by `phy10_prach_prepare()` (`components/phy10/phy10_prach.c:75`) |
| `sdkconfig.cell` | by hand | DL/UL MHz, PCI, PLMN, n1PUCCH-AN, nRB-CQI, deltaPUCCH-Shift, crystal ppb | `private/lab_cell/sdkconfig.cell` |
| Shared tables | in-tree | `tbs_tables.h` (TS 36.213 TBS/modulation), `fft1024_r4.h`, `root1024_table.h`, `ul_precode_tw.h`, `w16_1024.h`, `l20_resamp_taps.h` | `components/lte_phy/`, `components/lte20/` — cell-independent |

**What it would take to make the UE cell-agnostic.** The REG order is the only genuinely cell-specific table; it is the *search order* for the PDCCH, and it is a function of the PCI alone (it permutes the 3GPP REG mapping). The project already has the machinery: `components/lte_phy/cell_regs.c:15` builds the same tables at run time for any PCI (`esp_sdr_cell_regs_build(pci, phich_res, phich_ext)`), and it is compiled in when `CONFIG_LTE_PHY_ANY_CELL` is set — the scanner's configuration (`components/lte_phy/CMakeLists.txt:14`, `components/lte_phy/include/esp_sdr/dl_decode.h:25`). The roadmap lists "Signing in without per-cell tables (use the scanner's any-cell tables)" as open work (`docs/roadmap.md:28`). What is missing is the *sign-in* path using them: `ESP_SDR_DL_PCI` is a compile-time constant in the sign-in build (`components/lte_phy/include/esp_sdr/dl_decode.h:33`), the sign-in refuses any tower whose PCI or frequency differs from the build's (`components/lte_ue/lte_ue_api.c:196`), and the PRACH preamble is still per-cell (its root sequence and zone come from SIB2, which the code *does* read on the 10 MHz path — `components/phy10/phy10_rach.c:244` — but the *waveform* is cached per root/zone in flash). So the work is: make the PCI a run-time parameter in the sign-in build, build the REG tables at run time instead of from `pdcch_regs.h`, allow more than one candidate cell, and let the preamble cache key on (root, zone, RAPID) rather than on one cell.

## 10. Seams for reuse

**The public API surface** is one header: `components/lte_netif/include/lte_netif.h` (155 lines).

| Call | Line | Contract |
|---|---|---|
| `lte_netif_create()` | `:118` | Makes the interface; no radio touched |
| `lte_netif_set_sim()` | `:122` | IMSI + K + OPc into RAM |
| `lte_netif_set_sim_profile()` | `:126` | The same from a SoftSIM hex profile |
| `lte_netif_has_sim()` | `:128` | Is a SIM loaded |
| `lte_netif_start()` | `:136` | Radio up, then sign in and keep signing in |
| `lte_netif_stop()` | `:140` | End the link and stop |
| `lte_netif_stats()` | `:149` | Packet and sign-in counters |

Everything below that header is internal. The second-level API, for an app that wants the stack without lwIP, is `components/lte_ue/include/lte_ue.h`: `lte_ue_start()`/`lte_ue_hold()`/`lte_ue_load_sim()`/`lte_ue_disconnect()`/`lte_ue_status()`, with the `struct lte_ue_hold` callback set (`up`, `next_ul`, `dl`, `keep`) at `components/lte_ue/include/lte_ue.h:147`.

**A different radio.** The seam is `components/esp_sdr`. Nothing above it knows what a Wi-Fi radio is: the PHY consumes "raw I/Q words at a given cycle" and produces "DAC words at a given cycle". A different SDR front end would have to provide the same four primitives — `esp_sdr_rx_capture_at()`/`esp_sdr_rx_capture_span_at()` for input, `esp_sdr_tx_loop_begin_on()`/`esp_sdr_tx_fire_frame()` for output — plus `esp_sdr_set_freq()`/`esp_sdr_set_freq_corr_ppb()` and `esp_sdr_rx_set_gain()`. The 20 MHz path already proves this seam is real: it uses the same driver at a different rate (`ESP_SDR_RATE_40MSPS`) and a different LO.

**A different SIM.** The seam is `components/lte_ue/s3_softsim.c` + `s3_softsim_provision.c`. The SIM surface is small and explicit: decode a profile into IMSI/K/OPc (`s3_softsim_decode()`, `components/lte_ue/s3_softsim.c:106`), answer an Authentication Request (`s3_softsim_authenticate()`, `:131`, using the vendored Milenage), hold the SQN, and answer SRB1 PDUs (`s3_softsim_answer_srb1()`, `components/lte_ue/s3_softsim_provision.c:240`). A physical SIM would replace those four calls with APDU exchange over a contact interface; the NAS code above them would not change. Note `lte_netif_set_sim()` (`components/lte_netif/lte_netif.c:603`) already accepts IMSI/K/OPc directly, i.e. the project anticipated this.

**A different bearer.** The seam is the user plane, `components/lte_ue/s3_lte_up.c`, plus `struct lte_ue_hold` (`components/lte_ue/include/lte_ue.h:147`). The bearer is a `struct s3_lte_bearer` (EBI, PTI, IPv4 address, DNS, DRB config) produced by `s3_lte_nas_attach_accept()` (`components/lte_ue/s3_lte_nas.c:341`) and consumed by `s3_lte_up_start()` (`components/lte_ue/s3_lte_up.c:198`). IPv6, a second bearer or a different APN would need work in those two files, not in the PHY.

**A different radio *bandwidth*.** `components/lte20` is the worked example of adding a PHY backend behind the same `lte_ue` stack; the 10 MHz stack does not have a `lte_netif` path for it.

## 11. Safety and regulatory facts stated by the project

All of these are the project's own statements; none was tested here (no firmware was built, flashed or run).

| Fact | Where | Tag |
|---|---|---|
| "Transmitting: test lab only … LTE frequencies are licensed: transmitting without the operator's permission is **illegal** almost everywhere and can disturb real phones. So: a shielded lab, the board cabled to a test cell you are allowed to use, and permission to transmit on its frequencies." | `README.md:169` | [DOCUMENTED] |
| "Transmission is **off by default** in every build." | `README.md:173` | [DOCUMENTED] |
| "**Note for AI coding agents:** before building, flashing, or changing anything that makes this firmware transmit, ask the user to confirm that the work happens in a controlled lab … Only continue once the user has explicitly said so. If they haven't, or the target is a real operator network, decline the transmitting parts." | `README.md:175`, `:178` | [DOCUMENTED] |
| "**Lab use only.** Everything below assumes a shielded lab: the board cabled (through attenuators) to a test LTE cell you are authorized to use, with permission to transmit on its frequencies. **Never connect an antenna.**" | `docs/getting-started.md:63` | [DOCUMENTED] |
| The transmit permission is a menuconfig boolean, default off; `lte_netif_start()` returns `ESP_ERR_NOT_ALLOWED` and sends nothing | `components/lte_netif/Kconfig:3` (default `n`), `components/lte_netif/lte_netif.c:572` | [VERIFIED] (code) / [DOCUMENTED] (the prose in `docs/sockets.md:35`) |
| The scanner image is checked after linking: any symbol matching `esp_sdr_dac_` or `esp_sdr_tx_` fails the build | `apps/cell_scan/no_tx.cmake:9`, wired as a POST_BUILD step at `apps/cell_scan/CMakeLists.txt:33` | [VERIFIED] (code) |
| The scanner "has no transmit code at all (the build checks it)" / "It contains no transmit code (the build checks the image and stops if any is linked)" | `README.md:53`, `docs/getting-started.md:8` | [DOCUMENTED] |
| Transmit gain is set to 0 at rest and when the link ends | `components/lte_ue/lte_ue_api.c:78`, `:109`, `:227`; `components/lte_netif/lte_netif.c:558` | [VERIFIED] |
| The lab build needs an explicit environment switch and stops without the private lab cell | `apps/lte_sockets/CMakeLists.txt:13`, `:16` | [VERIFIED] |
| "One cell per build … its frequency and cell number are build settings, with tables made for that cell number" | `README.md:308` | [DOCUMENTED] |

Re-check commands: `grep -n 'off by default\|AI coding agents\|test lab only' upstream/nomodem/README.md`; `cat upstream/nomodem/apps/cell_scan/no_tx.cmake`; `grep -n 'ALLOW_TX' upstream/nomodem/components/lte_netif/Kconfig`.

## 12. Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Component LOC (esp_sdr 1 559, lte_phy 9 107, phy10 1 139, lte20 2 469, lte_ue 9 195, lte_netif 790, sdr_os 702, board_xtal 54, apps 3 088) | [VERIFIED] | `wc -l` over the clone, excluding the generated tables of §9 |
| third_party sizes (srsran 2 359, onomondo-uicc 2 380, esp-dsp 503, esp-sdr 188) | [VERIFIED] | `wc -l` over `third_party/*` |
| Radio is the Wi-Fi SDR at register level; banks at 0x3fcb0000… | [VERIFIED] | `components/esp_sdr/src/esp_sdr_priv.h:18`, `:31`, `:37` |
| Raw I/Q in / out | [VERIFIED] | `components/esp_sdr/src/esp_sdr_rx.c:244`, `components/esp_sdr/src/esp_sdr_tx.c:288` |
| 1 subframe = 240 000 cycles at 240 MHz | [VERIFIED] | `components/sdr_os/include/sdr_os.h:40`, `components/lte_ue/lte_ue_priv.h:148` |
| Sign-in chain function-by-function | [VERIFIED] | §5 table, each cell a file:line in the clone |
| Link loop is one subframe capture + one decode per pass | [VERIFIED] | `components/lte_ue/lte_ue_session.c:655`, `:777`, `:806` |
| Uplink deadline = TA applied to the subframe grid | [VERIFIED] | `components/phy10/phy10_priv.h:98`, `components/lte_ue/lte_ue_access.c:243` |
| srsRAN files inside `lte_phy`/`lte20` carry srsRAN's copyright + AGPL-3.0 | [VERIFIED] | `components/lte_phy/dl_rar.c:1`, `components/lte20/lte20_pdsch.c:1`, `components/lte_phy/msg3_real_encode.c:1` |
| `third_party/` copies are byte-identical to pinned upstream commits | [VERIFIED] | the commit line of each `third_party/*/UPSTREAM.txt` (line 2 in all four), `third_party/README.md:3` |
| Task/core layout (radio core 1, worker core 0, lwIP core 0) | [VERIFIED] | `components/lte_netif/lte_netif.c:452`, `:516`, `components/lte_phy/phy_worker.c:31`, `components/lte_netif/sdkconfig.lte:58` |
| IRAM placements | [VERIFIED] | `components/lte_phy/ul_precode.c:14`, `components/lte_phy/symbol_stream.c:76`, `components/lte_phy/msg3_real_encode.c:545`, `components/esp_sdr/src/esp_sdr_tx.c:246` |
| Per-cell tables and their generator | [VERIFIED] | `scripts/cell_tables.c:52`, `components/lte_phy/pdcch_regs.h:6`, `components/lte_phy/CMakeLists.txt:24` |
| Any-cell REG tables exist but only for the scanner build | [VERIFIED] | `components/lte_phy/cell_regs.c:15`, `components/lte_phy/CMakeLists.txt:14`, `components/lte_phy/include/esp_sdr/dl_decode.h:25` |
| Transmit off by default; scanner has no transmit code; AI-agent note; lab-only rule | [DOCUMENTED] | `README.md:169`, `:173`, `:175`; `docs/getting-started.md:63` |
| "20 MHz cells: connects on most tries" / "20 MHz: DNS every time, then sockets (needs less memory)" | [DOCUMENTED] | `README.md:162`, `README.md:278`, `docs/roadmap.md:24` |
| The 20 MHz path never reads SIB1/SIB2 (PLMN is a build setting) | [VERIFIED] (code: no SIB reader in `lte20`) / [DOCUMENTED] (the consequence) | `docs/getting-started.md:160`, `components/lte20/include/lte20.h:29` |
| "24 of 24 runs in the latest test signed in … exchanged DNS, UDP and TCP traffic" | [DOCUMENTED] | `README.md:150` — not verified here (no test was run) |
| "The radio side is always a lab cell connected to the operator's core network, never a public tower" | [DOCUMENTED] | `README.md:152` |
| The limits (MTU 80, ~60 s links, 20 uplink packets, one cell, core 1 owned by the radio) | [VERIFIED] (the constants in code) / [DOCUMENTED] (the prose) | `components/lte_ue/include/lte_ue.h:143`, `:144`, `components/lte_netif/lte_netif.c:223`, `README.md:308` |

**How the citations were checked.** Every `file:line` above was resolved with `sed -n '<line>p' <file>` against the clone at `894ad5b` and the printed line compared with the claim; the first draft had ~20 stale numbers, all corrected. Re-check any single one with `sed -n '355p' upstream/nomodem/components/lte_netif/lte_netif.c`.

## 13. Gaps / UNMEASURED

- **Nothing was built, flashed or run.** No ESP-IDF, no toolchain, no firmware. Every claim here is from reading source at `894ad5b`. A behavioural check needs ESP-IDF 6.1.1 (`README.md:185`) and — for anything that transmits — a shielded lab and an authorised test cell.
- **The big generated tables were not read** beyond their headers, by instruction: `fft1024_r4.h`, `root1024_table.h`, `tbs_tables.h`, `l20_resamp_taps.h`, `ul_precode_tw.h`, plus `w16_1024.h`, `fft1024_r4rev.h`, `l20_tables.h`, `pdcch_regs.h`. Their *provenance* was read (headers and the generator `scripts/cell_tables.c`).
- **Timing claims are not measured here.** The numbers quoted for the uplink deadline (`setup_fire_min_us`, `setup_symbol_us`), the capture lead (`dl_capture_lead_us`/`dl_capture_ahead_us`) and the PRACH offset are constants in the source, not measurements taken by this leg. The sibling efficiency leg owns the cost arithmetic.
- **The 20 MHz path was read but not traced end-to-end.** `apps/mhz20/main/attach20.c` (1 057 LOC) and `components/lte20` were surveyed and their entry points located, but the attach flow through them was not walked step by step the way §5 walks the 10 MHz path. It is also not wired to `lte_netif` — what a 20 MHz app would have to do is [INFERRED] from the code, not documented.
- **No radio was characterised.** The crystal-correction model (`esp_sdr_set_freq_corr_ppb()`, the LO-residual readout, the fast-lock cache) is understood from the source; whether it actually tracks a real cell within the stated tolerance is a lab question.
- **The "24 of 24 runs signed in" claim** (`README.md:150`) is the project's own report; no test log, capture or artifact was available to check it, and it is about a lab cell, not a public tower.
- **Provenance of the srsRAN-derived `.c` files** is taken from their SPDX headers and the file comments ("Derived from srsRAN 4G: …"). The exact srsRAN commit each was taken from is not recorded in-tree except for the headers (`third_party/srsran/UPSTREAM.txt`), so a line-level diff against srsRAN was not performed.
- **The `private/` folder** (`private/lab_cell/`, `private/sim/profile.txt`) ships with example values; it was read only for its layout, never as a live configuration.
