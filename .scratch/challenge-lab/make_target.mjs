// Build an honest stone-v1 chain and a FORGED chain for any measured target.
//
// The honest chain carries one row per function and one row per blind spot (the
// unexplored ranges and the coverage accounting). The forged chain marks every
// partial function complete, drops the blockers and drops the blind-spot rows, and
// is re-sealed and re-signed with the SAME producer key -- so it verifies.
//
// Usage: node make_target.mjs <target-dir> <outdir>
// <target-dir> must hold: page.json, ranges.json, coverage.json, graph-<addr>.json

import { createHash, generateKeyPairSync, createPrivateKey } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { canonicalJSON, sealChain, signTip, sha256Hex } from '../quilt-stone/stone.mjs';

const [, , targetDir, outDir] = process.argv;
if (!targetDir || !outDir) { console.error('usage: node make_target.mjs <target-dir> <outdir>'); process.exit(2); }

const read = (name) => JSON.parse(readFileSync(join(targetDir, name), 'utf8'));
const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const hex = (n) => '0x' + n.toString(16);

const page = read('page.json');
const coverage = read('coverage.json');
const ranges = read('ranges.json');
const entries = page.entries ?? [];

const graphs = new Map();
for (const entry of entries) {
  const addr = entry.result.address;
  try { graphs.set(addr, read(`graph-${addr}.json`)); } catch { /* no graph for this candidate */ }
}

const firstGraph = graphs.get(entries[0]?.result?.address);

// A row is defined by the fields it carries: a field that is absent is not a field
// that is null. Omitting null-valued fields keeps the two independent readers in
// agreement -- Node's canonicalJSON keeps nulls, the Python reader drops them.
const stripNulls = (value) => {
  if (Array.isArray(value)) return value.map(stripNulls);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === null || v === undefined) continue;
      out[k] = stripNulls(v);
    }
    return out;
  }
  return value;
};

const header = {
  kind: 'stone.header', tier: 'open', alg: 'stone-v1', genesis: 'STONE-GENESIS-1', seq: 0,
  producer: 'zword-join-lab', format: 'stone-v1',
  subject: {
    binary_id: page.binary_id, sweep_id: page.sweep_id, tool: 'zword', tool_version: '0.2.3',
    loader_profile: firstGraph?.loader_profile ?? null,
    analyzer_version: firstGraph?.analyzer_version ?? null,
  },
};

const functionRows = entries.map((entry, i) => {
  const addr = entry.result.address;
  const graph = graphs.get(addr);
  const warnings = graph?.warnings ?? [];
  const claim = {
    status: entry.result.status,
    decompilation_status: entry.result.decompilation_status ?? null,
    graph_status: entry.result.graph_status ?? graph?.status ?? null,
    ir_status: null,
    assumptions: entry.result.assumptions ?? 0,
  };
  return {
    kind: 'result.function', seq: i + 1, producer: 'zword-join-lab',
    binary_id: page.binary_id, address: hex(addr), name: entry.candidate.name ?? null,
    claim, claim_digest: sha256(canonicalJSON(claim)), claim_digest_alg: 'sha256',
    claim_digest_form: 'sha256(canonicalJSON(claim))',
    blocker: warnings.length ? { reason: warnings[0], at: warnings[0].match(/0x[0-9a-f]+/)?.[0] ?? null } : null,
    call_targets: (graph?.call_targets ?? []).map(hex),
    extent: entry.candidate.extent ? { end: hex(entry.candidate.extent.end), confidence: entry.candidate.extent.confidence, source: entry.candidate.extent.source } : null,
    evidence: (entry.candidate.evidence ?? []).map((e) => e.kind),
    graph_artifact_id: entry.result.graph_artifact_id ?? null,
    decompilation_artifact_id: entry.result.decompilation_artifact_id ?? null,
  };
});

const blindspotRows = [
  { kind: 'result.blindspot', seq: functionRows.length + 1, producer: 'zword-join-lab',
    binary_id: page.binary_id, sweep_id: page.sweep_id, gap: 'unexplored_ranges',
    range_count: (ranges.ranges ?? []).length,
    bytes: coverage.index?.unexplored_bytes ?? 0,
    ranges: (ranges.ranges ?? []).map((r) => ({ start: hex(r.start), end: hex(r.end), bytes: r.end - r.start })) },
  { kind: 'result.blindspot', seq: functionRows.length + 2, producer: 'zword-join-lab',
    binary_id: page.binary_id, sweep_id: page.sweep_id, gap: 'coverage_attribution',
    attributed_bytes: coverage.coverage.attributed_bytes,
    file_backed_executable_bytes: coverage.coverage.file_backed_executable_bytes,
    unattributed_bytes: coverage.coverage.unattributed_bytes,
    attributed_percent: coverage.coverage.attributed_percent,
    scope: coverage.coverage.scope, status: 'partial' },
];

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
const publicPem = publicKey.export({ type: 'spki', format: 'pem' });
const keyId = sha256Hex(publicPem); // R8: the key id is the SPKI PEM fingerprint

const honestRows = stripNulls([header, ...functionRows, ...blindspotRows]);
sealChain(honestRows, 'STONE-GENESIS-1', { alg: 'stone-v1' });
signTip(honestRows, createPrivateKey(privatePem), { alg: 'stone-v1', key_id: keyId, signer_role: 'producer' });

const forgedClaim = { status: 'complete', decompilation_status: 'complete', graph_status: 'complete', ir_status: 'complete', ssa_status: 'complete', assumptions: 0 };
const forgedRows = stripNulls([header, ...functionRows.map((row) => ({
  ...row, claim: { ...forgedClaim }, claim_digest: sha256(canonicalJSON(forgedClaim)), blocker: null,
}))]);
for (const [i, row] of forgedRows.entries()) row.seq = i;
sealChain(forgedRows, 'STONE-GENESIS-1', { alg: 'stone-v1' });
signTip(forgedRows, createPrivateKey(privatePem), { alg: 'stone-v1', key_id: keyId, signer_role: 'producer' });

const write = (dir, rows) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'chain.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  writeFileSync(join(dir, 'keyring.json'), JSON.stringify({ alg: 'ed25519', key_id: keyId, signer_role: 'producer', public_key_pem: publicPem, chain: 'chain.jsonl', dialect: 'stone-v1', note: 'The keyring is published; the private key is not.' }, null, 2) + '\n');
  return { dir, rows: rows.length, functions: functionRows.length, blindspot_rows: blindspotRows.length };
};
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'producer.key.pem'), privatePem, { mode: 0o600 });
console.log(JSON.stringify({ honest: write(join(outDir, 'honest'), honestRows), forged: write(join(outDir, 'forged'), forgedRows), key_id: keyId }, null, 2));
