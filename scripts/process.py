"""Agrega los registros OBIS en celdas de 0.5° por especie y mes.
Métrica: días distintos con registro (fecha+dataset) por celda y mes, separando
avistamientos (observación humana / muestra) de detecciones acústicas o satelitales
(MachineObservation). Contar días en vez de registros evita que un hidrófono que
registra miles de cantos en un día pese más que mil salidas de barco."""
import json, os, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
WEB = os.path.join(ROOT, "web", "data")
os.makedirs(WEB, exist_ok=True)
RES = 0.5
LON0, LAT0 = 100, -60   # longitudes "envueltas": 100°E … 300° (= 60°O), sin corte en el antimeridiano
FILES = ["obis_cetacea.jsonl", "obis_cetacea_oeste.jsonl"]

days = collections.defaultdict(set)      # (sp, ix, iy, m, kind) -> {(date, ds)}
names = {}
info = collections.defaultdict(lambda: {"n": 0, "y0": 9999, "y1": 0})
datasets = collections.Counter()
skipped = collections.Counter()

seen = set()
def records():
    for fn in FILES:
        for line in open(os.path.join(RAW, fn)):
            yield json.loads(line)
for r in records():
    if r["id"] in seen: continue
    seen.add(r["id"])
    sp = r.get("speciesid")
    lat, lon = r.get("decimalLatitude"), r.get("decimalLongitude")
    ed = r.get("eventDate") or ""
    m = r.get("month")
    if not m and len(ed) >= 7 and ed[4] == "-":
        m = ed[5:7]
    try:
        m = int(m)
    except (TypeError, ValueError):
        skipped["sin mes"] += 1; continue
    if not sp: skipped["sin especie"] += 1; continue
    if lat is None or lon is None or not (1 <= m <= 12): skipped["sin coords"] += 1; continue
    if lon < 0: lon += 360
    if not (-60 <= lat < 62 and 100 <= lon < 300): skipped["fuera"] += 1; continue
    ix, iy = int((lon - LON0) / RES), int((lat - LAT0) / RES)
    kind = 1 if r.get("basisOfRecord") == "MachineObservation" else 0
    date = ed[:10] if len(ed) >= 10 else f"{r.get('year')}-{m}"
    days[(sp, ix, iy, m, kind)].add((date, r.get("dataset_id")))
    sn = r.get("scientificName", "")
    if sp not in names or len(sn.split()) == 2:
        names[sp] = " ".join(sn.split()[:2])
    i = info[sp]; i["n"] += 1
    y = r.get("year") or ed[:4]
    try:
        y = int(y); i["y0"] = min(i["y0"], y); i["y1"] = max(i["y1"], y)
    except ValueError:
        pass
    datasets[r.get("dataset_id")] += 1

# celdas: por especie, lista plana [ix, iy, mes, avist, acust, ...]
cells = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0]))
for (sp, ix, iy, m, kind), s in days.items():
    cells[sp][(ix, iy, m)][kind] = len(s)

species = []
for sp, cm in cells.items():
    flat = []
    for (ix, iy, m), (h, a) in sorted(cm.items()):
        flat += [ix, iy, m, h, a]
    tot_h = sum(v[0] for v in cm.values()); tot_a = sum(v[1] for v in cm.values())
    species.append({"id": sp, "sci": names[sp], "n": info[sp]["n"], "h": tot_h, "a": tot_a,
                    "y0": info[sp]["y0"], "y1": info[sp]["y1"], "c": flat})
species.sort(key=lambda s: -(s["h"] + s["a"]))
species = [s for s in species if s["h"] + s["a"] >= 20]
with open(os.path.join(WEB, "cells.json"), "w") as f:
    json.dump({"res": RES, "lon0": LON0, "lat0": LAT0, "species": species}, f, separators=(",", ":"))
with open(os.path.join(RAW, "datasets_top.json"), "w") as f:
    json.dump(datasets.most_common(), f)
print("especies", len(species), "saltados", dict(skipped), "datasets", len(datasets))
for s in species[:40]:
    print(s["h"], s["a"], s["sci"], s["y0"], s["y1"])
print("bytes", os.path.getsize(os.path.join(WEB, "cells.json")))
