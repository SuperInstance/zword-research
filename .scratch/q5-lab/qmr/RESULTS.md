# q5 lab — `quilt-mcp-receipts`: who can verify a receipt chain?

| Field | Value |
|---|---|
| Repo under test | `SuperInstance/quilt-mcp-receipts` @ `573f2b32d0ecb92d0254015c4d118563b8db099b` — server v0.3.0 (`server.mjs:37`, `package.json:2`) |
| Fetched | 2026-12-21, read-only via `gh api .../contents/<path>?ref=<sha>` (Accept: raw) into `.scratch/q5-lab/qmr/` — **not cloned** |
| Runtime | Node v24.21.0 (`/home/proart/.nvm/versions/node/v24.21.0/bin/node`) |
| Dependencies | **none** — server is stdlib-only; no `npm install` was run |
| Client | hand-written zero-dep MCP stdio client (`client.mjs`): `initialize` → `notifications/initialized` → `tools/list` → `tools/call` |
| Stores | one fresh JSONL per experiment under `stores/`; raw results in `out/results.json` |
| Secrets | lab-invented `SECRET_A` (secret-fp:181230ff45fc) / `SECRET_B` (secret-fp:e215b8a74e43), values never printed; ed25519 keys minted at runtime, only public fingerprints printed |

## 1. Gate map (read from `server.mjs`, [VERIFIED] by tools/list in Exp 0)

| Gate | Mechanism | Citation |
|---|---|---|
| Store path | `--store <path>` (else `cwd/store.jsonl`) | `server.mjs:176` |
| HMAC secret | env `MCP_RECEIPT_SECRET`, else built-in public dev constant | `server.mjs:42,177,183-185` |
| qmr2 tool layer | `--qmr2` or env `QMR2` (non-empty, ≠ `0`) | `server.mjs:445` |
| v3 tool layer | `--v3` or env `V3` (non-empty, ≠ `0`) | `server.mjs:589` |
| tools/list | 3 base tools always; `+dialects,+upgrade_chain` under QMR2; `+verify_attribution` under V3; additive `dialects` field always | `server.mjs:753` |
| Verify entry | `verify_chain({dialect_mode?, keyring?})`; `isError = ok !== true` | `server.mjs:620-628` |
| Attribution entry | `verify_attribution({keyring?})` — verifies full chain first, then reports per row | `server.mjs:659-695` |

Exp 0 observed (`tools/list`): base = `[read_receipts, verify_chain, append_receipt]`; `--qmr2` adds `dialects, upgrade_chain`; `--v3` adds `verify_attribution`; `--qmr2 --v3` lists all 6. Every config reports `serverInfo {name:"quilt-mcp-receipts", version:"0.3.0"}`, protocol `2024-11-05`.

## 2. Summary table

