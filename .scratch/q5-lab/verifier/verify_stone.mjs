import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createPublicKey } from 'node:crypto';
import * as stone from './stone.mjs';

const args = process.argv.slice(2);
function arg(name, dflt) { const i = args.indexOf(name); return i !== -1 ? args[i + 1] : dflt; }
const chainPath = arg('--chain', null);
const dir = dirname(chainPath);
const keyPath = arg('--key', join(dir, 'producer.pub.pem'));
const keyringArg = arg('--keyring', join(dir, 'keyring.json'));
const noKeyring = args.indexOf('--no-keyring') !== -1;

const text = readFileSync(chainPath, 'utf8');
const rows = stone.parseJsonl(text);
const header = rows.length ? rows[0] : {};
const tier = header && header.tier !== undefined ? header.tier : null;

const chain = stone.verifyChain(rows, { alg: 'stone-v1' });
const pemText = readFileSync(keyPath, 'utf8');
const publicKey = createPublicKey(pemText);
let keyring = null;
if (!noKeyring && keyringArg && existsSync(keyringArg)) {
  const raw = JSON.parse(readFileSync(keyringArg, 'utf8'));
  keyring = {};
  for (const k of Object.keys(raw)) keyring[k] = createPublicKey(raw[k]);
}
const sig = stone.verifyTipSignature(rows, publicKey, { alg: 'stone-v1', trustedKeys: keyring || undefined });
const fp = stone.ed25519Fingerprint(pemText);
let signRow = null;
for (let i = rows.length - 1; i >= 0; i--) { if (rows[i] && rows[i].kind === 'stone.sign') { signRow = rows[i]; break; } }
const coversTip = signRow ? (signRow.tip === chain.tip) : false;

const reasons = [];
if (!chain.ok) reasons.push('chain broken: ' + String(chain.why));
if (!sig.ok) reasons.push('signature not verified: ' + String(sig.why));
if (!signRow) reasons.push('no signature row');
if (signRow && !coversTip) reasons.push('signature does not cover the chain tip');
if (tier !== 'open') reasons.push('tier is ' + String(tier));
const evidence = chain.ok && sig.ok && coversTip && tier === 'open';
const attributed = evidence && sig.identity !== null && sig.identity !== undefined;

console.log(JSON.stringify({
  reader: 'stone-js',
  runtime: 'node ' + process.version,
  chain_path: chainPath,
  tier: tier,
  rows: rows.length,
  chain: { ok: chain.ok, why: chain.why, firstBadIndex: chain.firstBadIndex, links: chain.links, tip: chain.tip, alg: chain.alg, genesis: chain.genesis },
  sig: { ok: sig.ok, why: sig.why === undefined ? null : sig.why, signer: sig.signer === undefined ? null : sig.signer, identity: sig.identity === undefined ? null : sig.identity, binding_only: sig.binding_only === undefined ? null : sig.binding_only },
  key_id_in_row: signRow ? (signRow.key_id === undefined ? null : signRow.key_id) : null,
  key_fingerprint: fp,
  key_id_matches_fingerprint: signRow && signRow.key_id !== undefined ? (signRow.key_id === fp) : null,
  keyring_size: keyring ? Object.keys(keyring).length : 0,
  policy: { tier: tier, covers_tip: coversTip, evidence: evidence, attributed: attributed, reasons: reasons },
}, null, 2));
