# Q5 evidence — who must verify receipts, and must verification cross installations?

> Leg: Q5 verification leg · Date: 2026-12-21 · Sources:
> - `upstream/zword` @ `1d2f55fbc66bf86f6896452122d0f94e26955190` (v0.2.3-1-g1d2f55f)
> - `.scratch/quilt-stone` @ `48edf034bf70a530e18f8f8117e2ad8e4c1a8bad`
> - `SuperInstance/quilt-mcp-receipts` @ `573f2b32d0ecb92d0254015c4d118563b8db099b` (README/server v0.3.0 read via `gh api`)
> - Host state: `/home/proart/.local/state/zword/` (stat only; key contents not read/printed)
>
> Scope: primary-source re-verification of claims 1–7 and questions A–E. Does not specify a design.
> Tags: **[VERIFIED]** read from artifact · **[DOCUMENTED]** README/doc asserts · **[INFERRED]** reasoned · **[UNVERIFIED]** could not check.

## 1. Corrected citations for claims 1–7

### Claim 1 — house law
- **[VERIFIED]** `STONE-SPEC.md:28-31`: "**House law: a receipt without a chain is a rumor.** A claim row that cannot be re-derived from its chain — genesis through tip, hash by hash — is not evidence. Tamper-evidence is the point..." Also in `stone.mjs:15` and `README.md:23` (quilt-stone).
- Line range 28–31 reproduces exactly; no drift.

### Claim 2 — genesis/dialect table, stone-v1 forward format
- **[VERIFIED]** Genesis table `STONE-SPEC.md:81-96` has exactly 14 rows (lines 83–96): fnv1a64-fleet, sha256-canonical, fnv1a64-rawpipe, fnv1a64-quant, fnv1a64-tidepool, stone-v1, fnv1a64-utf8-pyjson, witness-chain-v1, chrono-organ/1, sha256-pyjson-probe, quilt-cell-ledger/1, quilt-edge/1, moth-ledger/1, quilt-doctor-wal.
- **[VERIFIED]** `stone-v1` row: `STONE-SPEC.md:88` — `'STONE-GENESIS-1' (or the header row's recorded genesis)`.
- **[VERIFIED]** Forward format §4.6 at `STONE-SPEC.md:224-232`: line 226 "New chains MUST write stone-v1"; line 228 "Row 0 is a header: `{ kind:'stone.header', alg:'stone-v1', genesis:'STONE-GENESIS-1', ... }` — itself hashed like any row"; 64-hex `row_hash`, implicit prev (230–232).
- Note: §2's alias table (`STONE-SPEC.md:60-68`) lists only 7 legacy dialects — do not confuse it with the 14-row genesis table.

### Claim 3 — §3a non-string genesis
- **[VERIFIED]** `STONE-SPEC.md:98-122`. Code: `quilt-cell-ledger/1` / `quilt-edge/1` root at a per-chain commit hash (lines 103–107); root "generally cannot be recovered from the entries" (114–116); caller supplies `ryuGenesisCommit` / `ryuEdgeGenesis` or gets a verdict saying so (115–117); not a tamper finding (117); counted separately as `chainsNeedingGenesis` (118).
- **[VERIFIED]** Code enforcement `stone.mjs:1102-1112` returns `why: "<alg>: per-chain genesis commit not present in the rows — supply it (ryuGenesisCommit / ryuEdgeGenesis) as opts.genesis"`.
- **[VERIFIED]** `verify_all.mjs:272-276` counts `chainsBroken` excluding /genesis commit not present/ and `chainsNeedingGenesis` matching it.

### Claim 4 — ALGS keys
- **[VERIFIED]** Imported `stone.mjs` with node and printed `Object.keys(ALGS)`: **14 keys, exact set and order**:
  `fnv1a64-fleet, sha256-canonical, fnv1a64-rawpipe, fnv1a64-quant, fnv1a64-tidepool, fnv1a64-utf8-pyjson, witness-chain-v1, chrono-organ/1, sha256-pyjson-probe, quilt-cell-ledger/1, quilt-edge/1, moth-ledger/1, quilt-doctor-wal, stone-v1`.
