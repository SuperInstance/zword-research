# Verification conformance: what happens when a stranger tries to verify

> Author: lead (Mavis) · Date: 2026-12-21 · Status: measured
> Scope: the experiments behind `28-verification-spec.md` — what was run, on which systems, in which
> environments, and what broke. Nothing here is a design proposal; every row is an observation.
> Systems: `quilt-stone` @ `48edf034` (real `stone.mjs`) · `quilt-mcp-receipts` @ `573f2b32` (real server
> v0.3.0) · zword @ `1d2f55f` (real binaries) · `quilt-rust` @ `000fd482` (source only).
> Tags: **[VERIFIED]** run or read this session · **[VERIFIED by leg]** run by a test leg ·
> **[DOCUMENTED]** README/doc only · **[INFERRED]** reasoned · **[UNMEASURED]** not measured.

---

## 1. What was run

| System | How it was exercised | Outcome |
|---|---|---|
| **quilt-stone** | the substrate's own `stone.mjs` sealed, signed and verified a real chain built from zword's own `sweep-page` payload; a **from-scratch Python reader** was written to check it independently | an open chain verifies in a stranger sandbox; three defects found |
| **quilt-mcp-receipts** | the real `server.mjs` over MCP stdio, zero dependencies, fresh stores, a hand-written client | HMAC chains are unverifiable by outsiders; v3 ed25519 chains verify with a public keyring and no secret |
| **zword** | the real binaries, two separate installations; plus `zword-capsule seal` / `replay` / `restore-scratch` on a 14-candidate sample | see §8 and §8.1 |
| **quilt-rust `CellLedger`** | source inspection only — not built | no signature construct anywhere in the file |

Artefacts: `.scratch/q5-lab/` (producer chain, eight tamper variants, three readers, sandbox runner,
verification chain), `.scratch/q5-lab/qmr/RESULTS.md` (server experiments), `.scratch/q5-evidence.md`
(primary-source citations).

---

## 2. Defects found, and which requirement each one forces

| # | Defect | Evidence | Forces |
|---|---|---|---|
| **D1** | `edVerify` returns a **false negative**. It tries `verify(null, msg, sig, pub)` and falls back only on `ERR_INVALID_ARG_TYPE`. On Node v24.21.0 the first order throws `ERR_OSSL_UNSUPPORTED`, so a **PEM-string** key yields `signature invalid for this tip and key` — the same string a real forgery produces. A `KeyObject` verifies. | `stone.mjs:1190-1196`; probe output below | **R13** |
| **D2** | `ed25519Fingerprint` throws `ERR_CRYPTO_INVALID_KEY_OBJECT_TYPE` on a public `KeyObject`. The fingerprint helper wants a PEM string; the verify entry point wants a `KeyObject`. Stone guards for exactly this hazard in `derOf` and not here. | `stone.mjs:1370-1373` vs the guard at `:1250-1256` | **R8** |
| **D3** | **The signature does not cover rows appended after it.** Append a body row, re-seal, and both `verifyChain` and `verifyTipSignature` return ok — both consider only the prefix before the sign row. | case `append-after-sign-reseal`, §4 | **R6** |
| **D4** | **No key registry exists.** Without an out-of-band keyring the verdict is `identity: null, binding_only: true`. | `quilt-stone/STONE-SPEC.md:275-278`; `stone.mjs:1198-1220` | **R7, R8** |
| **D5** | **A built-in default secret makes a chain forgeable.** A qmr1 chain sealed with the server's hardcoded dev constant was verifiable — and signable — by an outsider holding no secret. | `quilt-mcp-receipts/server.mjs:42`; leg exp 3b | §2 rule in `28` |
| **D6** | **The canonical form is not portable by default.** A naive `json.dumps` reader disagreed with stone on 7 of 15 hazard cases — it would call a valid chain tampered. | §6 | **R10** |
| **D7** | `CellLedger` has **no signature construct at all**, keeps the float marker in its canonical JSON, and defines its own `sha256` rather than importing one. | `quilt-rust/packages/core/src/ledger.rs` | **R10**, §4 of `28` |
| **D8** | **A capsule's "seal" is an unkeyed SHA-256 that travels with the capsule, and `provenance` is a lookup in the reader's own registry.** A second installation therefore calls every foreign capsule `origin:"received", authenticated:false`, and no receipt field identifies a producer. The substrate documents this as its position, not as a bug. | §8.1; `src/capsule.rs:106-113`, `:543-547`; `src/store/trust.rs:1678` | **R6, R7, R8** |

