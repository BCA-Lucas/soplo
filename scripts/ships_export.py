"""Exporta el tráfico agregado (ships.py) para la web:
- web/data/ships.png: rejilla 0,1° en gris (0 = sin tráfico, 255 = máximo), fila 0 = 82° N.
- web/data/ships.json: índice de tráfico 0-100 por celda de 0,5° (misma rejilla que cells.json).
Las capas comercial y de pasaje del Banco Mundial no comparten escala, así que cada una se
normaliza por separado (log, percentil 99,9) y se toma la mayor: es un índice relativo de intensidad."""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw", "ships")
layers = [np.load(os.path.join(RAW, f"{k}_01.npy")).astype(np.float64) for k in ("commercial", "passenger")]

def norm(g, lo_pct=60):
    # escala log entre un suelo (percentil 60 de las celdas con tráfico) y el percentil 99,9:
    # el tráfico disperso queda tenue y destacan las rutas
    nz = g[g > 0]
    lo, hi = np.log1p(np.percentile(nz, lo_pct)), np.log1p(np.percentile(nz, 99.9))
    return np.clip((np.log1p(g) - lo) / (hi - lo), 0, 1) ** 1.1

fine = np.maximum(*[norm(g) for g in layers])                 # (1420, 1400), fila 0 = -60°
img = (np.flipud(fine) * 255).round().astype(np.uint8)        # fila 0 = 82° N
Image.fromarray(img, mode="L").save(os.path.join(ROOT, "web", "data", "ships.png"), optimize=True)

coarse = [g.reshape(284, 5, 280, 5).sum(axis=(1, 3)) for g in layers]
c05 = np.maximum(*[norm(g) for g in coarse])
flat = []
for iy, ix in zip(*np.nonzero(c05 >= 0.01)):
    flat += [int(ix), int(iy), int(round(c05[iy, ix] * 100))]
json.dump({"res": 0.5, "lon0": -100, "lat0": -60, "c": flat},
          open(os.path.join(ROOT, "web", "data", "ships.json"), "w"), separators=(",", ":"))
for f in ("ships.png", "ships.json"):
    print(f, os.path.getsize(os.path.join(ROOT, "web", "data", f)))
