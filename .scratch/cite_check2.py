import os, re, json, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLONES = ["upstream/zword", "upstream/quilt-stone", "upstream/quilt-mcp-receipts", "upstream/nomodem"]
# A citation may name its clone explicitly, e.g. "quilt-stone/STONE-SPEC.md:52".
# The prefix is stripped and the file must exist in that clone exactly.
PREFIX = {"zword/": "upstream/zword", "quilt-stone/": "upstream/quilt-stone",
          "quilt-mcp-receipts/": "upstream/quilt-mcp-receipts", "nomodem/": "upstream/nomodem"}
DOCS = []
for base, dirs, files in os.walk(os.path.join(ROOT, "docs")):
    for f in files:
        if f.endswith(".md"):
            DOCS.append(os.path.join(base, f))

by_base = {c: collections.defaultdict(list) for c in CLONES}
rel_paths = {c: set() for c in CLONES}
for c in CLONES:
    croot = os.path.join(ROOT, c)
    for base, dirs, files in os.walk(croot):
        if "/.git" in base:
            continue
        for f in files:
            rel = os.path.relpath(os.path.join(base, f), croot)
            rel_paths[c].add(rel)
            by_base[c][f].append(rel)

PAT = re.compile(r"([.A-Za-z0-9_][A-Za-z0-9_./-]*\.(?:rs|c|h|S|py|toml|yml|yaml|md|txt|json|ld|cmake|sh|ts|mjs))(?::(\d+)(?:[-–](\d+))?)?")

def preferred(doc):
    rel = os.path.relpath(doc, ROOT)
    if rel.startswith("docs/nomodem/"):
        return ["upstream/nomodem"]
    if rel.startswith("docs/zword/"):
        return ["upstream/zword"]
    return CLONES

def resolve(path, clones):
    """Return (clone, relpath, guess). guess is set when the citation was under-specified
    and had to be matched by basename among several candidates.

    A citation that names its clone ("quilt-stone/STONE-SPEC.md") is matched exactly
    inside that clone, so two clones can hold same-named files without making the
    citation ambiguous.

    The fallback used to return the first candidate os.walk happened to yield, which made
    the whole audit machine-dependent: the same citation resolved to a different file on
    a clean checkout. Candidates are now sorted and the shortest path wins, so the result is
    reproducible - and every such citation is reported so it can be written out in full.
    """
    for pref, clone in PREFIX.items():
        if path.startswith(pref):
            rel = path[len(pref):]
            if rel in rel_paths.get(clone, set()):
                return clone, rel, None

    for c in clones:
        if path in rel_paths[c]:
            return c, path, None
    base = os.path.basename(path)
    for c in clones:
        cands = sorted(by_base[c].get(base, []))
        if len(cands) == 1:
            return c, cands[0], None
        if len(cands) > 1:
            matches = [rel for rel in cands if rel.endswith(path)]
            if matches:
                return c, min(matches, key=lambda r: (len(r), r)), "basename_guess"
            return "AMBIGUOUS", base, None
    return None, None, None

out = {}
for doc in sorted(DOCS):
    clones = preferred(doc)
    text = open(doc, encoding="utf-8").read()
    cites = PAT.findall(text)
    stats = collections.Counter()
    problems = []
    for path, l1, l2 in cites:
        if not l1:
            stats["no_line"] += 1
            continue
        c, rel, guess = resolve(path, clones)
        if c is None:
            stats["remote_or_unresolved"] += 1
            continue
        if c == "AMBIGUOUS":
            stats["ambiguous"] += 1
            problems.append(["AMBIGUOUS", path, l1])
            continue
        if guess:
            stats["basename_guess"] += 1
            problems.append(["BASENAME_GUESS", f"{c}/{rel}", f"{l1}-{l2}", "cited as " + path])
        full = os.path.join(ROOT, c, rel)
        try:
            lines = open(full, encoding="utf-8", errors="replace").read().split("\n")
        except Exception:
            stats["unreadable"] += 1
            problems.append(["UNREADABLE", path, l1])
            continue
        n = len(lines)
        a = int(l1); b = int(l2) if l2 else a
        if a < 1 or b > n:
            stats["out_of_range"] += 1
            problems.append(["OUT_OF_RANGE", f"{c}/{rel}", f"{l1}-{l2} (file has {n} lines)", lines[min(a, n) - 1].strip()[:80] if n else ""])
            continue
        stats["ok"] += 1
    out[os.path.relpath(doc, ROOT)] = {"citations": len(cites), "stats": dict(stats), "problems": problems}

totals = collections.Counter()
for d, v in out.items():
    for k, n in v["stats"].items():
        totals[k] += n
print("TOTALS", dict(totals))
for d, v in out.items():
    if v["problems"]:
        print("\n==", d, v["stats"])
        for p in v["problems"][:10]:
            print("   ", p)