D1 probe, verbatim:

```json
{ "node": "v24.21.0",
  "stone_with_pem_string": { "ok": false, "why": "signature invalid for this tip and key" },
  "stone_with_keyobject":  { "ok": true,  "why": null },
  "argorder_sig_then_key": { "result": null,  "error": "ERR_OSSL_UNSUPPORTED" },
  "argorder_key_then_sig": { "result": true,  "error": null } }
```

---

## 3. The stranger environment

The requirement under test is that a verifier needs **only the chain file and the published public key**.
That was tested in a `bwrap` sandbox — foreign uid, no network, `/home` masked, only the export bundle and the
verifier code bound read-only:

```sh
bwrap --ro-bind / / --tmpfs /tmp \
  --ro-bind ~/.nvm/versions/node/v24.21.0 /tmp/node \
  --ro-bind .scratch/q5-lab/verifier /tmp/work/verifier \
  --ro-bind .scratch/q5-lab/export   /tmp/work/export \
  --ro-bind .scratch/q5-lab/export-sealed /tmp/work/export-sealed \
  --ro-bind .scratch/q5-lab/tampered /tmp/work/tampered \
  --tmpfs /home/proart --proc /proc --dev /dev \
  --unshare-all --uid 65534 --gid 65534 --die-with-parent \
  --setenv HOME /tmp --setenv PATH /tmp/node/bin:/usr/bin:/bin --chdir /tmp/work -- <reader>
```

Isolation proof, measured inside that sandbox:

```json
{"uid":65534,"home":"/tmp","cwd":"/tmp/work",
 "producer_key_readable":false,"producer_key_error":"ENOENT","network":"error:ENETUNREACH"}
```

On the host the same probe reports `uid 1000`, `producer_key_readable: true`, `network: "connected"`.
**Every verdict in §4 was identical in both environments.** [VERIFIED]

---

## 4. The case matrix

Twelve cases × three readers (`stone-js`, `python-independent`, and a deliberately naive Python reader) × two
environments. **All 72 runs agreed** — the two-reader rule holds for this chain.

| Case | chain | sig | covers tip | tier | evidence | attributed | Reason given |
|---|---|---|---|---|---|---|---|
| `open` | ok | ok | yes | open | **yes** | **yes** | — |
| `open`, wrong key | ok | **no** | yes | open | no | no | signature invalid for this tip and key |
| `open`, no keyring | ok | ok | yes | open | yes | **no** | binding only — no identity |
| `sealed` | ok | ok | yes | sealed | **no** | no | tier is sealed |
| `body-edit` | **no** | no | no | open | no | no | hash mismatch |
| `launder-reseal` | ok | **no** | no | open | no | no | signed tip ≠ chain tip |
| `no-signature` | ok | no | no | open | no | no | no `stone.sign` row stapled |
| `truncate-raw` | **no** | no | no | open | no | no | annotation hash mismatch |
| `truncate-reseal` | ok | **no** | no | open | no | no | signed tip ≠ chain tip |
| `annotation-edit` | **no** | ok | yes | open | no | no | annotation hash mismatch |
| `swap-rows` | **no** | no | no | open | no | no | hash mismatch |
| `append-after-sign-reseal` | ok | ok | **no** | open | **no** | no | signature does not cover the chain tip |

Two rows deserve emphasis:

- **`append-after-sign-reseal` is the defect.** Stone's own `verifyChain` **and** `verifyTipSignature` both
  return ok for it. Only the explicit rule "the signature must cover the chain's current tip" catches it.
