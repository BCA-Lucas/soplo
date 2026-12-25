"""Títulos de los 15 conjuntos de datos que más registros aportan, para los créditos."""
import json, os, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
top = json.load(open(os.path.join(ROOT, "data", "raw", "datasets_top.json")))[:15]
out = []
for ds, n in top:
    with urllib.request.urlopen(f"https://api.obis.org/v3/dataset/{ds}", timeout=60) as r:
        res = json.load(r)["results"]
    out.append({"id": ds, "title": res[0]["title"] if res else ds, "n": n})
json.dump(out, open(os.path.join(ROOT, "web", "data", "datasets.json"), "w"), ensure_ascii=False, indent=0)
for o in out: print(o["n"], o["title"])
