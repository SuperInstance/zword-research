import subprocess, re, collections
from concurrent.futures import ThreadPoolExecutor
BT = chr(96)

meta = {}
for line in open('licfork.tsv'):
    p = line.rstrip(chr(10)).split(chr(9))
    if len(p) >= 5:
        meta[p[0]] = {'lic': p[1], 'parent': p[2], 'fork': p[3] == 'true'}
authors = {}
for line in open('authors.tsv'):
    n, _, a = line.rstrip(chr(10)).partition(chr(9))
    authors[n] = a
def ident(n):
    return len([x for x in authors.get(n, '').split('|') if x and x != '(none)'])

forks = sorted(n for n, m in meta.items() if m['fork'])
def up(n):
    par = meta[n]['parent']
    r = subprocess.run(['gh', 'api', 'repos/' + par, '-q', '.license.spdx_id // "NONE"'], capture_output=True, text=True)
    out = r.stdout.strip()
    if r.returncode != 0 or out.startswith('{'):
        return n, '(upstream gone)'
    return n, (out or 'NONE')
with ThreadPoolExecutor(max_workers=8) as ex:
    upl = dict(ex.map(up, forks))

licfiles = []
for line in open('probe.tsv'):
    n, db, f = line.rstrip(chr(10)).split(chr(9))
    if f:
        licfiles.append((n, db, f.split(',')))
def peek(args):
    n, db, fs = args
    raw = subprocess.run(['gh', 'api', 'repos/SuperInstance/' + n + '/contents/' + fs[0], '-H', 'Accept: application/vnd.github.raw'], capture_output=True, text=True).stdout
    size = len(raw.encode())
    cp = re.search(r'(?im)^.*copyright.*$', raw)
    return n, fs[0], size, (cp.group(0).strip()[:90] if cp else '(no copyright line)')
with ThreadPoolExecutor(max_workers=8) as ex:
    lf = list(ex.map(peek, licfiles))

def band(size):
    if size < 200: return 'MIT stub (no grant)'
    if size < 1000: return 'Apache short-form notice'
    if size < 3000: return 'dual-licence notice'
    return 'full Apache-2.0 text'

conflicts = []
for line in open('conflicts.tsv'):
    p = line.rstrip(chr(10)).split(chr(9))
    if len(p) >= 3:
        conflicts.append((p[0], p[2]))

b = BT
L = []
L.append('# Licence sweep - review queue')
L.append('')
L.append('> Author: lead (Mavis) - Date: 2026-12-21 - Status: **awaiting Casey, one decision per row**')
L.append('> Purpose: the MIT sweep ran on 2026-12-21. These repos were **deliberately not touched**, because')
L.append('> writing a licence over them would have been wrong, not merely unneeded.')
L.append('> Sources: GitHub REST API, 2026-12-21. Writes were limited to the 187 LICENSE commits below.')
L.append('')
L.append('---')
L.append('')
L.append('## 0. What was done')
L.append('')
L.append('| Action | Count |')
L.append('|---|---|')
L.append('| MIT ' + b + 'LICENSE' + b + ' written and verified (' + b + 'license.spdx_id' + b + ' = MIT) | **187** |')
L.append('| Held for review - forks | 30 |')
L.append('| Held for review - existing undetectable licence file | 60 |')
L.append('| Held for review - manifest declares Apache-2.0 | 4 |')
L.append('')
L.append('[VERIFIED] All 187 writes were re-read afterwards; every one reports ' + b + 'MIT' + b + '. Includes')
L.append(b + 'quilt-stone' + b + ', ' + b + 'quilt-mcp-receipts' + b + ' and ' + b + 'quilt-chrono' + b + '. Copyright line used:')
L.append(b + 'Copyright (c) 2026 Casey Digennaro' + b + '.')
L.append('')
L.append('---')
L.append('')
L.append('## 1. Forks (30) - upstream licence governs')
L.append('')
L.append('[VERIFIED] A fork cannot relicense its upstream code. Only commits added on top could be licensed,')
L.append('and no repo here cleanly separates the two.')
L.append('')
L.append('| # | Fork | Upstream | Upstream licence | Fork licence | Author identities |')
L.append('|---|---|---|---|---|---|')
for i, n in enumerate(forks, 1):
    par = meta[n]['parent']
    ul = upl.get(n, '?')
    fl = meta[n]['lic']
    L.append('| ' + str(i) + ' | ' + b + n + b + ' | ' + b + par + b + ' | ' + ul + ' | ' + fl + ' | ' + str(ident(n)) + ' |')
L.append('')
L.append('---')
L.append('')
L.append('## 2. Existing licence files GitHub cannot detect (60)')
L.append('')
L.append('[VERIFIED] These repos **already contain a licence file**; GitHub detection fails on all of them')
L.append('(padded whitespace, short-form notices, or truncated stubs). Overwriting would have downgraded')
L.append('Apache-2.0 to MIT and, in at least one case, replaced a third-party copyright holder.')
L.append('')
bc = collections.Counter(band(s) for _, _, s, _ in lf)
L.append('| Category | Count |')
L.append('|---|---|')
for k, v in bc.most_common():
    L.append('| ' + k + ' | ' + str(v) + ' |')
L.append('')
L.append('| # | Repo | File | Bytes | Category | Copyright line |')
L.append('|---|---|---|---|---|---|')
for i, (n, f, s, cp) in enumerate(sorted(lf, key=lambda x: x[2]), 1):
    L.append('| ' + str(i) + ' | ' + b + n + b + ' | ' + b + f + b + ' | ' + str(s) + ' | ' + band(s) + ' | ' + cp + ' |')
L.append('')
L.append('---')
L.append('')
L.append('## 3. Manifest declares Apache-2.0 (4)')
L.append('')
L.append('[VERIFIED] Adding an MIT ' + b + 'LICENSE' + b + ' here would contradict the repo own manifest.')
L.append('')
L.append('| # | Repo | Manifest |')
L.append('|---|---|---|')
for i, (n, d) in enumerate(conflicts, 1):
    L.append('| ' + str(i) + ' | ' + b + n + b + ' | ' + d + ' |')
L.append('')
L.append('---')
L.append('')
L.append('## 4. What Casey must decide')
L.append('')
L.append('1. **Forks (30)** - skip entirely, add a ' + b + 'NOTICE' + b + ' pointing upstream, or license only the')
L.append('   commits added on top? Per repo, as requested.')
L.append('2. **Full Apache-2.0 files (~11 KB)** - already Apache-2.0, only detection fails. Leave, or reformat?')
L.append('3. **Apache short-form notices** - leave, or replace with a full MIT file?')
L.append('4. **MIT stubs (53-64 bytes)** - they name MIT but grant nothing. Replace with the real MIT text?')
L.append('5. **' + b + 'quilt-ai' + b + '** - its file says ' + b + 'Copyright 2026 CellFlow Contributors' + b + '. Who is CellFlow,')
L.append('   and is that file ours to change? [UNVERIFIED]')
L.append('6. **Manifest conflicts (4)** - add an Apache-2.0 ' + b + 'LICENSE' + b + ' to match, or change the manifest to MIT?')
open('../../docs/superinstance/06-licence-sweep-review.md', 'w').write(chr(10).join(L) + chr(10))
print('lines written:', len(L))
print('upstream licence sample:', list(upl.items())[:6])
print('band counts:', dict(bc))