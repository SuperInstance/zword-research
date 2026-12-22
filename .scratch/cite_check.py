import os, re, json, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLONES = ["upstream/zword", "upstream/nomodem"]
DOCS = []
for base, dirs, files in os.walk(os.path.join(ROOT, "docs")):
    for f in files:
        if f.endswith(".md"):
            DOCS.append(os.path.join(base, f))

# index every file in both clones by basename and by relative path
by_base = collections.defaultdict(list)
rel_paths = set()
for c in CLONES:
    croot = os.path.join(ROOT, c)
    for base, dirs, files in os.walk(croot):
        if "/.git" in base:
            continue
        for f in files:
            full = os.path.join(base, f)
            rel = os.path.relpath(full, croot)
            rel_paths.add((c, rel))
            by_base[f].append((c, rel))

PAT = re.compile(r"([A-Za-z0-9_][A-Za-z0-9_./-]*\.(?:rs|c|h|S|py|toml|yml|yaml|md|txt|json|ld|cmake|sh|ts|mjs))(?::(\d+)(?:[-–](\d+))?)?")

def resolve(path):
    for c in CLONES:
        if (c, path) in rel_paths:
            return c, path
    base = os.path.basename(path)
    cands = by_base.get(base, [])
    if len(cands) == 1:
        return cands[0]
    if len(cands) > 1:
        for c, rel in cands:
            if rel.endswith(path):
                return c, rel
        return ("AMBIGUOUS", base)
    return (None, None)

report = {}
for doc in sorted(DOCS):
    text = open(doc, encoding="utf-8").read()
    cites = PAT.findall(text)
    stats = collections.Counter()
    problems = []
    samples = []
    for path, l1, l2 in cites:
        if not l1:
            stats["no_line"] += 1
            continue
        c, rel = resolve(path)
        if c is None:
            stats["unresolved"] += 1
            problems.append(("UNRESOLVED", path, l1))
            continue
        if c == "AMBIGUOUS":
            stats["ambiguous"] += 1
            problems.append(("AMBIGUOUS", path, l1))
            continue
        full = os.path.join(ROOT, c, rel)
        try:
            lines = open(full, encoding="utf-8", errors="replace").read().split("\n")
        except Exception as e:
            stats["unreadable"] += 1
            problems.append(("UNREADABLE", path, l1))
            continue
        n = len(lines)
        a = int(l1)
        b = int(l2) if l2 else a
        if a < 1 or b > n:
            stats["out_of_range"] += 1
            problems.append(("OUT_OF_RANGE", f"{c}/{rel}", f"{l1}-{l2} (file has {n} lines)"))
            continue
        stats["ok"] += 1
        if len(samples) < 6:
            samples.append(f"{c}/{rel}:{l1}  {lines[a-1].strip()[:110]}")
    report[os.path.relpath(doc, ROOT)] = {
        "citations": len(cites),
        "stats": dict(stats),
        "problems": problems[:12],
        "samples": samples,
    }

print(json.dumps(report, indent=1)[:14000])
