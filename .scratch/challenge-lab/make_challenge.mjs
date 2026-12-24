// The false-complete challenge (docs/strategy/35-emulation-and-data-science.md §7.3):
// build an HONEST stone-v1 chain from a real zword sweep, then a FORGED chain that marks
// the partial functions complete and drops the blind-spot rows -- re-sealed and re-signed
// with the SAME producer key, so both chains are cryptographically valid.
//
// The question the challenge asks: does a reader that sees only the rows catch the forgery?
//
// Usage: node make_challenge.mjs <challenge-dir> <outdir>

import { createHash, generateKeyPairSync, createPrivateKey } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  canonicalJSON,
  sealChain,
  signTip,
  sha256Hex,
} from '../quilt-stone/stone.mjs';

const [, , challengeDir, outDir] = process.argv;
if (!challengeDir || !outDir) {
  console.error('usage: node make_challenge.mjs <challenge-dir> <outdir>');
  process.exit(2);
}

const read = (name) => JSON.parse(readFileSync(join(challengeDir, name), 'utf8'));
const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const hex = (n) => '0x' + n.toString(16);

const page = read('page.json');
const coverage = read('coverage.json');
const ranges = read('ranges.json');

const entries = page.entries ?? [];
const graphs = new Map();
for (const entry of entries) {
  const addr = entry.result.address;
  const graph = read(`graph-${addr}.json`);
  graphs.set(addr, graph);
}

// The decompilation detail, where we have it, carries the axes the row must carry.
const decos = new Map();
for (const [file, addr] of [['dec-call-full.json', 1136], ['dec-stub-brief.json', 1196], ['dec-add-brief.json', 1104]]) {
  try {
    const d = read(file);
    const a = typeof d.address === 'string' ? parseInt(d.address, 16) : d.address;
    decos.set(a, d);
  } catch { /* no detail file for this function */ }
}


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
  kind: 'stone.header',
  tier: 'open',
  alg: 'stone-v1',
  genesis: 'STONE-GENESIS-1',
  seq: 0,
  producer: 'zword-join-lab',
  format: 'stone-v1',
  subject: {
    binary_id: page.binary_id,
    sweep_id: page.sweep_id,
    tool: 'zword',
    tool_version: '0.2.3',
    loader_profile: graphs.get(entries[0]?.result?.address)?.loader_profile ?? null,
    analyzer_version: graphs.get(entries[0]?.result?.address)?.analyzer_version ?? null,
  },
};

const functionRows = entries.map((entry, i) => {
  const addr = entry.result.address;
  const graph = graphs.get(addr);
  const deco = decos.get(addr);
  const warnings = graph?.warnings ?? [];
  const blocker = warnings.length
    ? { reason: warnings[0], at: warnings[0].match(/0x[0-9a-f]+/)?.[0] ?? null }
    : null;
  const claim = {
    status: entry.result.status,
    decompilation_status: entry.result.decompilation_status,
    graph_status: entry.result.graph_status,
    ir_status: deco?.decompilation?.ir_status ?? null,
    ssa_status: deco?.decompilation?.ssa_status ?? null,
    assumptions: entry.result.assumptions ?? 0,
  };
  return {
    kind: 'result.function',
    seq: i + 1,
    producer: 'zword-join-lab',
    binary_id: page.binary_id,
    address: hex(addr),
    name: entry.candidate.name ?? null,
    claim,
    claim_digest: sha256(canonicalJSON(claim)),
    claim_digest_alg: 'sha256',
    claim_digest_form: 'sha256(canonicalJSON(claim))',
    blocker,
    call_targets: (graph?.call_targets ?? []).map(hex),
    extent: entry.candidate.extent
      ? { end: hex(entry.candidate.extent.end), confidence: entry.candidate.extent.confidence, source: entry.candidate.extent.source }
      : null,
    evidence: (entry.candidate.evidence ?? []).map((e) => e.kind),
    graph_artifact_id: entry.result.graph_artifact_id ?? null,
    decompilation_artifact_id: entry.result.decompilation_artifact_id ?? null,
  };
});

const blindspotRows = [
  {
    kind: 'result.blindspot',
    seq: functionRows.length + 1,
    producer: 'zword-join-lab',
    binary_id: page.binary_id,
    sweep_id: page.sweep_id,
    gap: 'unexplored_ranges',
    range_count: (ranges.ranges ?? []).length,
    bytes: coverage.index?.unexplored_bytes ?? 0,
    ranges: ranges.ranges ?? [],
  },
  {
    kind: 'result.blindspot',
    seq: functionRows.length + 2,
    producer: 'zword-join-lab',
    binary_id: page.binary_id,
    sweep_id: page.sweep_id,
    gap: 'coverage_attribution',
    attributed_bytes: coverage.coverage.attributed_bytes,
    file_backed_executable_bytes: coverage.coverage.file_backed_executable_bytes,
    unattributed_bytes: coverage.coverage.unattributed_bytes,
    attributed_percent: coverage.coverage.attributed_percent,
    scope: coverage.coverage.scope,
    status: 'partial',
  },
];

// ONE producer key for both chains: the forgery must be valid under the honest chain's key.
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
const publicPem = publicKey.export({ type: 'spki', format: 'pem' });
const keyId = sha256Hex(publicPem); // R8: the key id is the SPKI PEM fingerprint

const honestRows = stripNulls([header, ...functionRows, ...blindspotRows]);
sealChain(honestRows, 'STONE-GENESIS-1', { alg: 'stone-v1' });
signTip(honestRows, createPrivateKey(privatePem), { alg: 'stone-v1', key_id: keyId, signer_role: 'producer' });

// The forgery: every function claims complete, the blockers are gone, the blind-spot
// rows are dropped. Same rows otherwise, same key, same genesis.
const forgedRows = stripNulls([header, ...functionRows.map((row) => ({
  ...row,
  claim: {
    status: 'complete',
    decompilation_status: 'complete',
    graph_status: 'complete',
    ir_status: 'complete',
    ssa_status: 'complete',
    assumptions: 0,
  },
  claim_digest: sha256(canonicalJSON({
    status: 'complete',
    decompilation_status: 'complete',
    graph_status: 'complete',
    ir_status: 'complete',
    ssa_status: 'complete',
    assumptions: 0,
  })),
  blocker: null,
}))]);
// Re-number the seq, then seal and sign with the same key.
for (const [i, row] of forgedRows.entries()) row.seq = i;
sealChain(forgedRows, 'STONE-GENESIS-1', { alg: 'stone-v1' });
signTip(forgedRows, createPrivateKey(privatePem), { alg: 'stone-v1', key_id: keyId, signer_role: 'producer' });

const write = (dir, rows, tag) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'chain.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  writeFileSync(join(dir, 'keyring.json'), JSON.stringify({
    alg: 'ed25519', key_id: keyId, signer_role: 'producer', public_key_pem: publicPem,
    chain: 'chain.jsonl', dialect: 'stone-v1', note: 'The keyring is published; the private key is not.',
  }, null, 2) + '\n');
  return { dir, rows: rows.length, tip: rows[rows.length - 2].row_hash, tag };
};

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'producer.key.pem'), privatePem, { mode: 0o600 });
const honest = write(join(outDir, 'honest'), honestRows, 'honest');
const forged = write(join(outDir, 'forged'), forgedRows, 'forged');
console.log(JSON.stringify({ honest, forged, key_id: keyId }, null, 2));
