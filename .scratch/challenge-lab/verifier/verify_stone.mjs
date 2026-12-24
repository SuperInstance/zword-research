// Reader A: the reference reader. It uses the format's own implementation
// (quilt-stone's stone.mjs), so it is the reader that decides what the format
// means, and it is the reader the join must agree with.
//
// stone.mjs sits beside this file in the sandbox, so the sandbox needs nothing
// from outside it.
//
// Usage: node verify_stone.mjs <dir-with-chain-and-keyring>

import { createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseJsonl, verifyChain, verifyTipSignature } from './stone.mjs';

const [, , dir] = process.argv;
if (!dir) {
  console.error('usage: node verify_stone.mjs <dir>');
  process.exit(2);
}

const rows = parseJsonl(readFileSync(join(dir, 'chain.jsonl'), 'utf8'));
const keyring = JSON.parse(readFileSync(join(dir, 'keyring.json'), 'utf8'));

const chain = verifyChain(rows, { alg: 'stone-v1' });
// The keyring publishes the public key as an SPKI PEM, so the reader builds a
// key object from it -- no guessing about raw bytes.
const publicKey = createPublicKey(keyring.public_key_pem);
const signature = verifyTipSignature(rows, publicKey, { alg: 'stone-v1' });

const verdict = {
  reader: 'stone.mjs',
  dialect: 'stone-v1',
  chain_ok: chain.ok === true,
  links: chain.links ?? null,
  tip: chain.tip ?? null,
  why: chain.ok === true ? null : chain.why ?? null,
  signature_ok: signature.ok === true,
  signature_why: signature.ok === true ? null : signature.why ?? null,
  covers_tip: signature.ok === true && signature.tip === chain.tip,
  signed_tip: signature.tip ?? null,
  signer: signature.signer ?? null,
  identity: signature.identity ?? null,
  binding_only: signature.binding_only ?? null,
};
console.log(JSON.stringify(verdict));
process.exit(verdict.chain_ok && verdict.signature_ok && verdict.covers_tip ? 0 : 1);
