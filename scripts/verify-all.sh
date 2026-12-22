#!/usr/bin/env bash
# Turn-key confirmation of the measured findings in docs/strategy/29-verification-conformance.md.
# No build, no network and no private key is required: every check reads published artefacts
# plus the two zero-dependency readers in .scratch/q5-lab/verifier/.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

command -v node   >/dev/null || { echo "node is required" >&2; exit 1; }
command -v python3 >/dev/null || { echo "python3 is required" >&2; exit 1; }
python3 -c 'import cryptography' 2>/dev/null || {
  echo "the independent reader needs: python3 -m pip install cryptography" >&2; exit 1; }

echo "== 1/3  qmr truncation (fresh run, fresh stores, fresh secrets)"
( cd .scratch/q5-lab/qmr && mkdir -p truncation && node truncation.mjs > truncation/stdout.txt )
echo "    wrote .scratch/q5-lab/qmr/truncation/results.json"

echo
echo "== 2/3  documented expectations (receipt chains + truncation)"
python3 scripts/check_expectations.py

echo
echo "== 3/3  stranger sandbox"
# The producer's private key is deliberately not published. Mint a throwaway one so the
# isolation probe has a real file it must fail to read — otherwise it would report a
# weaker result than the one documented.
bash scripts/mint-lab-keys.sh
bash scripts/stranger-verify.sh

echo
echo "ALL CHECKS PASSED"
