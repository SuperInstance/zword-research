#!/usr/bin/env python3
"""Assert the claims documented in docs/strategy/29-verification-conformance.md.

Reads only published artefacts and runs the two independent readers, so it needs no build,
no network and no private key. Exit 0 when every expectation holds, 1 otherwise.
"""
import json, os, subprocess, sys

LAB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.scratch', 'q5-lab')
EX, SX, TP, VER = (os.path.join(LAB, d) for d in ('export', 'export-sealed', 'tampered', 'verifier'))

fails = []


def check(name, cond, detail=''):
    print(('PASS  ' if cond else 'FAIL  ') + name + (('  -- ' + detail) if detail else ''))
    if not cond:
        fails.append(name)


def cases():
    out = [
        {'name': 'open', 'chain': os.path.join(EX, 'chain.jsonl'),
         'key': os.path.join(EX, 'producer.pub.pem'), 'keyring': os.path.join(EX, 'keyring.json')},
        {'name': 'open-wrong-key', 'chain': os.path.join(EX, 'chain.jsonl'),
         'key': os.path.join(EX, 'other.pub.pem'), 'keyring': os.path.join(EX, 'keyring.json')},
        {'name': 'open-no-keyring', 'chain': os.path.join(EX, 'chain.jsonl'),
         'key': os.path.join(EX, 'producer.pub.pem'), 'keyring': None},
        {'name': 'sealed', 'chain': os.path.join(SX, 'chain.jsonl'),
         'key': os.path.join(SX, 'producer.pub.pem'), 'keyring': os.path.join(SX, 'keyring.json')},
    ]
    for n in sorted(os.listdir(TP)):
        if n.endswith('.jsonl'):
            out.append({'name': 'tamper:' + n[:-6], 'chain': os.path.join(TP, n),
                        'key': os.path.join(EX, 'producer.pub.pem'),
                        'keyring': os.path.join(EX, 'keyring.json')})
    return out


READERS = [('stone-js', 'node', ['verify_stone.mjs']),
           ('py-js', 'python3', ['verify_independent.py', '--mode', 'js'])]


def read(reader, case):
    name, exe, tail = reader
    cmd = [exe, os.path.join(VER, tail[0])] + tail[1:]
    cmd += ['--chain', case['chain'], '--key', case['key']]
    cmd += ['--keyring', case['keyring']] if case.get('keyring') else ['--no-keyring']
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    try:
        return json.loads(p.stdout)
    except Exception:
        return {'error': 'unparseable', 'raw': p.stdout[:300], 'stderr': p.stderr[:300]}


def main():
    print('-- receipt chains, two independent readers --')
    for case in cases():
        verdicts = {r[0]: read(r, case) for r in READERS}
        v = verdicts['stone-js']
        if 'error' in v:
            check(case['name'] + ': stone-js reader ran', False, str(v)[:160])
            continue
        p = v.get('policy', {})
        chain_ok, sig_ok = v.get('chain', {}).get('ok'), v.get('sig', {}).get('ok')
        ev, att = p.get('evidence'), p.get('attributed')
        n = case['name']
        if n == 'open':
            check('open: chain + signature verify, tier open, evidence and attribution',
                  chain_ok and sig_ok and p.get('covers_tip') and ev and att)
        elif n == 'open-wrong-key':
            check('open with the wrong key: chain ok, signature refused, no evidence',
                  chain_ok and not sig_ok and not ev)
        elif n == 'open-no-keyring':
            check('open with no keyring: evidence yes, attribution no (binding is not identity)',
                  chain_ok and sig_ok and ev and not att)
        elif n == 'sealed':
            check('sealed tier: valid chain and signature, but not evidence outside its room',
                  chain_ok and sig_ok and p.get('tier') == 'sealed' and not ev)
        else:
            check(n + ': refused', not ev, '; '.join(p.get('reasons', []))[:80])
        agree = all(
            (verdicts[k].get('chain', {}).get('ok') == chain_ok
             and verdicts[k].get('sig', {}).get('ok') == sig_ok
             and verdicts[k].get('policy', {}).get('evidence') == ev)
            for k in verdicts
        )
        check(n + ': both readers agree', agree)

    print()
    print('-- qmr truncation --')
    tpath = os.path.join(LAB, 'qmr', 'truncation', 'results.json')
    if not os.path.exists(tpath):
        check('truncation results present', False, tpath + ' missing — run scripts/verify-all.sh')
    else:
        t = json.load(open(tpath))
        for d in ('hmac', 'ed25519'):
            v = t[d]['variants']
            check(d + ': tail truncated to 2 rows is NOT detected', v['trunc2']['detected'] is False)
            check(d + ': tail truncated to 1 row is NOT detected', v['trunc1']['detected'] is False)
            check(d + ': emptied store is NOT detected', v['empty']['detected'] is False)
            check(d + ': middle row removed IS detected', v['middle_removed']['detected'] is True)
            check(d + ': first row removed IS detected', v['head_removed']['detected'] is True)
            check(d + ': a forged tail after truncation is NOT detected', t[d]['fork']['detected'] is False)
        ls = t['hmac']['live_shrink']
        check('a running server does not notice its store shrinking',
              ls['after']['ok'] is True and ls['server_noticed'] is False)
        check('an outsider gets the same verdict for the full and the truncated chain',
              t['hmac']['outsider']['identical_verdict'] is True)
        check('verify_chain exposes a tip an external anchor could pin',
              'tip' in t['anchor']['verify_payload_keys'])

    print()
    if fails:
        print('%d CHECK(S) FAILED' % len(fails))
        for f in fails:
            print('  - ' + f)
        return 1
    print('every documented expectation held')
    return 0


if __name__ == '__main__':
    sys.exit(main())
