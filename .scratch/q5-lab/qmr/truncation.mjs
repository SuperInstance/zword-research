import { McpClient } from './client.mjs';
import { makeHmacRow, makeEd25519Row, ed25519Keypair, GENESIS_PREV } from './lib.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const BASE = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
const DIR = BASE + '/truncation';
mkdirSync(DIR, { recursive: true });
const TAG = randomBytes(3).toString('hex');
const T = '2026-12-21T00:00:00Z';
const secret = 'lab-truncation-' + randomBytes(16).toString('hex');
const otherSecret = 'lab-other-' + randomBytes(16).toString('hex');

function body(n, note) { return { kind: 'lab.truncation', ts: T, n: n, note: note }; }
function readLines(p) { if (!existsSync(p)) return []; return readFileSync(p, 'utf8').split('\n').filter(function (l) { return l.trim() !== ''; }); }
function writeLines(p, ls) { writeFileSync(p, ls.length ? ls.join('\n') + '\n' : ''); }
function brief(v) {
  const p = (v && v.payload) || {};
  const o = { isError: !!v.isError, ok: p.ok === true };
  if (p.error !== undefined) o.error = p.error;
  if (p.at_seq !== undefined) o.at_seq = p.at_seq;
  if (p.count !== undefined) o.count = p.count;
  if (p.count_checked !== undefined) o.count_checked = p.count_checked;
  o.tip = p.tip === undefined ? null : p.tip;
  if (p.detail !== undefined) o.detail = p.detail;
  o.keys = Object.keys(p);
  return o;
}
function appendBrief(a) {
  const p = (a && a.payload) || {};
  return { isError: !!a.isError, ok: p.ok === true, error: p.error || null, detail: p.detail || null, tip: p.tip || null };
}
function short(s) { return s ? String(s).slice(0, 12) : String(s); }

async function withServer(storePath, env, flags, fn) {
  const c = new McpClient({ serverPath: BASE + '/server.mjs', storePath: storePath, env: env || {}, flags: flags || [] });
  await c.init();
  try { return await fn(c); } finally { await c.close(); }
}

async function probe(storePath, env, flags, keyring) {
  return await withServer(storePath, env, flags, async function (c) {
    const v = await c.callTool('verify_chain', keyring ? { keyring: keyring } : {});
    const rd = await c.callTool('read_receipts', {});
    const out = {
      verify: brief(v),
      read: { ok: !!(rd.payload && rd.payload.ok === true), count: rd.payload ? rd.payload.count : null, tip: rd.payload ? rd.payload.tip : null },
    };
    if (keyring) {
      const att = await c.callTool('verify_attribution', { keyring: keyring });
      const ap = att.payload || {};
      out.attribution = {
        isError: !!att.isError,
        ok: ap.ok === true,
        count: ap.count === undefined ? null : ap.count,
        tip: ap.tip === undefined ? null : ap.tip,
        keyring_size: ap.keyring_size === undefined ? null : ap.keyring_size,
        rows: Array.isArray(ap.attribution) ? ap.attribution.map(function (r) {
          return { seq: r.seq, sigAlg: r.sigAlg, verified: r.signedBy ? r.signedBy.verified : null, fp: r.sigKeyFp };
        }) : null,
      };
    }
    out.stderr = c.stderr;
    return out;
  });
}

const out = { tag: TAG, node: process.version, hmac: {}, ed25519: {}, anchor: {} };
const lines = [];
function bail(why) {
  writeFileSync(DIR + '/results-' + TAG + '.json', JSON.stringify(out, null, 2));
  console.log('BUILD FAILED: ' + why);
  process.exit(1);
}

// ------------------------------------------------ qmr1 HMAC, three rows
const hrows = [];
let hprev = GENESIS_PREV;
for (let seq = 1; seq <= 3; seq++) {
  const r = makeHmacRow(seq, hprev, body(seq, 'row ' + seq), secret);
  hrows.push(r); hprev = r.id;
}
out.hmac.rows = hrows.map(function (r) { return { seq: r.seq, id: r.id, prev: r.prev }; });
out.hmac.original_tip = hrows[2].id;