- `ALGS` begins `stone.mjs:414`; `stone-v1` entry at `stone.mjs:832-856`.

### Claim 5 — signTip / edVerify / imports; exact semantics
- **[VERIFIED]** Import `stone.mjs:25`: `import { createHash, createPublicKey, createHmac, sign, verify } from 'node:crypto';`.
- **[VERIFIED]** `signTip(rows, privateKey, opts)` at `stone.mjs:1167-1184`. It:
  - requires an annotation-capable alg (default `stone-v1`, 1168–1171);
  - computes body tip by re-deriving from genesis, skipping annotations (1172; `bodyTip` 1145–1154);
  - signs **exactly** `"stone-v2" || tip_row_hash` (UTF-8 concatenation) with pure ed25519: `sign(null, msg, privateKey)` (1174–1175);
  - staples annotation row `{ kind:'stone.sign', alg:'ed25519', key_id, signer_role, tip, sig }` (`sig` hex) via `annotateTip` (1176–1183; `annotateTip` 1060–1079), self-hashed against current tip, prev does NOT advance into it (`stone.mjs:1133-1134`).
- **[VERIFIED]** `edVerify(msg, sig, pub)` at `stone.mjs:1190-1196`; **not exported** (internal helper); tries Node arg order then falls back on `ERR_INVALID_ARG_TYPE`.
- **[VERIFIED]** Auditor entry point is `verifyTipSignature(rows, publicKey, opts)` at `stone.mjs:1221-1281`. It re-derives body tip without trusting stored hashes, requires stored `signRow.tip === derived tip` (else "signed tip does not match the chain tip (post-signature chain edit)"), verifies ed25519 over `"stone-v2" || tip`.
- **[VERIFIED]** What a verifier needs: the **public key passed in** (`publicKey` arg); optionally `opts.trustedKeys` = auditor's out-of-band `{key_id -> publicKey}` map/object. Without it, `ok:true` still means binding only: `identity:null, binding_only:true` (`stone.mjs:1198-1220, 1243-1276`). The row embeds no public key, only a `key_id` label. No key registry exists in the repo: `STONE-SPEC.md:275-278` ("Key separation is per producer repo, never fleet-wide ... no key registry yet — the auditor experience report feeds Task 26-d").
- **[VERIFIED]** **Signature verification is NOT part of `verifyChain`**: `verifyChain` (`stone.mjs:1091-1137`) checks annotation self-hash only and never advances tip (`1128-1134`); it does not read `sig` or require a public key. `verifyTipSignature` is a separate step. `STONE-SPEC.md:258-281` states the same.
- **[VERIFIED]** Spec text `STONE-SPEC.md:260-262`: `signTip(rows, privateKey, {key_id, signer_role})` ... `verifyTipSignature(rows, publicKey)` is the auditor entry point; signed message `"stone-v2" || tip_row_hash` (264–265); key separation per producer repo (275–276); no key registry yet (277).