- **`sealed` is refused by policy, not by cryptography.** The chain and its signature are perfectly valid; the
  tier is what makes it non-evidence outside its room.

Verification wrote nothing: the subject chain's SHA-256 was `daeb2570…` before and after all 72 runs. [VERIFIED]

---

## 5. Verification writes a row

Casey's second decision was tested end to end. A verifier with its **own** key re-derived the subject chain with
two independent readers, then wrote a four-row chain of its own — header, one row per reader verdict, and a
signature — recording `subject_chain_sha256`, `subject_tip`, `reader`, `runtime`, `verdict`, `attributed`,
`covers_tip` and `reasons`.

Measured: both readers recorded `verdict: "evidence", attributed: true`; the verification chain itself verified
on the host with both readers **and** inside the stranger sandbox; and the subject chain's digest was unchanged
before and after. **Verification is an artifact, and it does not touch what it verifies.** [VERIFIED]

---

## 6. The canonical form is a second-reader hazard

Fifteen JSON texts were canonicalised three ways and compared with stone's `canonicalJSON`. `js` parses numbers
as IEEE-754 doubles, sorts keys by UTF-16 code units and escapes lone surrogates; `lexeme` preserves the original
number text; `naive` is `json.dumps(sort_keys=True, separators=(",", ":"), ensure_ascii=False)`.

| # | Input | `js` | `lexeme` | `naive` |
|---|---|---|---|---|
| 0 | `{"a":1}` | ✓ | ✓ | ✓ |
| 1 | `{"b":1.0}` | ✓ | ✗ | ✗ |
| 2 | `{"c":9007199254740993}` | ✓ | ✗ | ✗ |
| 3 | `{"d":1e-7}` | ✓ | ✓ | ✗ |
| 4 | `{"e":1e21}` | ✓ | ✗ | ✓ |
| 5 | `{"f":123456789012345678901234567890}` | ✓ | ✗ | ✗ |
| 6 | keys `U+FF5E`, `U+10000`, `a` | ✓ | ✓ | ✗ |
| 7 | `café Δ 日本語` | ✓ | ✓ | ✓ |
| 8 | DEL (U+007F) | ✓ | ✓ | ✓ |
| 9 | quote + backslash | ✓ | ✓ | ✓ |
| 10 | array + nested null | ✓ | ✓ | ✓ |
| 11 | bool + null | ✓ | ✓ | ✓ |
| 12 | lone surrogate | ✓ | ✓ | ✗ |
| 13 | `-0` | ✓ | ✗ | ✓ |
| 14 | `[1.5, 2.25, 1e-6, 1e-5]` | ✓ | ✗ | ✗ |

**`js` agrees 15/15. `lexeme` disagrees 6/15. `naive` disagrees 7/15.** The failure mode is a *false
rejection*: a second reader that canonicalises differently reports hash mismatch on a chain that is perfectly
valid — and a two-reader rule then cannot tell which reader is wrong. This is why R10 forbids floats, integers
above 2^53 and non-ASCII keys in hashed content. [VERIFIED]

Note that `CellLedger` takes the opposite decision on numbers on purpose — it keeps the float marker (`85.0`,
not `85`) so its own JS/Python ports stay on-chain (`quilt-rust/packages/core/src/ledger.rs:235-241`). Two
canonical forms in one fleet means two failure modes.

---

## 7. `quilt-mcp-receipts`, measured

Run by a test leg against the real server at `573f2b32` (v0.3.0), zero dependencies, fresh stores. Full detail in
`.scratch/q5-lab/qmr/RESULTS.md`.

**What a verifier in another installation needs:**

