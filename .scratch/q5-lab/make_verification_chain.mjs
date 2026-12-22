import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, createPrivateKey } from 'node:crypto';
import { join } from 'node:path';
import * as stone from './verifier/stone.mjs';

const LAB = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
const OUT = join(LAB, 'verification');
mkdirSync(OUT, { recursive: true });

const kp = generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
writeFileSync(join(OUT, 'verifier.key'), kp.privateKey, { mode: 0o600 });
const priv = createPrivateKey(kp.privateKey);
const key_id = stone.ed25519Fingerprint(kp.publicKey);

const subjectPath = join(LAB, 'export', 'chain.jsonl');
const subjectText = readFileSync(subjectPath, 'utf8');
const subjectSha = stone.sha256Hex(subjectText);
const subjectRows = stone.parseJsonl(subjectText);

function runReader(cmd) {
  const out = execFileSync(cmd[0], cmd.slice(1), { encoding: 'utf8' });
  return JSON.parse(out);
}

const readers = [
  { name: 'stone-js', cmd: ['node', join(LAB, 'verifier', 'verify_stone.mjs'), '--chain', subjectPath, '--key', join(LAB, 'export', 'producer.pub.pem'), '--keyring', join(LAB, 'export', 'keyring.json')] },
  { name: 'python-independent', cmd: ['python3', join(LAB, 'verifier', 'verify_independent.py'), '--mode', 'js', '--chain', subjectPath, '--key', join(LAB, 'export', 'producer.pub.pem'), '--keyring', join(LAB, 'export', 'keyring.json')] },
];

const rows = [];
rows.push({ kind: 'stone.header', alg: 'stone-v1', genesis: 'STONE-GENESIS-1', tier: 'open', role: 'verifier', subject: 'verification-of-subject-chain' });
let seq = 1;
for (const r of readers) {
  const v = runReader(r.cmd);
  rows.push({
    kind: 'receipt',
    seq: seq,
    subject: 'verification',
    subject_chain_sha256: subjectSha,
    subject_rows: subjectRows.length,
    subject_tip: v.chain.tip,
    dialect: 'stone-v1',
    reader: r.name,
    runtime: v.runtime,
    verdict: v.policy.evidence ? 'evidence' : 'rejected',
    attributed: v.policy.attributed,
    covers_tip: v.policy.covers_tip,
    reasons: v.policy.reasons,
  });
  seq += 1;
}

stone.sealChain(rows, 'STONE-GENESIS-1', { alg: 'stone-v1' });
stone.signTip(rows, priv, { alg: 'stone-v1', key_id: key_id, signer_role: 'verifier' });
const text = rows.map(function (r) { return JSON.stringify(r); }).join('\n') + '\n';
writeFileSync(join(OUT, 'chain.jsonl'), text);
writeFileSync(join(OUT, 'verifier.pub.pem'), kp.publicKey);
writeFileSync(join(OUT, 'keyring.json'), JSON.stringify({ [key_id]: kp.publicKey }, null, 2) + '\n');

console.log(JSON.stringify({
  ok: true,
  verifier_key_id: key_id,
  subject_chain_sha256: subjectSha,
  rows: rows.length,
  verification_rows: rows.filter(function (r) { return r.kind === 'receipt'; }).map(function (r) { return { reader: r.reader, verdict: r.verdict, attributed: r.attributed }; }),
  note: 'subject chain untouched; verification lives in its own chain',
}, null, 2));
