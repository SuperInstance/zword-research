// Experiment driver for the q5 qmr lab. Writes out/results.json; prints a short transcript.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { McpClient } from './client.mjs';
import * as L from './lib.mjs';
import { SECRET_A, SECRET_B } from './secrets.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const SERVER = path.join(ROOT, 'server.mjs');
const STORES = path.join(ROOT, 'stores');
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(STORES, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const TS = '2026-12-21T00:00:00Z';
const sha256file = (p) => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const lineCount = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8').split('\n').filter((l) => l.trim()).length : 0);

function runOutsider(args) {
  const env = { ...process.env };
  delete env.MCP_RECEIPT_SECRET; delete env.QMR2; delete env.V3;
  const out = execFileSync(process.execPath, [path.join(ROOT, 'outsider.mjs'), ...args], { env, encoding: 'utf8' });
  return JSON.parse(out);
}

async function verifyStore(store, { flags = [], env = {}, args = {} } = {}) {
  const c = new McpClient({ serverPath: SERVER, storePath: store, env, flags });
  await c.init();
  const res = await c.callTool('verify_chain', args);
  const stderr = c.stderr.trim();
  await c.close();
  return { res, stderr };
}

// ---------- Exp 0: gates / tool lists
async function exp0() {
  const out = {};
  for (const [label, flags] of [['base', []], ['qmr2', ['--qmr2']], ['v3', ['--v3']], ['qmr2+v3', ['--qmr2', '--v3']]]) {
    const store = path.join(STORES, 'exp0_' + label.replace('+', '_') + '.jsonl');
    const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags });
    const init = await c.init();
    const list = await c.listTools();
    out[label] = {
      serverInfo: init.serverInfo,
      protocolVersion: init.protocolVersion,
      tools: list.tools.map((t) => t.name),
      tools_list_has_dialects_registry: 'dialects' in list,
    };
    await c.close();
  }
  return out;
}

// ---------- Exp 1: qmr1 HMAC, correct secret
async function exp1() {
  const store = path.join(STORES, 'exp1.jsonl');
  const existed = fs.existsSync(store);
  const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_A } });
  await c.init();
  const appends = [];
  let prev = L.GENESIS_PREV;
  for (let seq = 1; seq <= 3; seq++) {
    const body = { kind: 'lab.qmr1.row', ts: TS, seq, note: 'row ' + seq };
    const row = L.makeHmacRow(seq, prev, body, SECRET_A);
    const res = await c.callTool('append_receipt', { receipt: row });
    appends.push({ seq, isError: res.isError, payload: res.payload });
    prev = row.id;
  }
  const verify = await c.callTool('verify_chain', {});
  const stderr = c.stderr.trim();
  await c.close();
  return {
    command: 'MCP_RECEIPT_SECRET=<SECRET_A ' + L.secretFp(SECRET_A) + '> node server.mjs --store ' + store,
    store_pre_existed: existed,
    store_lines: lineCount(store),
    tool_appends: appends,
    verify_chain_args_empty: verify,
    expected_tip: prev,
    server_stderr_trimmed: stderr,
  };
}

// ---------- Exp 2: qmr1 HMAC, wrong secret
async function exp2() {
  const store = path.join(STORES, 'exp1.jsonl');
  const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_B } });
  await c.init();
  const verify = await c.callTool('verify_chain', {});
  const stderr = c.stderr.trim();
  await c.close();
  return {
    command: 'MCP_RECEIPT_SECRET=<SECRET_B ' + L.secretFp(SECRET_B) + '> node server.mjs --store ' + store,
    verify_chain_args_empty: verify,
    server_stderr_trimmed: stderr,
  };
}

