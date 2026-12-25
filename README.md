# Soplo

Dónde y cuándo se han registrado ballenas, delfines y marsopas en todo el océano Pacífico.

**Web:** https://bca-lucas.github.io/soplo/

## Fases
1. **Mapa de cetáceos** (hecho): OBIS → celdas de 0,5° por especie y mes.
2. **Tráfico marítimo**: AIS (AISStream.io) sobre las zonas de cetáceos → riesgo de colisión.
3. **Bitácora a bordo**: PWA offline para registrar avistamientos y exportarlos (Darwin Core).

## Regenerar datos
```sh
python3 scripts/download_obis.py   # ~860k registros, reanudable → data/raw/
python3 scripts/process.py         # → web/data/cells.json
python3 scripts/land.py            # Natural Earth 50m → web/data/land.json (necesita data/raw/land50.geojson)
python3 scripts/bathy.py           # veriles 200/2000 m → web/data/bathy.json (necesita data/raw/bathy_*.geojson)
python3 scripts/datasets.py        # créditos → web/data/datasets.json
cd web && python3 -m http.server
```

Métrica: días distintos (fecha + dataset) con registro por celda y mes; separa avistamientos
de detecciones acústicas/satelitales (`MachineObservation`). Refleja esfuerzo de observación, no abundancia.