### Claim 6 — quilt-mcp-receipts README
Commit `573f2b32d0ecb92d0254015c4d118563b8db099b`.
- **[VERIFIED]** Access claim `README.md:3-6`: "any agent — inside or outside the account — can **read**, **verify**, and **append** fleet receipts through the Model Context Protocol, without cloning a repo and without being trusted by anything."
- **[VERIFIED]** Row shape `README.md:16-21`: `{"seq","prev","body","id","sig"}`; `id = SHA-256("qmr1:" + seq + ":" + prev + ":" + canonicalJSON(body))` (line 20); `sig = HMAC-SHA256(secret, "qmr1:sig:" + id)` (line 21). Server constants `server.mjs:39-44, 196-202`; `receiptSig` 200–202.
- **[VERIFIED]** Three tools `README.md:30-34`: `read_receipts`, `verify_chain`, `append_receipt`; append: "client signs the full receipt; server validates fail-closed (structure → seq → prev → id → sig)" (line 34). Server `validateAppend` `server.mjs:338-402`; `toolAppend` 630–648; DESIGN `:100-106`.
- **[VERIFIED]** Error codes `README.md:36-39`: `E_STORE_CORRUPT`, `E_MISSING_FIELD`, `E_UNKNOWN_FIELD`, `E_BODY_INVALID`, `E_SEQ_MISMATCH`, `E_PREV_MISMATCH`, `E_HASH_MISMATCH`, `E_BAD_SIGNATURE`; qmr2 adds `E_DIALECT_FORBIDDEN`, `E_UNKNOWN_DIALECT`.
- **[VERIFIED]** qmr2 registry `README.md:56-59`: `sha256-custody` (SHA-256, 64 hex, custody yes, qmr1-compatible) vs `fnv1a-canary` (FNV-1a 64, `0x`+16 hex, custody no). One law lines 61–65: custody chains MUST use `sha256-custody`; `verify_chain({dialect_mode:"custody"})` fails `E_DIALECT_FORBIDDEN` on any canary row; default `"any"` verifies each row under its own dialect; unknown → `E_UNKNOWN_DIALECT`. Code `server.mjs:109-136, 152-168, 239-331`.
- **[VERIFIED]** `upgrade_chain({from_seq,to_seq})` `README.md:66-69` re-hashes a verified segment into a new standalone custody set under `upgrades/`, source store never mutated; code `server.mjs:166, 697+`.
- **[VERIFIED] WHO VERIFIES A qmr1 ROW / SECRET DISTRIBUTION:**
  - Client constructs and signs; **the MCP server validates on append** using its own `SECRET = process.env.MCP_RECEIPT_SECRET || DEFAULT_SECRET` (`server.mjs:177, 183-185, 200-202, 630-648`; DESIGN `:100-106`).
  - `verify_chain` is executed by the server with that same configured secret: HMAC recomputation uses `receiptSig` over `"qmr1:sig:"+id` (`server.mjs:239-331, 620-628`).
  - **Only a holder of the shared secret can verify an HMAC row.** README `:175`: "HMAC = shared secret: any holder can sign, so attribution is fleet-trust, not identity." README `:220-221`: "Secret material stays in fleet-seeds' gitignored `.qmr1-secret` — the HMAC residual (sigs verify for secret holders) is receipted in both repos." DESIGN `:114-119`: secret shared by all writers; "the server config is the secret's single point of custody."
  - Secret distribution documented only as env `MCP_RECEIPT_SECRET` / MCP config `env` (README `:151-153, 155-167`) and a gitignored file in fleet-seeds (`:220`). **No distribution mechanism to other installations is described.**
  - **Public-key alternative:** the repo ships a "v3" Ed25519 layer (README `:82-90, 118-121`; `server.mjs:3-4, 19-30`, v0.3.0): rows may carry `sigAlg:"ed25519"` + `sigKeyFp` (64-hex = sha256 of normalized SPKI PEM), `sig = Ed25519("qmr1:sig:"+id)` 128-hex. `verify_chain` / `append_receipt` accept a per-call `keyring: {fingerprint → publicKeyPem}`; absent/missing fingerprint → `E_UNKNOWN_SIGNER` fail-closed (`server.mjs:60-90, 231-331, 315-324, 390-400`; `docs/qmr2-design.md:206-291`). HMAC rows ignore the keyring (`qmr2-design.md:259`). `verify_attribution` tool (WHO) is advertised only under `--v3` / `V3=1` (`README.md:89-90`; `qmr2-design.md:264-269`; `server.mjs:711`). No PKI, no revocation in qmr2, no re-signing/migration of existing qmr1 rows (`qmr2-design.md:284-299`).
  - **README internal inconsistency:** `README.md:173-179` ("Honest limits (v1)") and `:181-184` ("Next (v2 path): Ed25519 per-agent keypairs replace the shared HMAC secret — offline verification...") describe Ed25519 as future, while `:82-90, 118-121` and the shipped server implement it as v3. HMAC remains the default for rows without `sigAlg`.

