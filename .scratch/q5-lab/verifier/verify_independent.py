#!/usr/bin/env python3
import hashlib, json, sys, os
from decimal import Decimal
from cryptography.hazmat.primitives.serialization import load_pem_public_key, Encoding, PublicFormat
from cryptography.exceptions import InvalidSignature

BS = chr(92)
Q = chr(34)
GENESIS = 'STONE-GENESIS-1'

class LexNum:
    __slots__ = ('text',)
    def __init__(self, text):
        self.text = text

def js_sort_key(s):
    b = s.encode('utf-16-be', 'surrogatepass')
    return tuple(int.from_bytes(b[i:i+2], 'big') for i in range(0, len(b), 2))

def js_str(s):
    out = [Q]
    for ch in s:
        o = ord(ch)
        if ch == Q:
            out.append(BS + Q)
        elif ch == BS:
            out.append(BS + BS)
        elif ch == chr(8):
            out.append(BS + 'b')
        elif ch == chr(12):
            out.append(BS + 'f')
        elif ch == chr(10):
            out.append(BS + 'n')
        elif ch == chr(13):
            out.append(BS + 'r')
        elif ch == chr(9):
            out.append(BS + 't')
        elif o < 0x20:
            out.append(BS + 'u%04x' % o)
        elif 0xD800 <= o <= 0xDFFF:
            out.append(BS + 'u%04x' % o)
        else:
            out.append(ch)
    out.append(Q)
    return ''.join(out)

def js_num(x):
    if x != x or x in (float('inf'), float('-inf')):
        return 'null'
    if x == 0:
        return '0'
    d = Decimal(repr(float(x)))
    sign = '-' if d < 0 else ''
    d = abs(d)
    t = d.as_tuple()
    raw = ''.join(map(str, t.digits))
    stripped = raw.rstrip('0')
    if stripped == '':
        stripped = '0'
    exp = t.exponent + (len(raw) - len(stripped))
    digits = stripped
    n = len(digits) + exp
    if -6 < n <= 21:
        if exp >= 0:
            return sign + digits + '0' * exp
        if n > 0:
            return sign + digits[:n] + '.' + digits[n:]
        return sign + '0.' + '0' * (-n) + digits
    e = n - 1
    mant = digits[0] + ('.' + digits[1:] if len(digits) > 1 else '')
    return sign + mant + 'e' + ('+' if e >= 0 else '-') + str(abs(e))

def canon_js(v):
    if v is None:
        return 'null'
    if v is True:
        return 'true'
    if v is False:
        return 'false'
    if isinstance(v, str):
        return js_str(v)
    if isinstance(v, LexNum):
        return v.text
    if isinstance(v, (int, float)):
        return js_num(v)
    if isinstance(v, list):
        return '[' + ','.join(canon_js(x) for x in v) + ']'
    if isinstance(v, dict):
        keys = sorted(v.keys(), key=js_sort_key)
        return '{' + ','.join(js_str(k) + ':' + canon_js(v[k]) for k in keys) + '}'
    raise TypeError(str(type(v)))

def canon_naive(v):
    return json.dumps(v, sort_keys=True, separators=(',', ':'), ensure_ascii=False)

def sha256hex(s):
    return hashlib.sha256(s.encode('utf-8', 'surrogatepass')).hexdigest()

def parse_rows(text, mode):
    rows = []
    for line in text.split(chr(10)):
        if line.strip() == '':
            continue
        if mode == 'js':
            rows.append(json.loads(line, parse_int=float, parse_float=float))
        elif mode == 'lexeme':
            rows.append(json.loads(line, parse_int=LexNum, parse_float=LexNum))
        else:
            rows.append(json.loads(line))
    return rows

def is_annotation(row):
    k = row.get('kind') if isinstance(row, dict) else None
    return isinstance(k, str) and k.startswith('stone.') and k != 'stone.header'

def row_hash(row, prev, canon):
    body = dict((k, v) for k, v in row.items() if k != 'row_hash')
    return sha256hex(canon([prev, body]))

def walk(rows, canon):
    prev = GENESIS
    for i, r in enumerate(rows):
        if not isinstance(r, dict):
            return {'ok': False, 'firstBadIndex': i, 'why': 'row is not an object', 'tip': prev if i > 0 else None}
        if 'row_hash' not in r:
            return {'ok': False, 'firstBadIndex': i, 'why': 'missing row_hash', 'tip': prev if i > 0 else None}
        want = row_hash(r, prev, canon)
        if want != r['row_hash']:
            why = 'annotation hash mismatch' if is_annotation(r) else 'hash mismatch'
            return {'ok': False, 'firstBadIndex': i, 'why': why, 'tip': prev if i > 0 else None}
        if not is_annotation(r):
            prev = r['row_hash']
    return {'ok': True, 'firstBadIndex': None, 'why': None, 'tip': prev}

