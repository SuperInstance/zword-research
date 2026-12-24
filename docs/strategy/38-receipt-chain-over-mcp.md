# The receipt chain over MCP

> Author: lead (Mavis) · Date: 2026-12-24 · Status: **design agreed, not built**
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
(`upstream/quilt-mcp-receipts/README.md:32`): [DOCUMENTED]

| Tool | Verb | Semantics |
|---|---|---|
| `read_receipts` | recall | rows with `seq > since_seq`, up to `limit`; unparseable store lines are **flagged**, never silently skipped |
| `verify_chain` | self-audit | re-derives the whole chain from genesis → `{ok, count, tip}`, or fails closed with a **named error code** at the first broken row |
| `append_receipt` | commit | the client signs the full row; the server validates fail-closed and appends |

The upstream's transport is **stdio, newline-delimited JSON-RPC 2.0, stdlib only, no SDK**
(`upstream/quilt-mcp-receipts/server.mjs:5`), speaking `2024-11-05` with `initialize`, `ping`,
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
