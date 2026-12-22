#!/usr/bin/env python3
import hashlib, json, os, shutil, subprocess

LAB = os.path.dirname(os.path.abspath(__file__))
# The sandbox binds a Node install read-only; override with LAB_NODE_DIR if node lives elsewhere.
NODE_DIR = os.environ.get('LAB_NODE_DIR') or os.path.dirname(os.path.dirname(shutil.which('node') or '/usr/bin/node'))
RESULTS = os.path.join(LAB, 'results')

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            h.update(chunk)
    return h.hexdigest()

def build_cases():
    ex = os.path.join(LAB, 'export')
    sx = os.path.join(LAB, 'export-sealed')
    tp = os.path.join(LAB, 'tampered')
    cases = [
        {'name': 'open', 'chain': os.path.join(ex, 'chain.jsonl'), 'key': os.path.join(ex, 'producer.pub.pem'), 'keyring': os.path.join(ex, 'keyring.json')},
        {'name': 'open-wrong-key', 'chain': os.path.join(ex, 'chain.jsonl'), 'key': os.path.join(ex, 'other.pub.pem'), 'keyring': os.path.join(ex, 'keyring.json')},
        {'name': 'open-no-keyring', 'chain': os.path.join(ex, 'chain.jsonl'), 'key': os.path.join(ex, 'producer.pub.pem'), 'keyring': None},
        {'name': 'sealed', 'chain': os.path.join(sx, 'chain.jsonl'), 'key': os.path.join(sx, 'producer.pub.pem'), 'keyring': os.path.join(sx, 'keyring.json')},
    ]
    for name in sorted(os.listdir(tp)):
        if name.endswith('.jsonl'):
            cases.append({'name': 'tamper:' + name[:-6], 'chain': os.path.join(tp, name), 'key': os.path.join(ex, 'producer.pub.pem'), 'keyring': os.path.join(ex, 'keyring.json')})
    return cases

READERS = {
    'stone-js': ('node', ['verify_stone.mjs']),
    'py-js': ('python3', ['verify_independent.py', '--mode', 'js']),
    'py-naive': ('python3', ['verify_independent.py', '--mode', 'naive']),
}

def tail_args(case, translate):
    a = ['--chain', translate(case['chain']), '--key', translate(case['key'])]
    if case['keyring']:
        a += ['--keyring', translate(case['keyring'])]
    else:
        a += ['--no-keyring']
    return a

def host_cmd(reader, case):
    exe, tail = READERS[reader]
    return [exe, os.path.join(LAB, 'verifier', tail[0])] + tail[1:] + tail_args(case, lambda p: p)

def bwrap(inner):
    return ['bwrap', '--ro-bind', '/', '/',
            '--tmpfs', '/tmp',
            '--ro-bind', NODE_DIR, '/tmp/node',
            '--ro-bind', os.path.join(LAB, 'verifier'), '/tmp/work/verifier',
            '--ro-bind', os.path.join(LAB, 'export'), '/tmp/work/export',
            '--ro-bind', os.path.join(LAB, 'export-sealed'), '/tmp/work/export-sealed',
            '--ro-bind', os.path.join(LAB, 'tampered'), '/tmp/work/tampered',
            '--tmpfs', '/home/proart',
            '--proc', '/proc', '--dev', '/dev',
            '--unshare-all', '--uid', '65534', '--gid', '65534', '--die-with-parent',
            '--setenv', 'HOME', '/tmp',
            '--setenv', 'PATH', '/tmp/node/bin:/usr/bin:/bin',
            '--chdir', '/tmp/work',
            '--'] + inner

def sandbox_cmd(reader, case):
    exe, tail = READERS[reader]
    head = ['/tmp/node/bin/node'] if exe == 'node' else ['/usr/bin/python3']
    inner = head + ['/tmp/work/verifier/' + tail[0]] + tail[1:] + tail_args(case, lambda p: p.replace(LAB, '/tmp/work'))
    return bwrap(inner)

def run(cmd):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=90)
    except Exception as exc:
        return {'error': 'spawn failed: ' + str(exc)}, -1, ''
    out = p.stdout.strip()
    try:
        return json.loads(out), p.returncode, p.stderr.strip()[:300]
    except Exception:
        return {'error': 'unparseable', 'raw': out[:500]}, p.returncode, p.stderr.strip()[:300]

def main():
    os.makedirs(RESULTS, exist_ok=True)
    cases = build_cases()
    subject = os.path.join(LAB, 'export', 'chain.jsonl')
    pre = sha256_file(subject)
    results = []
    for case in cases:
        for reader in READERS:
            for env in ('host', 'sandbox'):
                cmd = host_cmd(reader, case) if env == 'host' else sandbox_cmd(reader, case)
                verdict, rc, err = run(cmd)
                results.append({'case': case['name'], 'reader': reader, 'env': env, 'rc': rc, 'stderr': err, 'verdict': verdict})
    post = sha256_file(subject)
    iso_host, _, _ = run(['node', os.path.join(LAB, 'verifier', 'isolation_probe.mjs')])
    iso_box, _, _ = run(bwrap(['/tmp/node/bin/node', '/tmp/work/verifier/isolation_probe.mjs']))
    out = {'subject_chain': subject, 'subject_sha256_before': pre, 'subject_sha256_after': post,
           'subject_unchanged': pre == post, 'isolation_host': iso_host, 'isolation_sandbox': iso_box,
           'results': results}
    with open(os.path.join(RESULTS, 'matrix.json'), 'w') as f:
        json.dump(out, f, indent=2)
    print('subject chain unchanged:', pre == post)
    print('isolation host   :', json.dumps(iso_host))
    print('isolation sandbox:', json.dumps(iso_box))
    print()
    hdr = '%-28s %-9s %-8s %-6s %-5s %-7s %-6s %-9s %-10s %s' % ('case', 'reader', 'env', 'chain', 'sig', 'covers', 'tier', 'evidence', 'attributed', 'reasons')
    print(hdr)
    for r in results:
        v = r['verdict']
        if 'error' in v:
            print('%-28s %-9s %-8s ERROR %s' % (r['case'], r['reader'], r['env'], str(v.get('error'))[:60]))
            continue
        c = v.get('chain', {})
        s = v.get('sig', {})
        p = v.get('policy', {})
        print('%-28s %-9s %-8s %-6s %-5s %-7s %-6s %-9s %-10s %s' % (
            r['case'], r['reader'], r['env'],
            str(c.get('ok')), str(s.get('ok')), str(p.get('covers_tip')), str(p.get('tier')),
            str(p.get('evidence')), str(p.get('attributed')),
            '; '.join(p.get('reasons', []))[:60]))

if __name__ == '__main__':
    main()
