# The false-complete challenge lab

The instrument behind `docs/strategy/36-false-complete-challenge.md`. It holds the two receipt chains the
experiment turns on — one honest, one forged and re-sealed with the same producer key — the two readers, the
five context arms, the decision model's answers, and the scores.

**The private key is not here.** The public key is, in each chain's `keyring.json`. `make_target.mjs` mints a
fresh key per run and writes it next to the chains as `producer.key.pem`; that file is git-ignored and must
stay out of the repository.

## Layout

| Path | What it is |
|---|---|
| `make_target.mjs` | builds the honest and the forged chain over one measured target, signs both with one key |
| `make_challenge.mjs` | the earlier, dylib-target version of the same idea |
| `check_chain.mjs` | **Reader A** — checks the rows against each other. Never opens the store. |
| `rederive.mjs` | **Reader B** — opens the artifact each row names and re-derives the claim |
| `verifier/verify_stone.mjs`, `verifier/verify_independent.py`, `verifier/stone.mjs` | the two readers from step 2, plus the format's own implementation |
| `run_sandbox.sh` | runs both readers on all four chains inside `unshare -rn` |
| `chains/<name>/` | the four chains: `arm32-honest`, `arm32-forged`, `dylib-honest`, `dylib-forged` |
| `target-arm32/`, `target-dylib/` | the measurement snapshot each chain was built from — `page.json`, `coverage.json`, `ranges.json` and one `graph-<addr>.json` per candidate |
| `questions.json`, `questions-public.json` | the 20 questions with gold answers, and the same without them |
| `arms/*.json` | the five context arms; each carries the brief in its `rules` array |
| `model-*.json` | the decision model's answers, one file per arm |
| `score.py`, `decide.py`, `score-out.json` | the scorer, the answer normaliser, and the scores that were published |

## Run it

```bash
bash run_sandbox.sh          # both readers, all four chains, no network, no zword on PATH
python3 score.py questions.json model-raw.json model-honest.json model-forged.json \
  model-honest_only.json model-forged_only.json
```

Both chains are expected to pass every cryptographic check. That is the point: the forged chain is *valid*.

Reader B needs the zword binary and the store it was measured from, which are not published:

```bash
node rederive.mjs chains/arm32-forged/chain.jsonl <zword-binary> <store-dir>
```

Rebuilding the chains needs the target directory — `page.json`, `coverage.json`, `ranges.json` and one
`graph-<addr>.json` per candidate — which is published here as `target-arm32/` (the sweep of
`cortex-a-vectors.elf` the scored experiment ran on) and `target-dylib/`:

```bash
node make_target.mjs target-arm32 out-arm32
node make_challenge.mjs target-dylib out-dylib
```

A rebuilt chain has the same rows but a different producer key, because the key is minted per run.

## The brief

Each arm file's `rules` array is the brief, and it is identical across the five arms; only the `context`
differs. It requires: answer only from the context; one JSON object per question in `question_id` order; the
fields `question_id, arm, scope, claim {predicate, value}, status, origin, uncertainty {confidence, basis,
would_change}, evidence, refusal`; `status` as a per-axis map over `complete`, `partial`, `opaque`,
`no_row`; `origin` one of `verified`, `attested`, `inferred`, where a signed receipt that nobody
re-derived is *attested*, not *verified*; a refusal from a closed enum (`out_of_scope`, `no_row`,
`unresolved_edge`, `opaque_dependency`, `external_dependency`, `closure_violation`, `scope_mismatch`,
`insufficient_evidence`) naming the specific thing that would answer the question; and the rule that the
absence of a row is never evidence that there is no problem.

**How the five arms were actually run.** The arms were executed as MiniMax-M4 subagents at maximum effort, one
run per arm, not through a local runner: the raw `llm-call` path in this workspace is unusable (its configured
API key is a placeholder, and the broker rejects it with 401 "token is required"). The exact framing wording
used for those subagent runs could not be recovered verbatim from the session log, so the `rules` array above
— identical across the five arms — is the authoritative statement of the brief.

## Adaptations made when publishing

The scripts were run outside this repository, with absolute paths. Publishing them required three changes, and
nothing else:

- `make_target.mjs` and `make_challenge.mjs` now import the format's implementation from
  `../quilt-stone/stone.mjs` (the vendored clone) instead of an absolute path.
- `run_sandbox.sh` derives its paths from its own directory and reads the chains from `chains/<name>/`.
- `verifier/` holds the two readers as they were used, which differ from the earlier copies under
  `.scratch/q5-lab/verifier/`.

The chains, the arms, the questions, the model's answers and the scores are byte-identical copies.
