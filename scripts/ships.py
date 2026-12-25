"""Agrega la densidad de tráfico del Banco Mundial/FMI (posiciones AIS horarias 2015-2021,
celdas de 0,005°) a una rejilla de 0,1° del Pacífico (longitudes envueltas 100..300).
Lee el GeoTIFF directamente dentro del zip. Requiere rasterio (.venv).
Uso: .venv/bin/python scripts/ships.py commercial|passenger"""
import os, sys, time
import numpy as np, rasterio
from rasterio.windows import Window

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kind = sys.argv[1]
name = {"commercial": "ShipDensity_Commercial1", "passenger": "ShipDensity_Passenger1"}[kind]
RES, LON0, LAT0, NX, NY = 0.1, 100.0, -60.0, 2000, 1220
grid = np.zeros(NX * NY, dtype=np.float64)

with rasterio.open(f"/vsizip/{ROOT}/data/raw/ships/{kind}.zip/{name}.tif") as r:
    T = r.transform
    lons = T.c + (np.arange(r.width) + 0.5) * T.a
    lons = np.where(lons < 0, lons + 360, lons)
    xb = np.floor((lons - LON0) / RES).astype(np.int64)
    xb[(xb < 0) | (xb >= NX)] = -1
    row0 = int((T.f - 62.0) / -T.e); row1 = int((T.f - (-60.0)) / -T.e)
    row0 -= row0 % 128
    t0 = time.time()
    for r0 in range(row0, row1, 128):
        h = min(128, r.height - r0)
        a = r.read(1, window=Window(0, r0, r.width, h)).astype(np.int64)
        a[a == 2147483647] = 0
        lats = T.f + (np.arange(r0, r0 + h) + 0.5) * T.e
        yb = np.floor((lats - LAT0) / RES).astype(np.int64)
        ok_rows = (yb >= 0) & (yb < NY)
        A = a[ok_rows]; Y = yb[ok_rows]
        if A.size:
            m = xb >= 0
            idx = (Y[:, None] * NX + xb[None, m]).ravel()
            grid += np.bincount(idx, weights=A[:, m].ravel(), minlength=NX * NY)
        print(f"{kind} fila {r0}/{row1}  {time.time() - t0:.0f}s", flush=True)
np.save(os.path.join(ROOT, "data", "raw", "ships", f"{kind}_01.npy"), grid.reshape(NY, NX).astype(np.float32))
print("hecho", kind, grid.sum())
