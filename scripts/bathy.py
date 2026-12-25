"""Veriles de 200 m y 2000 m (Natural Earth 10m bathymetry) recortados al Pacífico,
con longitudes envueltas como en land.py y simplificados (Douglas-Peucker, 0,04°)."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X0, X1, Y0, Y1 = 60, 340, -63, 72
TOL = 0.04

def dp(pts, tol):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1; L = (dx * dx + dy * dy) ** 0.5 or 1e-12
        best, bi = 0, -1
        for i in range(a + 1, b):
            d = abs(dy * (pts[i][0] - x1) - dx * (pts[i][1] - y1)) / L
            if d > best: best, bi = d, i
        if best > tol:
            keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]

def rings(geom):
    if geom["type"] == "Polygon": return geom["coordinates"]
    return [r for p in geom["coordinates"] for r in p]

out = {}
for name, depth in (("K_200", 200), ("I_2000", 2000)):
    g = json.load(open(os.path.join(ROOT, "data", "raw", f"bathy_{name}.geojson")))
    rs = []
    for f in g["features"]:
        for ring in rings(f["geometry"]):
            if sum(p[0] for p in ring) / len(ring) < -20:
                ring = [(x + 360, y) for x, y in ring]
            xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
            if max(xs) < X0 or min(xs) > X1 or max(ys) < Y0 or min(ys) > Y1: continue
            h = len(ring) // 2          # anillo cerrado: simplificar cada mitad por separado
            s = dp(ring[:h + 1], TOL)[:-1] + dp(ring[h:], TOL)
            if len(s) < 4: continue
            rs.append([round(v, 2) for p in s for v in p])
    out[depth] = rs
    print(depth, len(rs), sum(len(r) for r in rs) // 2)
json.dump(out, open(os.path.join(ROOT, "web", "data", "bathy.json"), "w"), separators=(",", ":"))
print(os.path.getsize(os.path.join(ROOT, "web", "data", "bathy.json")))
