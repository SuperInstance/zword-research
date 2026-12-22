# Reproduce and confirm

Everything in `docs/strategy/29-verification-conformance.md` was measured, not asserted. This page is how
you check it yourself. Two tiers:

| Tier | Needs | Confirms |
|---|---|---|
| **1 — verify (default)** | `node`, `python3` + `cryptography`, optionally `bwrap` | every documented verdict, from published artefacts, in ~1 minute |
| **2 — rebuild** | the Rust toolchain, ~8 GiB RAM, ~10 minutes | the zword capsule receipts, by producing them again |

## Tier 1 — verify what is published

```sh
git clone https://github.com/SuperInstance/zword-research
cd zword-research
python3 -m pip install cryptography     # the only dependency of the independent reader
bash scripts/verify-all.sh
```

That runs three things and exits non-zero if any documented claim fails:

1. **`qmr truncation`** — builds 3-row chains in both dialects, damages them five ways, and reads each with a
   fresh `quilt-mcp-receipts` server. Confirms that dropping the tail (or emptying the store) still verifies,
   that removing a middle or first row does not, and that a running server never notices.
2. **`check_expectations.py`** — runs **two independent readers** (`stone.mjs` and a from-scratch Python
   reader) over the published chain and all eight tamper variants, and asserts the documented verdict for each:
   evidence, attribution, sealed-tier refusal, wrong-key refusal, and reader agreement.
3. **`stranger-verify.sh`** — repeats the verification inside a `bwrap` sandbox: uid 65534, no network, home
   masked, only the export bundle bound read-only. It prints the isolation proof before the verdicts. Skips
   cleanly if `bubblewrap` is not installed.

## Tier 2 — rebuild the zword side

The capsule receipts need zword's own binaries, which are **not** published here (33 GB of build output).

```sh
bash scripts/fetch-upstreams.sh          # clones the four pinned upstreams into upstream/
CARGO_TARGET_DIR="$PWD/.scratch/zword-target" \
  cargo build --manifest-path upstream/zword/Cargo.toml --bin zword-capsule
```

Then follow `.scratch/q5-lab/zw/capsule/RESULTS.md`: seal a store in one installation, and `replay` /
`restore-scratch` it from a second one. The expected result is that the second installation answers
`origin:"received", authenticated:false` — the capsule receipt is an integrity receipt, not an authenticity one.

## What is deliberately not in this repository

| Excluded | Why |
|---|---|
| `.scratch/zword-target/` (33 GB) | build output; `scripts/fetch-upstreams.sh` + `cargo build` recreates it |
| `upstream/` (182 MB) | four pinned third-party clones, one of them AGPL-3.0 — fetched at the exact SHAs instead |
| `keys/producer.key`, `verification/verifier.key`, `installation.key` | publishing a signing key would let anyone forge the chain this repo asks you to verify. `scripts/mint-lab-keys.sh` mints a throwaway one. The **public** keys are published — they are all a verifier needs. |
| `.scratch/env.txt`, `.scratch/home-inventory.txt` | host-personal probes of the author's machine |

One file with an alarming name **is** published: `.scratch/q5-lab/qmr/secrets.mjs`. It holds lab-invented
throwaway HMAC keys — the file says so on its first line — because `qmr/run.mjs` imports them and the qmr
experiments cannot run without it. They protect nothing.

## Regenerating the chain from scratch

```sh
bash scripts/mint-lab-keys.sh
cd .scratch/q5-lab
node make_chain.mjs                    # new key, new chain, new tamper variants
python3 run_matrix.py                  # 12 cases x 3 readers x 2 environments = 72 runs
node make_verification_chain.mjs       # verification writes a row of its own
```

A regenerated chain mints a **new** key, so its digests will not match the ones quoted in the documents. The
findings do not depend on those digests — they depend on the verdicts, which is what `verify-all.sh` checks.

## Re-auditing the citations

```sh
bash scripts/fetch-upstreams.sh
python3 .scratch/cite_check2.py
```

Every `path:line` citation that points into a cloned repository is resolved and range-checked. Citations into
repositories that are not cloned here are reported as `remote_or_unresolved`; their load-bearing lines were
verified through the GitHub API instead.
