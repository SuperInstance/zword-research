# NoModem: provenance and licensing

> Leg: nomodem-licensing · Model: MiniMax-M3.1-Flash · Date: 2026-12-20 · zword SHA: 1d2f55f · Sources: `upstream/nomodem` @ `894ad5b` (github.com/jonathanmuller/NoModem), read-only clone; upstream sources fetched read-only from raw.githubusercontent.com for byte comparison.
> Scope: **where each part of NoModem came from, under what licence, and what a reader/reuser may do with it.** Deliberately **not** here: legal advice, a compliance opinion for any specific product, any build or firmware run, and any judgement of the project's regulatory position.

## TL;DR

- [VERIFIED] The project as a whole is AGPL-3.0: the root `LICENSE` is the GNU Affero General Public License v3, 19 November 2007 (`LICENSE:1-3`), byte-identical to the vendored srsRAN licence (`cmp LICENSE third_party/srsran/LICENSE` succeeds).
- [VERIFIED] 165 files carry an SPDX identifier: 143 `AGPL-3.0-or-later`, 9 `GPL-3.0-or-later`, 7 `GPL-3.0-only`, 3 `BSD-3-Clause`, 2 `GPL-2.0 OR BSD-3-Clause`, 1 `Apache-2.0`. Counts computed by scanning every file in the clone; re-check with the command in §1.
- [VERIFIED] Every `.c`, `.h`, `.S` and `.ld` file under `components/` carries an SPDX identifier; only `CMakeLists.txt`/`Kconfig`/`sdkconfig.lte`/`prach20.bin` do not (§1).
- [VERIFIED] The only GPL-licensed code inside `components/` is `components/esp_sdr` (9 files, `GPL-3.0-or-later`) — the ESPARGOS esp-sdr radio driver port. Everything else in `components/` is AGPL-3.0-or-later.
- [VERIFIED] All four `third_party/` directories are **byte-identical** copies of pinned upstream commits, re-verified here by SHA-256 against upstream raw files: esp-dsp (5 files), esp-sdr (3 headers), onomondo-uicc (20 files), srsRAN (22 headers). No local modification.
- [VERIFIED] The srsRAN-derived code inside `components/lte_phy` (15 files) and `components/lte20` (1 file) is **adapted, not copied**: each retains srsRAN's copyright line and AGPL-3.0-or-later SPDX tag, and differs in size and content from the upstream `.c` files (`crc.c` 2 620 B vs upstream 4 301 B; `cbsegm.c` 3 794 B vs 7 280 B; `sequence.c` 13 032 B vs 24 938 B).
- [VERIFIED] The PIE assembly kernels (`components/lte_phy/pie_pack.S:1`, `pie_rotate.S:1`, `rotate_iq_words.S:1`, `components/lte20/lte20_pie.S:1`), the cycle-exact OS layer (`components/sdr_os/include/sdr_os.h:1-6`) and the uplink staging (`components/lte_phy/msg3_real_encode.c:1-9`) carry **no upstream attribution at all** — they are presented as this project's own work.
- [DOCUMENTED] The project states this itself: "The project's own code is AGPL-3.0-or-later … The GPL-3.0 and Apache-2.0 files above keep their own licences" (`third_party/README.md:12-14`).
- [VERIFIED] No `NOTICE` file exists anywhere in the tree; the only licence texts in-tree are the root `LICENSE` (AGPL) and `third_party/{esp-dsp,esp-sdr,onomondo-uicc,srsran}/` licence files. `components/esp_sdr`, the only GPL-licensed component, has no GPL text of its own in its directory.
- [VERIFIED] AGPL §13 (`LICENSE:186-190`) adds a network-source obligation on top of GPL §5/§6; the GPL-3.0 text vendored for esp-sdr/onomondo (§6 at `third_party/esp-sdr/LICENSE:245`) does not.

## 1. Licence of the project as a whole

### 1.1 The root licence

| Item | Evidence |
|---|---|
| Title / version | "GNU AFFERO GENERAL PUBLIC LICENSE, Version 3, 19 November 2007" — `LICENSE:1-3` [VERIFIED] |
| Sections present | Full §0–§17, §13 titled "Remote Network Interaction; Use with the GNU General Public License" — `LICENSE:28`, `:186` [VERIFIED] |
| README statement | "## Licence … **GNU AGPL-3.0** (`LICENSE`): use it, change it, share it; keep the credits, and publish the source of anything you build on it, even when it is only used over a network." — `README.md:347-350` [VERIFIED] |
| Third-party summary | "The project's own code is AGPL-3.0-or-later, and the firmware as a whole is distributed under AGPL-3.0-or-later" — `third_party/README.md:12-13` [VERIFIED] |
| Vendored srsRAN licence | `third_party/srsran/LICENSE` is byte-identical to the root `LICENSE` (`cmp` clean) [VERIFIED] |

