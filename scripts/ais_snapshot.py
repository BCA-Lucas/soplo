"""Instantánea de tráfico AIS en vivo desde BarentsWatch (Kystverket, Noruega).

Pide la última posición de todos los barcos de la zona económica noruega, Svalbard y
Jan Mayen (GET /v1/latest/combined) y la guarda en web/data/ais_live.json.
Lo lanza una GitHub Action cada hora.

Credenciales (cliente de la "AIS API" creado en https://www.barentswatch.no/minside):
  BW_CLIENT_ID      p. ej. tu.correo@ejemplo.com:soplo
  BW_CLIENT_SECRET  la contraseña que elegiste al crear el cliente
Se leen de variables de entorno (secretos del repositorio en GitHub) o de secrets.env en local.
Nunca se escriben en el repositorio ni en la web.

Datos abiertos de BarentsWatch: excluyen pesqueros de menos de 15 m y embarcaciones de recreo
o vela de menos de 45 m. Licencia NLOD (Norwegian Licence for Open Government Data).
"""
import json, os, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "web", "data", "ais_live.json")
TOKEN_URL = "https://id.barentswatch.no/connect/token"
LATEST_URL = "https://live.ais.barentswatch.no/v1/latest/combined"

def secret(name):
    if os.environ.get(name):
        return os.environ[name].strip()
    path = os.path.join(ROOT, "secrets.env")
    if os.path.exists(path):
        for line in open(path):
            if line.startswith(name + "="):
                return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit(f"Falta {name} (variable de entorno o secrets.env)")

def token():
    body = urllib.parse.urlencode({"grant_type": "client_credentials", "client_id": secret("BW_CLIENT_ID"),
                                   "client_secret": secret("BW_CLIENT_SECRET"), "scope": "ais"}).encode()
    req = urllib.request.Request(TOKEN_URL, data=body, headers={"Content-Type": "application/x-www-form-urlencoded"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)["access_token"]
    except urllib.error.HTTPError as e:
        # el cuerpo trae el motivo (invalid_client, invalid_scope...), nunca el secreto
        raise SystemExit(f"BarentsWatch rechazó el token ({e.code}): {e.read().decode(errors='replace')[:300]}")

def category(t):
    # tipo AIS: 30 pesca, 36-37 recreo, 6x pasaje, 7x carga, 8x petrolero
    if not isinstance(t, int): return "otro"
    if t == 30: return "pesca"
    if t in (36, 37): return "recreo"
    return {6: "pasaje", 7: "carga", 8: "petrolero"}.get(t // 10, "otro")

def num(v, lim):
    return round(v, 1) if isinstance(v, (int, float)) and 0 <= v < lim else None

def main():
    # solo barcos con posición en la última hora: es una foto de "ahora", no de las últimas 24 h
    since = (datetime.now(timezone.utc) - timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
    url = LATEST_URL + "?" + urllib.parse.urlencode({"modelType": "simple", "modelFormat": "json", "since": since})
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + token()})
    with urllib.request.urlopen(req, timeout=120) as r:
        rows = json.load(r)
    out = []
    for v in rows:
        lat, lon = v.get("latitude"), v.get("longitude")
        if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)) or abs(lat) > 90:
            continue
        cog = num(v.get("courseOverGround"), 360)
        out.append([round(lon, 3), round(lat, 3), num(v.get("speedOverGround"), 102.3),
                    round(cog) if cog is not None else None, category(v.get("shipType")),
                    (v.get("name") or "").strip()[:30]])
    doc = {"generado": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "fuente": "BarentsWatch",
           "barcos": out}
    with open(OUT, "w") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(out)} barcos -> {OUT}")

main()
