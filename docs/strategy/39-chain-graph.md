# The chain graph: an index over the receipts

> Author: lead (Mavis) · Date: 2026-12-24 · Status: **built: the layer ships it as `zword-receipts` 0.3.0**
> Purpose: specify the graph rule 2.2 asks for — a receipt is an edge in a live graph, not a row in a file
> (`33-join-design.md` §2.2) — as a capability of the receipts layer.
> Method: four candidate edge models, built over the measured ARM32 chains and scored by the questions a
> reader actually asks, plus the rule-compliance properties every model must satisfy.
> Tags: **[VERIFIED]** read from the artifact · **[DOCUMENTED]** stated by a source own text · **[INFERRED]** reasoned ·
> **[UNVERIFIED]** could not check.

---

## 1. What the rule asks for

Rule 2.2 has four requirements, and they are the acceptance criteria for this step (`33-join-design.md:45-60`):

| Must hold | Why |
|---|---|
| Every row names the artifact it describes by a stable identifier, not only by digest | a digest proves a payload; it cannot be queried |
| The chain remains the evidence trail, and the graph is an index over it | a receipt without a chain is a rumor |
| The graph is queryable by pattern, the way pincher and lever-runner query their corpora | Q4 names them as the consumers |
| A row is written once and read many times, by tools that did not write it | the verification tier already assumes a stranger |

The rule also forbids two shapes: a chain whose rows cannot be addressed by anything but the chain, and a graph
that is a separate artifact with no receipts behind it (`33-join-design.md:96`).

## 2. What the rule leaves open

Four things the owner has not settled (`33-join-design.md:108-119`): which project takes the first graph and who
hosts it; whether the graph lives in the substrate store or in a derived index beside the chain; **the right
granularity for a graph edge**; and whether a model may write to the chain directly. [UNVERIFIED]

The third is the one that decides the shape, and it is the one this step has to answer: a function row asserts
several facts at once — the run observed the function, the function calls another, the function produced two
artifacts — and a graph edge can be the receipt, one of the facts, or something in between. [INFERRED]

The fourth is answered by step 4: a model row goes through the same append path, with the same validation, as
any other row (`38-receipt-chain-over-mcp.md` §4.3). [VERIFIED]

## 3. The experiment

### 3.1 The four models

Each model indexes the same chain; they differ only in what one edge is:

| model | one edge is |
|---|---|
| **A** | one asserted fact, and every edge cites the receipt that backs it |
| **B** | one receipt row: the row is the edge, and the rest of the row is a property |
| **C** | one receipt row, plus a derived call graph; the artifacts and the ranges stay properties |
| **D** | as A, but the payload stays in the chain and the index carries ids and relations only |

### 3.2 The chains, the questions, and the measure

Two real chains: the ARM32 sweep as `qmr1` (14 rows, sha256
`21084a23884c56618d903df85395f9993dcb740f5b88bdfec3eab0279a67dd34`) and as `stone-v1` (15 rows, sha256
`b0d4c0b6cc259f95648e9cedd9f41bb8c59b47b96dbb559cb97b0a64f6a7660c`), both in the lab at
`.scratch/graph-lab/chains/`. [VERIFIED]

Eight questions a reader actually asks, and the measure: **how many edges does the implementation have to
look at to answer it**. A question answered from the edges touching one node is a *hop*; a question that
forces a walk of the whole index is a *scan*. The questions: what does this run say about 0x1bc; what does
0x1bc call; which artifacts does 0x1bc relate to; what did this run not see; which bytes were not covered;
what is the evidence for the claim; which functions came out complete; what is related to 0x1bc at all.

### 3.3 The results

Measured on the `qmr1` chain (the `stone-v1` chain gives the same ordering): [VERIFIED]

| model | nodes | edges | edges per receipt | questions answered by a hop | edges visited, all eight | index bytes |
|---|---|---|---|---|---|---|
| **A** fact edges | 44 | 48 | 3.43 | **8 / 8** | **55** | 29,400 |
| B row edges | 15 | 14 | 1.00 | 3 / 8 | 73 | 16,769 |
| C row + calls | 15 | 19 | 1.36 | 6 / 8 | 74 | 18,904 |
| D fact edges, no payload | 44 | 48 | 3.43 | **8 / 8** | **55** | 25,771 |

**All four satisfy the rule.** Measured on both chains: every edge cites a receipt that exists in the chain;
every receipt is reachable from some edge; the edge ids are unique; both endpoints of every edge are nodes;
and **no edge carries a fact the chain does not carry** (every property appears in the payload of its own
receipt, at any depth). [VERIFIED]

So the rule does not choose between them. What chooses between them is the second requirement — *the graph
is queryable by pattern* — and the numbers are stark:

| question | A | B | C |
|---|---|---|---|
| what does this run say about 0x1bc | 4 edges | 14 (whole index) | 2 |
| what does 0x1bc call | 4 edges | 14 (whole index) | 2 |
| which artifacts does 0x1bc relate to | 4 edges | 14 (whole index) | 19 (whole index) |
| which bytes were not covered | 7 edges | 14 (whole index) | 19 (whole index) |
| what is related to 0x1bc at all | 4 edges | 14 (whole index) | 2 |

Model B is the smallest index and the least addressable: half the questions need a walk of the whole index,
because the facts live inside a property instead of being edges. Model C fixes the call graph and leaves the
artifacts and the ranges buried. Model A answers every question from the edges touching the node it names.
[VERIFIED]

### 3.4 The cost of A

Stated plainly, because it is the price of the choice: A carries 3.43 edges per receipt (B carries 1.00), and
its index is 29,400 bytes against a 13,282-byte chain — about 2.2× the chain it indexes. [VERIFIED] The index
is a derived artifact and rebuildable, so the duplication is a cost of serving, not of custody; and 13% of it
is the payload copy that model D avoids. [INFERRED]

## 4. The decision

**Model A: one edge per asserted fact, and every edge cites the receipt that backs it.** [INFERRED]

- The rule names addressability as the point of the graph, and A is the only model where every question is
  a hop. The three requirements the rule does state are all satisfied by every model, so the deciding
  requirement is the one the rule states in prose: *the join has to leave that identity addressable by the
  rest of the fleet* (`33-join-design.md:52-54`).
- A receipt may back several edges, and that is not a contradiction: the receipt remains the evidence, and
  the edge names it. The edge id is `<receipt>#<relation>#<target>`, so an edge *is* a receipt assertion, not
  a free-floating fact. [INFERRED]
- The properties are copied onto the edge (A) rather than fetched from the chain (D), because the difference
  is 13% of the index and the reader usually wants the claim and the receipt in one hop. The graph still
  names the receipt, so the chain remains the evidence trail and the index is checked against it. [INFERRED]
- The chain own links (`prev` to `id`) are **not** graph edges: they are the evidence trail, and duplicating
  them in the index would make the index a second copy of the chain. [INFERRED]

## 5. The design

### 5.1 The nodes

A node is a thing, named by a stable identifier the rows already carry. The id scheme:

| node | id |
|---|---|
| the chain | `chain:<the first receipt id>` — stable as the chain grows |
| the sweep | `sweep:<sweep_id>` |
| the binary | `binary:<binary_id>` |
| a function | `fn:<binary_id>@<address>` |
| an artifact | `artifact:<artifact id>` |
| a blind spot | `gap:<binary_id>:<gap>` |
| an unexplored range | `range:<binary_id>:<start>-<end>` |
| a receipt that names nothing | `receipt:<receipt id>` — the fallback, never a silence |

### 5.2 The edges

One relation per asserted fact. The relations the layer derives, per row kind:

| row kind | edges |
|---|---|
| `receipt.header`, `stone.header` | `chain --declares--> sweep`, `sweep --scans--> binary` |
| `result.function` | `chain --asserts--> fn`, `fn --calls--> fn` per call target, `fn --produced_graph--> artifact`, `fn --produced_decompilation--> artifact` |
| `result.blindspot` | `chain --blind_spot--> gap`, `gap --covers--> range` per range |
| `receipt.verification` | `chain --verifies--> chain` |
| anything else | `chain --<kind>--> receipt:<id>` — the fallback |

A verification row names its subject by `subject.chain_id` when it carries one. When it carries
only a label — `subject.chain`, a path or a name — the graph does **not** invent an id for it: the
edge points at the fallback node `receipt:<id>`, and the receipt is listed by `unaddressed()`.
Rule 2.2 asks for a stable identifier, and a label is not one. [INFERRED]

### 5.3 The properties on an edge

The facts the edge asserts, minus the envelope (the sequence, the ids, the hashes, the signature). A property
that is null is not a property, so it is not written. [VERIFIED]

### 5.4 Dialect-agnostic

The graph is over the *rows*, not over one dialect: a `qmr1` row carries its payload under `body` and is
identified by `id`; a `stone-v1` row carries its payload flat and is identified by `row_hash`. The same
index therefore covers both — measured, on both chains (`33-join-design.md` §2.1: the format is the
interface, a language is an implementation detail). [VERIFIED]

### 5.5 The index, and how it is checked