const hstore = DIR + '/hmac3-' + TAG + '.jsonl';
out.hmac.build = await withServer(hstore, { MCP_RECEIPT_SECRET: secret }, [], async function (c) {
  const appends = [];
  for (const r of hrows) appends.push(appendBrief(await c.callTool('append_receipt', { receipt: r })));
  const v = await c.callTool('verify_chain', {});
  const rd = await c.callTool('read_receipts', {});
  return { appends: appends, verify: brief(v), read: { count: rd.payload ? rd.payload.count : null, tip: rd.payload ? rd.payload.tip : null } };
});
if (!out.hmac.build.appends.every(function (a) { return a.ok; })) bail(JSON.stringify(out.hmac.build.appends));

const horig = readLines(hstore);
out.hmac.original_lines = horig.length;
out.hmac.original_probe = await probe(hstore, { MCP_RECEIPT_SECRET: secret }, [], null);

const hvariants = {
  trunc2: horig.slice(0, 2),
  trunc1: horig.slice(0, 1),
  empty: [],
  middle_removed: [horig[0], horig[2]],
  head_removed: [horig[1], horig[2]],
};
out.hmac.variants = {};
for (const name of Object.keys(hvariants)) {
  const p = DIR + '/hmac-' + name + '-' + TAG + '.jsonl';
  writeLines(p, hvariants[name]);
  const pr = await probe(p, { MCP_RECEIPT_SECRET: secret }, [], null);
  out.hmac.variants[name] = {
    lines: hvariants[name].length,
    probe: pr,
    detected: pr.verify.ok !== true,
    tip_matches_original: pr.verify.tip === out.hmac.original_tip,
  };
}

// an outsider (different secret) on the full chain and on the truncated one
const oFull = DIR + '/hmac-outsider-full-' + TAG + '.jsonl';
writeLines(oFull, horig);
const oTrunc = DIR + '/hmac-outsider-trunc2-' + TAG + '.jsonl';
writeLines(oTrunc, horig.slice(0, 2));
out.hmac.outsider = {
  full: await probe(oFull, { MCP_RECEIPT_SECRET: otherSecret }, [], null),
  trunc2: await probe(oTrunc, { MCP_RECEIPT_SECRET: otherSecret }, [], null),
};
out.hmac.outsider.identical_verdict = JSON.stringify(out.hmac.outsider.full.verify) === JSON.stringify(out.hmac.outsider.trunc2.verify);

// fork: truncate to two, then append a DIFFERENT row 3 under the same secret
const forkStore = DIR + '/hmac-fork-' + TAG + '.jsonl';
writeLines(forkStore, horig.slice(0, 2));
const forkRow = makeHmacRow(3, hrows[1].id, body(3, 'FORGED tail'), secret);
out.hmac.fork = await withServer(forkStore, { MCP_RECEIPT_SECRET: secret }, [], async function (c) {
  const a = await c.callTool('append_receipt', { receipt: forkRow });
  const v = await c.callTool('verify_chain', {});
  const rd = await c.callTool('read_receipts', {});
  return {
    append: appendBrief(a), verify: brief(v),
    read: { count: rd.payload ? rd.payload.count : null, tip: rd.payload ? rd.payload.tip : null },
    fork_tip: forkRow.id, differs_from_original_tip: forkRow.id !== hrows[2].id,
  };
});
out.hmac.fork.detected = out.hmac.fork.verify.ok !== true;

