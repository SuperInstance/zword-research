#!/usr/bin/env bash
# Verify the recorded chains the way a stranger must: a foreign uid, no network, and no
# access to the producer's private key. Requires bwrap; skips cleanly when it is absent.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LAB="$ROOT/.scratch/q5-lab"

if ! command -v bwrap >/dev/null 2>&1; then
  echo "SKIP: bwrap is not installed, so the stranger environment cannot be reproduced here."
  echo "      On Debian/Ubuntu: apt-get install bubblewrap"
  exit 0
fi

NODE_DIR="${LAB_NODE_DIR:-$(dirname "$(dirname "$(command -v node)")")}"
if [ ! -x "$NODE_DIR/bin/node" ]; then
  echo "FAIL: no node at $NODE_DIR/bin/node — set LAB_NODE_DIR to a Node install" >&2
  exit 1
fi

run() {
  bwrap --ro-bind / / --tmpfs /tmp \
    --ro-bind "$NODE_DIR" /tmp/node \
    --ro-bind "$LAB/verifier" /tmp/work/verifier \
    --ro-bind "$LAB/export" /tmp/work/export \
    --ro-bind "$LAB/export-sealed" /tmp/work/export-sealed \
    --ro-bind "$LAB/tampered" /tmp/work/tampered \
    --tmpfs "$HOME" --proc /proc --dev /dev \
    --unshare-all --uid 65534 --gid 65534 --die-with-parent \
    --setenv HOME /tmp --setenv PATH /tmp/node/bin:/usr/bin:/bin \
    --chdir /tmp/work -- "$@"
}

echo "--- isolation probe (uid, key readability, network) ---"
run /tmp/node/bin/node /tmp/work/verifier/isolation_probe.mjs

echo "--- open chain, stone reader ---"
run /tmp/node/bin/node /tmp/work/verifier/verify_stone.mjs \
    --chain /tmp/work/export/chain.jsonl \
    --key /tmp/work/export/producer.pub.pem \
    --keyring /tmp/work/export/keyring.json

echo "--- open chain, independent python reader ---"
run /usr/bin/python3 /tmp/work/verifier/verify_independent.py --mode js \
    --chain /tmp/work/export/chain.jsonl \
    --key /tmp/work/export/producer.pub.pem \
    --keyring /tmp/work/export/keyring.json
