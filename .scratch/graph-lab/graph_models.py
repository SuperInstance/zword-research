#!/usr/bin/env python3
"""Three candidate graph models over a real receipt chain, measured.

Rule 2.2 (docs/strategy/33-join-design.md) says a receipt is an edge in a live
graph. It does not say what one edge IS: a function row asserts several facts
(the sweep observed the function, the function calls another, the function
produced two artifacts). This lab builds the three plausible readings over the
measured ARM32 chains and scores them by the questions a reader actually asks.

The lab is dialect-agnostic, like the layer: qmr1 rows carry their payload
under "body" and are identified by "id"; stone-v1 rows carry their payload
flat and are identified by "row_hash".

Run: python3 graph_models.py            (writes graph-model-report.json)
"""

import hashlib
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
CHAINS = os.path.join(HERE, "chains")

# The envelope, not the payload: these are the chain metadata, not the claim.
ENVELOPE = {
    "seq",
    "id",
    "prev",
    "sig",
    "row_hash",
    "prev_hash",
    "producer",
    "alg",
    "format",
    "genesis",
    "body",
}


def load_rows(name):
    path = os.path.join(CHAINS, name)
    with open(path, encoding="utf-8") as handle:
        return [json.loads(line) for line in handle if line.strip()]


def canonical(value):
    """The layer canonical form: no whitespace, keys sorted, nulls kept."""
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def payload(row):
    """What the row claims, without the envelope."""
    body = row.get("body")
    if isinstance(body, dict):
        return {k: v for k, v in body.items() if k not in ENVELOPE}
    return {k: v for k, v in row.items() if k not in ENVELOPE}


def receipt_id(row):
    """The identity of the receipt: qmr1 says id, stone-v1 says row_hash."""
    return row.get("id") or row.get("row_hash")


def chain_id(rows):
    """A chain is named by its first row: stable as the chain grows."""
    return "chain:" + receipt_id(rows[0]) if rows else None


class Graph:
    """A property graph: nodes with stable ids, edges with one receipt each."""

    def __init__(self):
        self.nodes = {}
        self.edges = []

    def node(self, node_id, kind=None):
        if node_id not in self.nodes:
            self.nodes[node_id] = {"id": node_id, "kind": kind or node_id.split(":")[0]}
        return node_id

    def edge(self, source, kind, target, receipt, props=None):
        self.node(source)
        self.node(target)
        # The writer rule: a property that is null is not a property.
        props = {k: v for k, v in (props or {}).items() if v is not None}
        edge = {
            "id": f"{receipt}#{kind}#{target}",
            "kind": kind,
            "source": source,
            "target": target,
            "receipt": receipt,
            "props": props or {},
        }
        self.edges.append(edge)
        return edge

    def incident(self, node_id):
        """The edges touching a node: what a hop from that node costs."""
        return [
            edge
            for edge in self.edges
            if edge["source"] == node_id or edge["target"] == node_id
        ]

    def to_index(self):
        return {
            "nodes": sorted(self.nodes.values(), key=lambda n: n["id"]),
            "edges": sorted(self.edges, key=lambda e: e["id"]),
        }


def function_id(body):
    return f"fn:{body.get('binary_id')}@{body.get('address')}"


def model_a(rows):
    """One edge per asserted fact; every edge cites the receipt behind it."""
    graph = Graph()
    chain = chain_id(rows)
    graph.node(chain, "chain")
    for row in rows:
        body = payload(row)
        kind = body.get("kind", "")
        receipt = receipt_id(row)
        if kind in ("receipt.header", "stone.header"):
            subject = body.get("subject", {})
            sweep = "sweep:" + str(subject.get("sweep_id"))
            binary = "binary:" + str(subject.get("binary_id"))
            graph.edge(chain, "declares", sweep, receipt, {
                "tool": subject.get("tool"),
                "tool_version": subject.get("tool_version"),
                "tier": body.get("tier"),
            })
            graph.edge(sweep, "scans", binary, receipt, {})
        elif kind == "result.function":
            fn = function_id(body)
            graph.edge(chain, "asserts", fn, receipt, {
                "claim": body.get("claim", {}),
                "claim_digest": body.get("claim_digest"),
                "evidence": body.get("evidence", []),
                "blocker": body.get("blocker"),
                "extent": body.get("extent"),
            })
            for target in body.get("call_targets", []):
                graph.edge(fn, "calls", f"fn:{body.get('binary_id')}@{target}", receipt, {})
            for field, relation in (
                ("graph_artifact_id", "produced_graph"),
                ("decompilation_artifact_id", "produced_decompilation"),
            ):
                if body.get(field):
                    graph.edge(fn, relation, "artifact:" + body[field], receipt, {})
        elif kind == "result.blindspot":
            gap = f"gap:{body.get('binary_id')}:{body.get('gap')}"
            graph.edge(chain, "blind_spot", gap, receipt, {
                "bytes": body.get("bytes"),
                "range_count": body.get("range_count"),
                "scope": body.get("scope"),
                "status": body.get("status"),
            })
            for entry in body.get("ranges", []):
                node = f"range:{body.get('binary_id')}:{entry.get('start')}-{entry.get('end')}"
                graph.edge(gap, "covers", node, receipt, {"bytes": entry.get("bytes")})
        elif kind == "receipt.verification":
            subject = body.get("subject", {})
            target = subject.get("chain_id") or ("chain:" + str(subject.get("chain")))
            graph.edge(chain, "verifies", target, receipt, {
                "verdicts": body.get("verdicts", {}),
                "dialect": subject.get("dialect"),
                "tip": subject.get("tip"),
            })
        else:
            # An unknown kind is still evidence: it gets an edge, not a silence.
            graph.edge(chain, kind or "unknown", "receipt:" + receipt, receipt, body)
    return graph