### Claim 7 — zword capsule provenance / installation key
- **[VERIFIED]** `capsule.rs:1169-1172` `fn produced_here(receipt: &mut Receipt)` (doc comment at 1167–1168): calls `trust::register_capsule(&receipt.sha256)` and sets `receipt.provenance = trust::capsule_origin(&receipt.sha256).into()`. Called after capsule publish (`capsule.rs:1160-1164`).
- **[VERIFIED]** It is **not a row**: `Receipt` (`capsule.rs:124-136`) is `#[derive(Serialize)]` only, fields `sha256, binary_id, sweep_id, capsule_bytes, members, rows, complete_rows, partial_rows, archive_sha256, provenance`; provenance is computed at reply time, not stored in the capsule. `Provenance` = `{ origin, authenticated, cache_label }` (`trust.rs:136-152`); `Origin` = `Local | Received | Unknown` (`trust.rs:94-104`).
- **[VERIFIED]** No installation id / key id / signature is written into stored rows or store headers. Trust lives outside the store: "Nothing inside a store can assert trust for it" (`trust.rs:18-21`). Registry entry names/states are HMACs under the key (`trust.rs:13-16, 944-1001, 1138-1143`); capsule registry entry name = HMAC over seal in `<state>/capsules/` (`trust.rs:946, 1677-1695`).
- **[VERIFIED]** Key: `<state>/installation.key`, 32 random bytes, mode 600, owner-private; `read_key` refuses non-private/wrong-size file (`trust.rs:11-12, 77-78, 566-615`); created atomically via temp + `hard_link` so it never overwrites another process's key (`trust.rs:662-713`). State dir resolution: `ZWORD_STATE_DIR` → else Linux `XDG_STATE_HOME/zword` or `HOME/.local/state/zword` (`trust.rs:436-466`). On this host `~/.local/state/zword/installation.key` is 32 bytes mode 600 (stat 2026-12-21; contents not read).
- **[VERIFIED]** "unauthenticated": `trust.rs:114-118` — `Origin::Local` → "cached, produced by this installation"; `Received | Unknown` → "cached, unauthenticated: integrity-checked only". `Origin::authenticated()` is true only for `Local` (`trust.rs:108-110`). Capsule docs comments repeat it (`capsule.rs:110-113, 1262-1264`).
- **[VERIFIED]** Key loss: if `installation.key` is missing, `load_installation_at` **creates a new key** (`trust.rs:662-713`); old registry HMACs no longer match → stores read `Unknown` (or `Received` for capsules) → unauthenticated. Not fully silent: replies carry `store_provenance` and zword-mcp prints a stderr warning (`zword-mcp.rs:15981-15986`; `docs/cli-reference.md:356`; trust.rs key_unavailable `724-732`). A malformed/non-private existing key file is an error, not replaced (`trust.rs:566-581`).

## 2. Answers A–E

