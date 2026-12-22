# zword capsule receipt — what a second installation can and cannot check

> Lead (Mavis) · 2026-12-21 · zword @ `1d2f55f` · `.scratch/zword-target/debug/zword-capsule` (debug build; never rebuilt)
> Supersedes the `[UNMEASURED] Capsule receipt: no capsule CLI, zword-capsule binary not built` line in
> `.scratch/q5-lab/zw/RESULTS.md` and the "Capsule receipt: UNMEASURED" note in
> `docs/strategy/29-verification-conformance.md` §8.

## Corrections to the earlier note

- `zword-capsule` **exists**: `src/bin/zword-capsule.rs` (128 lines) with `cold`, `cold-capsule-store`,
  `cold-native`, `seal`, `restore-scratch`, `replay`, and a debug build was already present. The `zword`
  CLI's own help has no capsule command — that is what the earlier note actually measured.
- The thin-ARM64-Mach-O ≤ 512 KiB gate belongs to the **cold source route** only (`src/capsule.rs:2493-2510`);
  `cold-native` on an ELF failed with `Error: cold capsule requires a thin ARM64 Mach-O`. `seal`, `replay`
  and `restore-scratch` accept any capsule up to `MAX_CAPSULE_BYTES` = 8 MiB (`src/capsule.rs:64`).
- The bound that actually blocked the earlier store is `MAX_CANDIDATES` = 256 (`src/capsule.rs:69`): a
  23,917-candidate store is refused with `Error: invalid sweep inventory index`. Also
  `MAX_SNAPSHOT_BYTES` = 512 KiB (`:67`) and `MAX_MEMBERS` = 64 (`:68`).

## Sample

A 16,008-byte unstripped ELF (`tiny.c`, `symtab` present) swept to completion: `binary_id e8ecd394…`,
14 candidates, 14 complete rows, `pending=0`.

Seal receipt from installation A, verbatim:

```json
{"sha256":"6ae5553461658206655e5b074daa2dd4e6b209bc34953342913b9f6c8496ad16","binary_id":"e8ecd394b0c63fd1b2d02436f79434e9d1a4c44f9c2ce7d8d2b05f45d34356aa","sweep_id":"5bdd57d4d4d1b24f97748c77368438b8a1ad4c81c488d456061bef57690434a3","capsule_bytes":30585,"members":7,"rows":14,"complete_rows":14,"partial_rows":0,"archive_sha256":"f07b5fe80b0f08fb4718f308dcb4ebed73a15cd21c9a756834418d6219d0cec3","provenance":{"origin":"local","authenticated":true,"cache_label":"cached, produced by this installation"}}
```

Ten fields, and **none of them identifies a producer**: no key id, no signature, no installation id
(`src/capsule.rs:115-126`). The `sha256` field is exactly `sha256sum` of the capsule file — an unkeyed digest.

## Measured

| Reader | Operation | `provenance` |
|---|---|---|
| A (sealed it) | `seal` | `origin:"local"`, `authenticated:true`, "cached, produced by this installation" |
| A | `replay` | `origin:"local"`, `authenticated:true` |
| B (never saw it) | `replay` | `origin:"received"`, `authenticated:false`, "cached, unauthenticated: integrity-checked only" |
| B | `restore-scratch` | same `received`; store materialised; B's `stores/` registry gained one entry; B has **no** `capsules/` registry |

All three archives are byte-identical (`archive_sha256 f07b5fe8…`) — B re-derives the analysis output exactly
and still cannot attribute it.

Integrity is real:

| Input | Result |
|---|---|
| correct capsule, wrong `--sha256` | `Error: capsule content SHA-256 mismatch` |
| one byte flipped, original digest | `Error: capsule content SHA-256 mismatch` |
| one byte flipped, **its own** digest | `Error: capsule member digest mismatch for input.bin` |

## What it means

The capsule receipt is an **integrity and local-provenance** receipt, not an authenticity receipt.
`provenance` is a lookup in the *reading* installation's own registry, whose entry name is an HMAC under that
installation's key (`src/store/trust.rs:1678`), so no second installation can confirm it — which is exactly
why B answers `received`. The substrate states the limit itself (`src/capsule.rs:106-113`): "The seal is
stored in or beside the capsule, so an author of the whole capsule makes all of that agree with any content."

Side observation: `sweep_id` is not per-binary — `/usr/bin/env` and this 16 KB sample both produced
`5bdd57d4d4d1b24f97748c77368438b8a1ad4c81c488d456061bef57690434a3`.

## Reproduce

```sh
cd .scratch/q5-lab/zw/capsule
gcc -O0 -o tiny tiny.c
export ZWORD_STATE_DIR=/home/proart/projects/zword/.scratch/q5-lab/zw/state-a
ZW=/home/proart/projects/zword/.scratch/zword-target/release/zword
$ZW sweep-prepare $PWD/tiny --store $PWD/store-t
$ZW sweep-run <binary_id> <sweep_id> --store $PWD/store-t    # twice, until pending=0
CAP=/home/proart/projects/zword/.scratch/zword-target/debug/zword-capsule
$CAP seal --store $PWD/store-t --binary-id <id> --sweep-id <id> --capsule $PWD/t.capsule --output $PWD/t.archive
ZWORD_STATE_DIR=…/state-b $CAP replay --capsule $PWD/t.capsule --sha256 <sha> --output $PWD/b-replay.archive
ZWORD_STATE_DIR=…/state-b $CAP restore-scratch --capsule $PWD/t.capsule --sha256 <sha> --store $PWD/restored-b
```