| # | Experiment | Command (env/flags) | Observed (trimmed) | Conclusion |
|---|---|---|---|---|
| 1 | qmr1 HMAC, correct secret | `MCP_RECEIPT_SECRET=<SECRET_A> node server.mjs --store stores/exp1.jsonl`; append 3 rows (client-signed), `verify_chain({})` | 3 appends ok; `{ok:true, dialect:"qmr1", count:3, tip:"a961d412…"}`, `isError:false` | Chain verifies with the shared secret **[VERIFIED]** |
| 2 | qmr1 HMAC, wrong secret | `MCP_RECEIPT_SECRET=<SECRET_B> node server.mjs --store stores/exp1.jsonl`; `verify_chain({})` | `{ok:false, error:"E_BAD_SIGNATURE", at_seq:1, detail:"HMAC mismatch over id 1a0568aa585b… (wrong secret or altered id)", count_checked:0, tip:null}`, `isError:true` | Wrong secret fails closed at row 1 **[VERIFIED]** |
| 3 | Outsider verifies HMAC rows (no secret) | `env -u MCP_RECEIPT_SECRET node outsider.mjs stores/exp1.jsonl` (separate process) | ids: `recomputed_ids_match:true, linkage_ok:true, seq_ok:true`; body flip changes id: `true`; sigs: `hmac_verifiable_without_secret:false` (0/3 match public default) | Outsider verifies the id chain + tamper detection only; **cannot verify HMAC sigs** **[VERIFIED]** |
| 3b | Same, chain sealed with built-in default | `node server.mjs --store stores/exp3b_default.jsonl` (no secret env); outsider runs | stderr warns "using the built-in dev HMAC secret"; outsider with public source constant `hmac_matches_public_default_secret:2/2` → `hmac_verifiable_without_secret:true` | If the public dev constant is used, anyone can verify **[VERIFIED]** |
| 4 | v3 ed25519 attribution | `--v3`; append 3 rows (k1,k1,k2) with per-call keyring; verify_chain / verify_attribution with/without/bad keyring | With keyring: ok count 3. No keyring: `E_UNKNOWN_SIGNER` at_seq 1. Partial keyring: `E_UNKNOWN_SIGNER` at_seq 3. Bad keyrings: `E_BAD_KEYRING`. Attribution: `keyring_size:2`, per-row `signedBy{fin…, verified:true, source:"keyring"}` | Ed25519 rows verify under a public-key keyring, fail-closed otherwise **[VERIFIED]** |
| 5 | Does verification write? | SHA-256 store before/after `verify_chain` + `verify_attribution` (exp1, exp4); list `stores/` before/after | exp1 `a7d7dc95…` 933 B unchanged; exp4 `f4742215…` 1365 B unchanged; dir entries 10→10, no new files | Verification is read-only **[VERIFIED]** |
| 6 | Dialect / custody law | `--qmr2`; append custody(1), canary(2), custody(3); `verify_chain` with `dialect_mode:"any"`, omitted, `"custody"` | any: ok count 3; default: ok count 3; custody: `{ok:false, error:"E_DIALECT_FORBIDDEN", at_seq:2, detail:"fnv1a-canary row in a chain asserted as custody (law: custody chains MUST use sha256-custody, docs/qmr2-design.md §3)", count_checked:1, tip:null}` | Custody mode rejects canary rows at their seq; any mode accepts mixed chains **[VERIFIED]** |
| 7 | Cross-installation | `install2/server.mjs` (copy in another dir) over exp1 / exp4 / exp4mix with different env + keyrings | see §4 | Material needed differs by signature scheme **[VERIFIED]** |

## 3. Observed detail (trimmed exact fields from `out/results.json`)

### Exp 1 — qmr1 HMAC, correct secret [VERIFIED]
- Appends: seq 1 `id=1a0568aa585b…`, seq 2 `id=85bd69ccc669…`, seq 3 `id=a961d4122803…`; each `{ok:true, seq, id, tip, dialect:"sha256-custody", sigAlg:"hmac-sha256"}`.
- `verify_chain({})` → `isError:false`, payload `{"ok":true,"dialect":"qmr1","count":3,"tip":"a961d41228035ede14c20b87eb83417fe4d2b86b2a26d3ff03ed5371e3517b0a"}`. Server stderr: only `store=…` (secret set, no warning).
- Store had 3 lines; no dialect field injected (five-field qmr1 rows).

### Exp 2 — qmr1 HMAC, wrong secret [VERIFIED]
- `verify_chain({})` → `isError:true`, payload `{"ok":false,"error":"E_BAD_SIGNATURE","at_seq":1,"detail":"HMAC mismatch over id 1a0568aa585b… (wrong secret or altered id)","count_checked":0,"tip":null}`.

