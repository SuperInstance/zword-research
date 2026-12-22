import { readFileSync } from 'node:fs';
import * as stone from './stone.mjs';
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const out = cases.map(function (t, i) {
  let canonical = null, error = null;
  try { canonical = stone.canonicalJSON(JSON.parse(t)); } catch (e) { error = String(e && e.message ? e.message : e); }
  return { i: i, text: t, canonical: canonical, sha256: canonical === null ? null : stone.sha256Hex(canonical), error: error };
});
console.log(JSON.stringify(out, null, 2));
