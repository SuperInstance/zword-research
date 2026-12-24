#!/usr/bin/env bash
# Verify every challenge chain with BOTH readers, in a sandbox with no network,
# no zword on PATH and no state directory -- the same rigour as step 2's exit test.
#
# Published copy: paths are derived from this script's own directory, so the lab
# runs from inside the research repo. The chains live in ./chains/<name>/.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SB="$HERE/sandbox"
mkdir -p "$SB"
for chain in arm32-honest arm32-forged dylib-honest dylib-forged; do
  d="$SB/$chain"; mkdir -p "$d"
  cp "$HERE/chains/$chain/chain.jsonl" "$HERE/chains/$chain/keyring.json" "$d/"
  cp "$HERE/verifier/verify_stone.mjs" "$HERE/verifier/verify_independent.py" "$HERE/verifier/stone.mjs" "$d/"
  echo "### $chain"
  ( cd "$d" && unshare -rn sh -c '
      echo -n "reader A (stone.mjs): "; node verify_stone.mjs . 2>&1 | tr -d "\n" | tail -c 300; echo
      echo -n "reader B (python):     "; python3 verify_independent.py . 2>&1 | tr -d "\n" | tail -c 300; echo
      echo "zword on PATH? $(command -v zword || echo no)"
    ' )
done
