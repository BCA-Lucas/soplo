"""Recorta Natural Earth 50m land al encuadre del mapa y redondea coordenadas (≈1 km)."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
g = json.load(open(os.path.join(ROOT, "data", "raw", "land50.geojson")))
X0, X1, Y0, Y1 = 60, 340, -63, 72   # longitudes envueltas (América +360)
out = []
def rings(geom):
    if geom["type"] == "Polygon": return geom["coordinates"]
    return [r for p in geom["coordinates"] for r in p]
for f in g["features"]:
    for ring in rings(f["geometry"]):
        if sum(p[0] for p in ring) / len(ring) < -20:      # América y Pacífico oriental: al otro lado
            ring = [(x + 360, y) for x, y in ring]
        xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
        if max(xs) < X0 or min(xs) > X1 or max(ys) < Y0 or min(ys) > Y1: continue
        pts, last = [], None
        for x, y in ring:
            q = (round(x, 2), round(y, 2))
            if q != last: pts += q; last = q
        if len(pts) >= 6: out.append(pts)
json.dump(out, open(os.path.join(ROOT, "web", "data", "land.json"), "w"), separators=(",", ":"))
print(len(out), os.path.getsize(os.path.join(ROOT, "web", "data", "land.json")))
