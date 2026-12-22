#!/usr/bin/env python3
import hashlib, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verify_independent import canon_js, canon_naive, parse_rows, sha256hex, LexNum

def parse_one(text, mode):
    if mode == 'js':
        return json.loads(text, parse_int=float, parse_float=float)
    if mode == 'lexeme':
        return json.loads(text, parse_int=LexNum, parse_float=LexNum)
    return json.loads(text)

def main():
    base = os.path.dirname(os.path.abspath(__file__))
    cases = json.load(open(os.path.join(base, 'cases.json'), 'r', encoding='utf-8'))
    js_ref = None
    if len(sys.argv) > 1 and os.path.exists(sys.argv[1]):
        js_ref = json.load(open(sys.argv[1], 'r', encoding='utf-8'))
    rows = []
    for i, text in enumerate(cases):
        rec = {'i': i, 'text': text}
        for mode in ('js', 'lexeme', 'naive'):
            try:
                v = parse_one(text, mode)
                c = canon_js(v) if mode in ('js', 'lexeme') else canon_naive(v)
                rec[mode] = {'canonical': c, 'sha256': sha256hex(c), 'error': None}
            except Exception as exc:
                rec[mode] = {'canonical': None, 'sha256': None, 'error': type(exc).__name__ + ': ' + str(exc)}
        if js_ref is not None:
            ref = js_ref[i]
            rec['stone'] = {'canonical': ref.get('canonical'), 'sha256': ref.get('sha256'), 'error': ref.get('error')}
            rec['agree'] = {
                'js': ref.get('sha256') == rec['js']['sha256'],
                'lexeme': ref.get('sha256') == rec['lexeme']['sha256'],
                'naive': ref.get('sha256') == rec['naive']['sha256'],
            }
        rows.append(rec)
    print(json.dumps(rows, indent=2))

if __name__ == '__main__':
    main()