// live shrink: one long-lived server, its store truncated underneath it
const liveStore = DIR + '/hmac-live-' + TAG + '.jsonl';
writeLines(liveStore, horig);
out.hmac.live_shrink = await withServer(liveStore, { MCP_RECEIPT_SECRET: secret }, [], async function (c) {
  const before = await c.callTool('verify_chain', {});
  writeLines(liveStore, horig.slice(0, 2));
  const after = await c.callTool('verify_chain', {});
  const rd = await c.callTool('read_receipts', {});
  const sd = c.stderr;
  return {
    before: brief(before), after: brief(after),
    read_count: rd.payload ? rd.payload.count : null, read_tip: rd.payload ? rd.payload.tip : null,
    stderr: sd,
    server_noticed: /truncat|shrink|shorter|missing|regress/i.test(
      sd.split('\n').filter(function (l) { return l.indexOf('store=') === -1; }).join('\n')
    ),
  };
});

// ------------------------------------------------ v3 ed25519, three rows
const kp = ed25519Keypair();
const keyring = {};
keyring[kp.fp] = kp.publicKeyPem;
const erows = [];
let eprev = GENESIS_PREV;
for (let seq = 1; seq <= 3; seq++) {
  const r = makeEd25519Row(seq, eprev, body(seq, 'row ' + seq), kp);
  erows.push(r); eprev = r.id;
}
out.ed25519.fingerprint = kp.fp;
out.ed25519.original_tip = erows[2].id;

const estore = DIR + '/ed3-' + TAG + '.jsonl';
out.ed25519.build = await withServer(estore, {}, ['--v3'], async function (c) {
  const appends = [];
  for (const r of erows) appends.push(appendBrief(await c.callTool('append_receipt', { receipt: r, keyring: keyring })));
  const v = await c.callTool('verify_chain', { keyring: keyring });
  return { appends: appends, verify: brief(v) };
});
if (!out.ed25519.build.appends.every(function (a) { return a.ok; })) bail(JSON.stringify(out.ed25519.build.appends));

const eorig = readLines(estore);
out.ed25519.original_probe = await probe(estore, {}, ['--v3'], keyring);

const evariants = {
  trunc2: eorig.slice(0, 2),
  trunc1: eorig.slice(0, 1),
  empty: [],
  middle_removed: [eorig[0], eorig[2]],
  head_removed: [eorig[1], eorig[2]],
};
out.ed25519.variants = {};
for (const name of Object.keys(evariants)) {
  const p = DIR + '/ed-' + name + '-' + TAG + '.jsonl';
  writeLines(p, evariants[name]);
  const pr = await probe(p, {}, ['--v3'], keyring);
  out.ed25519.variants[name] = {
    lines: evariants[name].length,
    probe: pr,
    detected: pr.verify.ok !== true,
    tip_matches_original: pr.verify.tip === out.ed25519.original_tip,
  };
}

// ed25519 fork under the SAME key
const efork = DIR + '/ed-fork-' + TAG + '.jsonl';
writeLines(efork, eorig.slice(0, 2));
const eforkRow = makeEd25519Row(3, erows[1].id, body(3, 'FORGED tail'), kp);
out.ed25519.fork = await withServer(efork, {}, ['--v3'], async function (c) {
  const a = await c.callTool('append_receipt', { receipt: eforkRow, keyring: keyring });
  const v = await c.callTool('verify_chain', { keyring: keyring });
  const att = await c.callTool('verify_attribution', { keyring: keyring });
  return {
    append: appendBrief(a), verify: brief(v),
    attribution_rows: att.payload && att.payload.attribution ? att.payload.attribution.length : null,
    fork_tip: eforkRow.id, differs_from_original_tip: eforkRow.id !== erows[2].id,
  };
});
out.ed25519.fork.detected = out.ed25519.fork.verify.ok !== true;

// ------------------------------------------------ what could anchor a tip?
out.anchor.verify_payload_keys = out.hmac.original_probe.verify.keys;
out.anchor.read_tip_exposed = out.hmac.original_probe.read.tip !== null;
out.anchor.attribution_payload = out.ed25519.original_probe.attribution
  ? { count: out.ed25519.original_probe.attribution.count, tip: out.ed25519.original_probe.attribution.tip }
  : null;
