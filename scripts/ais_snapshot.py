"""Instantánea de tráfico AIS en el Pacífico desde AISStream.io.

Escucha el flujo durante unos minutos y guarda la última posición de cada barco
(MMSI) en web/data/ais_live.json. Lo lanza una GitHub Action cada pocas horas.

La clave se lee de la variable de entorno AISSTREAM_KEY (secreto del repositorio
en GitHub, o secrets.env en local). Nunca se escribe en el repositorio ni en la web.

Uso: AISSTREAM_KEY=... python3 scripts/ais_snapshot.py [minutos]
"""
import asyncio, json, os, sys, time
from datetime import datetime, timezone

import websockets  # pip install websockets

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "web", "data", "ais_live.json")
MINUTES = float(sys.argv[1]) if len(sys.argv) > 1 else 10
# AISStream usa [lat, lon] y longitudes de -180 a 180: dos cajas a cada lado del antimeridiano
BOXES = [[[-60, 100], [62, 180]], [[-60, -180], [62, -66]]]

def load_key():
    key = os.environ.get("AISSTREAM_KEY")
    if key:
        return key.strip()
    path = os.path.join(ROOT, "secrets.env")
    if os.path.exists(path):
        for line in open(path):
            if line.startswith("AISSTREAM_KEY="):
                return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("Falta AISSTREAM_KEY (variable de entorno o secrets.env)")

# Tipo AIS (primer dígito de la decena) -> categoría que entiende cualquiera
def category(t):
    if not t:
        return "otro"
    if t == 30: return "pesca"
    if t in (36, 37): return "recreo"
    d = t // 10
    return {6: "pasaje", 7: "carga", 8: "petrolero"}.get(d, "otro")

async def run():
    ships, types, t0 = {}, {}, time.time()
    sub = {"APIKey": load_key(), "BoundingBoxes": BOXES,
           "FilterMessageTypes": ["PositionReport", "StandardClassBPositionReport", "ShipStaticData"]}
    async with websockets.connect("wss://stream.aisstream.io/v0/stream", ping_interval=20) as ws:
        await ws.send(json.dumps(sub))
        while time.time() - t0 < MINUTES * 60:
            try:
                raw = await asyncio.wait_for(ws.recv(), timeout=30)
            except asyncio.TimeoutError:
                continue
            m = json.loads(raw)
            kind, meta = m.get("MessageType"), m.get("MetaData", {})
            mmsi = meta.get("MMSI")
            if not mmsi:
                continue
            body = m.get("Message", {}).get(kind, {})
            if kind == "ShipStaticData":
                types[mmsi] = body.get("Type")
                continue
            lat, lon = meta.get("latitude"), meta.get("longitude")
            if lat is None or lon is None or abs(lat) > 90:
                continue
            sog = body.get("Sog")
            ships[mmsi] = [round(lon + 360 if lon < 0 else lon, 3), round(lat, 3),
                           round(sog, 1) if isinstance(sog, (int, float)) and sog < 102.3 else None,
                           body.get("Cog"), (meta.get("ShipName") or "").strip()]
    out = []
    for mmsi, (lon, lat, sog, cog, name) in ships.items():
        out.append([lon, lat, sog, round(cog) if isinstance(cog, (int, float)) and cog < 360 else None,
                    category(types.get(mmsi)), name[:30]])
    doc = {"generado": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
           "minutos": MINUTES, "barcos": out}
    with open(OUT, "w") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(out)} barcos en {MINUTES} min -> {OUT}")

asyncio.run(run())
