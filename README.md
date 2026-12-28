# Soplo

Dónde y cuándo se han registrado ballenas, delfines y marsopas en todo el océano Atlántico, del Ártico al océano Austral.

**Web:** https://bca-lucas.github.io/soplo/

## Fases
1. **Mapa de cetáceos** (hecho): OBIS → celdas de 0,5° por especie y mes.
2. **Tráfico marítimo y riesgo de colisión** (hecho): densidad AIS 2015–2021 del Banco Mundial/FMI
   cruzada con los registros por especie y mes; barcos en vivo de BarentsWatch (aguas noruegas) cada hora.
3. **Bitácora a bordo**: PWA offline para registrar avistamientos y exportarlos (Darwin Core).

## Regenerar datos
```sh
python3 scripts/download_obis.py atlantico   # ~1,36 M registros, reanudable → data/raw/
# (también hay polígonos "este" y "oeste" del Pacífico, la región de la primera versión)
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

`.github/workflows/ais.yml` ejecuta `scripts/ais_snapshot.py` cada hora: pide a la Live AIS API de
BarentsWatch (Kystverket) la última posición de los barcos en aguas de Noruega, Svalbard y Jan Mayen,
la guarda en la rama `datos-ais` (sin historial) y vuelve a publicar la web. Necesita los secretos
`BW_CLIENT_ID` y `BW_CLIENT_SECRET` (cliente de la "AIS API" creado en https://www.barentswatch.no/minside).
Sin ellos, el flujo no hace nada. Los datos abiertos excluyen pesqueros de menos de 15 m y recreo de menos de 45 m.

Las capas comercial y de pasaje del Banco Mundial no comparten escala, así que el tráfico es un
índice relativo (0–100). El riesgo es presencia relativa × índice de tráfico: señala coincidencias,
no choques.
