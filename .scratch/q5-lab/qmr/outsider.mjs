// Separate-process outsider verifier. Has NO lab secret. Reads the store from disk,
// re-derives ids from the documented formulas and tries only public material.
import fs from 'node:fs';
import { createHash, createHmac, createPublicKey, verify as cryptoVerify } from 'node:crypto';

const GENESIS_PREV = '0'.repeat(64);
const PUBLIC_DEFAULT_SECRET = 'quilt-mcp-receipts-dev-secret-do-not-use-in-prod'; // from public source server.mjs:42

function canonicalJSON(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJSON(value[k])).join(',') + '}';
}
const sha256hex = (s) => createHash('sha256').update(s).digest('hex');
const hmacHex = (secret, s) => createHmac('sha256', secret).update(s).digest('hex');
function fnv1a64(str) {
  let h = 0xcbf29ce484222325n; const prime = 0x100000001b3n; const mask = (1n << 64n) - 1n;
  for (const b of Buffer.from(str, 'utf8')) { h ^= BigInt(b); h = (h * prime) & mask; }
  return h.toString(16).padStart(16, '0');
}
const preimage = (seq, prev, body) => `qmr1:${seq}:${prev}:${canonicalJSON(body)}`;
const dialectId = (name, seq, prev, body) => {
  const pre = preimage(seq, prev, body);
  return name === 'fnv1a-canary' ? '0x' + fnv1a64(pre) : sha256hex(pre);
};
const ed25519Verify = (pem, id, sigHex) => {
  try { return cryptoVerify(null, Buffer.from(`qmr1:sig:${id}`, 'utf8'), pem, Buffer.from(sigHex, 'hex')); }
  catch { return false; }
};

const [storePath, keyringPath] = process.argv.slice(2);
let keyring = null;
if (keyringPath) keyring = JSON.parse(fs.readFileSync(keyringPath, 'utf8'));
const rows = fs.readFileSync(storePath, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));

let prev = GENESIS_PREV;
let idsMatch = true, linkageOk = true, seqOk = true;
const perRow = [];
let hmacRows = 0, hmacMatchesPublicDefault = 0;
let edRows = 0, edVerified = 0, edFailed = 0, edNoKey = 0;

rows.forEach((r, i) => {
  const dialect = r.dialect === undefined ? 'sha256-custody' : r.dialect;
  const recomputed = dialectId(dialect, r.seq, r.prev, r.body);
  const idOk = recomputed === r.id;
  const linkOk = r.prev === prev;
  const seqOkRow = r.seq === i + 1;
  if (!idOk) idsMatch = false;
  if (!linkOk) linkageOk = false;
  if (!seqOkRow) seqOk = false;
  prev = r.id;
  const sigAlg = r.sigAlg === undefined ? 'hmac-sha256' : r.sigAlg;
  const row = { seq: r.seq, dialect, id_ok: idOk, link_ok: linkOk, seq_ok: seqOkRow, sigAlg };
  if (sigAlg === 'hmac-sha256') {
    hmacRows++;
    const matchesPublicDefault = hmacHex(PUBLIC_DEFAULT_SECRET, `qmr1:sig:${r.id}`) === r.sig;
    if (matchesPublicDefault) hmacMatchesPublicDefault++;
    row.hmac_matches_public_default_secret = matchesPublicDefault;
    row.verifiable_without_secret = matchesPublicDefault;
  } else if (sigAlg === 'ed25519') {
    edRows++;
    const pem = keyring ? keyring[r.sigKeyFp] : undefined;
    if (!pem) { edNoKey++; row.ed25519_verifiable_with_public_key = false; row.ed25519_verified = false; }
    else {
      const ok = ed25519Verify(pem, r.id, r.sig);
      if (ok) edVerified++; else edFailed++;
      row.ed25519_verifiable_with_public_key = true;
      row.ed25519_verified = ok;
      row.sigKeyFp12 = String(r.sigKeyFp).slice(0, 12);
    }
  }
  perRow.push(row);
});

// In-memory tamper check: flip a body value and recompute the id (no secret needed).
let tamperDetected = null;
if (rows.length > 0) {
  const t = JSON.parse(JSON.stringify(rows[0]));
  t.body = { ...t.body, __tampered__: true };
  const d = t.dialect === undefined ? 'sha256-custody' : t.dialect;
  tamperDetected = dialectId(d, t.seq, t.prev, t.body) !== rows[0].id;
}

const out = {
  store: storePath,
  outsider_env_has_MCP_RECEIPT_SECRET: !!process.env.MCP_RECEIPT_SECRET,
  rows: rows.length,
  id_chain: { recomputed_ids_match: idsMatch, linkage_ok: linkageOk, seq_ok: seqOk },
  tamper_detection_without_secret: { flipped_body_changes_id: tamperDetected },
  sigs: {
    hmac_rows: hmacRows,
    hmac_matches_public_default_secret: hmacMatchesPublicDefault,
    hmac_verifiable_without_secret: hmacRows > 0 ? hmacMatchesPublicDefault === hmacRows : null,
    ed25519_rows: edRows,
    ed25519_keyring_entries: keyring ? Object.keys(keyring).length : 0,
    ed25519_verified_with_public_key: edVerified,
    ed25519_failed: edFailed,
    ed25519_no_key_in_keyring: edNoKey,
  },
  per_row: perRow,
};
process.stdout.write(JSON.stringify(out) + '\n');
