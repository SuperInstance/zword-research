import json, sys
for path in sys.argv[1:]:
    print("##", path)
    for line in open(path):
        try:
            o = json.loads(line)
        except Exception:
            continue
        if o.get("id") != 2:
            continue
        res = o.get("result", {})
        print("isError:", res.get("isError"))
        for c in res.get("content", []):
            txt = c.get("text", "")
            try:
                inner = json.loads(txt)
            except Exception:
                print("raw text:", txt[:800])
                continue
            print("status:", inner.get("status"))
            print("store_provenance:", json.dumps(inner.get("store_provenance")))
            print("untrusted_text:", inner.get("untrusted_text"))
            print("keys:", sorted(inner.keys()))
            lns = inner.get("lines")
            if isinstance(lns, list):
                print("line_count_returned:", len(lns))
            print("sample:", txt[:300].replace("\\n", " "))
