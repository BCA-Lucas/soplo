"""Descarga registros de cetáceos (Infraorden Cetacea, OBIS taxonid 2688) del Pacífico oriental.
Pagina con `after` y guarda JSONL en data/raw/obis_cetacea.jsonl. Reanudable."""
import json, os, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Polígono aproximado: costa pacífica de América (vértices en tierra) + Hawái. Excluye Atlántico/Caribe.
POLY = [(-180,-60),(-67,-60),(-68,-55),(-71,-50),(-70,-40),(-70,-25),(-70,-18),(-75,-10),(-78,-3),
        (-77,4),(-77.5,7.5),(-79.5,9.1),(-80.5,8.3),(-83.5,9.8),(-85.5,12),(-87.5,14),(-90.5,15.5),
        (-94.5,17),(-99,19.5),(-104,23),(-108,28),(-112,32),(-117,35),(-121,40),(-121,47),(-121,50),
        (-125,54),(-133,58.5),(-145,61.8),(-155,62),(-162,62),(-180,62),(-180,-60)]
# Pacífico occidental: costa de Asia, Filipinas, Nueva Guinea y este de Australia (vértices en tierra),
# hasta el antimeridiano. Incluye mares marginales (Bering, Ojotsk, Japón, China Oriental, Coral, Tasmania).
POLY_W = [(180,-60),(146.9,-60),(146.9,-43.6),(146.5,-39),(149,-37),(151,-33),(152,-28),(150,-23),
          (146,-19),(145,-15),(142.5,-10.7),(141,-6),(135,-3),(131,-1),(127,1),(125,7.5),(122.5,13),
          (121.5,18),(121,23.5),(119.5,26),(120,30),(118,37),(119,40),(128,42),(135,45),(138,50),
          (140,57),(140,60),(150,62),(180,62),(180,-60)]
REGION = sys.argv[1] if len(sys.argv) > 1 else "este"
POLY = POLY if REGION == "este" else POLY_W
OUT = os.path.join(ROOT, "data", "raw", "obis_cetacea.jsonl" if REGION == "este" else "obis_cetacea_oeste.jsonl")
WKT = "POLYGON((" + ",".join(f"{x} {y}" for x, y in POLY) + "))"
FIELDS = "id,speciesid,scientificName,decimalLatitude,decimalLongitude,eventDate,month,year,basisOfRecord,dataset_id"

def fetch(after):
    q = {"taxonid": 2688, "geometry": WKT, "size": 10000, "fields": FIELDS}
    if after:
        q["after"] = after
    url = "https://api.obis.org/v3/occurrence?" + urllib.parse.urlencode(q)
    for i in range(6):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return json.load(r)
        except Exception as e:
            print("retry", i, e, file=sys.stderr); time.sleep(5 * (i + 1))
    raise SystemExit("fallo persistente")

after = None
if os.path.exists(OUT):
    with open(OUT, "rb") as f:
        lines = f.read().splitlines()
    if lines:
        after = json.loads(lines[-1])["id"]
n = 0
with open(OUT, "a") as out:
    while True:
        d = fetch(after)
        res = d.get("results", [])
        if not res:
            break
        for r in res:
            out.write(json.dumps(r, separators=(",", ":")) + "\n")
        n += len(res)
        after = res[-1]["id"]
        print(f"{n} / total {d.get('total')}", flush=True)
print("hecho", n)
