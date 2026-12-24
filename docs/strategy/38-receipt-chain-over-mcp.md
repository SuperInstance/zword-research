# The receipt chain over MCP

> Author: lead (Mavis) · Date: 2026-12-24 · Status: **built and measured; the publish awaits the owner**
> Purpose: specify step 4 of `27-next-phase-brief.md` — the receipt chain exposed over MCP, with read, verify
> and append — so that a decision model can take part in a run and say what it did not see.
> Method: the upstream `quilt-mcp-receipts` server's tool surface, protocol and error codes, read and
> mirrored; the layer's dialects and verification rules from `37-format-layer-and-blind-spot-receipt.md`.
> Tags: **[VERIFIED]** read from the artifact · **[DOCUMENTED]** stated by a source's own text · **[INFERRED]** reasoned ·
> **[UNVERIFIED]** could not check.

---

## 1. What the brief asks for

**Step 4 — expose it over MCP.** Three tools mirroring `quilt-mcp-receipts`: read, verify, append. *The rows are
addressable, so a decision model can take part in a run and say what it did not see.* **Exit test:** a second
process verifies and writes a verification row into **its own** chain, and the subject chain's digest is
unchanged afterwards.

The upstream's own server is the reference for all three verbs
(`quilt-mcp-receipts/README.md:32`): [DOCUMENTED]

| Tool | Verb | Semantics |
|---|---|---|
| `read_receipts` | recall | rows with `seq > since_seq`, up to `limit`; unparseable store lines are **flagged**, never silently skipped |
| `verify_chain` | self-audit | re-derives the whole chain from genesis → `{ok, count, tip}`, or fails closed with a **named error code** at the first broken row |
| `append_receipt` | commit | the client signs the full row; the server validates fail-closed and appends |

The upstream's transport is **stdio, newline-delimited JSON-RPC 2.0, stdlib only, no SDK**
(`quilt-mcp-receipts/server.mjs:5`), speaking `2024-11-05` with `initialize`, `ping`,
`tools/list` and `tools/call`, and error codes `-32700`, `-32600`, `-32601`, `-32602`. [DOCUMENTED]

## 2. What the layer changes, and what it does not

The upstream serves one dialect — `qmr1` — and its store is a single file. The layer serves four, and the
**tier** rules say a chain may not be exported if it is sealed. So the server is specified over the layer, not
over one dialect. [INFERRED]

Three consequences:

1. **The server can verify any dialect** — `stone-v1`, `qmr1`, `cleanroom-v1` — because the layer's
   verifier takes the rows and re-derives them. A subject chain in stone-v1 is a first-class subject.
2. **The writable chains are `qmr1`.** `stone-v1` seals the whole body and signs the **tip**, so appending to
   it needs the producer's key; `qmr1` signs **each row**, so a row can be added by anyone the keyring trusts
   without re-signing the chain. Appendable by a decision model ⇒ `qmr1`. [INFERRED]
3. **The append path belongs to the layer, not to the server.** The server must not reimplement the seal: it
   calls the layer's append, and the layer owns the rules. [INFERRED]

## 3. The two chains the server holds

| Chain | What it is | Who writes it |
|---|---|---|
| `run` | the chain of the run being exposed: the function claims, the blind-spot rows, and any row a decision model adds | the server and the models the keyring trusts |
| `own` | the organ's own chain, `signer_role: "verifier"`: one verification row per verification performed | the server only |

**The rule that makes the exit test true: a verification row is written to `own`, never to the chain being
verified.** So auditing a chain never changes it. [INFERRED] This is doc 28's "verification itself must write a
row" with the direction made explicit.

## 4. The three tools

### 4.1 `read_receipts`

```json
{"since_seq": 0, "limit": 100, "kind": "result.blindspot", "address": "0x1bc", "chain": "run"}
```

→ `{ok, count, tip, receipts: [...]}`, plus `corrupted_lines` when the store holds lines that do not parse —
the upstream never skips them silently. **The rows are addressable** three ways: by `seq` (a cursor), by
`kind` (every blind-spot row, every function row), and by `address` (every row naming one function). That is
what lets a model ask "what did this run say about 0x1bc?" without reading the whole chain. [INFERRED]

`chain` is `"run"`, `"own"`, or a path to any chain file.

### 4.2 `verify_chain`

```json
{"chain": "run", "record": true}
```

