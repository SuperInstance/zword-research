import { canonicalJSON, fnv1a64, sha256Hex, sealChain } from './quilt-stone/stone.mjs';
import fs from 'node:fs';

const page = JSON.parse(fs.readFileSync('page.json','utf8'));
const slice = JSON.parse(fs.readFileSync('slice-run.json','utf8'));
const digest = sha256Hex(canonicalJSON(page));
const bodyLean = { artifact_digest: digest, candidate_count: slice.candidate_count, complete: slice.complete };
const bodyFull = { artifact_digest: digest, candidate_count: slice.candidate_count, complete: slice.complete, payload: page };

function bench(body, hashFn, N){
  let prev='GENESIS';
  const t0=process.hrtime.bigint();
  for(let i=0;i<N;i++){ prev = hashFn(canonicalJSON({seq:i, prev, body, id:''})); }
  return Number(process.hrtime.bigint()-t0)/N/1000;
}
const N=2000;
bench(bodyLean, fnv1a64, 200);
console.log('PER-ROW COST (us)      fnv1a64    sha256');
console.log('  lean body          :', bench(bodyLean, fnv1a64, N).toFixed(2).padStart(8), bench(bodyLean, sha256Hex, N).toFixed(2).padStart(9));
console.log('  full payload body  :', bench(bodyFull, fnv1a64, N).toFixed(2).padStart(8), bench(bodyFull, sha256Hex, N).toFixed(2).padStart(9));

// real sealChain over a 2953-row chain (a whole /bin/bash sweep)
const rows=[]; for(let i=0;i<2953;i++) rows.push({seq:i, prev:'', body: bodyLean, id:''});
const t0=process.hrtime.bigint();
let sealed=null, err=null;
try { sealed = sealChain(rows, null, {}); } catch(e){ err = String(e).slice(0,160); }
const ms = Number(process.hrtime.bigint()-t0)/1e6;
console.log('');
console.log('REAL sealChain over 2953 lean rows:', err ? ('ERROR '+err) : (ms.toFixed(2)+' ms total = '+(ms/2953*1000).toFixed(2)+' us/row'));
console.log('  sealed chain length:', sealed && sealed.length);