// ---------- Exp 3 / 3b: outsider verification
async function exp3() {
  const store = path.join(STORES, 'exp1.jsonl');
  return {
    command: 'env -u MCP_RECEIPT_SECRET node outsider.mjs ' + store,
    result: runOutsider([store]),
  };
}
async function exp3b() {
  const store = path.join(STORES, 'exp3b_default.jsonl');
  const existed = fs.existsSync(store);
  const c = new McpClient({ serverPath: SERVER, storePath: store, env: {} }); // no MCP_RECEIPT_SECRET
  await c.init();
  let prev = L.GENESIS_PREV;
  const appends = [];
  for (let seq = 1; seq <= 2; seq++) {
    const body = { kind: 'lab.defaultsecret.row', ts: TS, seq };
    const row = L.makeHmacRow(seq, prev, body, L.PUBLIC_DEFAULT_SECRET);
    const res = await c.callTool('append_receipt', { receipt: row });
    appends.push({ seq, isError: res.isError, ok: res.payload && res.payload.ok });
    prev = row.id;
  }
  const verify = await c.callTool('verify_chain', {});
  const stderr = c.stderr.trim();
  await c.close();
  return {
    command: 'node server.mjs --store ' + store + '   # MCP_RECEIPT_SECRET unset -> built-in default',
    store_pre_existed: existed,
    tool_appends: appends,
    verify_chain_args_empty: verify,
    server_stderr_trimmed: stderr,
    outsider_with_public_source_constant: runOutsider([store]),
  };
}