def model_b(rows):
    """One edge per receipt row: the row is the edge; the rest are properties."""
    graph = Graph()
    chain = chain_id(rows)
    graph.node(chain, "chain")
    for row in rows:
        body = payload(row)
        kind = body.get("kind", "")
        receipt = receipt_id(row)
        if kind in ("receipt.header", "stone.header"):
            subject = body.get("subject", {})
            target = "sweep:" + str(subject.get("sweep_id"))
        elif kind == "result.function":
            target = function_id(body)
        elif kind == "result.blindspot":
            target = f"gap:{body.get('binary_id')}:{body.get('gap')}"
        elif kind == "receipt.verification":
            subject = body.get("subject", {})
            target = subject.get("chain_id") or ("chain:" + str(subject.get("chain")))
        else:
            target = "receipt:" + receipt
        graph.edge(chain, kind or "unknown", target, receipt, body)
    return graph


def model_c(rows):
    """One edge per row, plus a derived call graph; the rest stay properties."""
    graph = Graph()
    chain = chain_id(rows)
    graph.node(chain, "chain")
    for row in rows:
        body = payload(row)
        kind = body.get("kind", "")
        receipt = receipt_id(row)
        if kind in ("receipt.header", "stone.header"):
            subject = body.get("subject", {})
            target = "sweep:" + str(subject.get("sweep_id"))
        elif kind == "result.function":
            target = function_id(body)
        elif kind == "result.blindspot":
            target = f"gap:{body.get('binary_id')}:{body.get('gap')}"
        elif kind == "receipt.verification":
            subject = body.get("subject", {})
            target = subject.get("chain_id") or ("chain:" + str(subject.get("chain")))
        else:
            target = "receipt:" + receipt
        graph.edge(chain, kind or "unknown", target, receipt, body)
        if kind == "result.function":
            for call in body.get("call_targets", []):
                graph.edge(target, "calls", f"fn:{body.get('binary_id')}@{call}", receipt, {})
    return graph


def model_d(rows):
    """The fact edges of model A, but the payload stays in the chain: the index
    carries ids and relations only, and every fact is read back from the
    receipt that backs it."""
    graph = model_a(rows)
    for edge in graph.edges:
        edge["props"] = {}
    return graph


def properties(rows, graph):
    """The properties rule 2.2 demands, checked on the built graph."""
    receipt_ids = {receipt_id(row) for row in rows}
    payload_by_receipt = {receipt_id(row): payload(row) for row in rows}
    edge_ids = [edge["id"] for edge in graph.edges]
    node_ids = set(graph.nodes)

    every_edge_has_a_receipt = all(edge["receipt"] in receipt_ids for edge in graph.edges)
    every_receipt_is_reachable = all(
        any(edge["receipt"] == rid for edge in graph.edges) for rid in receipt_ids
    )
    edge_ids_unique = len(edge_ids) == len(set(edge_ids))
    endpoints_are_nodes = all(
        edge["source"] in node_ids and edge["target"] in node_ids for edge in graph.edges
    )

    # No fact the chain does not carry: every property value must appear
    # somewhere in the payload of the receipt that backs the edge.
    def carries(body, key, value):
        """Does the payload carry this fact: the same key, the same value,"
        anywhere in it?"""
        if isinstance(body, dict):
            for name, inner in body.items():
                if name == key and inner == value:
                    return True
                if carries(inner, key, value):
                    return True
            return False
        if isinstance(body, list):
            return any(carries(item, key, value) for item in body)
        return False

    stray = []
    for edge in graph.edges:
        body = payload_by_receipt.get(edge["receipt"], {})
        for key, value in edge["props"].items():
            if not carries(body, key, value):
                stray.append({"edge": edge["id"], "property": key})

    return {
        "every_edge_has_a_receipt": every_edge_has_a_receipt,
        "every_receipt_is_reachable": every_receipt_is_reachable,
        "edge_ids_unique": edge_ids_unique,
        "endpoints_are_nodes": endpoints_are_nodes,
        "facts_not_in_the_chain": len(stray),
    }


