# Soplo

Dónde y cuándo se han registrado ballenas, delfines y marsopas en todo el océano Pacífico.

**Web:** https://bca-lucas.github.io/soplo/

## Fases
1. **Mapa de cetáceos** (hecho): OBIS → celdas de 0,5° por especie y mes.
2. **Tráfico marítimo y riesgo de colisión** (hecho): densidad AIS 2015–2021 del Banco Mundial/FMI
   cruzada con los registros por especie y mes; instantáneas en vivo de AISStream.io cada 6 h.
3. **Bitácora a bordo**: PWA offline para registrar avistamientos y exportarlos (Darwin Core).

## Regenerar datos
```sh
python3 scripts/download_obis.py   # ~860k registros, reanudable → data/raw/
python3 scripts/process.py         # → web/data/cells.json
python3 scripts/land.py            # Natural Earth 50m → web/data/land.json (necesita data/raw/land50.geojson)
python3 scripts/bathy.py           # veriles 200/2000 m → web/data/bathy.json (necesita data/raw/bathy_*.geojson)
python3 scripts/datasets.py        # créditos → web/data/datasets.json
# tráfico: descargar shipdensity_commercial_.zip y ShipDensity_Passenger.zip del Banco Mundial
# (dataset 0037580) en data/raw/ships/, y con un venv con rasterio, numpy y pillow:
.venv/bin/python scripts/ships.py commercial && .venv/bin/python scripts/ships.py passenger
.venv/bin/python scripts/ships_export.py   # → web/data/ships.png y ships.json
cd web && python3 -m http.server
```

Métrica: días distintos (fecha + dataset) con registro por celda y mes; separa avistamientos
de detecciones acústicas/satelitales (`MachineObservation`). Refleja esfuerzo de observación, no abundancia.

## Barcos en vivo (AIS)

`.github/workflows/ais.yml` ejecuta `scripts/ais_snapshot.py` cada 6 horas: escucha AISStream.io
10 minutos, guarda la última posición de cada barco en la rama `datos-ais` (sin historial) y vuelve
a publicar la web. Necesita el secreto `AISSTREAM_KEY` en el repositorio
(Settings → Secrets and variables → Actions). Sin él, el flujo no hace nada.

Las capas comercial y de pasaje del Banco Mundial no comparten escala, así que el tráfico es un
índice relativo (0–100). El riesgo es presencia relativa × índice de tráfico: señala coincidencias,
no choques.