→ `{ok, chain_ok, signature_ok, covers_tip, count, tip, why, signature_why, recorded: {seq, id}}`

**Two verdicts, never one** (doc 28 R5): the chain can be intact and its signature bad. The server records the
verdict as a **row in its own chain** — the row names the chain it audited, its tip, and the verdict — and
`recorded` says where the row landed. The subject's digest is unchanged. [INFERRED]

### 4.3 `append_receipt`

```json
{"receipt": {"seq": 15, "prev": "…", "body": {"kind": "result.blindspot", …}, "id": "…", "sig": "…"},
 "chain": "run"}
```

→ `{ok, seq, id}` or `{ok: false, error, at_seq?, detail?}`.

**The client signs the row** — the upstream's model — and the server validates fail-closed, in the upstream's
order: structure → seq → prev → id → signature. Named codes, as upstream: `E_STORE_CORRUPT`,
`E_MISSING_FIELD`, `E_UNKNOWN_FIELD`, `E_BODY_INVALID`, `E_SEQ_MISMATCH`, `E_PREV_MISMATCH`,
`E_HASH_MISMATCH`, `E_BAD_SIGNATURE`, and `E_UNKNOWN_SIGNER` for a row whose signer is not in the keyring.

**A decision model's row is a row like any other** (doc 33 rule 2.3): it is signed by the model, it is checked
by the same validation, and it is verified by the same keyring as every other row. A model that did not see
something appends a `result.blindspot` row saying so — the row type the chain already carries. [INFERRED]

## 5. What is built, and where

| Piece | What it is |
|---|---|
| `zword-receipts` (extended) | the layer gains an **append** path: read a chain, validate the row, link it, re-seal, write. The server does not reimplement the seal. |
| `zword-receipts-mcp` | the server: stdio JSON-RPC 2.0, no SDK, the upstream's three verbs over the layer, with the server's own key and keyring |
| the client | any MCP client. The upstream's own `examples/client-demo.mjs` is one, and it is the interoperability check |

**Rust**, because Rust is the mainline (doc 33 §2.1) and because the layer is Rust. **No MCP SDK**, because the
upstream's server is stdlib-only and a runtime is swappable (doc 33 §2.1): the protocol is the contract, and
the protocol is small. [INFERRED]

## 6. The exit test, precisely

1. The subject is a **published** chain in a different dialect — the `stone-v1` export of the ARM32 sweep.
2. A second process (the client) drives the server over MCP and calls `verify_chain` on the subject.
3. The server writes a **verification row into its own chain** — not the subject's.
4. The subject chain's digest is **unchanged** afterwards.
5. And the same client, using the upstream's own client code, completes a handshake → list → read → verify →
   append cycle against this server.

## 7. What this does not settle

- **The graph.** Still not built; the chain is what the server exposes. [UNVERIFIED]
- **Who may append.** The keyring is the gate, and who holds which key is the owner's call. [UNVERIFIED]
- **Whether a model row and an engine row are distinguishable to a reader.** They are distinguishable (each row
  names its signer) but carry the same evidence requirements. Whether that is enough is the open question in
  doc 33 §5. [UNVERIFIED]
- **The transports.** stdio only, like the upstream. Streamable HTTP is a runtime choice, not a format one. [INFERRED]

## 8. Results

*Built, measured, and published. The layer gained the append path and the server is in the same
repository (`SuperInstance/zword-receipts` @ `a9550b3`: the append path at `816914e`, the server at
`3e568ea`). Both crates are MIT, both are on crates.io, and CI is green: format, clippy, tests, and a
publish dry run for each crate.*

### 8.1 The append path belongs to the layer

The server must not reimplement the seal. So the append path is in the layer: `src/append.rs` decides
everything about a row someone else signed, in one order — structure, seq, prev, id, signature — and
refuses anything that fails it with a named code. `spec/append.md` states the contract in bytes; the
crate is one implementation of it.

| the forgery | the code it earns |
|---|---|
| the body was flipped | `E_HASH_MISMATCH` — the id is not the id of the body |
| the link was broken | `E_PREV_MISMATCH` — the row does not link to the chain |
| the signature was flipped | `E_BAD_SIGNATURE` — the signature does not verify |
| the row was replayed | `E_SEQ_MISMATCH` — the row is not the next one |
| a field was invented | `E_UNKNOWN_FIELD` — the dialect does not define it |
| a field was missing | `E_MISSING_FIELD` — the row is not a row |
| the body had no kind | `E_BODY_INVALID` — a body says what it is |
| the signer was unknown | `E_UNKNOWN_SIGNER` — an unverifiable signer is an unknown signer |
| the store holds a broken line | `E_STORE_CORRUPT` — nothing is appended onto a store that does not parse |

