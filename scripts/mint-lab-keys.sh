#!/usr/bin/env bash
# The lab's private keys are deliberately NOT published — a published signing key would
# let anyone forge the very chain the repo asks readers to verify. Mint a throwaway one so
# that (a) the isolation probe has a real file it must fail to read, and (b) make_chain.mjs
# can re-sign when the chain is regenerated from scratch.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEY="$ROOT/.scratch/q5-lab/keys/producer.key"
mkdir -p "$(dirname "$KEY")"
node -e '
const { generateKeyPairSync } = require("node:crypto");
const { writeFileSync } = require("node:fs");
const { privateKey } = generateKeyPairSync("ed25519", {
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
writeFileSync(process.argv[1], privateKey, { mode: 0o600 });
' "$KEY"
echo "minted $KEY (throwaway — verifiers only ever need export/producer.pub.pem)"
