# Step 1 exit test — the second prediction, written before the second run

Written 2026-12-23, after the first attempt missed. The first prediction is kept unedited at
`prediction.md`; this file is the second attempt, written before the second run.

## What the first attempt taught

The command was right; the **name** was wrong. `rustc` mangles `add_two` to
`_RNvCs1sRw4cpoMxN_6sample7add_two`, zword indexes the mangled name, and the reply was:

```json
{"status":"not_found","message":"No indexed name matches. …","similar":[{"address":"0x14ce0","name":"_RNvCs1sRw4cpoMxN_6sample7add_two"}], …}
```

So the first prediction failed on three points, and they are worth naming: the status was `not_found`,
not `complete`; there was no pseudocode key at all; and the reply carried `annotations`, `debug_info`,
`detail`, `message`, `name` and `similar` — keys I had not predicted. The envelope was **not** the IR's
shape, and I had said as much in the prediction: the envelope's key names live in `src/decompile.rs`,
which the prediction did not read. That is where the miss came from.

## The second prediction

The same function, addressed rather than named:

```
zword decompile /tmp/zword-lab/sample 0x14ce0 --store /tmp/zword-lab/store --detail brief
```

| I expect | Why |
|---|---|
| one JSON object with the envelope keys `annotations`, `binary_id`, `debug_info`, `detail` | the same envelope the not-found reply used; those keys do not depend on whether the lookup succeeded |
| a `status` of `"complete"` | `add_two` is an add and a return, both exact; `AnalysisStatus` is external, so the string is `complete` |
| **one** key holding the pseudocode text, and I do not know its name | the CLI calls it "the answer"; the IR renders `FunctionIr` into a `Decompilation` at `src/decompile.rs:408`, and I did not read that file |
| the pseudocode is one function that adds two arguments and returns the sum | `Effect::Binary` renders as C-like text |
| no `similar` key, and no `message` key, because the lookup succeeded | the not-found reply's keys are for the failure path |
| the same 64-hex `binary_id` | the artifact did not change |
| `debug_info.import_status` still `"applied"`, with `imported.function_signature` 1928 | the DWARF is in the binary; the import already happened |
| the signature's type spelling is one of `int64_t`, `long` or `i64` — I am not sure which | the IR records `RegisterSlice { root, low_bit, bits }`, and the emitter maps a 64-bit slice to a C type; the mapping is in the emitter, which I did not read |

## How this one is judged

Right means: one JSON object; the envelope keys `annotations`, `binary_id`, `debug_info`, `detail` are
present; the status is `complete`; exactly one key holds a pseudocode body that adds its two arguments and
returns the sum; `similar` and `message` are gone; the binary id is unchanged. A wrong key name for the
pseudocode is recorded as a miss on the envelope, not on the contents, and says so.
