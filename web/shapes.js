// Siluetas laterales (cabeza a la izquierda) en una caja de 200 de largo; el cuerpo va de y≈15 a y≈48.
// La aleta caudal es común a todas. Longitudes: talla adulta típica en metros.
{
const FLUKE = "L196,22 C199,21 200,23 198,26 L192,32 L198,38 C200,41 199,43 196,42 L184,33";
const S = {
  rorcual: {
    body: `M2,32 C12,24 40,19 80,19 C105,19 125,21 138,23 C142,17 146,14 150,14 C148,18 148,21 152,25 C165,28 178,30 184,31 ${FLUKE} C170,35 150,40 120,42 C90,45 50,46 25,42 C12,40 4,36 2,32 Z`,
    fin: "M50,40 C56,44 62,50 70,52 C66,46 62,42 58,40 Z"},
  jorobada: {
    body: `M2,30 C10,22 35,16 70,16 C100,16 120,19 135,22 C140,19 145,17 149,18 C149,21 150,23 153,25 C165,28 178,31 184,31 ${FLUKE} C168,36 150,42 120,45 C90,48 50,48 25,43 C12,40 4,35 2,30 Z`,
    fin: "M45,40 C60,50 80,58 108,62 C111,60 106,57 98,54 C82,47 66,42 58,39 Z"},
  gris: {
    body: `M2,32 C8,25 30,19 70,18 C100,17 125,20 140,22 L146,21 L150,23 L154,22 L158,25 L162,24 L166,27 C175,29 180,31 184,31 ${FLUKE} C168,36 150,41 120,43 C90,46 50,47 25,43 C12,40 4,36 2,32 Z`,
    fin: "M48,40 C54,46 60,50 66,50 C64,45 60,41 56,39 Z"},
  franca: {
    body: `M2,26 C10,14 40,10 75,12 C110,14 140,20 160,27 C172,29 180,31 184,31 ${FLUKE} C168,37 145,48 110,52 C75,55 40,52 20,44 C10,40 4,34 2,26 Z`,
    fin: "M55,46 C60,54 66,58 74,58 C72,52 68,48 64,45 Z"},
  cachalote: {
    body: `M0,22 L0,16 C0,12 4,10 12,10 C40,10 60,12 75,15 C100,18 120,21 135,23 L140,20 L145,21 L149,23 L153,22 L157,25 C170,28 178,30 184,31 ${FLUKE} C168,36 150,40 120,42 C95,44 70,42 50,38 L10,36 C4,35 0,32 0,22 Z`,
    fin: "M40,38 C44,44 50,47 56,47 C54,42 50,39 46,38 Z"},
  orca: {
    body: `M2,32 C6,24 25,18 60,17 C80,16 92,17 100,17 L106,-10 C110,-10 113,-8 114,-4 C115,6 118,14 126,19 C150,23 172,29 184,31 ${FLUKE} C168,36 150,42 115,45 C80,48 40,47 20,42 C8,39 3,36 2,32 Z`,
    fin: "M45,40 C50,50 58,55 66,54 C64,47 58,42 54,40 Z",
    marks: ["M22,22 C26,19 34,19 38,22 C34,24 26,24 22,22 Z", "M8,36 C25,42 50,44 75,42 C68,46 40,47 22,43 C14,41 10,39 8,36 Z", "M128,27 C138,26 146,28 150,31 C142,33 134,32 128,27 Z"]},
  delfin: {
    body: `M0,31 C6,29 12,28 18,27 C24,22 40,18 70,18 C85,18 95,19 104,20 C110,12 118,6 126,4 C122,10 120,16 122,22 C145,26 170,30 184,31 ${FLUKE} C168,35 150,40 120,42 C90,44 50,43 30,38 C24,36 20,34 18,34 C12,33 4,33 0,31 Z`,
    fin: "M48,38 C54,44 60,48 68,48 C64,43 60,40 56,38 Z"},
  calderon: {
    body: `M2,30 C2,20 12,16 30,16 C60,16 80,17 90,18 C96,10 104,5 112,3 C108,9 106,15 108,20 C135,25 165,29 184,31 ${FLUKE} C168,35 150,41 120,43 C80,45 40,44 15,40 C6,38 2,35 2,30 Z`,
    fin: "M40,38 C48,46 56,50 64,50 C60,44 54,40 48,38 Z"},
  marsopa: {
    body: `M2,30 C4,22 20,17 50,17 C70,17 85,18 95,19 L108,8 L116,21 C140,25 165,29 184,31 ${FLUKE} C168,36 140,42 110,44 C70,46 30,44 12,40 C5,37 2,34 2,30 Z`,
    fin: "M36,38 C40,44 46,47 52,47 C50,42 46,39 42,38 Z"},
  zifio: {
    body: `M0,31 C5,29 10,28 16,26 C22,20 45,17 80,17 C110,17 130,19 145,22 C148,17 152,14 156,14 C154,18 154,22 157,25 C168,28 178,30 184,31 ${FLUKE} C168,35 150,40 120,42 C90,45 50,44 25,38 C18,35 10,33 0,31 Z`,
    fin: "M40,38 C44,43 48,45 54,45 C52,41 48,39 45,38 Z"},
  beluga: {
    body: `M2,30 C1,20 10,14 26,15 C32,15 36,17 42,17 C70,15 110,17 140,22 C160,26 175,30 184,31 ${FLUKE} C168,36 150,43 115,46 C80,48 40,47 18,41 C8,38 3,35 2,30 Z`,
    fin: "M40,40 C46,48 54,52 62,52 C60,46 54,42 48,40 Z"}
};
const BY_GENUS = {
  Megaptera:"jorobada", Balaenoptera:"rorcual", Eschrichtius:"gris", Eubalaena:"franca", Balaena:"franca", Caperea:"franca",
  Physeter:"cachalote", Kogia:"calderon", Orcinus:"orca",
  Pseudorca:"calderon", Feresa:"calderon", Peponocephala:"calderon", Globicephala:"calderon", Grampus:"calderon", Orcaella:"calderon",
  Phocoena:"marsopa", Phocoenoides:"marsopa", Neophocaena:"beluga", Cephalorhynchus:"marsopa",
  Ziphius:"zifio", Berardius:"zifio", Mesoplodon:"zifio", Indopacetus:"zifio", Hyperoodon:"zifio", Tasmacetus:"zifio",
  Delphinapterus:"beluga", Monodon:"beluga", Lissodelphis:"zifio"
};
const LEN = {
  "Megaptera novaeangliae":14, "Balaenoptera musculus":25, "Balaenoptera physalus":20, "Balaenoptera acutorostrata":8,
  "Balaenoptera bonaerensis":9, "Balaenoptera borealis":15, "Balaenoptera edeni":13, "Balaenoptera brydei":13,
  "Balaenoptera ricei":12, "Balaenoptera omurai":11, "Eschrichtius robustus":14, "Eubalaena japonica":16,
  "Eubalaena australis":15, "Eubalaena glacialis":15, "Balaena mysticetus":17, "Caperea marginata":6,
  "Physeter macrocephalus":15, "Kogia sima":2.5, "Kogia breviceps":3.5, "Orcinus orca":8, "Pseudorca crassidens":5.5,
  "Feresa attenuata":2.4, "Peponocephala electra":2.6, "Globicephala macrorhynchus":5.5, "Globicephala melas":6,
  "Grampus griseus":3.5, "Tursiops truncatus":3, "Tursiops aduncus":2.5, "Tursiops erebennus":2.8,
  "Delphinus delphis":2.3, "Delphinus capensis":2.5, "Stenella attenuata":2.1, "Stenella longirostris":2,
  "Stenella coeruleoalba":2.4, "Stenella frontalis":2.2, "Stenella clymene":2, "Steno bredanensis":2.5,
  "Lagenodelphis hosei":2.5, "Sagmatias obliquidens":2.3, "Sagmatias australis":2, "Sagmatias obscurus":2,
  "Lagenorhynchus obscurus":2, "Sagmatias cruciger":1.8, "Lissodelphis borealis":2.8, "Lissodelphis peronii":2.8,
  "Cephalorhynchus eutropia":1.6, "Cephalorhynchus commersonii":1.5, "Cephalorhynchus hectori":1.4,
  "Phocoena phocoena":1.7, "Phocoena sinus":1.4, "Phocoena spinipinnis":1.8, "Phocoena dioptrica":2.2,
  "Phocoenoides dalli":2.2, "Delphinapterus leucas":4.5, "Monodon monoceros":5, "Ziphius cavirostris":6.5,
  "Berardius bairdii":11, "Berardius minimus":6.5, "Berardius arnuxii":9.5, "Mesoplodon densirostris":4.7,
  "Mesoplodon stejnegeri":5.5, "Mesoplodon carlhubbsi":5.3, "Mesoplodon ginkgodens":5, "Mesoplodon peruvianus":3.9,
  "Mesoplodon grayi":5.5, "Mesoplodon layardii":6, "Indopacetus pacificus":7, "Hyperoodon planifrons":7,
  "Tasmacetus shepherdi":7, "Sousa sahulensis":2.6, "Sousa chinensis":2.6, "Neophocaena asiaeorientalis":1.9,
  "Neophocaena phocaenoides":1.9, "Orcaella brevirostris":2.6, "Orcaella heinsohni":2.6, "Sotalia guianensis":2,
  "Pontoporia blainvillei":1.6, "Lagenorhynchus albirostris":3, "Leucopleurus acutus":2.5,
  "Lagenorhynchus acutus":2.5, "Hyperoodon ampullatus":8.5, "Mesoplodon bidens":5, "Mesoplodon europaeus":4.8,
  "Mesoplodon mirus":5.3, "Sousa teuszii":2.6, "Cephalorhynchus heavisidii":1.7, "Sotalia fluviatilis":1.5, "Sousa plumbea":2.8
};
window.SHAPES = {
  get(sci) { return S[BY_GENUS[sci.split(" ")[0]] || "delfin"]; },
  len(sci) { return LEN[sci] || null; }
};
}