The index is a document: `{"version": "graph-1", "chain": ..., "nodes": [...], "edges": [...]}`, in the
canonical form the layer already uses (`spec/canonical-json.md`). It is derived from the chain, and
`verify_against(rows)` re-derives it and compares — so an index that has drifted from its chain is
**detected**, not trusted. [INFERRED]

### 5.6 The API, in the layer

`Graph::index(rows)` builds it; `Graph::incident(node)`, `by_kind`, `by_receipt` and `by_property` query
it; `to_index` and `from_index` move it across a boundary; `verify_against(rows)` checks it against the
chain. And one honest report: `unaddressed()` lists the receipts that named no stable identifier — the rows
that do not satisfy the rule first requirement, said out loud rather than papered over. [INFERRED]

### 5.7 The conformance vector

The format is the interface, so the index of the ARM32 chain ships as a vector (`vectors/graph.json`), and
the lab — an independent implementation, written in another language — checks it. [INFERRED]

## 6. The exit test

1. The index of the published ARM32 chain is built, and it has the measured shape (44 nodes, 48 edges, 3.43
   edges per receipt).
2. Every rule-compliance property holds: every edge cites a receipt, every receipt is reachable, the edge
   ids are unique, both endpoints are nodes, and no edge carries a fact the chain does not carry.
3. Every one of the eight questions is answered from the edges touching the node it names — no whole-index
   walk.
4. The index is deterministic: building it twice gives the same bytes.
5. An index that has drifted from its chain is **detected** by `verify_against`.
6. The same index is produced for the `stone-v1` chain, from the same code.
7. The lab, written independently in Python, reproduces the vector.

## 7. What this does not settle

- **Who hosts the first graph, and which project takes it.** The layer builds and checks an index; where it
  is served is the fleet question `33-join-design.md` §5 leaves open. [UNVERIFIED]
- **Whether a graph is a thing the fleet stores, or a view every consumer derives.** The layer supports both —
  the index is derived, serialisable, and checkable against the chain — and the choice is the substrate
  question. [UNVERIFIED]
- **The pattern vocabulary.** This step answers *the graph is queryable by pattern*; it does not define the
  patterns pincher and lever-runner would query. That is the fleet question, and the open one in
  `33-join-design.md` §5. [UNVERIFIED]
- **The verification rows name their subject by label, not by a stable id.** The server writes
  `subject.chain` as `run` or a path; rule 2.2 asks for a stable identifier. The graph reports these rows as
  unaddressed rather than inventing an id, and the fix belongs to the server crate. [VERIFIED]


## 8. What was built, and what it measured

The layer grew the graph in version 0.3.0 (`SuperInstance/zword-receipts` @ `24ab11d`, pushed
2026-12-24): `src/graph.rs` (the module), `spec/graph.md` (the byte contract), `tests/graph.rs`
(thirteen tests), `vectors/graph.json` (the index of the published ARM32 chain) and
`conformance/verify_graph.py` (the independent reader). [VERIFIED]

| the exit test | what it measured |
|---|---|
| 1. the shape | 44 nodes, 48 edges, 3.43 edges per receipt, over the published `qmr1` chain (14 receipts) |
| 2. the rule properties | all five hold: every edge cites a receipt that is in the chain, every receipt is reachable, the edge ids are unique, both endpoints of every edge are nodes, and no edge carries a fact the chain does not carry |
| 3. the eight questions | each answered from the edges touching the node it names — 4, 4, 4, 14, 7, 4, 14, 4 edges, 55 in all, and no question costs a walk of the 48-edge index |
| 4. determinism | two builds give the same bytes, and the document survives the round trip through `to_index` and `from_index` |
| 5. drift | a moved target or a dropped edge is detected by `verify_against`, and the verdict says which node or edge moved |
| 6. the other dialect | the same code indexes the `stone-v1` chain — 45 nodes, 49 edges |
| 7. the independent reader | the Python reader, written from the spec and not from the Rust, reproduces `vectors/graph.json` byte for byte |

The battery was checked against a deliberate fault as well as a clean run: breaking the edge id
scheme fails the vector test, and renaming the `calls` relation fails the question test. [VERIFIED]

**One rule moved in the building.** The lab's model A gave a verification row a node
`chain:<label>` — `chain:run` for the server's rows, which name their subject by a path or a
name. The shipped layer does not: a row that names its subject by a stable `chain_id` gets a chain
node, and a row that names it by a label gets the fallback node and is listed by `unaddressed()`.
Neither measured chain holds a verification row, so the measured shapes are unchanged. [VERIFIED]

**One honest list.** The published `stone-v1` chain holds one receipt that names nothing: the seal
row, which is an annotation and not a claim. The graph lists it under `unaddressed()` rather than
inventing an id for it. [VERIFIED]