MODELS = {
    "A_fact_edges": model_a,
    "B_row_edges": model_b,
    "C_row_plus_calls": model_c,
    "D_fact_edges_no_props": model_d,
}


def _status_of(rows, edge):
    """The claim status behind an edge, read from the chain when the index
    does not carry it."""
    if edge["props"]:
        return edge["props"].get("claim", {}).get("status")
    for row in rows:
        if receipt_id(row) == edge["receipt"]:
            return payload(row).get("claim", {}).get("status")
    return None


def queries(rows, graph, address):
    """The questions a reader asks, and what each costs to answer."""
    chain = chain_id(rows)
    binary = payload(rows[0]).get("subject", {}).get("binary_id")
    fn = f"fn:{binary}@{address}"
    gap = f"gap:{binary}:unexplored_ranges"
    out = {}

    def record(name, cost, found):
        out[name] = {"edges_visited": cost, "found": found}

    incident = graph.incident(fn)
    chain_edges = graph.incident(chain)

    hits = [e for e in incident if e["kind"] in ("asserts", "result.function")]
    record("claims_about", len(incident) if hits else len(graph.edges), len(hits))

    hits = [e for e in incident if e["kind"] == "calls"]
    record("calls_of", len(incident) if hits else len(graph.edges), len(hits))

    hits = [e for e in incident if e["kind"].startswith("produced")]
    record("artifacts_of", len(incident) if hits else len(graph.edges), len(hits))

    hits = [e for e in chain_edges if e["kind"] in ("blind_spot", "result.blindspot")]
    record("blind_spots", len(chain_edges), len(hits))

    incident_gap = graph.incident(gap)
    hits = [e for e in incident_gap if e["kind"] == "covers"]
    record("uncovered_bytes", len(incident_gap) if hits else len(graph.edges), len(hits))

    hits = [e for e in incident if e["kind"] in ("asserts", "result.function")]
    record("evidence_for", len(incident) if hits else len(graph.edges), 1)

    hits = [
        e
        for e in chain_edges
        if e["kind"] in ("asserts", "result.function")
        and _status_of(rows, e) == "complete"
    ]
    record("complete_functions", len(chain_edges), len(hits))

    record("related_to", len(incident), len(incident))
    return out


def main():
    report = {"chains": {}, "models": {}}
    for name in sorted(os.listdir(CHAINS)):
        if not name.endswith(".jsonl"):
            continue
        rows = load_rows(name)
        with open(os.path.join(CHAINS, name), "rb") as handle:
            raw = handle.read()
        report["chains"][name] = {"rows": len(rows), "sha256": hashlib.sha256(raw).hexdigest()}
        for model_name, builder in MODELS.items():
            graph = builder(rows)
            index = graph.to_index()
            answered = queries(rows, graph, "0x1bc")
            hops = sum(1 for q in answered.values() if q["edges_visited"] < len(graph.edges))
            report["models"].setdefault(model_name, {})[name] = {
                "nodes": len(index["nodes"]),
                "edges": len(index["edges"]),
                "index_bytes": len(canonical(index).encode("utf-8")),
                "index_sha256": digest(canonical(index)),
                "edges_per_receipt": round(len(index["edges"]) / len(rows), 2),
                "hops_of_8": hops,
                "properties": properties(rows, graph),
                "edges_visited_total": sum(q["edges_visited"] for q in answered.values()),
                "answers": answered,
            }
    with open(os.path.join(HERE, "graph-model-report.json"), "w", encoding="utf-8") as handle:
        json.dump(report, handle, indent=1, sort_keys=True)
        handle.write("\n")

    for name in sorted(report["chains"]):
        chain = report["chains"][name]
        print(f"== {name}: {chain['rows']} rows, sha256 {chain['sha256'][:16]}…")
        print("   model               nodes   edges  e/receipt  hops/8  visited     bytes   props-ok")
        for model_name in MODELS:
            m = report["models"][model_name][name]
            ok = all(
                v is True or v == 0
                for v in m["properties"].values()
            )
            print(
                f"   {model_name:<18}{m['nodes']:>6}{m['edges']:>7}"
                f"{m['edges_per_receipt']:>11}{m['hops_of_8']:>9}"
                f"{m['edges_visited_total']:>9}{m['index_bytes']:>9}"
                f"{str(ok):>10}"
            )
        print()


if __name__ == "__main__":
    main()