// ---------- Exp 4: v3 ed25519 attribution
async function exp4() {
  const k1 = L.ed25519Keypair();
  const k2 = L.ed25519Keypair();
  const keyring1 = { [k1.fp]: k1.publicKeyPem };
  const keyring2 = { [k2.fp]: k2.publicKeyPem };
  const keyringBoth = { ...keyring1, ...keyring2 };
  const store = path.join(STORES, 'exp4.jsonl');
  const fpMeta = { k1_fp12: k1.fp.slice(0, 12), k2_fp12: k2.fp.slice(0, 12), k1_fp: k1.fp, k2_fp: k2.fp };

  const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--v3'] });
  await c.init();
  const list = await c.listTools();
  const appends = [];
  let prev = L.GENESIS_PREV;
  for (const { seq, kp } of [{ seq: 1, kp: k1 }, { seq: 2, kp: k1 }, { seq: 3, kp: k2 }]) {
    const body = { kind: 'lab.v3.row', ts: TS, seq };
    const row = L.makeEd25519Row(seq, prev, body, kp);
    const res = await c.callTool('append_receipt', { receipt: row, keyring: { [kp.fp]: kp.publicKeyPem } });
    appends.push({ seq, signer_fp12: kp.fp.slice(0, 12), isError: res.isError, payload: res.payload });
    if (res.isError) throw new Error('exp4 append failed: ' + JSON.stringify(res.payload));
    prev = row.id;
  }
  const vBoth = await c.callTool('verify_chain', { keyring: keyringBoth });
  const vK1Only = await c.callTool('verify_chain', { keyring: keyring1 });
  const vK2Only = await c.callTool('verify_chain', { keyring: keyring2 });
  const vEmptyKeyring = await c.callTool('verify_chain', { keyring: {} });
  const vNoKeyring = await c.callTool('verify_chain', {});
  const vMislabeled = await c.callTool('verify_chain', { keyring: { [k2.fp]: k1.publicKeyPem } });
  const vNotObject = await c.callTool('verify_chain', { keyring: 'not-an-object' });
  const vBadPem = await c.callTool('verify_chain', { keyring: { [k1.fp]: '-----BEGIN PUBLIC KEY-----\nnot-a-key\n-----END PUBLIC KEY-----\n' } });
  const vBadFp = await c.callTool('verify_chain', { keyring: { zz: k1.publicKeyPem } });
  const attBoth = await c.callTool('verify_attribution', { keyring: keyringBoth });
  const attNoKeyring = await c.callTool('verify_attribution', {});
  const attBadKeyring = await c.callTool('verify_attribution', { keyring: { [k2.fp]: k1.publicKeyPem } });
  const attK1Only = await c.callTool('verify_attribution', { keyring: keyring1 });
  await c.close();

  // Append-side refusals on a fresh store (must leave it non-existent / empty)
  const rejStore = path.join(STORES, 'exp4b_reject.jsonl');
  const existedBefore = fs.existsSync(rejStore);
  const c2 = new McpClient({ serverPath: SERVER, storePath: rejStore, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--v3'] });
  await c2.init();
  const rejections = [];
  const rejected = async (label, receipt, extraArgs = {}) => {
    const res = await c2.callTool('append_receipt', { receipt, ...extraArgs });
    rejections.push({ case: label, isError: res.isError, payload: res.payload });
  };
  {
    const body = { kind: 'lab.v3.forged', ts: TS, seq: 1 };
    await rejected('ed25519_forged_sig_claims_k1_signed_by_k2', L.makeEd25519Row(1, L.GENESIS_PREV, body, k1, k2.privateKey), { keyring: keyring1 });
  }
  {
    const body = { kind: 'lab.v3.unknown', ts: TS, seq: 1 };
    await rejected('ed25519_signer_fp_not_in_keyring', L.makeEd25519Row(1, L.GENESIS_PREV, body, k2), { keyring: keyring1 });
  }
  {
    const body = { kind: 'lab.v3.nokeyring', ts: TS, seq: 1 };
    await rejected('ed25519_append_with_no_keyring', L.makeEd25519Row(1, L.GENESIS_PREV, body, k1));
  }
  {
    const body = { kind: 'lab.hmac.badfp', ts: TS, seq: 1 };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const row = { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.hmacSig(SECRET_A, id), sigKeyFp: k1.fp };
    await rejected('hmac_row_with_sigKeyFp', row);
  }
  {
    const body = { kind: 'lab.badsigalg', ts: TS, seq: 1 };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const row = { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.hmacSig(SECRET_A, id), sigAlg: 'rsa-sha256' };
    await rejected('unknown_sigAlg', row);
  }
  {
    const body = { kind: 'lab.missingfp', ts: TS, seq: 1 };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const row = { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.ed25519Sign(k1.privateKey, id), sigAlg: 'ed25519' };
    await rejected('ed25519_missing_sigKeyFp', row);
  }
  await c2.close();
  const rejStoreExistsAfter = fs.existsSync(rejStore);

  // Verify-side sig-law refusals via crafted on-disk stores (tamper happens behind the API)
  const craft = {};
  const writeOne = (name, row) => {
    const s = path.join(STORES, name);
    fs.writeFileSync(s, JSON.stringify(row) + '\n');
    return s;
  };
  const mkRow = (over) => {
    const body = { kind: 'lab.crafted.reject', ts: TS };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    return { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.hmacSig(SECRET_A, id), ...over };
  };
  {
    const s = writeOne('exp4c_sigalg.jsonl', mkRow({ sigAlg: 'rsa-sha256' }));
    craft.unknown_sigAlg = (await verifyStore(s, { flags: ['--v3'], env: { MCP_RECEIPT_SECRET: SECRET_A } })).res;
  }
  {
    const s = writeOne('exp4d_malformed.jsonl', mkRow({ sigKeyFp: k1.fp })); // sigAlg absent -> hmac row with sigKeyFp
    craft.hmac_row_with_sigKeyFp = (await verifyStore(s, { flags: ['--v3'], env: { MCP_RECEIPT_SECRET: SECRET_A } })).res;
  }
  {
    const body = { kind: 'lab.crafted.missingfp', ts: TS };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const s = writeOne('exp4e_missingfp.jsonl', { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.ed25519Sign(k1.privateKey, id), sigAlg: 'ed25519' });
    craft.ed25519_missing_sigKeyFp = (await verifyStore(s, { flags: ['--v3'], env: { MCP_RECEIPT_SECRET: SECRET_A } })).res;
  }
  {
    const body = { kind: 'lab.crafted.badfpshape', ts: TS };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const s = writeOne('exp4f_badfpshape.jsonl', { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.ed25519Sign(k1.privateKey, id), sigAlg: 'ed25519', sigKeyFp: 'abc123' });
    craft.ed25519_sigKeyFp_not_64hex = (await verifyStore(s, { flags: ['--v3'], env: { MCP_RECEIPT_SECRET: SECRET_A } })).res;
  }
  {
    const body = { kind: 'lab.crafted.impostor', ts: TS };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const row = { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.ed25519Sign(k2.privateKey, id), sigAlg: 'ed25519', sigKeyFp: k1.fp };
    const s = writeOne('exp4g_impostor.jsonl', row);
    craft.ed25519_wrong_key_signature = (await verifyStore(s, { flags: ['--v3'], env: { MCP_RECEIPT_SECRET: SECRET_A }, args: { keyring: keyring1 } })).res;
  }

  // Mixed store: row1 ed25519 (k1), row2 hmac (SECRET_A)
  const mixStore = path.join(STORES, 'exp4mix.jsonl');
  const mixExisted = fs.existsSync(mixStore);
  const c3 = new McpClient({ serverPath: SERVER, storePath: mixStore, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--v3'] });
  await c3.init();
  {
    const body = { kind: 'lab.v3.mix.ed25519', ts: TS, seq: 1 };
    const row = L.makeEd25519Row(1, L.GENESIS_PREV, body, k1);
    const res = await c3.callTool('append_receipt', { receipt: row, keyring: keyring1 });
    if (res.isError) throw new Error('mix append1 failed ' + JSON.stringify(res.payload));
    const body2 = { kind: 'lab.v3.mix.hmac', ts: TS, seq: 2 };
    const row2 = L.makeHmacRow(2, row.id, body2, SECRET_A);
    const res2 = await c3.callTool('append_receipt', { receipt: row2 });
    if (res2.isError) throw new Error('mix append2 failed ' + JSON.stringify(res2.payload));
  }
  const mixVerifyWithKeyring = await c3.callTool('verify_chain', { keyring: keyring1 });
  const mixVerifyEmptyKeyring = await c3.callTool('verify_chain', { keyring: {} });
  const mixAttribution = await c3.callTool('verify_attribution', { keyring: keyring1 });
  await c3.close();

  // Attribution over an hmac-only store (exp1) under --v3
  const c4 = new McpClient({ serverPath: SERVER, storePath: path.join(STORES, 'exp1.jsonl'), env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--v3'] });
  await c4.init();
  const hmAttNoKeyring = await c4.callTool('verify_attribution', {});
  const hmAttWithKeyring = await c4.callTool('verify_attribution', { keyring: keyring1 });
  await c4.close();

  // write public keyring (PUBLIC material only) for outsider / second-installation tests
  const pubKeyringPath = path.join(STORES, 'exp4-keyring-public.json');
  fs.writeFileSync(pubKeyringPath, JSON.stringify(keyringBoth, null, 2));

  return {
    keys: fpMeta,
    public_keyring_file: pubKeyringPath,
    tools_under_v3: list.tools.map((t) => t.name),
    store_lines: lineCount(store),
    tool_appends: appends,
    verify_chain: {
      with_full_keyring: vBoth,
      with_k1_only: vK1Only,
      with_k2_only: vK2Only,
      with_empty_keyring: vEmptyKeyring,
      with_no_keyring: vNoKeyring,
      mislabeled_keyring: vMislabeled,
      keyring_not_object: vNotObject,
      keyring_unparseable_pem: vBadPem,
      keyring_bad_fp: vBadFp,
    },
    verify_attribution: {
      with_full_keyring: attBoth,
      with_k1_only: attK1Only,
      with_no_keyring: attNoKeyring,
      with_mislabeled_keyring: attBadKeyring,
    },
    append_rejections: {
      store_pre_existed: existedBefore,
      store_exists_after_all_rejections: rejStoreExistsAfter,
      store_lines_after_all_rejections: lineCount(rejStore),
      cases: rejections,
    },
    verify_side_crafted: craft,
    mixed_store: {
      store_pre_existed: mixExisted,
      verify_chain_with_keyring: mixVerifyWithKeyring,
      verify_chain_with_empty_keyring: mixVerifyEmptyKeyring,
      verify_attribution_with_keyring: mixAttribution,
    },
    attribution_hmac_only_store: {
      no_keyring: hmAttNoKeyring,
      with_keyring: hmAttWithKeyring,
    },
  };
}

// ---------- Exp 5: does verification write?
async function exp5(pubKeyringPath) {
  const keyring = JSON.parse(fs.readFileSync(pubKeyringPath, 'utf8'));
  const storesBefore = fs.readdirSync(STORES).sort();
  const out = {};
  {
    const store = path.join(STORES, 'exp1.jsonl');
    const before = { sha256: sha256file(store), bytes: fs.statSync(store).size };
    const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--v3'] });
    await c.init();
    const v = await c.callTool('verify_chain', {});
    const a = await c.callTool('verify_attribution', {});
    await c.close();
    const after = { sha256: sha256file(store), bytes: fs.statSync(store).size };
    out.exp1_hmac_store = {
      store, before, after, bytes_unchanged: before.sha256 === after.sha256,
      verify_chain_ok: v.payload && v.payload.ok, verify_attribution_ok: a.payload && a.payload.ok,
    };
  }
  {
    const store = path.join(STORES, 'exp4.jsonl');
    const before = { sha256: sha256file(store), bytes: fs.statSync(store).size };
    const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--v3'] });
    await c.init();
    const v = await c.callTool('verify_chain', { keyring });
    const a = await c.callTool('verify_attribution', { keyring });
    await c.close();
    const after = { sha256: sha256file(store), bytes: fs.statSync(store).size };
    out.exp4_ed25519_store = {
      store, before, after, bytes_unchanged: before.sha256 === after.sha256,
      verify_chain_ok: v.payload && v.payload.ok, verify_attribution_ok: a.payload && a.payload.ok,
    };
  }
  const storesAfter = fs.readdirSync(STORES).sort();
  out.stores_dir_entries_before = storesBefore.length;
  out.stores_dir_entries_after = storesAfter.length;
  out.new_files_in_stores_dir = storesAfter.filter((f) => !storesBefore.includes(f));
  return out;
}

// ---------- Exp 6: dialect / custody law
async function exp6() {
  const store = path.join(STORES, 'exp6.jsonl');
  const existed = fs.existsSync(store);
  const c = new McpClient({ serverPath: SERVER, storePath: store, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--qmr2'] });
  await c.init();
  const list = await c.listTools();
  const rows = [];
  {
    const body = { kind: 'lab.dialect.custody.1', ts: TS, n: 1 };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    rows.push({ seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.hmacSig(SECRET_A, id), dialect: 'sha256-custody' });
  }
  {
    const body = { kind: 'lab.dialect.canary.2', ts: TS, n: 2 };
    const id = L.canaryId(2, rows[0].id, body);
    rows.push({ seq: 2, prev: rows[0].id, body, id, sig: L.hmacSig(SECRET_A, id), dialect: 'fnv1a-canary' });
  }
  {
    const body = { kind: 'lab.dialect.custody.3', ts: TS, n: 3 };
    const id = L.qmr1Id(3, rows[1].id, body);
    rows.push({ seq: 3, prev: rows[1].id, body, id, sig: L.hmacSig(SECRET_A, id), dialect: 'sha256-custody' });
  }
  const appends = [];
  for (const row of rows) {
    const res = await c.callTool('append_receipt', { receipt: row });
    appends.push({ seq: row.seq, dialect: row.dialect, id_shape: row.id.startsWith('0x') ? '0x+16hex' : '64hex', isError: res.isError, payload: res.payload });
  }
  const vAny = await c.callTool('verify_chain', { dialect_mode: 'any' });
  const vDefault = await c.callTool('verify_chain', {});
  const vCustody = await c.callTool('verify_chain', { dialect_mode: 'custody' });
  const dRes = await c.callTool('dialects', {});
  await c.close();

  // Unknown dialect: append refuses, verify refuses (crafted store)
  const unknownStore = path.join(STORES, 'exp6b_unknown_append.jsonl');
  const c2 = new McpClient({ serverPath: SERVER, storePath: unknownStore, env: { MCP_RECEIPT_SECRET: SECRET_A }, flags: ['--qmr2'] });
  await c2.init();
  {
    const body = { kind: 'lab.dialect.unknown', ts: TS };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    const row = { seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.hmacSig(SECRET_A, id), dialect: 'no-such-dialect' };
    const res = await c2.callTool('append_receipt', { receipt: row });
    appends.push({ seq: 1, dialect: 'no-such-dialect', case: 'unknown_dialect_append', isError: res.isError, payload: res.payload });
  }
  await c2.close();
  const craftedUnknown = path.join(STORES, 'exp6c_unknown_verify.jsonl');
  {
    const body = { kind: 'lab.dialect.unknown.crafted', ts: TS };
    const id = L.qmr1Id(1, L.GENESIS_PREV, body);
    fs.writeFileSync(craftedUnknown, JSON.stringify({ seq: 1, prev: L.GENESIS_PREV, body, id, sig: L.hmacSig(SECRET_A, id), dialect: 'no-such-dialect' }) + '\n');
  }
  const vUnknownCrafted = (await verifyStore(craftedUnknown, { flags: ['--qmr2'], env: { MCP_RECEIPT_SECRET: SECRET_A } })).res;

  const reg = dRes.payload || {};
  return {
    command: 'MCP_RECEIPT_SECRET=<SECRET_A ' + L.secretFp(SECRET_A) + '> node server.mjs --qmr2 --store ' + store,
    tools_under_qmr2: list.tools.map((t) => t.name),
    store_pre_existed: existed,
    store_lines: lineCount(store),
    tool_appends: appends,
    verify_chain_any: vAny,
    verify_chain_default_no_args: vDefault,
    verify_chain_custody: vCustody,
    verify_chain_custody_ok: vCustody.payload && vCustody.payload.ok,
    verify_chain_unknown_dialect_crafted: vUnknownCrafted,
    dialects_tool: {
      version: reg.version,
      law: reg.law,
      dialects: reg.dialects,
      sig_schemes: reg.sig_schemes,
    },
    outsider_mixed_dialect_ids: runOutsider([store]),
  };
}

// ---------- Exp 7: cross-installation
async function exp7(pubKeyringPath) {
  const install2 = path.join(ROOT, 'install2');
  fs.mkdirSync(install2, { recursive: true });
  const srv2 = path.join(install2, 'server.mjs');
  fs.copyFileSync(SERVER, srv2);
  const keyring = JSON.parse(fs.readFileSync(pubKeyringPath, 'utf8'));
  const out = {};
  for (const [label, env] of [
    ['no_secret_env_builtin_default', {}],
    ['wrong_secret_B', { MCP_RECEIPT_SECRET: SECRET_B }],
    ['right_secret_A', { MCP_RECEIPT_SECRET: SECRET_A }],
  ]) {
    const c = new McpClient({ serverPath: srv2, storePath: path.join(STORES, 'exp1.jsonl'), env });
    await c.init();
    const v = await c.callTool('verify_chain', {});
    out['second_install_over_exp1_hmac_' + label] = v;
    await c.close();
  }
  {
    const c = new McpClient({ serverPath: srv2, storePath: path.join(STORES, 'exp4.jsonl'), env: {} });
    await c.init();
    out['second_install_over_exp4_ed25519_no_secret_with_keyring'] = await c.callTool('verify_chain', { keyring });
    out['second_install_over_exp4_ed25519_no_secret_no_keyring'] = await c.callTool('verify_chain', {});
    out['second_install_over_exp4_ed25519_no_secret_bad_keyring'] = await c.callTool('verify_chain', { keyring: 'bad' });
    await c.close();
  }
  for (const [label, env] of [
    ['no_secret_env_builtin_default', {}],
    ['right_secret_A', { MCP_RECEIPT_SECRET: SECRET_A }],
  ]) {
    const c = new McpClient({ serverPath: srv2, storePath: path.join(STORES, 'exp4mix.jsonl'), env });
    await c.init();
    out['second_install_over_exp4mix_with_keyring_' + label] = await c.callTool('verify_chain', { keyring });
    await c.close();
  }
  return { server_copy: srv2, results: out };
}

const results = {};
results.exp0_gates = await exp0();
console.log('exp0 done');
results.exp1 = await exp1();
console.log('exp1 done');
results.exp2 = await exp2();
console.log('exp2 done');
results.exp3 = await exp3();
console.log('exp3 done');
results.exp3b = await exp3b();
console.log('exp3b done');
results.exp4 = await exp4();
console.log('exp4 done');
results.exp5 = await exp5(results.exp4.public_keyring_file);
console.log('exp5 done');
results.exp6 = await exp6();
console.log('exp6 done');
results.exp7 = await exp7(results.exp4.public_keyring_file);
console.log('exp7 done');

// Outsider checks for ed25519 and mixed stores (separate processes, no lab secret)
results.exp7_outside = {
  exp4_ed25519_with_public_keyring: runOutsider([path.join(STORES, 'exp4.jsonl'), results.exp4.public_keyring_file]),
  exp4_ed25519_without_keyring: runOutsider([path.join(STORES, 'exp4.jsonl')]),
  exp4mix_with_public_keyring: runOutsider([path.join(STORES, 'exp4mix.jsonl'), results.exp4.public_keyring_file]),
};

fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
console.log('WROTE', path.join(OUT, 'results.json'));