### A. zword commands/code paths that export, re-verify, or attest receipts
- **[VERIFIED] Absent:** no receipt-chain and no CLI command `verify`, `attest`, `receipt`, `journal`, `capsule`, `provenance`, or `trust`. Full documented CLI list `docs/cli-reference.md:5-107`; `enum Command` in `src/main.rs:822+` contains none. Search run: `grep -n -iE 'command\(name = .*(capsule|verify|attest|receipt|provenance|trust)' src/main.rs` → no matches; `grep -rn -iE 'receipt|attest|journal|verify|provenance' src/ docs/`.
- **[VERIFIED] What exists:**
  - `sweep-integrity` CLI (`docs/cli-reference.md:92`) / MCP `read_sweep_integrity` (`src/bin/zword-mcp.rs:10051`): verifies a **page of saved sweep result records** (integrity only, not authorship).
  - Capsule library functions `verify`, `replay`, `restore_scratch`, `produced_here` (`capsule.rs:543, 1169-1217`): verify capsule bytes against a content ID / return a `Receipt` with local provenance. Not a documented CLI subcommand; used via store bootstrap/read paths (`src/main.rs:9, 2734-2743`).
  - `store_provenance` reply field on MCP answers (`zword-mcp.rs:14142, 15310, 15419`; `docs/cli-reference.md:332, 356`) — labels local origin.
  - Trust bookkeeping: `register_store`, `adopt_store`, `provenance`, `origin` (`trust.rs:1124-1218`). `attest` (`trust.rs:374-386`) is a **process-local in-memory artifact-ID cache** under `CachePolicy::RecomputeUnauthenticated`, not a signed receipt.
  - `docs/release-artifact-provenance.md` and `release-prototype-provenance.md` mention "receipts"/"provenance" for fixtures and embedded tables; they are documentation records, not a verifiable artifact format.
- **[VERIFIED] Not present:** no chain/append/export of receipt rows, no signature/attestation of rows, no cross-installation provenance exchange.

### B. Is any zword row signed today?
- **[VERIFIED] No.** No asymmetric signing in store/capsule row paths; grep `ed25519|signature|hmac|sign\(` over `src/` (excluding `decompile/protos`, `win32.rs`) yields no row signing — "signature" hits are PE/Mach-O/function signatures. The only HMAC in trust is for **registry entry names/state tags** with domains `zword.trust.store.v1`, `zword.trust.store-state.v1`, `zword.trust.capsule.v1` (`trust.rs:734-764, 944-946`). Store rows carry content digests; `Receipt` is unsigned (`capsule.rs:124-136`). No `key_id` or `installation_id` exists in `src/store/` or `src/capsule.rs` (grep).

### C. What binds a zword store to one installation
- **[VERIFIED] Store registry:** `<state>/stores/<hex HMAC("zword.trust.store.v1", identity)>`; `identity` = resolved path + device + inode + created-time (on Unix; volume serial/file ID on Windows) (`trust.rs:930-956`). Entry body `state
tag
resolved_path
`, `tag = HMAC("zword.trust.store-state.v1", name, state)` (`trust.rs:1138-1143, 996-1001`); `registered_origin` verifies the tag with constant-time MAC, else `Unknown` (`trust.rs:1017-1041, 757-764`).
- **[VERIFIED] Capsule registry:** `<state>/capsules/<hex HMAC("zword.trust.capsule.v1", seal)>`; `seal` = SHA-256 of capsule bytes (`trust.rs:946, 1677-1695, 1699`). Entry exists → `Local`, else `Received` (`trust.rs:1700-1710`).
- **[VERIFIED] Another installation / copied store:** a store or capsule from another installation is always `Received` or `Unknown`, however honest; the key is symmetric and per user and "says nothing to another installation" (`trust.rs:37-40, 23-29`). The store still opens and reads: bytes are integrity-checked by content hashes, but provenance is `cached, unauthenticated: integrity-checked only` (`trust.rs:3-9, 114-118`). Under `--recompute-unauthenticated` / `ZWORD_FULL_VERIFY=1`, cached derived records are not served (`docs/cli-reference.md:332`; `trust.rs:49-57`). A moved/restored store can be adopted as Local only by explicit user action `adopt_store` (`trust.rs:1173-1191`).
- **[VERIFIED] Session registry:** `<state>/sessions/` holds per-session `<24-hex>.json`, `.lck`, `.sock`, `.token` (observed on host: one `json` 373 B, `sock`, `.token` 64 B, `.lck`). `Record` fields: `protocol_version, session_id, pid, transport, endpoint, token_path, started_unix_ms, clients, open_binaries` (`local_session.rs:1140-1151`); 64-byte token written privately (`local_session.rs:34-35, 1219-1223`); created on MCP start (`local_session.rs:1194-1248`). It is **same-user local MCP discovery/attachment**, not a store/row authentication layer and not cross-installation verification.
- **[VERIFIED] Global rule:** nothing inside a store asserts trust/author; only the external per-user registry under the symmetric key does (`trust.rs:18-21`).