def main():
    args = sys.argv[1:]
    def arg(name, dflt=None):
        return args[args.index(name) + 1] if name in args else dflt
    chain_path = arg('--chain')
    mode = arg('--mode', 'js')
    d = os.path.dirname(os.path.abspath(chain_path))
    key_path = arg('--key', os.path.join(d, 'producer.pub.pem'))
    keyring_path = arg('--keyring', os.path.join(d, 'keyring.json'))
    no_keyring = '--no-keyring' in args
    canon = canon_js if mode in ('js', 'lexeme') else canon_naive
    text = open(chain_path, 'r', encoding='utf-8').read()
    rows = parse_rows(text, mode)
    header = rows[0] if rows else {}
    tier = header.get('tier') if isinstance(header, dict) else None
    chain = walk(rows, canon)
    pub_pem = open(key_path, 'rb').read()
    pub = load_pem_public_key(pub_pem)
    spki = pub.public_bytes(Encoding.PEM, PublicFormat.SubjectPublicKeyInfo)
    fp = hashlib.sha256(spki).hexdigest()
    fp_file = hashlib.sha256(pub_pem).hexdigest()
    keyring = None
    if (not no_keyring) and os.path.exists(keyring_path):
        keyring = json.load(open(keyring_path, 'r', encoding='utf-8'))
    sign_idx = -1
    for i in range(len(rows) - 1, -1, -1):
        if is_annotation(rows[i]) and rows[i].get('kind') == 'stone.sign':
            sign_idx = i
            break
    sig = {'ok': False, 'why': 'no stone.sign row stapled', 'signer': None, 'identity': None, 'binding_only': True}
    sign_row = None
    if sign_idx >= 0:
        sign_row = rows[sign_idx]
        if sign_row.get('alg') != 'ed25519':
            sig = {'ok': False, 'why': 'unsupported signature alg', 'signer': None, 'identity': None, 'binding_only': True}
        else:
            body_tip = walk(rows[:sign_idx], canon)['tip']
            if sign_row.get('tip') != body_tip:
                sig = {'ok': False, 'why': 'signed tip does not match the chain tip (post-signature chain edit)', 'signer': None, 'identity': None, 'binding_only': True}
            else:
                msg = b'stone-v2' + body_tip.encode('utf-8')
                try:
                    pub.verify(bytes.fromhex(sign_row['sig']), msg)
                    ok = True
                    why = None
                except InvalidSignature:
                    ok = False
                    why = 'signature invalid for this tip and key'
                except Exception as exc:
                    ok = False
                    why = 'verifier error: ' + str(exc)
                signer = {'alg': 'ed25519', 'key_id': sign_row.get('key_id'), 'signer_role': sign_row.get('signer_role')}
                identity = None
                binding_only = True
                if ok and keyring and signer['key_id'] in keyring:
                    identity = signer['key_id']
                    binding_only = False
                sig = {'ok': ok, 'why': why, 'signer': signer, 'identity': identity, 'binding_only': binding_only}
    chain_tip = chain['tip']
    covers_tip = bool(sign_row) and sign_row.get('tip') == chain_tip
    reasons = []
    if not chain['ok']:
        reasons.append('chain broken: ' + str(chain['why']))
    if not sig['ok']:
        reasons.append('signature not verified: ' + str(sig['why']))
    if not sign_row:
        reasons.append('no signature row')
    if sign_row and not covers_tip:
        reasons.append('signature does not cover the chain tip')
    if tier != 'open':
        reasons.append('tier is ' + str(tier))
    evidence = chain['ok'] and sig['ok'] and covers_tip and tier == 'open'
    attributed = evidence and sig.get('identity') is not None
    out = {
        'reader': 'python-independent',
        'mode': mode,
        'runtime': 'python ' + sys.version.split()[0],
        'chain_path': chain_path,
        'tier': tier,
        'rows': len(rows),
        'chain': {'ok': chain['ok'], 'why': chain['why'], 'firstBadIndex': chain['firstBadIndex'], 'links': len(rows), 'tip': chain['tip']},
        'sig': sig,
        'key_id_in_row': sign_row.get('key_id') if sign_row else None,
        'key_fingerprint': fp,
        'key_fingerprint_from_file_bytes': fp_file,
        'key_id_matches_fingerprint': (sign_row.get('key_id') == fp) if sign_row else None,
        'keyring_size': len(keyring) if keyring else 0,
        'policy': {'tier': tier, 'covers_tip': covers_tip, 'evidence': evidence, 'attributed': attributed, 'reasons': reasons},
    }
    print(json.dumps(out, indent=2))

if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(json.dumps({'reader': 'python-independent', 'error': str(exc), 'type': type(exc).__name__}, indent=2))