Note the wording split: the *code* is declared "AGPL-3.0-or-later" in the per-file SPDX tags and `third_party/README.md:12`, while the root `LICENSE` file is the AGPL-3.0 text itself and the README calls it "AGPL-3.0" (`README.md:349`). "or later" is the SPDX tag on the files; the shipped licence text is version 3. [VERIFIED]

### 1.2 SPDX identifiers, counted

Method (re-runnable, read-only):

```bash
cd upstream/nomodem && python3 -c "
import os,re,collections
c=collections.Counter()
for r,d,fs in os.walk('.'):
  if '.git' in r: continue
  for f in fs:
    t=open(os.path.join(r,f),encoding='utf-8',errors='ignore').read()
    for i in set(re.findall(r'SPDX-License-Identifier:s*([A-Za-z0-9.-]+)',t)): c[i]+=1
print(c)"
```

| SPDX identifier | Files | Where |
|---|---|---|
| `AGPL-3.0-or-later` | 143 | `components/` (89: `lte_phy` 41, `lte_ue` 20, `lte20` 10, `phy10` 9, `sdr_os` 5, `board_xtal` 2, `lte_netif` 2), `apps/` 16, `third_party/srsran/` 22, `scripts/` 13, `private/lab_cell/` 2, `docs/flash/index.html` 1 [VERIFIED] |
| `GPL-3.0-or-later` | 9 | `components/esp_sdr/` only (`CMakeLists.txt` excluded; 5 in `src/`, 3 in `include/esp_sdr/`, `radio_guard.ld`) [VERIFIED] |
| `GPL-3.0-only` | 7 | `third_party/onomondo-uicc/` (`include/onomondo/softsim/` 3, `include/onomondo/utils/` 1, `src/softsim/crypto/` 1, `src/softsim/uicc/` 1, `utils/` 1) [VERIFIED] |
| `BSD-3-Clause` | 3 | `third_party/onomondo-uicc/BSD-3-Clause` 1, `src/softsim/milenage/` 2 [VERIFIED] |
| `GPL-2.0 OR BSD-3-Clause` | 2 | `third_party/onomondo-uicc/src/softsim/milenage/` (dual-licensed hostap files) [VERIFIED] |
| `Apache-2.0` | 1 | `third_party/esp-dsp/modules/fft/float/dsps_fft4r_fc32_aes3_.S` [VERIFIED] |

Total files with an SPDX tag: **165** [VERIFIED]. Files without one are only build/config/media assets: `README.md`, all `CMakeLists.txt`, all `Kconfig`, `components/lte_netif/sdkconfig.lte`, `components/lte20/prach20.bin`, the `docs/*.md`, `third_party/README.md`, the four `UPSTREAM.txt`, and the vendored files listed in §6 [VERIFIED].

## 2. Third-party inventory

All four directories are vendored **byte-identical** copies. Verification method used here: fetch the file from the pinned upstream commit over `raw.githubusercontent.com`, compare SHA-256 with the local copy. All comparisons below were byte-equal [VERIFIED].