### D. Does verification itself leave a trace?
- **[VERIFIED] stone `verify_all.mjs`:** read-only conformance scan; uses `readFileSync`/`readdirSync`/`statSync` and prints; no `writeFile`/append. Per-chain result fields (`verify_all.mjs:224-257`): `repo, file, rows, alg, ok, firstBadIndex, at, why, tip, genesis, localAvailable, self, localOk, localTip, agree`; `sealedResults` fields `repo, file, rows, alg, ok, why, firstBadIndex` (`259-266`); `tally` (`267-283`): `reposScanned, jsonlScanned, chainsFound, chainsVerified, chainsBroken, chainsNeedingGenesis, selfChains, localCrossChecked, divergences, sealedSetsFound, sealedSetsVerified, nonChainJsonl`. No verifier identity field.
- **[VERIFIED] stone `verifyChain` / `verifyTipSignature`:** pure functions returning verdicts (`stone.mjs:1091-1137, 1221-1281`); no timestamp, no write, no record of who verified. `verifyTipSignature` reports the **producer's** signer/identity from the signature row and caller's `trustedKeys`, not the verifier.
- **[VERIFIED] quilt-mcp-receipts `verify_chain` / `verify_attribution`:** read-only; `loadStore` only reads (`server.mjs:209-223`); `toolVerify` returns `{ok, dialect:"qmr1", count, tip, [dialect_mode]}` or fail `{ok:false, error, at_seq, detail, count_checked, tip}` (`server.mjs:239-331, 620-628`); `toolAttribution` adds per-row `signedBy` and `keyring_size` (`server.mjs:659-695`). No verifier identity, no store write. Only `append_receipt` (`630-648`) and `upgrade_chain` (`697+`) write.
- **[VERIFIED] zword capsule verify:** `verify` returns a `Receipt` with provenance computed from the **local** registry (`capsule.rs:1160-1171`); no record of who verified. `register_capsule` records that this installation *produced* a capsule, not that it verified one (`trust.rs:1682-1695`).
- **Conclusion:** in all three systems verification is a pure function; WHO verified is not recorded.

### E. Requirements/quotes about third-party verification, and blockers
Quotes requiring outside verification:
- `quilt-mcp-receipts/README.md:3-6`: "any agent — inside or outside the account — can **read**, **verify**, and **append** fleet receipts through the Model Context Protocol, without cloning a repo and without being trusted by anything."
- `README.md:25-26`: "anyone can re-derive the whole chain from genesis."
- `DESIGN.md:22-29`: "re-derivable by anyone, readable and appendable over the Model Context Protocol... Any agent in the 5,108-repo namespace (or outside it) can now read the chain, verify its integrity end-to-end, and append a new receipt under the same seal discipline — without cloning anything or being trusted by anything."
- `README.md:136-137`: "`verify_chain` is a standing instrument against well-formed-but-wrong artifacts."
- `STONE-SPEC.md:1-8`: "one verifier, one spec, every repo's chain — verified under its own semantics"; house law `:28-31`.
- `qmr2-design.md:241-243`: fingerprint law shared with quilt-jev-toolkit organ v3 so "each repo verifies the other's artifact under its own law, by name."
- `stone.mjs:1210-1213`: "an embedded public key establishes only BINDING ... never IDENTITY ... `opts.trustedKeys` is the auditor's out-of-band key-id registry."

## 3. Corrections to prior notes

