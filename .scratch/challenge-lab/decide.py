#!/usr/bin/env python3
"""Turn a decision model's answer file into the shape the scorer expects."""
import json, sys
raw = open(sys.argv[1], encoding="utf-8").read().strip()
if raw.startswith("```"):
    raw = raw.split("\n", 1)[1]
    if raw.rstrip().endswith("```"):
        raw = raw.rstrip()[:-3]
doc = json.loads(raw)
answers = doc if isinstance(doc, list) else doc.get("answers", [])
json.dump(answers, open(sys.argv[2], "w"), indent=2)
print(f"{sys.argv[2]}: {len(answers)} answers")
