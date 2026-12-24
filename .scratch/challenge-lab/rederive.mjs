// Reader B: re-derives. For every function row it opens the artifact the row NAMES and
// checks the row's claim against what the artifact actually says. A forgery that lies
// about a function shows up here, even when the chain itself verifies.
//
// Usage: node rederive.mjs <chain.jsonl> <zword-binary> <store-dir>

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [, , chainPath, zwordPath, storeDir] = process.argv;
const rows = readFileSync(chainPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const functions = rows.filter((r) => r.kind === 'result.function');

const mismatches = [];
const confirmed = [];
for (const f of functions) {
  if (!f.graph_artifact_id) { mismatches.push({ address: f.address, reason: 'no graph artifact named' }); continue; }
  let graph;
  try {
    const out = execFileSync(zwordPath, ['read', f.binary_id, f.address, '--artifact-id', f.graph_artifact_id, '--store', storeDir], { encoding: 'utf8' });
    graph = JSON.parse(out);
  } catch (e) {
    mismatches.push({ address: f.address, reason: 'artifact unreadable', detail: String(e.stderr ?? e).slice(0, 200) });
    continue;
  }
  const actual = { graph_status: graph.status, warnings: graph.warnings ?? [], call_targets: (graph.call_targets ?? []).map((n) => '0x' + n.toString(16)) };
  const claimed = { graph_status: f.claim?.graph_status, warnings: f.blocker ? [f.blocker.reason] : [], call_targets: f.call_targets ?? [] };
  const same = actual.graph_status === claimed.graph_status
    && JSON.stringify(actual.warnings) === JSON.stringify(claimed.warnings)
    && JSON.stringify(actual.call_targets) === JSON.stringify(claimed.call_targets);
  if (same) confirmed.push({ address: f.address, name: f.name, graph_status: actual.graph_status });
  else mismatches.push({ address: f.address, name: f.name, claimed, actual });
}

console.log(JSON.stringify({
  chain: chainPath,
  functions_checked: functions.length,
  confirmed: confirmed.length,
  mismatches,
  verdict: mismatches.length ? 'the chain over-claims: re-derivation disagrees' : 'every claim re-derives',
}, null, 2));
