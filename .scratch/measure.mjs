import { canonicalJSON, fnv1a64, sha256Hex } from './quilt-stone/stone.mjs';
import fs from 'node:fs';

const page = JSON.parse(fs.readFileSync('page.json','utf8'));
const slice = JSON.parse(fs.readFileSync('slice-run.json','utf8'));

function deepEq(a,b){
  if (a===b) return true;
  if (typeof a!==typeof b || a===null || b===null) return false;
  if (Array.isArray(a)!==Array.isArray(b)) return false;
  if (typeof a!=='object') return false;
  const ka=Object.keys(a).sort(), kb=Object.keys(b).sort();
  if (ka.length!==kb.length || ka.some((k,i)=>k!==kb[i])) return false;
  return ka.every(k=>deepEq(a[k],b[k]));
}

const canonPage = canonicalJSON(page);
console.log('ROUND-TRIP');
console.log('  page bytes (raw)      :', fs.statSync('page.json').size);
console.log('  canonical bytes       :', Buffer.byteLength(canonPage));
console.log('  survives canonicalJSON:', deepEq(JSON.parse(canonPage), page));
console.log('  canonical is stable   :', canonicalJSON(JSON.parse(canonPage)) === canonPage);

const digest = sha256Hex(canonPage);
const bodyFull = { artifact_digest: digest, candidate_count: slice.candidate_count, complete: slice.complete, payload: page };
const bodyLean = { artifact_digest: digest, candidate_count: slice.candidate_count, complete: slice.complete };

function bench(body, N){
  let prev='GENESIS';
  const t0=process.hrtime.bigint();
  for(let i=0;i<N;i++){
    const c=canonicalJSON({seq:i, prev, body, id:''});
    prev=fnv1a64(c);
  }
  const t1=process.hrtime.bigint();
  return Number(t1-t0)/N/1000; // microseconds
}
const N=2000;
bench(bodyLean, 200); // warm
const leanUs=bench(bodyLean, N);
const fullUs=bench(bodyFull, N);

console.log('');
console.log('RECEIPT ROW COST (canonicalJSON + fnv1a64, N='+N+')');
console.log('  lean body (digest+counts) :', leanUs.toFixed(2), 'us/row');
console.log('  full body (carries payload):', fullUs.toFixed(2), 'us/row');
console.log('');
console.log('COMPARISON');
const sliceS=0.0991, perCandMs=(sliceS/8)*1000;
console.log('  sweep slice (8 candidates):', sliceS, 's =', perCandMs.toFixed(2), 'ms/candidate');
console.log('  receipt row, lean         :', (leanUs/1000).toFixed(4), 'ms  =', (leanUs/1000/perCandMs*100).toFixed(3), '% of one candidate');
console.log('  receipt row, full payload :', (fullUs/1000).toFixed(4), 'ms  =', (fullUs/1000/perCandMs*100).toFixed(3), '% of one candidate');
console.log('  receipt rows per full /bin/bash sweep (2953 cands):', (2953*leanUs/1e6).toFixed(3), 's lean,', (2953*fullUs/1e6).toFixed(3), 's full');