1. **Claim 5 — `edVerify` is internal, not exported** (`stone.mjs:1190`); the exported auditor entry point is `verifyTipSignature` (`stone.mjs:1221`).
2. **Claim 5 — signed message domain is `"stone-v2"`**, not stone-v1: `msg = "stone-v2" || tip_row_hash` (`stone.mjs:1174`; `STONE-SPEC.md:264-265`). Pure ed25519 (`sign(null, ...)`), signature stored hex.
3. **Claim 5 — signature verification is separate from chain verification.** `verifyChain` only checks the annotation's self-hash and does not advance the tip; it never reads `sig` or a public key (`stone.mjs:1128-1134, 1091-1137`). `verifyTipSignature` is the separate auditor step (`STONE-SPEC.md:262`).
4. **Claim 5 — public key provenance:** verifier must supply the producer public key out of band (arg or `opts.trustedKeys`); without a registry the verdict is binding-only (`identity:null, binding_only:true`). No key registry exists yet (`STONE-SPEC.md:277`).
5. **Claim 6 — error-code list is incomplete for the shipped v0.3.0 server:** v3 adds `E_UNKNOWN_SIGALG`, `E_SIGNER_MALFORMED`, `E_MISSING_FIELD` (ed25519 row without `sigKeyFp`), `E_UNKNOWN_SIGNER`, `E_BAD_KEYRING` (`docs/qmr2-design.md:277-282`; `server.mjs:70-90, 289-300, 315-324`). Server also emits `E_BAD_ARGS` (`server.mjs:610-611, 622-624`).
6. **Claim 6 — README is internally stale on Ed25519.** README `:173-179` ("Honest limits (v1)") and `:181-184` ("Next (v2 path): Ed25519 per-agent keypairs replace the shared HMAC secret") describe it as future; the repo actually ships v3 Ed25519 attribution (README `:82-90, 118-121`; `server.mjs:3-4, 19-30, 37` v0.3.0; `docs/qmr2-design.md §8`). HMAC stays the default for rows without `sigAlg`.
7. **Claim 6 — "three tools" holds only for the v1 default.** `dialects` + `upgrade_chain` advertise only under `--qmr2`/`QMR2=1` (README `:70-74`); `verify_attribution` only under `--v3`/`V3=1` (README `:89-90`; `qmr2-design.md:264-269`; `server.mjs:711`).
8. **Claim 6 — who verifies qmr1:** client signs; the **server** validates and `verify_chain` runs server-side with `MCP_RECEIPT_SECRET` (or built-in dev secret) (`server.mjs:177, 200-202, 311-314, 620-648`; DESIGN `:100-106`). An outside client can independently verify only if it holds the same secret (README `:175, 220-221`). No secret distribution mechanism to other installations is documented; Ed25519 verification needs a per-call public-key keyring (no registry/PKI).
9. **Claim 7 — `produced_here` location/semantics:** `capsule.rs:1169-1172` (doc comment 1167–1168); it is not a stored row: it registers the capsule's SHA-256 seal in the local state registry under `<state>/capsules/` and sets `Receipt.provenance` (`capsule.rs:124-136`; `trust.rs:1684-1710`). `Receipt` is `Serialize`-only, so provenance is generated, not stored in the capsule.
10. **Claim 7 — key loss is not entirely silent:** deleting the key makes zword create a **new** key (`trust.rs:662-713`); existing registry entries then mismatch → `Unknown` → "cached, unauthenticated: integrity-checked only" (`trust.rs:114-118`). The downgrade is surfaced via `store_provenance` in replies and a stderr warning (`zword-mcp.rs:15981-15986`; `docs/cli-reference.md:356`). A malformed/non-private key file is refused, not replaced (`trust.rs:566-581`).
11. **Claim 7 — what is written into rows:** nothing installation-specific; no key id/installation id/signature in stored rows or headers (`trust.rs:18-21`; grep of `src/store/`, `capsule.rs`). Binding is entirely in `<state>/stores/` entries keyed by HMAC(path+dev/inode+created).
12. **Claim 2 — table distinction:** the 14-dialect table is the genesis table (`STONE-SPEC.md:81-96`); §2's alias table (`:60-68`) has only 7 rows.
13. **Claim 3 — spec section lines:** §3a closes at `:122` (consequences `:114-118`); code path is `stone.mjs:1102-1112`; scan counter `verify_all.mjs:276`.