out.anchor.tools = await withServer(hstore, { MCP_RECEIPT_SECRET: secret }, [], async function (c) {
  const tl = await c.listTools();
  const tools = (tl && tl.tools) || [];
  const hits = [];
  for (const t of tools) {
    const text = JSON.stringify(t).toLowerCase();
    for (const w of ['truncat', 'anchor', 'head', 'epoch', 'length', 'tip', 'shorten']) {
      if (text.indexOf(w) >= 0) hits.push({ tool: t.name, word: w });
    }
  }
  return { tool_names: tools.map(function (t) { return t.name; }), hits: hits };
});

writeFileSync(DIR + '/results-' + TAG + '.json', JSON.stringify(out, null, 2));
writeFileSync(DIR + '/results.json', JSON.stringify(out, null, 2));

lines.push('TAG ' + TAG + '  node ' + process.version);
lines.push('HMAC original  lines=' + out.hmac.original_lines + ' ok=' + out.hmac.original_probe.verify.ok + ' count=' + out.hmac.original_probe.verify.count + ' tip=' + short(out.hmac.original_probe.verify.tip));
for (const name of Object.keys(out.hmac.variants)) {
  const v = out.hmac.variants[name];
  lines.push('HMAC ' + name.padEnd(15) + ' lines=' + v.lines + ' ok=' + v.probe.verify.ok + ' error=' + (v.probe.verify.error || '-') + ' at_seq=' + (v.probe.verify.at_seq === undefined ? '-' : v.probe.verify.at_seq) + ' count=' + v.probe.verify.count + ' DETECTED=' + v.detected + ' tip_is_original=' + v.tip_matches_original);
}
lines.push('HMAC fork         append_ok=' + out.hmac.fork.append.ok + ' verify_ok=' + out.hmac.fork.verify.ok + ' DETECTED=' + out.hmac.fork.detected + ' tip_differs=' + out.hmac.fork.differs_from_original_tip);
lines.push('HMAC live_shrink  before_count=' + out.hmac.live_shrink.before.count + ' after_count=' + out.hmac.live_shrink.after.count + ' after_ok=' + out.hmac.live_shrink.after.ok + ' server_noticed=' + out.hmac.live_shrink.server_noticed);
lines.push('HMAC outsider     full=' + (out.hmac.outsider.full.verify.error || 'ok') + '@' + out.hmac.outsider.full.verify.at_seq + ' trunc2=' + (out.hmac.outsider.trunc2.verify.error || 'ok') + '@' + out.hmac.outsider.trunc2.verify.at_seq + ' identical=' + out.hmac.outsider.identical_verdict);
lines.push('ED   original  ok=' + out.ed25519.original_probe.verify.ok + ' count=' + out.ed25519.original_probe.verify.count + ' tip=' + short(out.ed25519.original_probe.verify.tip) + ' attributed=' + (out.ed25519.original_probe.attribution ? out.ed25519.original_probe.attribution.rows.length : '-'));
for (const name of Object.keys(out.ed25519.variants)) {
  const v = out.ed25519.variants[name];
  lines.push('ED   ' + name.padEnd(15) + ' lines=' + v.lines + ' ok=' + v.probe.verify.ok + ' error=' + (v.probe.verify.error || '-') + ' at_seq=' + (v.probe.verify.at_seq === undefined ? '-' : v.probe.verify.at_seq) + ' count=' + v.probe.verify.count + ' DETECTED=' + v.detected + ' attributed_rows=' + (v.probe.attribution && v.probe.attribution.rows ? v.probe.attribution.rows.length : '-'));
}
lines.push('ED   fork          append_ok=' + out.ed25519.fork.append.ok + ' verify_ok=' + out.ed25519.fork.verify.ok + ' DETECTED=' + out.ed25519.fork.detected + ' attributed_rows=' + out.ed25519.fork.attribution_rows);
lines.push('ANCHOR verify_keys=' + JSON.stringify(out.anchor.verify_payload_keys) + ' read_tip=' + out.anchor.read_tip_exposed);
lines.push('ANCHOR tool_hits=' + JSON.stringify(out.anchor.tools.hits));
console.log(lines.join('\n'));
