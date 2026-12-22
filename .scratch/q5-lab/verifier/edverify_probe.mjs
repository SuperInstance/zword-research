import { readFileSync } from 'node:fs';
import { createPublicKey, verify } from 'node:crypto';
import * as stone from './stone.mjs';
const dir = process.argv[2];
const pem = readFileSync(dir + '/producer.pub.pem', 'utf8');
const rows = stone.parseJsonl(readFileSync(dir + '/chain.jsonl', 'utf8'));
const keyObj = createPublicKey(pem);
const rPem = stone.verifyTipSignature(rows, pem, { alg: 'stone-v1' });
const rObj = stone.verifyTipSignature(rows, keyObj, { alg: 'stone-v1' });
const signRow = rows.find(function (r) { return r.kind === 'stone.sign'; });
const msg = Buffer.concat([Buffer.from('stone-v2', 'utf8'), Buffer.from(signRow.tip, 'utf8')]);
const sig = Buffer.from(signRow.sig, 'hex');
let a1 = null, e1 = null, a2 = null, e2 = null;
try { a1 = verify(null, msg, sig, pem); } catch (e) { e1 = (e && e.code) ? e.code : String(e && e.message); }
try { a2 = verify(null, msg, pem, sig); } catch (e) { e2 = (e && e.code) ? e.code : String(e && e.message); }
console.log(JSON.stringify({
  node: process.version,
  stone_with_pem_string: { ok: rPem.ok, why: rPem.why },
  stone_with_keyobject: { ok: rObj.ok, why: rObj.why },
  argorder_sig_then_key: { result: a1, error: e1 },
  argorder_key_then_sig: { result: a2, error: e2 },
}, null, 2));
