#!/usr/bin/env python3
"""Minimal MCP stdio probe for zword-mcp.

Spawns the server, performs the initialize handshake, lists tools, makes one
tools/call, then exits cleanly. Newline-delimited JSON-RPC (MCP stdio framing).
"""
import json
import subprocess
import sys
import threading
import time

BIN = sys.argv[1]
STORE = sys.argv[2]
IMPORT_ROOT = sys.argv[3]
CALL_TOOL = sys.argv[4] if len(sys.argv) > 4 else "decompile"
CALL_ARGS = json.loads(sys.argv[5]) if len(sys.argv) > 5 else {"path": "/bin/ls", "name": "main"}

proc = subprocess.Popen(
    [BIN, "--store", STORE, "--import-root", IMPORT_ROOT],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE,
    text=True,
    bufsize=1,
)

stderr_lines = []


def drain_stderr():
    for line in proc.stderr:
        stderr_lines.append(line.rstrip("\n"))


t = threading.Thread(target=drain_stderr, daemon=True)
t.start()

responses = {}
events = []


def reader():
    for line in proc.stdout:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            events.append({"_raw": line})
            continue
        if "id" in msg and "method" not in msg:
            responses[msg["id"]] = msg
        else:
            events.append(msg)


rt = threading.Thread(target=reader, daemon=True)
rt.start()


def send(obj):
    proc.stdin.write(json.dumps(obj) + "\n")
    proc.stdin.flush()


def wait_for(req_id, timeout=120):
    deadline = time.time() + timeout
    while time.time() < deadline:
        if req_id in responses:
            return responses.pop(req_id)
        time.sleep(0.05)
    return None


out = {}
t0 = time.time()
send({
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
        "protocolVersion": "2025-06-18",
        "capabilities": {},
        "clientInfo": {"name": "zword-build-probe", "version": "0.0.1"},
    },
})
init = wait_for(1, 60)
out["initialize"] = init
if init is None:
    print(json.dumps({"error": "no initialize response", "stderr": stderr_lines[-20:]}, indent=2))
    proc.kill()
    sys.exit(2)

send({"jsonrpc": "2.0", "method": "notifications/initialized"})

send({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
tools = wait_for(2, 120)
if tools is not None:
    tl = tools.get("result", {}).get("tools", [])
    out["tools_list_envelope_keys"] = sorted(tools.keys())
    out["tools_list_result_keys"] = sorted(tools.get("result", {}).keys())
    out["tool_count"] = len(tl)
    out["first_15_tool_names"] = [t.get("name") for t in tl[:15]]
    out["all_tool_names"] = [t.get("name") for t in tl]
else:
    out["tool_count"] = None

send({"jsonrpc": "2.0", "id": 3, "method": "tools/call",
      "params": {"name": CALL_TOOL, "arguments": CALL_ARGS}})
call = wait_for(3, 180)
if call is not None:
    out["tools_call_envelope_keys"] = sorted(call.keys())
    out["tools_call_result_keys"] = sorted(call.get("result", {}).keys())
    out["tools_call_is_error"] = call.get("result", {}).get("isError")
    out["tools_call_content_types"] = [c.get("type") for c in call.get("result", {}).get("content", [])]
    txt = "".join(c.get("text", "") for c in call.get("result", {}).get("content", []))
    try:
        parsed = json.loads(txt)
        out["tools_call_payload_top_keys"] = sorted(parsed.keys()) if isinstance(parsed, dict) else type(parsed).__name__
        out["tools_call_payload_preview"] = json.dumps(parsed, indent=2)[:1800]
    except Exception:
        out["tools_call_payload_preview"] = txt[:1200]
else:
    out["tools_call"] = None

out["server_notifications"] = [e.get("method") for e in events][:20]
out["stderr_tail"] = stderr_lines[-15:]
out["elapsed_s"] = round(time.time() - t0, 2)

try:
    proc.stdin.close()
except Exception:
    pass
try:
    proc.wait(timeout=15)
except Exception:
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except Exception:
        proc.kill()
out["exit_code"] = proc.returncode

print(json.dumps(out, indent=2))