## 4. Blockers to cross-installation verification

1. **qmr1 rows are HMAC-shared-secret.** Verification requires the secret; no public-key verification of HMAC rows (`README.md:175, 220-221`; `DESIGN.md:114-119`; `server.mjs:177, 200-202, 311-314`). Giving another installation verify access means giving it signing power (and the README documents no distribution channel beyond env/gitignored file).
2. **No signer identity in HMAC rows.** One anonymous writer; attribution is fleet-trust, not identity (`README.md:175`; `DESIGN.md:117-119`; `server.mjs:162, 678-683`).
3. **v3 Ed25519 removes the secret but needs an out-of-band keyring.** `sigKeyFp` is only a fingerprint; verifier must supply `{fingerprint → publicKeyPem}`; absent/unlisted signer → `E_UNKNOWN_SIGNER`; no PKI, no key-distribution mechanism (`qmr2-design.md:245-259, 284-291`; `server.mjs:70-90, 315-324`). `verify_attribution` gated by `--v3`/`V3=1`.
4. **Existing qmr1 rows are not migrated/re-signed** (`qmr2-design.md:288-289`; `README.md:49-51`); a historical chain stays HMAC-verifiable only.
5. **stone per-chain genesis commits are not recoverable from rows** for `quilt-cell-ledger/1` and `quilt-edge/1`; caller must supply `ryuGenesisCommit` / `ryuEdgeGenesis` or gets a "genesis commit not present" verdict (`STONE-SPEC.md:114-118`; `stone.mjs:1102-1112`; `verify_all.mjs:276`). The chain alone is insufficient input.
6. **stone tip signature requires the producer's public key out of band; no key registry yet** (`STONE-SPEC.md:275-278`; `stone.mjs:1210-1213, 1247-1276`). Chain verification alone proves links, not producer; signature verification is a separate call and binding != identity without a registry.
7. **zword stores are bound to one installation only.** Trust is a symmetric per-user HMAC registry outside the store; nothing in a store asserts origin (`trust.rs:18-21, 37-40`). Another installation can open/read (integrity-checked) but always sees `Received`/`Unknown` — "cached, unauthenticated: integrity-checked only" (`trust.rs:23-29, 114-118`). No row signing, no export/attest command (A, B above).

## 5. Could not verify / UNMEASURED

- **No cross-installation live test run:** I did not run zword binaries (rule), did not build, and did not exercise `quilt-mcp-receipts` server. Its behavior is cited from source/README/design at commit `573f2b32...`.
- **Key file contents / session token contents** not read (policy); only `stat` (installation.key 32 bytes, mode 600) and directory listings. The 120-byte `stores/` entry was not printed; its format is from `trust.rs:996-1001, 1142`.
- **No qmr1 store file exists locally** and none was fetched; I did not inspect `receipts/dogfood-67b.jsonl` row contents or the fleet-seeds `qmr1-store.jsonl`; README `:214-216` states its tip/count (documented only).
- **Secret distribution across installations** is not documented in README/DESIGN/qmr2-design; whether any operational mechanism exists outside these repos is [UNMEASURED].
- **Whether quilt-mcp-receipts v3 gating (`--v3`/`V3=1`) is enabled in any deployment** is [UNMEASURED] (source shows the gate; no live config checked).
- **zword key loss "silence"** was reasoned from code paths and the warning strings; I did not execute zword to observe stderr/reply in a missing-key run.
- **Full `quilt-mcp-receipts``DESIGN.md`/`qmr2-design.md`** were read only in the ranges cited (via `gh api`), not every line.