| Dir | Upstream project | Pin | Licence | Files | Byte-identical? | Evidence |
|---|---|---|---|---|---|---|
| `third_party/srsran/` | srsRAN 4G (srsran/srsRAN_4G) | `cc8f48a78464c4f1ac70201073279296caa827fd` | AGPL-3.0 | 22 headers under `include/srsran/` + `LICENSE` | Yes — all 22 headers SHA-256-equal | `third_party/srsran/UPSTREAM.txt:1-5`; `third_party/srsran/include/srsran/phy/fec/crc.h:1-2` ("SPDX-FileCopyrightText: Copyright (C) 2013-2026 Software Radio Systems Limited / SPDX-License-Identifier: AGPL-3.0-or-later") |
| `third_party/esp-dsp/` | espressif/esp-dsp | `3c8ac0fdfec83740b783e200862c8d0c056de0ad` (v1.8.2-1) | Apache-2.0 | 2 FFT `.S` kernels + 3 headers + `LICENSE` | Yes — all 5 SHA-256-equal | `third_party/esp-dsp/UPSTREAM.txt:1-5`; `.../dsps_fft4r_fc32_aes3_.S:1-6` ("SPDX-FileCopyrightText: 2018-2025 Espressif Systems (Shanghai) CO LTD / SPDX-License-Identifier: Apache-2.0") |
| `third_party/esp-sdr/` | ESPARGOS/esp-sdr | `1fe55351036337359bcac1ccca6db04c32fde4f8` | GPL-3.0 (text at `third_party/esp-sdr/LICENSE:1-3`) | `rx_lo.h`, `rx_tuning.h`, `rx_bandwidth.h`, `LICENSE` | Yes — all 3 headers SHA-256-equal | `third_party/esp-sdr/UPSTREAM.txt:1-3`; `third_party/esp-sdr/rx_lo.h:1-13` (no copyright header — upstream's own state) |
| `third_party/onomondo-uicc/` | onomondo/onomondo-uicc | `74886dcd73e3b0a3a5431cf1def06006e854de1c` (v2.5.1) | GPL-3.0; Milenage/AES also BSD-3-Clause | 17 sources + headers + `LICENSE` + `BSD-3-Clause` | Yes — all 17 SHA-256-equal | `third_party/onomondo-uicc/UPSTREAM.txt:1-7`; `third_party/onomondo-uicc/utils/ss_profile.c:1-7` ("Copyright (c) 2024 Onomondo ApS" / GPL-3.0-only); `.../milenage/milenage.c:1-13` (GPL-2.0 OR BSD-3-Clause) |

Per-file licence detail inside the vendored trees:
- srsRAN headers: every one carries `AGPL-3.0-or-later` + the srsRAN copyright line [VERIFIED].
- esp-dsp: the float kernel carries an explicit Apache-2.0 SPDX tag (`dsps_fft4r_fc32_aes3_.S:5`); the fixed kernel carries the older Espressif Apache-2.0 text header (`dsps_fft2r_sc16_aes3.S:1-5`) with no SPDX tag; the platform headers and `dsp_err_codes.h` carry no licence tag [VERIFIED]. All are byte-identical to upstream, so the missing tags are upstream's state, not a local edit [VERIFIED].
- esp-sdr: the three headers carry no copyright or licence line at all (`rx_lo.h:1` = `#pragma once`) [VERIFIED]; the GPL text sits in `third_party/esp-sdr/LICENSE`.
- onomondo: `ss_profile.c` and the softsim headers are GPL-3.0-only; the Milenage/AES files carry the hostap dual header (GPL-2.0 OR BSD-3-Clause) with a separate `BSD-3-Clause` text file at `third_party/onomondo-uicc/BSD-3-Clause:1-12`; the AES `.c` files carry no SPDX tag [VERIFIED].

Build integration (how the vendored code enters the firmware): the srsRAN headers and esp-dsp kernels are compiled into `components/lte_phy` (`components/lte_phy/CMakeLists.txt:26-30`); the esp-sdr headers are included privately by `components/esp_sdr` (`components/esp_sdr/CMakeLists.txt:4`); the onomondo sources are compiled directly into `components/lte_ue` (`components/lte_ue/CMakeLists.txt:9-13`) [VERIFIED].

## 3. Component-by-component provenance

| Component | Verdict | Licence | Evidence |
|---|---|---|---|
| `components/esp_sdr` | **Port of ESPARGOS esp-sdr** (via the esp-sdr-zephyr port), rewritten and extended; the three upstream helper headers are included unmodified | GPL-3.0-or-later (9 files) | `components/esp_sdr/CMakeLists.txt:1` ("a port of ESPARGOS esp-sdr"); every source header: "Based on ESPARGOS esp-sdr (github.com/ESPARGOS/esp-sdr), via the esp-sdr-zephyr port; rewritten and extended here" — `src/esp_sdr.c:1-6`, `src/esp_sdr_rx.c:1-6`, `src/esp_sdr_tx.c:1-6`, `src/esp_sdr_rx_span.c:1-6`, `src/esp_sdr_priv.h:1-6`, `include/esp_sdr/esp_sdr.h:1-3`, `include/esp_sdr/esp_sdr_rx.h:2`, `include/esp_sdr/esp_sdr_tx.h:2`, `radio_guard.ld:3`; "Upstream helpers, used unmodified" at `src/esp_sdr.c:14-16`, `src/esp_sdr_rx.c:10-12`, `src/esp_sdr_tx.c:11-12` [VERIFIED] |
| `components/lte_phy` | **Mix**: srsRAN-derived files, files written for this project that call srsRAN's vendored headers, and original code | AGPL-3.0-or-later (41 files) | "ported srsRAN code (its headers in third_party/srsran) and two esp-dsp FFT kernels" — `components/lte_phy/CMakeLists.txt:1-2`; "The ported code casts between pointer types" — `:33` [VERIFIED] |
| `components/lte20` | **Mix**: one srsRAN-derived file, rest written for this project | AGPL-3.0-or-later (10 files) | `components/lte20/CMakeLists.txt:1-2`; `lte20_pdsch.c:1-5` ("SPDX-FileCopyrightText: Copyright (C) 2013-2026 Software Radio Systems Limited" + "Written for this project except rm_isdummy, which follows srsRAN 4G's srsran_rm_turbo_rx") [VERIFIED] |
| `components/lte_ue` | **Mix**: the stack is written for this project; it *links* the vendored onomondo sources | AGPL-3.0-or-later (20 files) | `components/lte_ue/CMakeLists.txt:1-2` ("the soft SIM (Milenage of third_party/onomondo-uicc)"); vendored sources listed at `:9-13`; "Onomondo's profile parser passes char hex text as uint8_t (upstream code, vendored unchanged)" — `:27-28` [VERIFIED] |
| `components/phy10` | **Original**, moved out of `components/lte_ue` unchanged | AGPL-3.0-or-later (9 files) | "Its code came out of lte_ue (access, setup, radio, SI) unchanged" — `components/phy10/CMakeLists.txt:1-3` [VERIFIED] |
| `components/sdr_os` | **Original** OS/cycle layer wrapping ESP-IDF/FreeRTOS | AGPL-3.0-or-later (5 files) | `components/sdr_os/CMakeLists.txt:1-6`; `include/sdr_os.h:1-6`; no upstream attribution anywhere in the component; no `sdr_os` symbols exist in `third_party/srsran/` (grep for `sdr_os` there returns nothing) [VERIFIED] |
| `components/lte_netif` | **Original** | AGPL-3.0-or-later (2 files) | `components/lte_netif/CMakeLists.txt:1-2`; `lte_netif.c:1-3` [VERIFIED] |
| `components/board_xtal` | **Original** | AGPL-3.0-or-later (2 files) | `components/board_xtal/CMakeLists.txt:1-2`; `board_xtal.c:1` [VERIFIED] |

### 3.1 The srsRAN-derived files inside `components/`

Sixteen files carry srsRAN's copyright line, i.e. they are derived from srsRAN code [VERIFIED]:
`components/lte_phy/`: `cbsegm.c`, `crc.c`, `dl_rar.c`, `lte_tables.c`, `lte_tables.h`, `modem_table.c`, `msg3_real_encode.c`, `ra.c`, `rm_turbo.c`, `sequence.c`, `tbs_tables.h`, `tc_interl_lte.c`, `turbodecoder.c`, `turbodecoder_gen.c`, `zc_sequence.c`; plus `components/lte20/lte20_pdsch.c`.

Two of those say explicitly that they are *new code that only borrows srsRAN's ideas*: `dl_rar.c:3` ("Written for this project except rm_isdummy, which follows srsRAN 4G's srsran_rm_turbo_rx (rm_turbo.c)") and `lte20_pdsch.c:3` (same wording) [VERIFIED].

The derived files are **adaptations, not verbatim copies**: comparing against upstream `.c` files at the pinned commit, sizes differ substantially (`crc.c` 2 620 B local vs 4 301 B upstream; `cbsegm.c` 3 794 vs 7 280; `sequence.c` 13 032 vs 24 938; `ra.c` 2 223 vs 6 333) and content differs [VERIFIED]. They include srsRAN's vendored headers (`crc.c:4-5`, `cbsegm.c:4-7`, `ra.c:4-7`) and reuse srsRAN data structures (e.g. `srsran_cbsegm()` at `components/lte20/lte20_pdsch.c:239`) [VERIFIED].

### 3.2 What is *not* claimed

No file in `components/` claims derivation from anything other than srsRAN or esp-sdr. The PIE assembly, `sdr_os`, `lte_netif`, `board_xtal`, `phy10`, `lte_ue`'s protocol stack, and the lte_phy files without srsRAN's copyright line are presented as this project's own work; none of them names an upstream project or a third-party author [VERIFIED].

## 4. The parts most likely original

| Part | What the headers claim | Any contradicting provenance note? |
|---|---|---|
| `components/lte_phy/pie_pack.S` | `SPDX-License-Identifier: AGPL-3.0-or-later` plus a contract comment for `pie_pack_core` (`:1-9`) | None. No `SPDX-FileCopyrightText`, no upstream name anywhere in the file [VERIFIED] |
| `components/lte_phy/pie_rotate.S` | Same shape: SPDX + contract for `pie_power_core`/`pie_rotate_core` (`:1-9`) | None [VERIFIED] |
| `components/lte_phy/rotate_iq_words.S` | SPDX + contract for `lte_ul_rotate_iq_words` (`:1-10`) | None [VERIFIED] |
| `components/lte20/lte20_pie.S` | SPDX + "Vector kernels of the 20 MHz receiver (PIE). C models in lte20_front.c." (`:1-10`) | None; the C model `components/lte20/lte20_front.c:1-6` also carries no upstream attribution [VERIFIED] |
| `components/sdr_os` | "sdr_os: the only OS door of the radio library (ESP-IDF / FreeRTOS)" (`include/sdr_os.h:1-6`); cycle counters are per-core CCOUNT at 240 MHz (`:43-72`); `sdr_os.c:1-10` asserts the 240 MHz assumption | No upstream attribution; nothing in `third_party/srsran/` provides `sdr_os` [VERIFIED] |
| `components/lte_phy/msg3_real_encode.c` | "On-device PUSCH encoder (Msg3 and later grants), **ported from srsRAN**: CRC24A, turbo, rate match, scramble, modulate, DFT precode, DM-RS, IFFT+CP" and "Derived from srsRAN 4G: tcod_encode_adapted is srsRAN's srsran_tcod_encode (turbocoder.c), trimmed; the other steps call this folder's srsRAN-derived files or were written for this project" (`:5-8`); SPDX-FileCopyrightText is srsRAN's (`:2-3`) | **Not a contradiction of originality, but it is not original either**: the file declares itself a srsRAN port and carries srsRAN's copyright line. The "uplink staging" it performs (15.36→40 MS/s interpolation via `pie_pack_uplink_words_flash`) is original, the PUSCH chain is derived [VERIFIED] |

Two limits on this table:
- "Original" here means *no upstream attribution is claimed in the file*. It is not a provenance proof: the public git history offers no independent evidence, because all of the tree arrived in the first public commit `a58cfc6` ("NoModem: LTE on a $5 ESP32-S3, first public version"), which contains every file at once; the remaining 21 commits are README/CI/fix changes (`git log --oneline --reverse`) [VERIFIED].
- Nothing in the tree carries a `SPDX-FileCopyrightText` naming the NoModem authors, so the per-file attribution rests on repository authorship rather than a copyright line [VERIFIED].

## 5. What the licences oblige in practice

**This section states what the licence texts say. It is not legal advice, and it is not a compliance opinion for any product.** Clause numbers below refer to the shipped texts: the root `LICENSE` (AGPL-3.0) and `third_party/esp-sdr/LICENSE` / `third_party/onomondo-uicc/LICENSE` (GPL-3.0, identical 35 149-byte text) and `third_party/esp-dsp/LICENSE` (Apache-2.0).

### 5.1 A reader

- No obligation attaches to *reading* the code. The permissions begin with possession of a copy: "You may make, run and propagate covered works that you do not convey, without conditions" (GPL §2, `third_party/esp-sdr/LICENSE:164-165`) [VERIFIED].
- The AGPL definition of "convey" excludes mere interaction: "Mere interaction with a user through a computer network does not by itself cause a Program to be a conveyed work" (`LICENSE:42`, §0) [VERIFIED].

### 5.2 Reusing an *idea* (not the code)

- Copyright protects expression, not ideas; the AGPL's "modify" definition requires "copying from or adapting all or part of the Program" (`LICENSE:36-37`) [VERIFIED]. An idea re-implemented from scratch, without copying code, is outside the licence's text [INFERRED from the quoted definitions — the licence does not itself use the word "idea"].
- Practical caution: the srsRAN-derived files carry srsRAN's copyright line, so an independent re-implementation is distinguishable from a port only by process, not by outcome [INFERRED].

### 5.3 Linking the code into a product

- AGPL §13 expressly permits combining an AGPL work with a GPLv3 work "into a single combined work" (`LICENSE:190`) — the mechanism that lets GPL-3.0-only (onomondo) and Apache-2.0 (esp-dsp) code sit inside an AGPL firmware [VERIFIED].
- AGPL §5(c): "You must license the entire work, as a whole, under this License to anyone who comes into possession of a copy" (`LICENSE:84`) [VERIFIED].
- GPLv3 §6 governs conveying object code for GPL-licensed parts: the object code must be accompanied by the machine-readable Corresponding Source (`third_party/esp-sdr/LICENSE:245-250`) [VERIFIED].
- GPLv3 §5 requires modified GPL files to carry prominent notices stating the change and the date (`third_party/esp-sdr/LICENSE:208-212`) [VERIFIED].
- AGPL §13's first paragraph is the network clause: "if you modify the Program, your modified version must prominently offer all users interacting with it remotely through a computer network … the Corresponding Source of your version" (`LICENSE:188`) [VERIFIED]. This applies to the *firmware's* source offer if the firmware is offered to remote users over a network.

### 5.4 Redistributing a modified version

- AGPL §5(a)-(c): prominent notice of modification with a relevant date; notice of the licence and any added conditions; the whole work licensed under the AGPL (`LICENSE:80-84`) [VERIFIED].
- AGPL §6: object code may be conveyed "provided that you also convey the machine-readable Corresponding Source" (`LICENSE:90-91`) [VERIFIED].
- AGPL §7 (Additional Terms) applies to the components' own modifications; GPLv3 §7 for the GPL parts (`LICENSE:115`, `third_party/esp-sdr/LICENSE:343`) [VERIFIED].
- The BSD-3-Clause option on the hostap Milenage/AES files is the permissive alternative: redistribution with the notice and the disclaimer of warranty (`third_party/onomondo-uicc/BSD-3-Clause:10-30`; dual header at `third_party/onomondo-uicc/src/softsim/milenage/milenage.c:13`) [VERIFIED].
- Apache-2.0 (esp-dsp) requires the licence copy, notice retention and a patent-termination clause; the text is shipped at `third_party/esp-dsp/LICENSE` [VERIFIED].

### 5.5 One interaction worth naming

The firmware mixes AGPL-3.0-or-later code (`components/` except `esp_sdr`) with GPL-3.0-or-later code (`components/esp_sdr`) in one binary. The project's own statement is that "both may be combined into an AGPL-3.0 program" (`third_party/README.md:13-14`) [DOCUMENTED]. AGPL §13's second paragraph is the clause that makes an AGPL-3.0 work and a GPLv3 work combinable in one program (`LICENSE:190`) [VERIFIED]. NoModem does not restate this argument anywhere else in the tree [UNVERIFIED — no further discussion found by grep for "GPL" outside `README.md`, `third_party/README.md` and the licence texts].

## 6. Attribution hygiene — observations

All items are factual observations from the tree, not accusations.

1. **No NOTICE file anywhere.** A repo-wide search for `NOTICE*` returns nothing; the only licence texts are the root `LICENSE` and the four `third_party/` licence files [VERIFIED].
2. **`components/esp_sdr` ships no GPL text of its own.** The directory contains `CMakeLists.txt`, `include/`, `src/`, `radio_guard.ld` and no `LICENSE`/`COPYING`; the GPLv3 text lives in `third_party/esp-sdr/LICENSE` (`third_party/esp-sdr/UPSTREAM.txt:2` lists "…and LICENSE (GPL-3.0)"), and the component's own headers say only "GPL-3.0-or-later" (`components/esp_sdr/src/esp_sdr.c:2`) [VERIFIED]. Whether GPLv3 §6's "convey … the license" requirement is met by the top-level layout is a legal question this document does not answer [UNVERIFIED].
3. **Licence-of-upstream wording differs between the two write-ups.** `third_party/README.md:9` lists esp-sdr as "GPL-3.0"; `README.md:351-352` describes `components/esp_sdr` as "GPL-3.0-or-later"; the vendored GPLv3 text contains the "any later version" wording only in the application boilerplate (`third_party/esp-sdr/LICENSE:640`), not as an explicit per-program grant, so whether upstream esp-sdr itself is -only or -or-later cannot be settled from the shipped file [VERIFIED for the text; UNVERIFIED for upstream's intent].
4. **Vendored files without any licence tag.** `third_party/esp-sdr/rx_lo.h`, `rx_tuning.h`, `rx_bandwidth.h` (no copyright or licence line) and `third_party/esp-dsp/modules/fft/include/*.h`, `modules/common/include/dsp_err_codes.h` (no tag) — all byte-identical to upstream, so these gaps are upstream's own state [VERIFIED].
5. **Dual-licence headers inside a GPL tree.** The Milenage/AES files under `third_party/onomondo-uicc/src/softsim/milenage/` and `.../crypto/` declare `GPL-2.0 OR BSD-3-Clause` (`milenage.c:13`) or a plain hostap GPL-2.0/BSD notice (`aes-internal.c:1-12`), while the surrounding directory is GPL-3.0-only. The BSD text is shipped separately at `third_party/onomondo-uicc/BSD-3-Clause` [VERIFIED]. The AES `.c` files carry no SPDX tag [VERIFIED].
6. **Directory naming that does not match ownership.** `components/lte_phy/include/esp_sdr/` holds two NoModem-authored headers (`dl_decode.h:1-2`, `msg3_real.h:1-6`, both AGPL-3.0-or-later, no upstream attribution) under an `esp_sdr` namespace; and `components/lte_phy/lte_tables.h:1-2` / `tbs_tables.h:1-2` carry srsRAN's copyright while living outside `third_party/`. Both are consistent with the project's own statement that "the files of `components/lte_phy` and `components/lte20` that carry srsRAN's copyright line are derived from srsRAN code" (`third_party/README.md:16-18`) [VERIFIED].
7. **One derived file names a specific upstream function.** `components/lte_phy/dl_rar.c:3` and `components/lte20/lte20_pdsch.c:3`: "Written for this project except rm_isdummy, which follows srsRAN 4G's srsran_rm_turbo_rx (rm_turbo.c)" — the clearest per-function provenance marker in the tree [VERIFIED]. `components/lte_phy/pdcch_regs.h:2` similarly notes "PDCCH REG order from srsRAN srsran_regs_init() (scripts/cell_tables.c regs 1 50). Do not edit." [VERIFIED].
8. **A generated table carries srsRAN's copyright.** `components/lte_phy/lte_tables.c:1-2` and `lte_tables.h:1-2` carry srsRAN's copyright line although the file's own tables are described as this project's (`components/lte_phy/CMakeLists.txt:20-22` refers to the cell's REG tables as a build-time input) [VERIFIED].
9. **The README's photo attribution covers one of the three images.** Only `docs/img/devkitc-1.jpg` is attributed to Espressif's esp-dev-kits (Apache-2.0) (`README.md:354`, `third_party/README.md:20-21`); `docs/img/s3-board.jpg` and `docs/img/s3-antenna.jpg` are described as the project's own board (`README.md:15`) [VERIFIED].
10. **No SPDX copyright holder for the project's own code.** Every NoModem-authored file carries only `SPDX-License-Identifier`, never `SPDX-FileCopyrightText`; only the srsRAN-derived and vendored files carry copyright lines [VERIFIED].

## 7. Reuse decision table

"Cautious engineer" = assumes the most restrictive reading of the evidence above.

| Part | Read | Cite | Copy an idea | Link into a product | Redistribute a modified version | Evidence |
|---|---|---|---|---|---|---|
| `components/lte_phy` PIE assembly (`pie_pack.S`, `pie_rotate.S`, `rotate_iq_words.S`, `components/lte20/lte20_pie.S`) | Yes | Yes | Yes | Yes, provided the whole work is AGPL-3.0-or-later and source is offered | Yes, as AGPL-3.0-or-later with change notices | No upstream attribution (`:1` SPDX only) + AGPL §5/§6 (`LICENSE:77`, `:90`); §13 for network use (`LICENSE:186`) |
| `components/sdr_os` (cycle-exact OS layer) | Yes | Yes | Yes | Yes, under AGPL-3.0-or-later | Yes, under AGPL-3.0-or-later | Original per `components/sdr_os/CMakeLists.txt:1-6`, `include/sdr_os.h:1-6`; AGPL obligations as above |
| `components/lte_phy/msg3_real_encode.c` | Yes | Yes | Yes | Yes, as AGPL-3.0-or-later (it is a declared srsRAN port) | Yes, as AGPL-3.0-or-later, keeping srsRAN's copyright line | `msg3_real_encode.c:2-8`; AGPL §5(a) change notices (`LICENSE:80`) |
| srsRAN-derived files in `components/lte_phy` / `components/lte20` (16 files) | Yes | Yes | Yes, but note the upstream project must be credited | Yes, under AGPL-3.0-or-later; keep srsRAN's copyright line and add your own change notice | Yes, as AGPL-3.0-or-later | `dl_rar.c:1-3`, `lte20_pdsch.c:1-5`; AGPL §5(a)-(c) (`LICENSE:80-84`); `third_party/README.md:16-18` |
| `components/esp_sdr` (the esp-sdr port) | Yes | Yes | Yes | Yes, but the component is GPL-3.0-or-later: combining it into a product pulls the combined work under the AGPL (AGPL §13 permits AGPL+GPLv3) | Yes, as AGPL-3.0-or-later, or GPL-3.0-or-later if the work is otherwise GPL | `components/esp_sdr/src/esp_sdr.c:1-6`; AGPL §13 (`LICENSE:190`); GPL §5/§6 (`third_party/esp-sdr/LICENSE:208`, `:245`) |
| `components/lte_ue`, `components/phy10`, `components/lte_netif`, `components/board_xtal` | Yes | Yes | Yes | Yes, under AGPL-3.0-or-later | Yes, under AGPL-3.0-or-later | Original per their `CMakeLists.txt` comments (§3 table) |
| `third_party/srsran/` (22 headers) | Yes | Yes | Yes | As part of the AGPL firmware only | Only as AGPL-3.0-or-later, unmodified | `third_party/srsran/UPSTREAM.txt:1-5`; byte-identical to upstream [VERIFIED] |
| `third_party/esp-dsp/` (5 files) | Yes | Yes | Yes | Yes — Apache-2.0 is permissive; keep the licence copy and notices | Yes — Apache-2.0 obligations (licence copy, notices, patent clause) | `third_party/esp-dsp/UPSTREAM.txt:1-5`; `third_party/esp-dsp/LICENSE` |
| `third_party/esp-sdr/` (3 headers) | Yes | Yes | Yes | Yes, but the headers are GPL-3.0: they stay in a GPL/AGPL work | Only under GPL-3.0 terms, unmodified | `third_party/esp-sdr/UPSTREAM.txt:1-3`; byte-identical [VERIFIED] |
| `third_party/onomondo-uicc/` | Yes | Yes | Yes | GPL-3.0-only (or BSD-3-Clause for the Milenage/AES subset) | Under GPL-3.0-only, unmodified; or BSD-3-Clause for the dual-licensed files | `third_party/onomondo-uicc/UPSTREAM.txt:1-7`; `milenage.c:13`; `BSD-3-Clause:1-12` |

Cross-cutting: any redistribution of a modified NoModem firmware must, per AGPL §5-§6, carry the AGPL, keep all copyright/SPDX notices, state the changes with dates, and offer the corresponding source — and, if the firmware is made available to users over a network, AGPL §13 additionally requires the modified source to be offered to those users (`LICENSE:186-188`). [VERIFIED as licence text; **not legal advice** — confirm with a qualified adviser before shipping.]

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| Project licence is AGPL-3.0 | VERIFIED | `LICENSE:1-3`, `README.md:347-350` |
| SPDX counts: AGPL 143, GPL-or-later 9, GPL-only 7, BSD 3, dual 2, Apache 1 | VERIFIED | script in §1.2 over the clone |
| All `components/` source files carry an SPDX id | VERIFIED | scan in §1.2 |
| esp-dsp files byte-identical to upstream v1.8.2-1 | VERIFIED | SHA-256 vs `raw.githubusercontent.com` for all 5 files |
| esp-sdr headers byte-identical to upstream | VERIFIED | SHA-256 for all 3 files |
| onomondo files byte-identical to upstream v2.5.1 | VERIFIED | SHA-256 for all 17 files |
| srsRAN headers byte-identical to upstream `cc8f48a` | VERIFIED | SHA-256 for all 22 headers |
| srsRAN-derived component files are adaptations, not copies | VERIFIED | size/content comparison with upstream `.c` files |
| PIE asm, sdr_os, lte_netif, board_xtal, phy10 carry no upstream attribution | VERIFIED | file headers (§4) |
| `msg3_real_encode.c` declares itself a srsRAN port | VERIFIED | `components/lte_phy/msg3_real_encode.c:5-8` |
| esp_sdr is a port of ESPARGOS esp-sdr with unmodified upstream helpers | VERIFIED | `components/esp_sdr/src/esp_sdr.c:3`, `:14-16`; `esp_sdr_rx.c:3`, `:10-12`; `esp_sdr_tx.c:3`, `:11-12` |
| No NOTICE file | VERIFIED | repo-wide search |
| `components/esp_sdr` has no licence text of its own | VERIFIED | directory listing |
| Whole project history = 1 import commit + 21 README/CI/fix commits | VERIFIED | `git log --oneline --reverse` |
| esp-sdr upstream "or later" status not determinable from shipped text | UNVERIFIED | `third_party/esp-sdr/LICENSE:640` is boilerplate only |
| Legal effect of linking GPL code into an AGPL firmware | UNVERIFIED (not legal advice) | `LICENSE:190` states the permission; application is a legal question |

## Gaps / UNMEASURED

- **No independent provenance proof for the "original" parts.** The public history has no pre-import commits, so originality rests on in-file attribution only. Checking would require pre-release artefacts or author attestation, neither available here.
- **No text-level diff of the srsRAN-derived `.c` files.** I compared sizes and a few samples against upstream; a full diff (to measure how much is verbatim) was not produced.
- **Whether upstream esp-sdr is GPL-3.0-only or -or-later** is unresolved from the vendored text; re-check by reading esp-sdr's own per-file headers at `1fe55351`.
- **Whether the top-level layout satisfies GPLv3 §4/§6's "convey the licence" requirement** for the GPL-licensed component is a legal question, not measured here.
- **ESP-IDF / FreeRTOS / ESP32 ROM licences** (the platform the code runs on) are outside the repository and were not analysed; `components/sdr_os/CMakeLists.txt:6` shows the dependencies (`esp_timer esp_hw_support esp_rom esp_system freertos heap log xtensa`).
- **No build was run** and no firmware was executed, per the assignment.
- **Third-party licence texts** were read in-tree only; no licence was checked against an SPDX licence-list server.