Sixteen tests make those refusals, each failing for the reason it claims (`tests/append.rs`). [VERIFIED]

Two decisions live in the layer, not in the server:

- **`sigKeyFp`** — 64 lowercase hex, sha256 over the signer canonical SPKI PEM — names the signer of a
  row. It is the only field beyond the five, it is optional, and it never changes the id: the id covers
  the body only. A row that names a signer the chain does not trust is `E_UNKNOWN_SIGNER`; a row that
  names nobody is checked under every key the chain trusts.
- **The store is append-only.** A refused row leaves no trace: the store is byte for byte what it was.
  A line that does not parse is reported by its number, never skipped, and nothing is appended onto it.

### 8.2 The exit test — a second process, a published subject, an unchanged digest

The subject is a **published** chain in a different dialect: the `stone-v1` export of the ARM32 sweep, as
it ships in the published `zword-receipts` 0.1.0 conformance vectors. 15 rows, tip
`e6877855c5617c62d426875160bcde9394a0ae1389a30980273a3068a397e85e`. [VERIFIED]

*(That is not the tip in `37-format-layer-and-blind-spot-receipt.md` §8.1: that table chain was produced
under the producer own key and producer name, and the `stone-v1` header carries both, inside the hash.)*

A second process — the test binary, which shares nothing with the server but the protocol — drove the
server over MCP and called `verify_chain` on the subject. The verdict: [VERIFIED]

```
{"dialect": "stone-v1", "count": 15, "chain_ok": true, "signature_ok": true,
 "covers_tip": true, "ok": true,
 "tip": "e6877855c5617c62d426875160bcde9394a0ae1389a30980273a3068a397e85e"}
```

The two verdicts are separate, as doc 28 R5 requires: the chain is intact **and** the signature is good.

Then the two facts the exit test is about:

- **The verdict went into the server own chain**: row 2, `kind: receipt.verification`, naming the chain
  it audited (`subject.dialect: stone-v1`), both verdicts (`verdicts.chain_ok: true`), and
  `signer_role: verifier`. The `recorded` field says where it landed: `{"chain": "own", "seq": 2}`.
- **The subject did not move**: the sha256 of the subject file, before and after the audit, is
  `36d02fae2f8a14856b6009c041e39c710e90519276bb16b3f3763f5efe93bd0c`, and the file is byte for byte what
  it was. The own chain, meanwhile, verifies under the server own key (`chain_ok`, `signature_ok`).

### 8.3 The interoperability check: the upstream own client code

The upstream `examples/client-demo.mjs` (`quilt-mcp-receipts` @ `573f2b32d0ecb92d0254015c4d118563b8db099b`)
is vendored into `mcp/interop/client-demo.upstream.mjs` with **three** documented edits, and nothing else:
the server it spawns (upstream spawns `node server.mjs`; this server is a binary), and the name it
expects the server to call itself. Every check it makes is the upstream own — the handshake, the tool
list, the read, the verify, the append, the fail-closed control with the broken link, and the catch-up
read (`quilt-mcp-receipts/examples/client-demo.mjs:78-128`). [VERIFIED]

All ten checks passed: [VERIFIED]

| step | check | result |
|---|---|---|
| 1 | handshake: `serverInfo`, `protocolVersion` | PASS |
| 2 | `tools/list` lists exactly `append_receipt`, `read_receipts`, `verify_chain` | PASS |
| 3 | `read_receipts`: 5 rows, and the genesis prev is 64 zeros | PASS |
| 4 | `verify_chain`: ok, count 5 | PASS |
| 5 | `append_receipt`: the client own signature is accepted | PASS |
| 6 | fail-closed: a broken prev is refused with `E_PREV_MISMATCH` | PASS |
| 7 | `verify_chain` after the attempted forgery: still intact, 6 rows, tip unchanged | PASS |
| 8 | `read_receipts` with `since_seq=5`: one new row, seq 6 | PASS |