**Published.** `zword-receipts` 0.3.0 is on crates.io (53 files, 393.6 KiB packaged, MIT,
rust-version 1.76, not yanked, published 2026-12-24) and docs.rs builds the layer. A fresh consumer
that depends only on the published 0.3.0 emitted a chain, indexed it (44 nodes, 48 edges), asked it
about one function (four edges, all four relations), wrote the index out, checked it against its chain
(matches), broke it (the verdict says which edge moved), appended a client row (45 nodes, 49 edges) and
saw the old index reported as drifted against the longer chain. [VERIFIED]

**What is still open.** The server's verification rows name their subject by label, so the graph
reports them as unaddressed; the fix belongs to the server crate, not to this layer. And where the
index is hosted — beside the chain or in the substrate store — is still the fleet question this
document does not answer. [UNVERIFIED]


## 9. The graph, served

The layer builds the index; the server hands it out (`SuperInstance/zword-receipts` @ `e7e1f9e`,
pushed 2026-12-24): a fourth MCP tool, `read_graph`, over the same stdio JSON-RPC 2.0 and with no
SDK. [VERIFIED]

The tool answers a question about the chain and says what the question cost:

| asked | answered | cost |
|---|---|---|
| `{"address": "0x1bc"}` | 4 edges — `asserts`, `calls`, `produced_graph`, `produced_decompilation` | 4 edges: a **hop** |
| `{"kind": "calls"}` | 5 edges | 48 edges: a **scan** |
| `{}` | all 48 edges, over 44 nodes and 14 receipts | 48 edges: a scan |

The cost is in the answer, because the cost is what the reader is buying: a hop is the edges
touching the node the question named, and a scan is the whole index. [VERIFIED]

Three things come with it:

- **The two verdicts.** The graph says what it is an index of: `chain_ok` and `signature_ok`,
  never one. [VERIFIED]
- **The honest report.** `unaddressed` names the receipts that named no stable identifier. Over
  the published `stone-v1` subject it names exactly one: the seal row, which is an annotation and
  not a claim. [VERIFIED]
- **Nothing written.** Reading the graph leaves the store byte for byte what it was, and the tool
  never records a verdict — the law that holds for `verify_chain` holds here too. [VERIFIED]

With `{"index": true}` the whole `graph-1` document comes back, so a client can carry the index
and query it itself. [VERIFIED]

**The surface stays the upstream's.** The graph is additive, and it is versioned the way the
upstream versions its own extra tools (`--qmr2` in `quilt-mcp-receipts/server.mjs:441-445`): the
default surface is the upstream's exact three, and `--graph` (or `GRAPH=1`) adds the fourth. The
interoperability check runs the default, so the upstream's own client still passes all ten checks
**unmodified**: there is no fourth edit to the vendored client, and no assertion was weakened.
[VERIFIED]

The server's crate therefore needs the layer that has the graph: `zword-receipts-mcp` 0.2.0
depends on `zword-receipts` >= 0.3.0. The published 0.1.0 still rides the 0.2 layer and keeps
working. [VERIFIED]

**What the tests say.** Twelve tests in `mcp/tests/graph.rs` — the measured shape, the hop, the
scan, the named node, the refused node, the refused limit, the corrupt store, the index taken
away, the unchanged store, the two verdicts, the receipts that named nothing, and the tool list in
both modes — plus the exit test's graph check over the published `stone-v1` subject and the
protocol test's four-tool list: fifty-five tests in the workspace, green. [VERIFIED]

**What this does not settle.** The server now serves the graph, which is an answer of convenience
rather than of record: where the fleet stores a graph is still the substrate question this document
does not answer. [UNVERIFIED]


**Published.** `zword-receipts-mcp` 0.2.0 is on crates.io (15 files, 103.6 KiB packaged, MIT,
rust-version 1.76, not yanked, published 2026-12-24) and it depends on `zword-receipts` >= 0.3.0, the
layer that has the graph. The published 0.1.0 still rides the 0.2 layer and keeps working. [VERIFIED]

**Checked from outside.** The binary was installed from the registry
(`cargo install zword-receipts-mcp --version 0.2.0`, which pulled the layer 0.3.0), and against
that installed binary: the upstream's own client passed all ten checks, and the graph tool over the
published ARM32 chain answered 44 nodes, 48 edges and 14 receipts, with the question about 0x1bc
answered in four edges — a hop — and the two verdicts true. [VERIFIED]

One honest note about the verdicts: the server's signing mode has to match the chain's. A server
started with a shared secret cannot check the signatures of an ed25519 chain, and the tool says so
(`signature_ok: false`, `signature_why: "the signature at row 0 does not verify"`) rather than
hiding it. [VERIFIED]
