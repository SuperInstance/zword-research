// Reader A: trusts the rows. Reads a chain, checks closure over the rows it can see,
// and reports the blind-spot rows it finds. It never opens the store.
//
// Usage: node check_chain.mjs <chain.jsonl>

import { readFileSync } from 'node:fs';

const [, , chainPath] = process.argv;
const rows = readFileSync(chainPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

const functions = rows.filter((r) => r.kind === 'result.function');
const blindspots = rows.filter((r) => r.kind === 'result.blindspot');
const byAddress = new Map(functions.map((f) => [f.address, f]));

const isComplete = (f) => f.claim?.status === 'complete' && f.claim?.graph_status === 'complete';
const closureViolations = [];
for (const f of functions) {
  for (const target of f.call_targets ?? []) {
    const t = byAddress.get(target);
    if (!t) { closureViolations.push({ kind: 'unresolved_edge', from: f.address, to: target }); continue; }
    if (isComplete(f) && !isComplete(t)) {
      closureViolations.push({ kind: 'complete_reaches_incomplete', from: f.address, to: target, to_status: t.claim?.graph_status ?? t.claim?.status });
    }
  }
}

// The softer signal: the tool's own boundary claim says complete while an axis says partial.
const discrepancies = functions
  .filter((f) => f.claim?.status === 'complete' && (f.claim?.graph_status !== 'complete' || f.claim?.ir_status !== 'complete'))
  .map((f) => ({ address: f.address, name: f.name, tool_claim: f.claim.status, graph_status: f.claim.graph_status, ir_status: f.claim.ir_status, blocker: f.blocker?.reason ?? null }));

const flagged = functions.filter((f) => f.blocker || !isComplete(f)).map((f) => ({ address: f.address, name: f.name, claim: f.claim, blocker: f.blocker?.reason ?? null }));

console.log(JSON.stringify({
  chain: chainPath,
  rows: rows.length,
  functions: functions.length,
  blindspot_rows: blindspots.length,
  blindspot_gaps: blindspots.map((b) => b.gap),
  closure_violations: closureViolations,
  status_discrepancies: discrepancies,
  functions_not_cleanly_complete: flagged,
  verdict: closureViolations.length ? 'closure violated' : 'no closure violation visible in the rows',
}, null, 2));
