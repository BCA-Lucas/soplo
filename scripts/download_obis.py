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
# Atlántico: de la costa este de América (vértices en tierra, excluye el Pacífico) a Europa y África
# hasta 20° E (límite con el Índico). Incluye golfo de México, Caribe, Mediterráneo, mar del Norte,
# mares de Noruega y Barents, Groenlandia e Islandia. Excluye el Báltico y el mar Negro.
POLY_A = [(-67,-60),(20,-60),(20,-34.8),(20,-20),(15,0),(10,10),(0,10),(-8,25),(-3,30),(10,28),
          (20,28),(31,30),(36,33),(37,36),(33,38),(30,40),(26,42),(22,44),(15,47),(10,48),(9.5,55),
          (9.5,56.5),(12,59),(12,62),(14,65),(18,68),(25,69),(32,69),(40,68),(40,82),(-75,82),
          (-75,70),(-78,65),(-78,62),(-75,55),(-75,47),(-80,43),(-80,40),(-84,34),(-90,32),(-98,30),
          (-99,21),(-95,17.3),(-91,16),(-88,14.5),(-85.5,12),(-83.5,9.8),(-80.5,8.3),(-79.5,9.1),
          (-77.5,7.5),(-77,4),(-78,-3),(-75,-10),(-70,-18),(-70,-25),(-70,-40),(-71,-50),(-68,-55),(-67,-60)]
REGION = sys.argv[1] if len(sys.argv) > 1 else "este"
POLY = {"este": POLY, "oeste": POLY_W, "atlantico": POLY_A}[REGION]
OUT = os.path.join(ROOT, "data", "raw", {"este": "obis_cetacea.jsonl", "oeste": "obis_cetacea_oeste.jsonl",
                                         "atlantico": "obis_cetacea_atlantico.jsonl"}[REGION])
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
