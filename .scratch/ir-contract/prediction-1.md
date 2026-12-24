# Step 1 exit test — the prediction, written before the run

Written 2026-12-23, from `src/ir.rs` at `1d2f55fb` and `zword decompile --help`. The command it predicts
is:

```
zword decompile /tmp/zword-lab/sample add_two --store /tmp/zword-lab/store --detail brief
```

The target is a Rust program with two known functions, `add_two(a: i64, b: i64) -> i64` and
`scale(value: i64, factor: i64) -> i64`, built with `rustc -C opt-level=0` so the symbols survive.

## What I predict

**The reply is one JSON object.** The CLI's `--detail brief` is documented as "the answer, status, which
sources are partial, what is inferred, and the binary_id of a call made by path", so the object carries
those five things and nothing else.

**The keys are a mix of the IR's own names and the CLI's.** From the IR contract, a decompiled function
is a `FunctionIr` (`src/ir.rs:4234-4250`) rendered into a `Decompilation` by `src/decompile.rs:408`. So the
reply carries the IR's **status** vocabulary — `AnalysisStatus`, external, so the string is `complete` or
`partial` — and a status of `complete` requires the graph to be complete *and* both `partial_count` and
`opaque_count` to be zero (`src/ir.rs:4864-4871`).

| I expect | Why |
|---|---|
| a top-level status of `"complete"` | `add_two` is a two-instruction leaf: an add and a return, both exact, with no calls and no unresolved edges |
| the pseudocode as a single C-like function body: `int64_t add_two(int64_t a, int64_t b) { return a + b; }` or the same shape in Rust-ish types | `Effect::Binary` and `Effect::Return` render as C-like text; the emitter is the `EMIT` pass |
| a list naming which sources were partial — empty for this function | `src/ir.rs:4239`: `status` covers only the recorded reachable graph; nothing is partial here |
| a list of what was inferred — empty for this function | `assumptions` was 0 for the sample's own symbols |
| a `binary_id` of 64 hex | the binary id is the sha256 of the imported artifact, and `zword inspect` printed `127f55925174999a4dbeda976ad7b01045c9fd4f53af1c13681eca65580c85e0` |
| no `blocks`, no `instructions`, no `effects`, no `row_hash` | the IR itself is not in the brief answer; `--detail full` is what adds coverage, extents and evidence |

**What I am less sure of:** the exact key names the CLI uses for the pseudocode text and for the two
lists, and the exact type spelling in the signature (`int64_t`, `long`, or `i64`). The IR tells me the
*semantics* of the reply; the envelope's key names live in `src/decompile.rs`, which this prediction did
not read. If the key names differ from what I wrote, the prediction is wrong about the envelope and right
about the contents — and I will say so rather than rewrite the prediction.

## How the prediction is judged

Run the command above, then compare. Right means: the reply is one JSON object; it carries a status of
`complete`; the pseudocode is one function that adds its two arguments and returns the sum; the partial
and inferred lists are empty; and a 64-hex binary id is present. Any of those that fail is a failure of the
prediction, and it is recorded as such.
