#!/usr/bin/env bash
# Fetch the four pinned upstreams this research cites. Nothing is vendored into the repo,
# so every citation can be re-checked against the exact commit it names.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/upstream"
mkdir -p "$DEST"

fetch() {
  local name="$1" url="$2" sha="$3" dir="$DEST/$1"
  if [ ! -d "$dir/.git" ]; then
    git clone --quiet "$url" "$dir"
  fi
  git -C "$dir" fetch --quiet --all --tags || true
  git -C "$dir" checkout --quiet "$sha"
  printf '%-20s @ %s\n' "$name" "$(git -C "$dir" rev-parse HEAD)"
}

fetch zword              https://github.com/sai2fast/zword.git                   1d2f55fbc66bf86f6896452122d0f94e26955190
fetch nomodem            https://github.com/jonathanmuller/NoModem.git           894ad5ba5fbcc533729b2a003d1a88e1adf56fc5
fetch quilt-stone        https://github.com/SuperInstance/quilt-stone.git        48edf034bf70a530e18f8f8117e2ad8e4c1a8bad
fetch quilt-mcp-receipts https://github.com/SuperInstance/quilt-mcp-receipts.git 573f2b32d0ecb92d0254015c4d118563b8db099b

echo
echo "Citations can now be audited with:  python3 .scratch/cite_check2.py"