| Row type | Material needed | Measured result |
|---|---|---|
| hash-chain integrity, any dialect | **nothing** — `id` is a public formula | ids re-derived 3/3, body edits detected |
| qmr1 HMAC signature | **the shared secret** | outsider with no secret: 0/3 signatures verifiable; wrong secret → `E_BAD_SIGNATURE at_seq:1` |
| qmr1 sealed with the built-in dev constant | nothing — and that is the problem | outsider verified 2/2 **and could have signed** |
| v3 ed25519 signature | **a public-key keyring**, no secret | second installation with no secret verified 3/3 rows offline; no keyring → `E_UNKNOWN_SIGNER at_seq:1` |
| mixed ed25519 + HMAC chain | keyring **and** secret | keyring alone → `E_BAD_SIGNATURE at_seq:2` |

Other measured facts: `verify_chain` and `verify_attribution` left the store byte-identical (only append, seed
and upgrade write); `dialect_mode:"custody"` rejects a canary row with `E_DIALECT_FORBIDDEN at_seq:2` while
`"any"` accepts the mixed chain; a broken keyring fails as `E_BAD_KEYRING` "refusing before any row is read";
and `verify_attribution` reports HMAC rows as `fingerprint: null` — "shared-secret HMAC — one anonymous writer".

### 7.1 Truncation, measured

A 3-row chain was damaged five ways and read by a fresh server each time. Full detail in
`.scratch/q5-lab/qmr/truncation/RESULTS.md`; data in `.scratch/q5-lab/qmr/truncation/results.json`.

| Damage to a 3-row chain | qmr1 HMAC `verify_chain` | v3 ed25519 + keyring | Caught |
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
  entire stderr was the start-up `store=` line.
- **An outsider cannot see it either.** A server holding a different secret returns `E_BAD_SIGNATURE at_seq:1`
  for the full chain and for the truncated one — byte-identical verdicts.
- **The anchor is available but unenforced.** `verify_chain` returns `{ok, dialect, count, tip}` and
  `read_receipts` returns `{ok, count, tip, receipts}`. Across `tools/list`, only `verify_chain`'s description
  contains the word `tip`; none mentions truncation, anchoring, a head, an epoch or a length.

So truncation is caught only when it breaks a row's *position* (`E_SEQ_MISMATCH`), never by a signature — which
is R16 measured rather than inferred. The substrate says the same: `quilt-mcp-receipts/DESIGN.md:186` lists tip
anchoring as a v1 non-goal, and `DESIGN.md:156-159` names the fix — an external tip commit turns truncation into
"a detectable count/tip regression against the anchor". [VERIFIED]

---

## 8. zword, measured

Run by a test leg against the real binaries at `1d2f55f`, two installations, `ZWORD_STATE_DIR` redirected every
time. Full detail in `.scratch/q5-lab/zw/RESULTS.md`.

| Question | Measured answer |
|---|---|
| Can a second installation verify that the first produced a record? | **No.** After `cp -a store-a store-b`, B reports `store_provenance {"origin":"unknown","authenticated":false,"records":"cached, unauthenticated: integrity-checked only"}` and warns on stderr. B did not modify the copied store (`diff -rq` exit 0). |
| Does anything in a stored row identify the producer? | **No.** Grep over the store and `strings -a` over every store file for `key_id\|installation\|sig\|hmac\|signature` returned no matches; the sweep row schema has no authorship field (`src/sweep.rs:4169-4183`). |
| Is there a verify / attest / receipt / export path? | **No, in the `zword` CLI.** A 3,918-line all-subcommand help capture has no `attest`, `receipt`, `capsule`, `provenance` or `journal` command; 171 MCP tools, none named verify/attest/receipt/journal. `trust::adopt_store` exists only as a library function. A **separate binary**, `zword-capsule`, does expose `seal`, `replay` and `restore-scratch` — see §8.1. |
| What does `sweep-integrity` actually verify? | **Unkeyed self-consistency** — the batch SHA-256 against the digest in its filename, plus row address/status (`src/sweep_results.rs:1452-1517`). Run from B on A's records it prints `"integrity":"verified"`, byte-identical to A. |
| What is the only MAC in a store? | `input.bin.verify`'s `mac` — HMAC-SHA-256 under the installation key over **snapshot metadata only** (`src/snapshot_verify.rs:96-145`), never over analysis rows. |
| What happens when the key is missing? | A fresh state directory makes zword mint a new key; the verdict is `origin unknown` with **no reason given**. A non-private (0777) state directory yields `"reason":"no_installation_key"`. |
| Can B refuse to serve A's cache? | Yes — `--recompute-unauthenticated` refuses verbatim: "refusing cached decompilation …: the store's origin is unknown … analyse the input again". |

