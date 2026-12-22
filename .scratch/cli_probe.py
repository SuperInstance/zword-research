#!/usr/bin/env python3
"""CLI smoke-test driver for zword.

Runs each command, records wall time, exit code, and the JSON keys of stdout
(trimmed). Never writes outside --store.
"""
import json
import subprocess
import sys
import time

BIN = sys.argv[1]
STORE = sys.argv[2]

results = []


def run(label, args, text_mode=False, timeout=600):
    cmd = [BIN] + args
    t0 = time.time()
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        rc, out, err = p.returncode, p.stdout, p.stderr
        timed_out = False
    except subprocess.TimeoutExpired:
        rc, out, err, timed_out = None, "", "", True
    dt = time.time() - t0
    rec = {
        "label": label,
        "cmd": " ".join(args),
        "wall_s": round(dt, 3),
        "exit_code": rc,
        "timed_out": timed_out,
        "stdout_bytes": len(out),
        "stderr_bytes": len(err),
    }
    if text_mode:
        lines = out.splitlines()
        rec["mode"] = "text"
        rec["output_line_count"] = len(lines)
        rec["output_preview"] = lines[:8]
    else:
        s = out.strip()
        if s.startswith("{") or s.startswith("["):
            try:
                parsed = json.loads(s)
                rec["mode"] = "json"
                if isinstance(parsed, dict):
                    rec["json_top_keys"] = sorted(parsed.keys())
                    rec["json_preview"] = json.dumps(parsed, indent=2)[:1200]
                elif isinstance(parsed, list):
                    rec["json_top_keys"] = ["<array>"]
                    rec["json_len"] = len(parsed)
                    rec["json_preview"] = json.dumps(parsed[:2], indent=2)[:900]
            except Exception as exc:
                rec["mode"] = "unparsed"
                rec["parse_error"] = str(exc)
                rec["output_preview"] = out[:600]
        else:
            rec["mode"] = "plain"
            rec["output_preview"] = out[:600]
    if err.strip():
        rec["stderr_preview"] = err.strip()[:600]
    results.append(rec)
    return rec


STORE_ARG = ["--store", STORE]

run("version", ["--version"])
run("help", ["--help"])

BINS = [
    ("/bin/ls", "main", "0x107fe0", "Usage:"),
    ("/bin/bash", "maybe_make_export_env", "0x35210", "usage:"),
    ("/usr/bin/python3", "PyUnicode_EncodeFSDefault", "0x672c20", "EX_USAGE"),
]

for path, fname, entry, needle in BINS:
    run(f"inspect {path}", ["inspect", path])
    run(f"find-function {path} {fname}", ["find-function", path, fname] + STORE_ARG)
    run(f"decompile {path} {fname} --text", ["decompile", path, fname, "--text"] + STORE_ARG, text_mode=True)
    run(f"decompile {path} {entry} --text", ["decompile", path, entry, "--text"] + STORE_ARG, text_mode=True)
    run(f"callers {path} {fname}", ["callers", path, fname] + STORE_ARG)
    run(f"find-string {path} {needle}", ["find-string", path, needle] + STORE_ARG)

print(json.dumps(results, indent=2))
