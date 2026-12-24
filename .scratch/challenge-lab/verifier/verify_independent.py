#!/usr/bin/env python3
"""Reader B: an independent reader, written from the specification, not from the
format's code.

It re-derives the chain with its own canonicalisation and its own hashing, and
checks the tip signature with its own ed25519 verifier. If it agrees with the
reference reader, the chain is readable by someone who never ran the reference
implementation -- which is the point of the exit test.

Usage: python3 verify_independent.py <dir-with-chain-and-keyring>
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

GENESIS = "STONE-GENESIS-1"


def canonical(value) -> str:
    """The canonical serialisation: keys sorted recursively, no whitespace."""
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return json.dumps(value)
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, list):
        return "[" + ",".join(canonical(item) for item in value) + "]"
    if isinstance(value, dict):
        parts = [
            json.dumps(key, ensure_ascii=False) + ":" + canonical(item)
            for key, item in sorted(value.items())
            if item is not None
        ]
        return "{" + ",".join(parts) + "}"
    raise TypeError(f"cannot canonicalise {type(value).__name__}")


def sha256_hex(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def row_hash(row: dict, prev: str) -> str:
    """The stone-v1 row hash: sha256 over canonicalJSON([prev, row without row_hash])."""
    rest = {key: value for key, value in row.items() if key != "row_hash"}
    return sha256_hex(canonical([prev, rest]))


def is_annotation(row: dict) -> bool:
    """A stone.* row that is not the header: self-hashed, and the tip does not advance."""
    kind = row.get("kind", "")
    return kind.startswith("stone.") and kind != "stone.header"


def verify(chain_path: Path, keyring_path: Path) -> dict:
    rows = [
        json.loads(line)
        for line in chain_path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    keyring = json.loads(keyring_path.read_text(encoding="utf-8"))

    if not rows or rows[0].get("kind") != "stone.header":
        return {"reader": "independent", "chain_ok": False, "why": "no stone.header row 0"}

    genesis = rows[0].get("genesis", GENESIS)
    prev = genesis
    tip = None
    chain_ok = True
    why = None
    sign_row = None
    sign_row_hash_ok = True

    for row in rows:
        if is_annotation(row):
            # An annotation is self-hashed against the current tip, and the tip
            # does not advance into it.
            if tip is not None and row_hash(row, tip) != row.get("row_hash"):
                sign_row_hash_ok = False
            if row.get("kind") == "stone.sign" and sign_row is None:
                sign_row = row
            continue
        computed = row_hash(row, prev)
        if computed != row.get("row_hash"):
            chain_ok = False
            why = f"row_hash mismatch at seq {row.get('seq')}"
            break
        prev = computed
        tip = computed

    if chain_ok and sign_row is None:
        chain_ok = False
        why = "no stone.sign row stapled"

    signature_ok = False
    signature_why = None
    signed_tip = None
    if sign_row is not None:
        signed_tip = sign_row.get("tip")
        if signed_tip != tip:
            signature_why = "signed tip does not match the chain tip"
        else:
            message = b"stone-v2" + signed_tip.encode("utf-8")
            try:
                # The keyring publishes one convention: an SPKI PEM. This reader
                # loads it with its own library and uses the raw key bytes.
                public_key = Ed25519PublicKey.from_public_bytes(
                    serialization.load_pem_public_key(
                        keyring["public_key_pem"].encode("utf-8")
                    ).public_bytes(
                        encoding=serialization.Encoding.Raw,
                        format=serialization.PublicFormat.Raw,
                    )
                )
                public_key.verify(bytes.fromhex(sign_row["sig"]), message)
                signature_ok = True
            except (InvalidSignature, ValueError) as error:
                signature_why = f"signature invalid: {type(error).__name__}"
        if not sign_row_hash_ok:
            signature_ok = False
            signature_why = "the stapled signature row's own hash does not match"

    return {
        "reader": "independent",
        "dialect": "stone-v1",
        "chain_ok": chain_ok,
        "links": len([r for r in rows if not is_annotation(r)]),
        "tip": tip,
        "why": why,
        "signature_ok": signature_ok,
        "signature_why": signature_why,
        "covers_tip": bool(signature_ok and signed_tip == tip and tip is not None),
        "signed_tip": signed_tip,
        "signer": {
            "alg": sign_row.get("alg") if sign_row else None,
            "key_id": sign_row.get("key_id") if sign_row else None,
            "signer_role": sign_row.get("signer_role") if sign_row else None,
        },
    }


def main() -> int:
    if len(sys.argv) < 2:
        print("usage: verify_independent.py <dir>", file=sys.stderr)
        return 2
    directory = Path(sys.argv[1])
    verdict = verify(directory / "chain.jsonl", directory / "keyring.json")
    print(json.dumps(verdict))
    return 0 if verdict["chain_ok"] and verdict["signature_ok"] and verdict["covers_tip"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
