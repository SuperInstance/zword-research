// Lab helpers — independent re-implementation of the documented qmr1/qmr2/v3 formulas.
import {
  createHash, createHmac, generateKeyPairSync, sign as cryptoSign, verify as cryptoVerify, createPublicKey,
} from 'node:crypto';

export const GENESIS_PREV = '0'.repeat(64);
// Public constant from server.mjs:42 (dev fallback). This is public source text, not a lab secret.
export const PUBLIC_DEFAULT_SECRET = 'quilt-mcp-receipts-dev-secret-do-not-use-in-prod';

export function canonicalJSON(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJSON(value[k])).join(',') + '}';
}
export function sha256hex(s) { return createHash('sha256').update(s).digest('hex'); }
export function hmacHex(secret, s) { return createHmac('sha256', secret).update(s).digest('hex'); }
export function fnv1a64(str) {
  let h = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = (1n << 64n) - 1n;
  for (const b of Buffer.from(str, 'utf8')) { h ^= BigInt(b); h = (h * prime) & mask; }
  return h.toString(16).padStart(16, '0');
}
export function preimage(seq, prev, body) { return `qmr1:${seq}:${prev}:${canonicalJSON(body)}`; }
export function qmr1Id(seq, prev, body) { return sha256hex(preimage(seq, prev, body)); }
export function canaryId(seq, prev, body) { return '0x' + fnv1a64(preimage(seq, prev, body)); }
export function hmacSig(secret, id) { return hmacHex(secret, `qmr1:sig:${id}`); }
// Non-reversible label for a lab test secret so reports can name a key without revealing it.
export function secretFp(secret) { return 'secret-fp:' + sha256hex('lab-secret-fp:' + secret).slice(0, 12); }
export function makeHmacRow(seq, prev, body, secret) {
  const id = qmr1Id(seq, prev, body);
  return { seq, prev, body, id, sig: hmacSig(secret, id) };
}
export function ed25519Keypair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pem = publicKey.export({ type: 'spki', format: 'pem' });
  const norm = createPublicKey(pem).export({ type: 'spki', format: 'pem' });
  const fp = createHash('sha256').update(norm).digest('hex');
  return { privateKey, publicKeyPem: norm, fp };
}
export function ed25519Sign(privateKey, id) {
  return cryptoSign(null, Buffer.from(`qmr1:sig:${id}`, 'utf8'), privateKey).toString('hex');
}
export function ed25519Verify(publicKeyPem, id, sigHex) {
  try { return cryptoVerify(null, Buffer.from(`qmr1:sig:${id}`, 'utf8'), publicKeyPem, Buffer.from(sigHex, 'hex')); }
  catch { return false; }
}
export function makeEd25519Row(seq, prev, body, claimedKp, privateKeyOverride) {
  const id = qmr1Id(seq, prev, body);
  const sig = ed25519Sign(privateKeyOverride || claimedKp.privateKey, id);
  return { seq, prev, body, id, sig, sigAlg: 'ed25519', sigKeyFp: claimedKp.fp };
}