**The sharpest finding is a naming hazard.** `sweep-integrity` prints `"verified"` for another installation's
records, and **the CLI is silent about provenance entirely** — `catalog`, `sweep-integrity` and
`read-decompilation` from B produce the same JSON as A with empty stderr. Only the MCP server surfaces
`store_provenance` and a start-up warning (`src/bin/zword-mcp.rs:15434-15458`). A CLI user gets no signal at all
that they are reading someone else's unverified claims. That is precisely the failure R5 and R15 exist to prevent:
a word that means "the hashes line up" wearing the clothes of "this is evidence". [VERIFIED by leg]

### 8.1 The capsule receipt, measured

Full detail in `.scratch/q5-lab/zw/capsule/RESULTS.md`. **This corrects the earlier note**: `zword-capsule`
exists (`src/bin/zword-capsule.rs`, 128 lines: `cold`, `cold-capsule-store`, `cold-native`, `seal`,
`restore-scratch`, `replay`) and a debug build was already present. The thin-ARM64-Mach-O ≤ 512 KiB gate belongs
to the **cold source route** only (`src/capsule.rs:2493-2510`); `cold-native` on an ELF failed with
`Error: cold capsule requires a thin ARM64 Mach-O`. `seal`, `replay` and `restore-scratch` accept any capsule up
to `MAX_CAPSULE_BYTES` = 8 MiB (`src/capsule.rs:64`). The bound that actually blocked the earlier store is
`MAX_CANDIDATES` = 256 (`src/capsule.rs:69`): a 23,917-candidate store is refused with
`Error: invalid sweep inventory index`.

So a 16,008-byte unstripped ELF was swept to completion (14 candidates, 14 complete rows) and sealed. Receipt
from installation A, verbatim:

```json
{"sha256":"6ae5553461658206655e5b074daa2dd4e6b209bc34953342913b9f6c8496ad16","binary_id":"e8ecd394b0c63fd1b2d02436f79434e9d1a4c44f9c2ce7d8d2b05f45d34356aa","sweep_id":"5bdd57d4d4d1b24f97748c77368438b8a1ad4c81c488d456061bef57690434a3","capsule_bytes":30585,"members":7,"rows":14,"complete_rows":14,"partial_rows":0,"archive_sha256":"f07b5fe80b0f08fb4718f308dcb4ebed73a15cd21c9a756834418d6219d0cec3","provenance":{"origin":"local","authenticated":true,"cache_label":"cached, produced by this installation"}}
```

Ten fields, and **none identifies a producer** — no key id, no signature, no installation id
(`src/capsule.rs:115-126`). The `sha256` field is exactly `sha256sum` of the capsule file: an unkeyed digest.

| Reader | Operation | `provenance` |
|---|---|---|
| A (sealed it) | `seal` | `origin:"local"`, `authenticated:true`, "cached, produced by this installation" |
| A | `replay` | `origin:"local"`, `authenticated:true` |
| B (never saw it) | `replay` | `origin:"received"`, `authenticated:false`, "cached, unauthenticated: integrity-checked only" |
| B | `restore-scratch` | same `received`; store materialised; B's `stores/` registry gained one entry; B has **no** `capsules/` registry |

All three archives are byte-identical (`archive_sha256 f07b5fe8…`): B re-derives the analysis output exactly and
still cannot attribute it. Integrity, meanwhile, is real — a wrong `--sha256` and a one-byte flip with the
original digest both give `capsule content SHA-256 mismatch`, and the flipped capsule with **its own** digest
gives `capsule member digest mismatch for input.bin`.