### Exp 3 — outsider verification of HMAC rows [VERIFIED]
- Separate Node process with `MCP_RECEIPT_SECRET` unset (`outsider_env_has_MCP_RECEIPT_SECRET:false`).
- Publicly computable without the secret: `id = SHA-256("qmr1:"+seq+":"+prev+":"+canonicalJSON(body))` — recomputed ids match 3/3, prev linkage and seq ok; flipping one body value changes the id (`flipped_body_changes_id:true`).
- Not computable without the secret: `sig = HMAC-SHA256(secret, "qmr1:sig:"+id)` — 0/3 rows match the public default constant; `hmac_verifiable_without_secret:false`.
- **Plain answer:** an outsider can verify hash-chain integrity and detect body/id edits, but **cannot verify any HMAC signature** (neither confirm nor refute row 1's `sig`), and cannot produce a chain the holder would accept [VERIFIED].

### Exp 3b — built-in public dev secret [VERIFIED]
- Server started with `MCP_RECEIPT_SECRET` unset: stderr `"[quilt-mcp-receipts] WARNING: using the built-in dev HMAC secret. Set MCP_RECEIPT_SECRET for anything real."`; 2 rows appended/verified ok.
- Outsider holding only the public source constant (`server.mjs:42`): `hmac_matches_public_default_secret:2`, `hmac_verifiable_without_secret:true`.

### Exp 4 — v3 ed25519 attribution [VERIFIED]
Keys: k1 fp `7387b194a201…`, k2 fp `5dad8d6ccadb…`. Tools under `--v3`: base 3 + `verify_attribution`.
- Appends (seq 1,2 signed k1; seq 3 signed k2), keyring `{fp → publicKeyPem}` per call → ok; tip `b12d8fb6fe66…`. Rows on disk keep `sigAlg:"ed25519"`, `sigKeyFp`.
- `verify_chain`:
  - full keyring (2 entries) → `{"ok":true,"dialect":"qmr1","count":3,"tip":"b12d8fb6…"}`
  - k1 only → `E_UNKNOWN_SIGNER` `at_seq:3`, `count_checked:2`, detail "no key in the keyring bears fingerprint 5dad8d6ccadb… — an unverifiable signer is an unknown signer"
  - k2 only / empty `{}` → `E_UNKNOWN_SIGNER` `at_seq:1`, `count_checked:0`
  - no keyring → `E_UNKNOWN_SIGNER` `at_seq:1`, detail "row signed by 7387b194a201… but no keyring was provided — attribution is fail-closed (docs/qmr2-design.md §8)"
  - mislabeled keyring, non-object keyring, unparseable PEM, non-64-hex "zz" fingerprint → all `E_BAD_KEYRING` (`count_checked:0, tip:null`), detail "the trust root itself is broken, refusing before any row is read"
- `verify_attribution`:
  - full keyring → `ok:true, count:3, tip, keyring_size:2`; attribution rows: seq1 `{sigAlg:"ed25519", sigKeyFp:7387…, signedBy:{fingerprint:7387…, verified:true, source:"keyring"}}`, seq2 same, seq3 `{fingerprint:5dad…, verified:true, source:"keyring"}`
  - k1 only → `E_UNKNOWN_SIGNER` `at_seq:3`; no keyring → `E_UNKNOWN_SIGNER` `at_seq:1`; mislabeled → `E_BAD_KEYRING`
- Append-side refusals (6 cases; store file never created: `exists:false`, 0 lines):
  - forged sig claiming k1 signed by k2 → `E_BAD_SIGNATURE`; signer fp absent from keyring → `E_UNKNOWN_SIGNER`; no keyring → `E_UNKNOWN_SIGNER`
  - hmac row with `sigKeyFp` → `E_SIGNER_MALFORMED`; `sigAlg:"rsa-sha256"` → `E_UNKNOWN_SIGALG`; ed25519 missing `sigKeyFp` → `E_MISSING_FIELD`
- Verify-side, same law on crafted on-disk rows (`at_seq:1`): `E_UNKNOWN_SIGALG`, `E_SIGNER_MALFORMED` (hmac+sigKeyFp), `E_MISSING_FIELD` (ed25519 no fp), `E_SIGNER_MALFORMED` (fp not 64-hex), `E_BAD_SIGNATURE` (impostor sig verified under keyring[k1]).
- Mixed store exp4mix (row1 ed25519 k1, row2 hmac SECRET_A): `verify_chain({keyring:{k1}})` → ok count 2; `{keyring:{}}` → `E_UNKNOWN_SIGNER` `at_seq:1`; `verify_attribution({keyring:{k1}})` → `ok:true, keyring_size:1`; seq1 ed25519 `signedBy.fingerprint:7387…, verified:true, source:"keyring"`; seq2 hmac `{sigAlg:"hmac-sha256", sigKeyFp:null, signedBy:{fingerprint:null, verified:true, note:"shared-secret HMAC — one anonymous writer; the honest residual (v3 adds per-signer identity)"}}`
- Attribution on hmac-only store (exp1, `--v3`): no keyring → `ok:true, keyring_size:0`, all 3 rows hmac `fingerprint:null, verified:true`; with a keyring → `ok:true, keyring_size:1` (hmac rows ignore keyring) [VERIFIED].

### Exp 5 — does verification write? [VERIFIED]
- `exp1.jsonl`: SHA-256 `a7d7dc95d30658d78bec78354f6e6a74f8d4aecaba3a86df5089a5063c539a8a`, 933 bytes, identical before/after `verify_chain` + `verify_attribution`.
- `exp4.jsonl`: SHA-256 `f4742215a055645547c642475db3025e20a0591d9bbe31aacbd173124d298e11`, 1365 bytes, identical before/after.
- `stores/` entries 10 → 10; `new_files: []`. Server code paths that write are only append/seed/upgrade (`server.mjs:225-227,434,500-501`) [DOCUMENTED]; unchanged bytes measured [VERIFIED].

### Exp 6 — dialect / custody law [VERIFIED]
- Tools under `--qmr2`: base 3 + `dialects`, `upgrade_chain`.
- Appends: 1 `sha256-custody` id 64-hex `e52b9fe57bf8…`; 2 `fnv1a-canary` id `0xd7d3786c5707b1bc`; 3 `sha256-custody` id 64-hex `915bfdfad10e…`; tip `915bfdfa…`.
- Unknown dialect: append → `E_UNKNOWN_DIALECT` ("registered: sha256-custody, fnv1a-canary"); crafted on-disk row verify → `E_UNKNOWN_DIALECT` `at_seq:1`.
- `verify_chain({dialect_mode:"any"})` → `{"ok":true,"dialect":"qmr1","count":3,"tip":"915bfdfa…"}`; `verify_chain({})` → same (default any).
- `verify_chain({dialect_mode:"custody"})` → `isError:true`, `{"ok":false,"error":"E_DIALECT_FORBIDDEN","at_seq":2,"detail":"fnv1a-canary row in a chain asserted as custody (law: custody chains MUST use sha256-custody, docs/qmr2-design.md §3)","count_checked":1,"tip":null}`.
- `dialects` tool: `version:"qmr2"`; law string quoted above; 2 dialects (sha256-custody custody:true; fnv1a-canary custody:false); 2 sig_schemes (hmac-sha256 default, keyring:false; ed25519 keyring:true).
- Outsider (no secret) over this mixed store: all 3 ids re-derived and match (canary and custody alike); `hmac_verifiable_without_secret:false` [VERIFIED].

## 4. Exp 7 — cross-installation question [VERIFIED]

A second copy of `server.mjs` in a different directory (`install2/server.mjs`) was pointed at the same store files, with no secret env unless named:

| Chain | Second installation env | Result |
|---|---|---|
| exp1 (HMAC, SECRET_A) | no secret env (built-in default) | `E_BAD_SIGNATURE` `at_seq:1` |
| exp1 (HMAC, SECRET_A) | wrong `SECRET_B` | `E_BAD_SIGNATURE` `at_seq:1` |
| exp1 (HMAC, SECRET_A) | right `SECRET_A` | `ok:true, count:3, tip:a961d412…` |
| exp4 (3 × ed25519) | **no secret env** + public keyring (2 keys) | `ok:true, count:3, tip:b12d8fb6…` |
| exp4 (3 × ed25519) | no secret env, no keyring | `E_UNKNOWN_SIGNER` `at_seq:1` |
| exp4 (3 × ed25519) | no secret env, bad keyring | `E_BAD_KEYRING` |
| exp4mix (ed25519 + hmac) | no secret env + keyring | `E_BAD_SIGNATURE` `at_seq:2` (row 1 checked, hmac row 2 fails) |
| exp4mix (ed25519 + hmac) | `SECRET_A` + keyring | `ok:true, count:2` |

Separate outsider process over exp4/exp4mix (never given a secret): with the public keyring, 3/3 ed25519 sigs verify using only the public PEM (`ed25519_verified_with_public_key:3`), 1/1 in exp4mix; without the keyring, `ed25519_no_key_in_keyring:3`, 0 verified; the hmac row in exp4mix is `verifiable_without_secret:false`.

**Answer — material a verifier in another installation needs:**
- **Hash-chain integrity (any dialect, incl. canary):** nothing. Ids are public formulas (`server.mjs:131-134`, `README.md:20`, `docs_qmr2-design.md` §2) [VERIFIED].
- **qmr1 HMAC signatures:** the shared secret (`MCP_RECEIPT_SECRET`); wrong/absent secret → `E_BAD_SIGNATURE` at row 1. Exception measured: if the chain was sealed with the hardcoded public dev constant (`server.mjs:42`), the verifier needs no secret (exp 3b). No public-key path exists for HMAC rows [VERIFIED].
- **v3 ed25519 signatures + attribution:** a public-key keyring `{64-hex fp → SPKI PEM}`; **no shared secret**. Public key + row alone suffice offline (exp7_outside). Absent the keyring → `E_UNKNOWN_SIGNER`. Trust in the key itself is out-of-band — the keyring is a per-verify trust root, no PKI/revocation (`docs_qmr2-design.md:245-259,286`) [VERIFIED for behavior; DOCUMENTED for trust-root scope].
- **Mixed chain:** keyring for ed25519 rows + shared secret for any hmac rows [VERIFIED].

## 5. Citations

- Commit: `573f2b32d0ecb92d0254015c4d118563b8db099b` — https://github.com/SuperInstance/quilt-mcp-receipts/tree/573f2b32d0ecb92d0254015c4d118563b8db099b (accessed 2026-12-21).
- Raw files fetched at that SHA: `server.mjs`, `package.json`, `README.md`, `DESIGN.md`, `docs/qmr2-design.md`.
- `server.mjs`: 37 version; 42 default secret; 56-67 ed25519 fingerprint/verify; 72-88 keyringError; 100-108 fnv1a64; 131-134 portable preimage/dialectId; 176 store; 177 secret; 183-185 warning; 189-194 canonicalJSON; 200-202 HMAC sig; 239-331 verifyChain (251-254 keyring pre-check; 276-280 dialect/E_DIALECT_FORBIDDEN; 288-291 E_UNKNOWN_SIGALG; 292-300 E_SIGNER_MALFORMED/E_MISSING_FIELD; 301-303 sig shape; 309-310 id recompute; 311-313 HMAC; 316-324 ed25519 keyring/E_UNKNOWN_SIGNER/E_BAD_SIGNATURE; 328-330 return); 338-403 validateAppend (369-379 sig law; 381-400 HMAC/ed25519 door); 445 QMR2 gate; 589 V3 gate; 620-628 toolVerify; 630-648 toolAppend; 659-695 toolAttribution (661-664 pre-check/verify; 667-683 per-row; 689 keyring_size); 704-714 callTool; 753 tools/list.
- `README.md`:20-21 formulas; 151 env secret; 175 HMAC fleet-trust; 176 no ACL; 183-184 Ed25519 v2 note.
- `DESIGN.md`:52-59 qmr1 formulas; 118 fleet-trust; 131 no ACL; 186 no Ed25519/tip anchoring (qmr1 non-goals).
- `docs_qmr2-design.md`:224 E_SIGNER_MALFORMED; 236 fingerprint law; 245-259 keyring/E_UNKNOWN_SIGNER/E_BAD_KEYRING; 271-272 attribution shape; 279-281 §8.5 error codes; 286 no PKI.

## 6. UNMEASURED

- [UNMEASURED] True host-to-host / network cross-installation: only process and filesystem isolation on one host was tested (second `server.mjs` copy in `install2/`, separate client processes); transport is stdio only (no HTTP in this server; `DESIGN.md:186`).
- [UNMEASURED] `upgrade_chain` and `upgrades/` output writes were not exercised (not in assigned experiments); the `dialects` tool was called, `upgrade_chain` was not.
- [UNMEASURED] Key revocation / rotation semantics: only two-key keyring membership was tested; §8.6 states there is no PKI (cited above), not independently exercised.
- [UNMEASURED] Tip truncation / anchoring detection (out of scope; `README.md:175-178` honest-limits section).
- [UNMEASURED] Signature schemes other than hmac-sha256 and ed25519: only registry rejection of `rsa-sha256` was measured.
- [UNMEASURED] The repo's own test suite / conformance harness (`npm test`, `test/conformance.mjs`): repo was not cloned and no tests were run; only the five files listed above were fetched.
- [UNMEASURED] Filesystem permission / ACL enforcement on the store: stores are plain files; the server enforces no read ACL (no ACL is a documented non-goal, `DESIGN.md:131,186`), and file-permission behavior was not tested.
- [UNMEASURED] Whether a secret-holding outsider can forge replays beyond the tested rejection cases: only wrong-secret, forged-sig, unknown-signer, and malformed-row paths were run; a broader adversarial suite was not.