The interop ran in the **sealed** mode, because that is the mode the upstream client signs in: HMAC over
`qmr1:sig:` + id (`quilt-mcp-receipts/examples/client-demo.mjs:31`). The open mode — ed25519, per-row
signatures, a named signer — was exercised by the server own tests. [VERIFIED]

### 8.4 Three places this server differs from the upstream, and why

The upstream is the reference for the surface, not for the law. Three differences, each with a reason:
[VERIFIED]

| | the upstream | this server | why |
|---|---|---|---|
| `body.ts` | every appended row must carry a wall-clock timestamp (`quilt-mcp-receipts/server.mjs:356`) | not required | wall-clock inside hashed content is forbidden in this layer; a row that does carry a timestamp is still accepted |
| an unnamed signer | an ed25519 row with no `sigKeyFp` is refused outright, `E_MISSING_FIELD` (`quilt-mcp-receipts/server.mjs:379`) | accepted when it verifies under a key the chain trusts, `E_BAD_SIGNATURE` otherwise | the dialect is five fields, no more and no fewer, and the layer own rows are five-field rows |
| the keyring | the caller passes the keyring with the append (`quilt-mcp-receipts/server.mjs:393`) | the server holds a trust store, and a signer it does not hold is `E_UNKNOWN_SIGNER` | a trust root the server controls is a trust root; a caller-supplied keyring proves nothing to the server |

### 8.5 Published, and checked from outside

Both crates are on crates.io under MIT, published 2026-12-24: `zword-receipts` 0.2.0 (48 files, 307.0 KiB
packaged) and `zword-receipts-mcp` 0.1.0 (14 files, 77.3 KiB packaged), rust-version 1.76, neither yanked.
[VERIFIED]

The server dry run could not run until the layer was live — the server depends on the layer by version,
and the error said so exactly:

```
failed to select a version for the requirement `zword-receipts = "^0.2.0"`
candidate versions found which didn't match: 0.1.0
```

With the layer published, both dry runs pass, and two checks from outside confirm the published
artefacts and nothing else: [VERIFIED]

- **A fresh consumer** that depends only on `zword-receipts = "0.2.0"` emitted a `qmr1` chain from the
  ARM32 fixture — 14 rows, tip
  `ffbe4cd1dfe8f3e08809c7f9a085b0a4f4be8505c9c386a7332145501c0b2777`, the same tip as
  `37-format-layer-and-blind-spot-receipt.md` §8.1, because the id covers the body and not the
  signature — verified it (`chain_ok`, `signature_ok`, `covers_tip`), appended a row signed by a second
  key through the published append path, and re-verified the 15-row chain under both signers. A forged
  row was refused with `E_HASH_MISMATCH`.
- **The server installed from the registry** (`cargo install zword-receipts-mcp --version 0.1.0`) and
  driven by the upstream own client code: `ALL CHECKS PASSED`.

The layer docs are on docs.rs (`zword-receipts` 0.2.0, HTTP 200). The server crate is a binary with no
library target, so docs.rs has nothing to render for it: its contract is its README, the protocol, and
`spec/append.md`. [VERIFIED]

### 8.6 What this does not settle

- **The graph.** The server exposes a chain, not the graph rule 2.2 asks for; where the index lives is
  still open (`33-join-design.md` §5). [UNVERIFIED]
- **Who may append.** The trust store is the gate, and who holds which key is the owner call. There is no
  revocation, no rotation, no expiry. [UNVERIFIED]
- **A model row and an engine row** are distinguishable — each row names its signer — but carry the same
  evidence requirements; whether that is enough is the open question in `33-join-design.md` §5. [UNVERIFIED]
- **Only `qmr1` is appendable.** A `stone-v1` chain can be audited but not appended to, because
  `stone-v1` signs the tip and not each row. [VERIFIED]
- **One subject.** The exit test ran against one published artifact, the ARM32 export. The append path
  has been exercised against one measurement. [UNVERIFIED]
- **The transports are stdio only**, like the upstream. Streamable HTTP is a runtime choice, not a format
  one. [INFERRED]

## 9. What the next step is

The chain is now addressable, auditable and appendable over MCP, the audit itself writes a row — in its
own chain, so the subject is provably untouched, and both crates are published. What is left of step 4 is
the owner decision about the keyring — who may append, and what a model row is worth against an engine
row; and what is left of the plan is the graph over the chain (`33-join-design.md` §5), which now has a
chain to hang from. [INFERRED]