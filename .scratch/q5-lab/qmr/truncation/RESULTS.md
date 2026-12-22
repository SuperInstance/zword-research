# qmr truncation — does a shorter chain still verify?

> Lead (Mavis) · 2026-12-21 · `quilt-mcp-receipts` @ `573f2b32` (v0.3.0), Node v24.21.0
> Script `.scratch/q5-lab/qmr/truncation.mjs` · data `truncation/results.json` (latest run tag `1cbbdc`)
> Supersedes the `[UNMEASURED] Tip truncation / anchoring detection` line at `.scratch/q5-lab/qmr/RESULTS.md:130`
> and the "Truncation detection in qmr1 was not exercised" gap in `docs/strategy/29-verification-conformance.md`.

## What was built

A 3-row chain in each dialect, damaged five ways, then read by a fresh server each time (`--store <file>`;
`MCP_RECEIPT_SECRET` set for HMAC, `--v3` plus a public keyring for ed25519). Row bodies carry `kind` and
`ts`, both required by `server.mjs:305-306` — an earlier draft omitted `ts` and every append was refused.

## Measured

| Damage to a 3-row chain | qmr1 HMAC `verify_chain` | v3 ed25519 `verify_chain` + keyring | Caught |
|---|---|---|---|
| tail dropped → 2 rows | `ok:true`, `count:2`, tip = row 2 | `ok:true`, `count:2`; 2 rows attributed | **no** |
| tail dropped → 1 row | `ok:true`, `count:1` | `ok:true`, `count:1`; 1 row attributed | **no** |
| store emptied → 0 rows | `ok:true`, `count:0`, `tip:null` | `ok:true`, `count:0`; 0 rows attributed | **no** |
| middle row removed | `E_SEQ_MISMATCH` at_seq 2 | `E_SEQ_MISMATCH` at_seq 2 | yes |
| first row removed | `E_SEQ_MISMATCH` at_seq 1 | `E_SEQ_MISMATCH` at_seq 1 | yes |
| truncate to 2, append a **different** row 3 | append ok, `ok:true`, new tip | append ok, `ok:true`, 3 rows attributed | **no** |

Three further observations:

- **A running server does not notice.** One long-lived server verified `count:3, tip:da2caa6b…`; its store was
  rewritten to 2 rows underneath it; the next `verify_chain` answered `ok:true, count:2, tip:37a46096…`. Its
  entire stderr was the start-up line `[quilt-mcp-receipts] store=…`.
- **An outsider cannot see it either.** A server holding a different secret returns `E_BAD_SIGNATURE at_seq:1`
  for the full chain and for the truncated one — byte-identical verdicts.
- **The anchor is available but unenforced.** `verify_chain` returns `{ok, dialect, count, tip}` and
  `read_receipts` returns `{ok, count, tip, receipts}`. Across `tools/list`, only `verify_chain`'s description
  contains the word `tip`; no description mentions truncation, anchoring, a head, an epoch or a length.

## What it means

Per-row signatures do not anchor a tip. Truncation is caught only when it breaks a row's *position*
(`E_SEQ_MISMATCH`), never by a signature. The substrate agrees: `DESIGN.md:186` lists tip anchoring as a v1
non-goal, and `DESIGN.md:156-159` names the fix — an external tip commit turns truncation into "a detectable
count/tip regression against the anchor" (`README.md:177`, `:189`).

## Reproduce

```sh
cd .scratch/q5-lab/qmr && mkdir -p truncation && node truncation.mjs
```