The receipt is therefore an **integrity and local-provenance** receipt, not an authenticity receipt.
`provenance` is a lookup in the *reading* installation's registry, whose entry name is an HMAC under that
installation's key (`src/store/trust.rs:1678`), so no second installation can confirm it — which is why B answers
`received`. The substrate states the limit itself (`src/capsule.rs:106-113`): "The seal is stored in or beside the
capsule, so an author of the whole capsule makes all of that agree with any content." Side observation:
`sweep_id` is not per-binary — `/usr/bin/env` and this 16 KB sample both produced `5bdd57d4…`. [VERIFIED]

---

## 9. Reproduce

```sh
cd .scratch/q5-lab
node make_chain.mjs                 # build, seal, sign, and write 8 tamper variants
node verifier/canon_probe.mjs > results/canon-js.json
python3 verifier/canon_probe.py results/canon-js.json
python3 run_matrix.py               # 12 cases x 3 readers x 2 environments
node make_verification_chain.mjs    # verification writes its own signed chain

# truncation: 3-row chains damaged five ways, read by a fresh server each time
cd qmr && mkdir -p truncation && node truncation.mjs && cd ..

# capsule receipt: needs the zword binaries; see zw/capsule/RESULTS.md for the full sequence
#   seal in installation A, then replay / restore-scratch in installation B
```
```

---

## Evidence ledger

| Claim | Tag | Source |
|---|---|---|
| `edVerify` false negative on a PEM-string key | [VERIFIED] | `verifier/edverify_probe.mjs` output, §2 |
| `ed25519Fingerprint` throws on a public KeyObject | [VERIFIED] | Node v24.21.0 stack trace; `stone.mjs:1370-1373` |
| Signature does not cover post-signature rows | [VERIFIED] | `results/matrix.json`, case `append-after-sign-reseal` |
| Sandbox isolation (uid, no key, no network) | [VERIFIED] | `verifier/isolation_probe.mjs`, §3 |
| 72/72 runs agree across readers and environments | [VERIFIED] | `results/matrix.json` |
| Verification chain verifies; subject unchanged | [VERIFIED] | §5; `make_verification_chain.mjs` |
| Canonical-form disagreements 6/15 and 7/15 | [VERIFIED] | `results/canon-py.json`, §6 |
| qmr cross-installation material table | [VERIFIED by leg] | `.scratch/q5-lab/qmr/RESULTS.md` §4 |
| Default dev secret is publicly known | [VERIFIED by leg] | `quilt-mcp-receipts/server.mjs:42`; leg exp 3b |
| CellLedger has no signature construct | [VERIFIED] | `quilt-rust/packages/core/src/ledger.rs`, grep 0 matches |
| Tail truncation and a re-appended forged tail verify in qmr1 and v3 | [VERIFIED] | `qmr/truncation/results.json`, §7.1 |
| A running server does not notice its store shrinking | [VERIFIED] | `qmr/truncation/results.json` `live_shrink`, §7.1 |
| Capsule receipt carries no producer identity; B reports `received` | [VERIFIED] | `zw/capsule/RESULTS.md`, §8.1 |
| Capsule `sha256` equals `sha256sum` of the capsule file | [VERIFIED] | §8.1 |

## Gaps / UNMEASURED

- **The capsule was exercised on a 14-candidate sample only.** A store at the 256-candidate ceiling
  (`src/capsule.rs:69`) and a capsule at the 8 MiB ceiling (`src/capsule.rs:64`) were not tested, and the `cold*`
  authoring route was not run at all — it requires a thin ARM64 Mach-O this host cannot produce.
- **`upgrade_chain` was not run**; `dialects` was.
- **No true host-to-host test.** Cross-installation was simulated with separate processes, separate state
  directories and a filesystem/network sandbox on one machine; the other fleet boxes are out of bounds for this
  workspace.
- **No other Node version** exists here, so D1's runtime dependence is measured on v24.21.0 only.
- **CellLedger was not built or executed** — source inspection only.
- **Signing, keyring and export costs are unmeasured**; the 0.95 % figure covers canonicalisation, hashing and
  sealing only.
