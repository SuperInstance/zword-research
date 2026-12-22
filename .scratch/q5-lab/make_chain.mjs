import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { generateKeyPairSync, createPrivateKey } from 'node:crypto';
import { join } from 'node:path';
import * as stone from '../quilt-stone/stone.mjs';

const LAB = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
const ROOT = join(LAB, '..', '..');
const EXPORT = join(LAB, 'export');
const EXPORT_SEALED = join(LAB, 'export-sealed');
const KEYS = join(LAB, 'keys');
const TAMPER = join(LAB, 'tampered');
const VERIFIER = join(LAB, 'verifier');
for (const d of [EXPORT, EXPORT_SEALED, KEYS, TAMPER, VERIFIER]) mkdirSync(d, { recursive: true });
copyFileSync(join(ROOT, '.scratch/quilt-stone/stone.mjs'), join(VERIFIER, 'stone.mjs'));

const kp = generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
const publicKey = kp.publicKey;
const privateKey = kp.privateKey;
writeFileSync(join(KEYS, 'producer.key'), privateKey, { mode: 0o600 });
const priv = createPrivateKey(privateKey);
const fp = stone.ed25519Fingerprint(publicKey);
const key_id = fp;

const other = generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
writeFileSync(join(EXPORT, 'other.pub.pem'), other.publicKey);

const pagePath = join(ROOT, '.scratch/page.json');
const pageText = readFileSync(pagePath, 'utf8');
const page = JSON.parse(pageText);
const pageSha = stone.sha256Hex(pageText);
const arrKey = Object.keys(page).find(function (k) {
  const v = page[k];
  return Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && v[0] !== null;
});
const cands = arrKey ? page[arrKey] : [];
const SKIP = ['kind', 'seq', 'tier', 'genesis', 'alg', 'row_hash', 'prev', 'tampered'];

function scalar(o, max) {
  const out = {};
  let n = 0;
  for (const k of Object.keys(o)) {
    if (n >= max) break;
    if (SKIP.indexOf(k) !== -1) continue;
    const v = o[k];
    if (v === null || typeof v === 'string' || typeof v === 'boolean') { out[k] = v; n++; }
    else if (typeof v === 'number' && Number.isInteger(v)) { out[k] = v; n++; }
  }
  return out;
}

function buildRows(tier) {
  const rows = [];
  rows.push({ kind: 'stone.header', alg: 'stone-v1', genesis: 'STONE-GENESIS-1', tier: tier, producer: 'zword@1d2f55f', subject: 'sweep-page' });
  rows.push({ kind: 'receipt', seq: 1, subject: 'sweep-page', page_sha256: pageSha, array_field: arrKey || 'none', candidate_count: cands.length });
  let seq = 2;
  for (const c of cands) {
    const r = { kind: 'receipt', seq: seq, subject: 'candidate' };
    const s = scalar(c, 6);
    for (const k of Object.keys(s)) r[k] = s[k];
    rows.push(r);
    seq += 1;
  }
  return rows;
}

function sealAndSign(rows) {
  stone.sealChain(rows, 'STONE-GENESIS-1', { alg: 'stone-v1' });
  stone.signTip(rows, priv, { alg: 'stone-v1', key_id: key_id, signer_role: 'producer' });
  return rows;
}

function toJsonl(rows) {
  return rows.map(function (r) { return JSON.stringify(r); }).join('\n') + '\n';
}

function writeBundle(dir, rows, tier) {
  const text = toJsonl(rows);
  writeFileSync(join(dir, 'chain.jsonl'), text);
  writeFileSync(join(dir, 'producer.pub.pem'), publicKey);
  writeFileSync(join(dir, 'keyring.json'), JSON.stringify({ [key_id]: publicKey }, null, 2) + '\n');
  const manifest = {
    bundle: 'q5-lab export',
    tier: tier,
    dialect: 'stone-v1',
    rows: rows.length,
    key_id: key_id,
    fingerprint_alg: 'sha256(spki-pem)',
    chain_sha256: stone.sha256Hex(text),
    created: '2026-12-21',
    note: 'no private key in this bundle',
  };
  writeFileSync(join(dir, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

const base = sealAndSign(buildRows('open'));
const manifest = writeBundle(EXPORT, base, 'open');
const sealed = sealAndSign(buildRows('sealed'));
writeBundle(EXPORT_SEALED, sealed, 'sealed');

const clone = function (rows) { return JSON.parse(JSON.stringify(rows)); };
const variants = {};
{ const r = clone(base); const i = r.findIndex(function (x) { return x.kind === 'receipt' && x.seq === 2; }); r[i].tampered = true; variants['body-edit'] = r; }
{ const r = clone(base); const i = r.findIndex(function (x) { return x.kind === 'receipt' && x.seq === 2; }); r[i].tampered = true; stone.sealChain(r, 'STONE-GENESIS-1', { alg: 'stone-v1' }); variants['launder-reseal'] = r; }
{ const r = clone(base); const i = r.findIndex(function (x) { return x.kind === 'stone.sign'; }); r.splice(i, 1); variants['no-signature'] = r; }
{ const r = clone(base); const i = r.map(function (x) { return x.kind; }).lastIndexOf('receipt'); r.splice(i, 1); variants['truncate-raw'] = r; }
{ const r = clone(base); const i = r.map(function (x) { return x.kind; }).lastIndexOf('receipt'); r.splice(i, 1); stone.sealChain(r, 'STONE-GENESIS-1', { alg: 'stone-v1' }); variants['truncate-reseal'] = r; }
{ const r = clone(base); const i = r.findIndex(function (x) { return x.kind === 'stone.sign'; }); r[i].key_id = 'deadbeef'; variants['annotation-edit'] = r; }
{ const r = clone(base); const a = r.findIndex(function (x) { return x.kind === 'receipt' && x.seq === 2; }); const b = r.findIndex(function (x) { return x.kind === 'receipt' && x.seq === 3; }); const t = r[a]; r[a] = r[b]; r[b] = t; variants['swap-rows'] = r; }
{ const r = clone(base); r.push({ kind: 'receipt', seq: 999, subject: 'appended-after-sign' }); stone.sealChain(r, 'STONE-GENESIS-1', { alg: 'stone-v1' }); variants['append-after-sign-reseal'] = r; }

for (const name of Object.keys(variants)) {
  writeFileSync(join(TAMPER, name + '.jsonl'), toJsonl(variants[name]));
}

console.log(JSON.stringify({
  ok: true,
  page_keys: Object.keys(page),
  array_field: arrKey || null,
  candidates: cands.length,
  first_candidate_keys: cands.length ? Object.keys(cands[0]) : [],
  base_rows: base.length,
  key_id: key_id,
  manifest: manifest,
  variants: Object.keys(variants),
}, null, 2));
