{
const $ = id => document.getElementById(id);
const MES = ["Todo el año","enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const MES3 = ["","E","F","M","A","M","J","J","A","S","O","N","D"];
const PLACES = [
  {n:"Sudeste de Alaska", s:"Juneau, EE. UU.", lon:-134.6, lat:58.2},
  {n:"Mar de los Salish", s:"Victoria y San Juan, Canadá y EE. UU.", lon:-123.3, lat:48.5},
  {n:"Bahía de Monterey", s:"California, EE. UU.", lon:-122.0, lat:36.8},
  {n:"Canal de Santa Bárbara", s:"California, EE. UU.", lon:-119.8, lat:34.2},
  {n:"Laguna San Ignacio", s:"Baja California Sur, México", lon:-113.2, lat:26.8},
  {n:"Golfo de California", s:"Loreto, México", lon:-111.2, lat:26.0},
  {n:"Cabo San Lucas", s:"Baja California Sur, México", lon:-109.9, lat:22.9},
  {n:"Bahía de Banderas", s:"Jalisco y Nayarit, México", lon:-105.4, lat:20.7},
  {n:"Maui", s:"Hawái, EE. UU.", lon:-156.6, lat:20.8},
  {n:"Bahía Ballena", s:"Uvita, Costa Rica", lon:-83.8, lat:9.1},
  {n:"Golfo de Chiriquí", s:"Panamá", lon:-82.0, lat:7.7},
  {n:"Nuquí y Bahía Solano", s:"Chocó, Colombia", lon:-77.4, lat:5.9},
  {n:"Puerto López", s:"Manabí, Ecuador", lon:-80.9, lat:-1.6},
  {n:"Galápagos", s:"Ecuador", lon:-90.5, lat:-0.6},
  {n:"Golfo Corcovado", s:"Chiloé, Chile", lon:-73.3, lat:-43.4},
  {n:"Estrecho de Magallanes", s:"Isla Carlos III, Chile", lon:-72.6, lat:-53.8},
  {n:"Moorea", s:"Polinesia Francesa", lon:-149.8, lat:-17.5},
  {n:"Vava'u", s:"Tonga", lon:-174.0, lat:-18.6},
  {n:"Kaikōura", s:"Nueva Zelanda", lon:173.7, lat:-42.4},
  {n:"Golfo de Hauraki", s:"Auckland, Nueva Zelanda", lon:175.0, lat:-36.6},
  {n:"Bahía Hervey", s:"Queensland, Australia", lon:152.9, lat:-25.2},
  {n:"Gran Barrera de Coral", s:"Port Douglas, Australia", lon:145.9, lat:-16.2},
  {n:"Okinawa", s:"Islas Kerama, Japón", lon:127.3, lat:26.2},
  {n:"Ogasawara", s:"Japón", lon:142.2, lat:27.1},
  {n:"Shiretoko", s:"Rausu, Hokkaido, Japón", lon:145.3, lat:44.0},
  {n:"Hualien", s:"Taiwán", lon:121.7, lat:24.0},
  {n:"Islas del Comandante", s:"Kamchatka, Rusia", lon:166.0, lat:55.2}
].map(p => ({...p, lon:p.lon < 0 ? p.lon + 360 : p.lon}));
// naranja "barco propio" de las cartas electrónicas: no se confunde con el magenta de información
const HEAT_L = ["#ffe0ad","#ffad5c","#ee7426","#c4431a","#7a1e0e"];
const HEAT_D = ["#4d2f10","#8c5019","#c97b27","#efa641","#ffd68a"];
// riesgo de colisión: rampa magenta, el color de aviso de las cartas
const RISK_L = ["#f7d6ea","#e690c4","#cc4497","#99116e","#5c0042"];
const RISK_D = ["#3d1233","#701c5b","#a93281","#d85eaa","#ffb3de"];

const cv = $("map"), ctx = cv.getContext("2d");
let D = null, land = null, landPath = null, bathy = null, bathyPaths = null, SP = [], byId = new Map();
const st = {sp:null, group:"all", m:0, ac:false, cell:null, q:"", layer:"cet", live:true};
let ships = null, shipsImg = null, shipsTint = null, live = null;
const view = {cx:0, cy:0, k:1};
let fitK = 1, W = 0, H = 0, dpr = 1, colors = {}, scale = {max:1}, groupCache = {}, playT = null;

const rad = d => d * Math.PI / 180;
const merc = lat => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2));
const imerc = y => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => Math.round(n).toLocaleString("es");
const common = s => NAMES[s.sci] || s.sci;
const isMysti = s => MYSTI.includes(s.sci.split(" ")[0]);
const toScreen = (lon, lat) => [(rad(lon) - view.cx) * view.k + W / 2, H / 2 - (merc(lat) - view.cy) * view.k];
const toGeo = (x, y) => [((x - W / 2) / view.k + view.cx) * 180 / Math.PI, imerc((H / 2 - y) / view.k + view.cy)];
const lonTxt = (lon, d = 1) => { const l = ((lon + 540) % 360) - 180; return `${Math.abs(l).toFixed(d).replace(".", ",")}° ${l >= 0 ? "E" : "O"}`; };
const coord = (lat, lon) => `${Math.abs(lat).toFixed(1).replace(".", ",")}° ${lat >= 0 ? "N" : "S"} ${lonTxt(lon)}`;

function readColors() {
  const g = id => getComputedStyle($(id)).color;
  colors = {mid:g("cMid"), shelf:g("cShelf"), sea:g("cSea"), land:g("cLand"), coast:g("cCoast"), grid:g("cGrid"), ink:g("cInk"), mag:g("cMag"), bg:g("cBg")};
  const [r, gg, b] = colors.bg.match(/[\d.]+/g).map(Number);
  const dark = (r + gg + b) / 3 < 100;
  colors.heat = dark ? HEAT_D : HEAT_L; colors.risk = dark ? RISK_D : RISK_L;
  colors.dark = dark;
  tintShips(); legend();
}
function heat(t, h = colors.heat) {
  const x = Math.min(1, Math.max(0, t)) * (h.length - 1), i = Math.min(h.length - 2, Math.floor(x)), f = x - i;
  const a = h[i].match(/\w\w/g).map(v => parseInt(v, 16)), b = h[i + 1].match(/\w\w/g).map(v => parseInt(v, 16));
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(",")})`;
}

// tráfico: la imagen en gris pasa a transparencia teñida con el color de tinta del tema
function tintShips() {
  if (!shipsImg) return;
  const c = document.createElement("canvas"); c.width = shipsImg.width; c.height = shipsImg.height;
  const x = c.getContext("2d"); x.drawImage(shipsImg, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), px = d.data;
  const [r, g, b] = (colors.dark ? "#9fb6c4" : "#22343d").match(/\w\w/g).map(v => parseInt(v, 16));
  for (let i = 0; i < px.length; i += 4) { const a = px[i]; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a; }
  x.putImageData(d, 0, 0); shipsTint = c;
}
function drawShips(alpha) {
  if (!shipsTint) return;
  // la imagen es equirectangular (0,1°): se dibuja por franjas de 1° para pasarla a Mercator
  const n = shipsTint.height, w = shipsTint.width, [xa] = toScreen(100, 0), [xb] = toScreen(300, 0);
  ctx.globalAlpha = alpha;
  for (let r = 0; r < n; r += 20) {
    const [, ya] = toScreen(0, 62 - r * 0.1), [, yb] = toScreen(0, 62 - (r + 20) * 0.1);
    if (yb < 0 || ya > H) continue;
    ctx.drawImage(shipsTint, 0, r, w, 20, Math.round(xa), Math.floor(ya), Math.round(xb - xa), Math.ceil(yb) - Math.floor(ya));
  }
  ctx.globalAlpha = 1;
}
function drawLive() {
  if (!live || !st.live || st.layer === "cet") return;
  const ink = colors.ink;
  for (const [lon, lat, sog, cog] of live.barcos) {
    const [x, y] = toScreen(lon, lat);
    if (x < -5 || x > W + 5 || y < -5 || y > H + 5) continue;
    const fast = sog != null && sog > 10, a = rad(cog ?? 0);
    ctx.fillStyle = fast ? colors.mag : ink;
    ctx.beginPath();
    if (cog == null || sog == null || sog < 0.5) { ctx.arc(x, y, 2, 0, 7); }
    else {
      const s = fast ? 5 : 4, sn = Math.sin(a), cs = Math.cos(a);
      ctx.moveTo(x + sn * s * 1.6, y - cs * s * 1.6);
      ctx.lineTo(x - sn * s + cs * s * 0.7, y + cs * s + sn * s * 0.7);
      ctx.lineTo(x - sn * s - cs * s * 0.7, y + cs * s - sn * s * 0.7);
    }
    ctx.fill();
  }
}
function legend() {
  const L = st.layer;
  $("lgBar").style.background = L === "tra" ? `linear-gradient(90deg,transparent,${colors.dark ? "#9fb6c4" : "#22343d"})`
    : `linear-gradient(90deg,${(L === "rie" ? colors.risk : colors.heat).join(",")})`;
  if (L === "tra") { $("lgLo").textContent = "poco tráfico"; $("lgHi").textContent = "rutas principales"; }
  if (L === "rie") { $("lgLo").textContent = "riesgo bajo"; $("lgHi").textContent = "alto"; }
  if (L === "cet") lastKey = "";
}

// ---- datos ----
async function getJSON(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  const rd = r.body.getReader(), parts = [];
  let n = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes && onBytes(n); }
  const all = new Uint8Array(n); let o = 0;
  for (const p of parts) { all.set(p, o); o += p.length; }
  return JSON.parse(new TextDecoder().decode(all));
}
function prepare() {
  SP = D.species.map(s => {
    const cells = new Map(), c = s.c;
    for (let i = 0; i < c.length; i += 5) {
      const key = c[i] * 1000 + c[i + 1];
      let a = cells.get(key);
      if (!a) cells.set(key, a = new Float32Array(26));
      a[c[i + 2]] += c[i + 3]; a[0] += c[i + 3];
      a[13 + c[i + 2]] += c[i + 4]; a[13] += c[i + 4];
    }
    return {id:s.id, sci:s.sci, n:s.n, h:s.h, a:s.a, y0:s.y0, y1:s.y1, cells, mysti:isMysti(s)};
  });
  SP.forEach(s => byId.set(s.id, s));
}
function groupSpecies(g) { return SP.filter(s => g === "all" || (g === "mysti") === s.mysti); }
function current() {
  if (st.sp != null) return byId.get(st.sp).cells;
  if (groupCache[st.group]) return groupCache[st.group];
  const m = new Map();
  for (const s of groupSpecies(st.group)) for (const [k, a] of s.cells) {
    let t = m.get(k); if (!t) m.set(k, t = new Float32Array(26));
    for (let i = 0; i < 26; i++) t[i] += a[i];
  }
  return groupCache[st.group] = m;
}
const val = (a, m) => a[m] + (st.ac ? a[13 + m] : 0);
// con el mapa alejado, junta celdas de 0,5° en bloques de 1°, 2° o 4° para que se vean
const factor = () => { let f = 1; while (f < 8 && rad(D.res * f) * view.k < 6) f *= 2; return f; };
function blocks(f) {
  const out = new Map(), m = st.m;
  for (const [k, a] of current()) {
    const v = val(a, m); if (!v) continue;
    const bk = Math.floor(Math.floor(k / 1000) / f) * 1000 + Math.floor((k % 1000) / f);
    out.set(bk, (out.get(bk) || 0) + v);
  }
  return out;
}
function cellSum(ix, iy, f, fn) {
  const t = new Float32Array(26);
  for (let x = ix * f; x < ix * f + f; x++) for (let y = iy * f; y < iy * f + f; y++) fn(x * 1000 + y, t);
  return t;
}
// riesgo = presencia de la especie (log, relativa) × índice de tráfico de la celda; máximo por bloque
function riskBlocks(f) {
  const vs = [];
  for (const a of current().values()) { const v = val(a, st.m); if (v) vs.push(v); }
  vs.sort((x, y) => x - y);
  const wmax = Math.log1p(vs.length ? Math.max(2, vs[Math.floor(vs.length * 0.98)]) : 1), out = new Map();
  for (const [k, a] of current()) {
    const v = val(a, st.m), sh = ships?.get(k); if (!v || !sh) continue;
    const r = Math.min(1, Math.log1p(v) / wmax) * sh / 100;
    if (r < 0.02) continue;
    const bk = Math.floor(Math.floor(k / 1000) / f) * 1000 + Math.floor((k % 1000) / f);
    out.set(bk, Math.max(out.get(bk) || 0, r));
  }
  return out;
}
let lastKey = "";
function updateScale(b, f) {
  const key = [st.sp, st.group, st.m, st.ac, f].join();
  if (key === lastKey) return; lastKey = key;
  const vs = [...b.values()].sort((x, y) => x - y);
  scale.max = vs.length ? Math.max(2, vs[Math.floor(vs.length * 0.98)]) : 1;
  $("lgHi").textContent = `${fmt(scale.max)}+ días`;
  $("lgLo").textContent = f > 1 ? `bloques de ${f * D.res}°, 1 día` : "1 día";
}

// ---- mapa ----
function ringsPath(rs) {
  const p = new Path2D();
  for (const r of rs) {
    p.moveTo(rad(r[0]), merc(Math.max(-85, Math.min(85, r[1]))));
    for (let i = 2; i < r.length; i += 2) p.lineTo(rad(r[i]), merc(Math.max(-85, Math.min(85, r[i + 1]))));
    p.closePath();
  }
  return p;
}
function buildLand() {
  landPath = new Path2D();
  for (const r of land) {
    landPath.moveTo(rad(r[0]), merc(Math.max(-85, Math.min(85, r[1]))));
    for (let i = 2; i < r.length; i += 2) landPath.lineTo(rad(r[i]), merc(Math.max(-85, Math.min(85, r[i + 1]))));
    landPath.closePath();
  }
}
function fit() {
  const x0 = rad(108), x1 = rad(292), y0 = merc(-57), y1 = merc(61);
  // en pantallas estrechas no encajar todo el ancho: mejor un Pacífico legible que se arrastra
  const kw = W / (x1 - x0), kh = H / (y1 - y0);
  fitK = Math.min(kh, Math.max(kw, kh * 0.75)) * 0.96;
  Object.assign(view, {cx:(x0 + x1) / 2, cy:(y0 + y1) / 2, k:fitK});
}
function resize() {
  const r = cv.getBoundingClientRect(), first = !W;
  dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  if (first) fit();
  draw();
}
let raf = 0;
const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
function render() {
  if (!W) return;
  readScale();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const T = () => ctx.setTransform(view.k * dpr, 0, 0, -view.k * dpr, (W / 2 - view.cx * view.k) * dpr, (H / 2 + view.cy * view.k) * dpr);
  // fondo por profundidad: plataforma (<200 m), talud (200–2000 m) y océano profundo
  ctx.fillStyle = bathyPaths ? colors.shelf : colors.sea; ctx.fillRect(0, 0, W, H);
  if (bathyPaths) {
    T();
    for (const [path, c] of [[bathyPaths[0], colors.mid], [bathyPaths[1], colors.sea]]) {
      ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 1.2 / view.k;
      ctx.fill(path, "evenodd"); ctx.stroke(path);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // retícula
  ctx.strokeStyle = colors.grid; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let lon = 60; lon <= 340; lon += 10) { const [x] = toScreen(lon, 0); ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let lat = -60; lat <= 70; lat += 10) { const [, y] = toScreen(0, lat); ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  // celdas
  if (st.layer !== "cet") drawShips(st.layer === "tra" ? 1 : 0.45);
  if (D && st.layer !== "tra") {
    const f = factor(), res = D.res * f, risk = st.layer === "rie";
    const b = risk ? riskBlocks(f) : blocks(f);
    if (!risk) updateScale(b, f);
    const lmax = Math.log1p(scale.max);
    T();
    for (const [key, v] of b) {
      const ix = Math.floor(key / 1000), iy = key % 1000, lon = D.lon0 + ix * res, lat = D.lat0 + iy * res;
      const x = rad(lon), y = merc(lat);
      ctx.fillStyle = risk ? heat(0.25 + 0.75 * Math.sqrt(v), colors.risk) : heat(0.12 + 0.88 * Math.log1p(v) / lmax);
      ctx.fillRect(x, y, rad(res), merc(lat + res) - y);
    }
  }
  // tierra
  if (landPath) {
    T();
    ctx.fillStyle = colors.land; ctx.fill(landPath);
    ctx.strokeStyle = colors.coast; ctx.lineWidth = 0.8 / view.k; ctx.stroke(landPath);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawLive();
  // celda elegida
  if (st.cell && D) {
    const [ix, iy] = st.cell, lon = D.lon0 + ix * D.res, lat = D.lat0 + iy * D.res, f = st.cellF;
    const [x0, y0] = toScreen(lon, lat + D.res * f), [x1, y1] = toScreen(lon + D.res * f, lat);
    ctx.strokeStyle = colors.mag; ctx.lineWidth = 2.5;
    ctx.strokeRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  }
  // rótulos de retícula
  ctx.font = "500 13px 'Saira Condensed', sans-serif"; ctx.fillStyle = colors.ink; ctx.globalAlpha = 0.6;
  ctx.textBaseline = "middle"; ctx.textAlign = "right";
  for (let lat = -60; lat <= 70; lat += 10) { const [, y] = toScreen(0, lat); if (y > 14 && y < H - 14) ctx.fillText(lat === 0 ? "Ecuador" : `${Math.abs(lat)}° ${lat > 0 ? "N" : "S"}`, W - 8, y - 8); }
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  const ls = view.k * rad(10) < 55 ? 20 : 10;
  for (let lon = 60; lon <= 340; lon += ls) { const [x] = toScreen(lon, 0); if (x > 70 && x < W - 60) ctx.fillText(lon === 180 ? "180°" : lonTxt(lon, 0), x, 8); }
  ctx.globalAlpha = 1;
  // lugares
  ctx.font = "600 14px 'Saira Condensed', sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const boxes = [];
  for (const p of PLACES) {
    const [x, y] = toScreen(p.lon, p.lat);
    if (x < -50 || x > W || y < 0 || y > H) continue;
    ctx.fillStyle = colors.mag; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
    const w = ctx.measureText(p.n).width, tx = x + 12 + w > W - 50 ? x - 8 - w : x + 8, bx = [tx - 1, y - 9, tx + w + 3, y + 9];
    if (boxes.some(o => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1])) continue;
    boxes.push(bx);
    ctx.lineWidth = 3; ctx.strokeStyle = colors.sea; ctx.strokeText(p.n, tx, y);
    ctx.fillText(p.n, tx, y);
  }
}

// ---- interacción con el mapa ----
const ptrs = new Map(); let gesture = null, moved = 0;
function zoomAt(f, sx, sy) {
  const k = Math.min(fitK * 60, Math.max(fitK * 0.6, view.k * f)); f = k / view.k;
  view.cx += (sx - W / 2) / view.k * (1 - 1 / f);
  view.cy -= (sy - H / 2) / view.k * (1 - 1 / f);
  view.k = k; draw();
}
const dm = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = Math.round((a - d) * 60); return `${m === 60 ? d + 1 : d}°${String(m % 60).padStart(2, "0")}′ ${v >= 0 ? pos : neg}`; };
function readScale() {
  const mpp = 6371000 * Math.cos(Math.max(-1.4, Math.min(1.4, 2 * Math.atan(Math.exp(view.cy)) - Math.PI / 2))) / view.k;
  const r = mpp / 0.000264, n = r >= 1e6 ? `${(r / 1e6).toFixed(r < 1e7 ? 1 : 0).replace(".", ",")} M` : fmt(Math.round(r / 1000) * 1000);
  $("roScale").textContent = `1:${n}`;
}
cv.addEventListener("pointermove", e => {
  if (!W) return;
  const [lon, lat] = toGeo(e.offsetX, e.offsetY), l = ((lon + 540) % 360) - 180;
  $("roPos").textContent = `${dm(lat, "N", "S")}  ${dm(l, "E", "O")}`;
});
cv.addEventListener("pointerleave", () => { $("roPos").textContent = "—"; });
cv.addEventListener("pointerdown", e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
  moved = ptrs.size > 1 ? 99 : 0; gesture = null; cv.classList.add("drag");
});
cv.addEventListener("pointermove", e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 1) {
    const dx = e.offsetX - p[0], dy = e.offsetY - p[1];
    moved += Math.abs(dx) + Math.abs(dy);
    view.cx -= dx / view.k; view.cy += dy / view.k;
    ptrs.set(e.pointerId, [e.offsetX, e.offsetY]); draw();
  } else if (ptrs.size === 2) {
    ptrs.set(e.pointerId, [e.offsetX, e.offsetY]);
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (gesture) zoomAt(d / gesture, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    gesture = d;
  }
});
const up = e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId); cv.classList.remove("drag"); gesture = null;
  if (ptrs.size === 0 && moved < 6 && e.type === "pointerup") clickAt(e.offsetX, e.offsetY);
};
cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
cv.addEventListener("wheel", e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, {passive:false});
cv.addEventListener("dblclick", e => zoomAt(2, e.offsetX, e.offsetY));
$("zin").onclick = () => zoomAt(1.6, W / 2, H / 2);
$("zout").onclick = () => zoomAt(1 / 1.6, W / 2, H / 2);
$("zreset").onclick = () => { fit(); draw(); };

function clickAt(x, y) {
  for (const p of PLACES) { const [px, py] = toScreen(p.lon, p.lat); if (Math.hypot(px - x, py - y) < 14) return goPlace(p); }
  const [lon, lat] = toGeo(x, y);
  if (!D) return;
  const f = factor(), ix = Math.floor((lon - D.lon0) / D.res / f) * f, iy = Math.floor((lat - D.lat0) / D.res / f) * f;
  st.cell = [ix, iy]; st.cellF = f; showCell(); draw();
}
function goPlace(p) {
  view.cx = rad(p.lon); view.cy = merc(p.lat); view.k = Math.max(view.k, W / rad(9));
  if (D) { st.cell = [Math.floor((p.lon - D.lon0) / D.res), Math.floor((p.lat - D.lat0) / D.res)]; st.cellF = 1; }
  showCell(p); draw();
}

// ---- panel ----
function nearestPlace(lon, lat, max = 2.5) {
  let best = null, bd = max;
  for (const p of PLACES) { const d = Math.hypot((p.lon - lon) * Math.cos(rad(lat)), p.lat - lat); if (d < bd) { bd = d; best = p; } }
  return best;
}
function renderHead() {
  const s = st.sp != null ? byId.get(st.sp) : null;
  $("roSel").textContent = `${s ? common(s) : {all:"Todas", mysti:"Ballenas", odonto:"Dentados"}[st.group]}, ${st.m ? MES[st.m] : "todo el año"}`;
  drawSize(s);
  $("spName").textContent = s ? common(s) : {all:"Todas las especies", mysti:"Todas las ballenas", odonto:"Delfines, orcas y cachalotes"}[st.group];
  $("spSci").textContent = s ? `${s.sci} · registros de ${s.y0} a ${s.y1}` : `${groupSpecies(st.group).length} especies`;
  // meses: total de días por mes en toda la región
  const tot = new Array(13).fill(0);
  for (const a of current().values()) for (let m = 1; m <= 12; m++) tot[m] += val(a, m);
  const mx = Math.max(1, ...tot.slice(1));
  $("months").classList.toggle("all", st.m === 0);
  $("months").innerHTML = MES.slice(1).map((n, i) =>
    `<button data-m="${i + 1}" aria-pressed="${st.m === i + 1}" aria-label="${n}: ${fmt(tot[i + 1])} días" title="${n}: ${fmt(tot[i + 1])} días"><i style="height:${(tot[i + 1] / mx * 66).toFixed(1)}px"></i><span>${MES3[i + 1]}</span></button>`).join("");
  $("allYear").setAttribute("aria-pressed", st.m === 0);
  // hallazgo: celdas con más días
  const top = [];
  if (st.layer === "rie") { for (const [k, r] of riskBlocks(1)) top.push([r, k]); }
  else for (const [k, a] of current()) { const v = val(a, st.m); if (v) top.push([v, k]); }
  top.sort((a, b) => b[0] - a[0]);
  const names = [];
  for (const [, k] of top) {
    const lon = D.lon0 + (Math.floor(k / 1000) + 0.5) * D.res, lat = D.lat0 + (k % 1000 + 0.5) * D.res;
    const p = nearestPlace(lon, lat), n = p ? p.n : coord(lat, lon);
    if (!names.includes(n)) names.push(n);
    if (names.length === 3) break;
  }
  const best = tot.indexOf(mx);
  const when = st.m ? `En ${MES[st.m]}` : "En todo el año";
  $("finding").innerHTML = st.layer === "tra"
    ? `Rutas de barcos comerciales y de pasaje, según seis años de posiciones AIS (2015–2021).${live ? ` Encima, los barcos captados en la última instantánea: <b>${fmt(live.barcos.length)}</b>.` : ""}`
    : st.layer === "rie"
    ? (top.length ? `${when}, donde más coinciden ${esc(s ? common(s).toLowerCase() : "cetáceos")} y tráfico: <b>${names.map(esc).join("</b>, <b>")}</b>.` : `${when} no hay zonas donde coincidan registros y rutas.`)
    : top.length
    ? `${st.m ? `En ${MES[st.m]}` : "En todo el año"}, más días de registro en <b>${names.map(esc).join("</b>, <b>")}</b>.${st.m === 0 && mx > 1 ? ` Mes con más registros: <b>${MES[best]}</b>.` : ""}`
    : `Sin registros ${st.m ? `en ${MES[st.m]}` : ""}${st.ac ? "" : " por observación directa; prueba a incluir detecciones acústicas"}.`;
}
function renderList() {
  const q = st.q.trim().toLowerCase();
  const list = groupSpecies(st.group).filter(s => !q || common(s).toLowerCase().includes(q) || s.sci.toLowerCase().includes(q));
  const days = s => s.h + (st.ac ? s.a : 0);
  list.sort((a, b) => days(b) - days(a));
  $("species").innerHTML = list.map(s => `<li><button data-sp="${s.id}" aria-current="${st.sp === s.id}"><b>${esc(common(s))}</b><em>${esc(s.sci)}</em><small>${fmt(days(s))} días</small></button></li>`).join("") || "<li>Ninguna coincide.</li>";
  $("groups").innerHTML = [["all", "Todas"], ["mysti", "Ballenas"], ["odonto", "Dentados"]].map(([g, n]) =>
    `<button data-g="${g}" aria-pressed="${st.group === g && st.sp == null}">${n}</button>`).join("");
}
function trafficAt(ix, iy, f) {
  let m = 0;
  for (let x = ix; x < ix + f; x++) for (let y = iy; y < iy + f; y++) m = Math.max(m, ships.get(x * 1000 + y) || 0);
  return m;
}
function riskAt(ix, iy, f) {
  let m = 0; const rb = riskBlocks(1);
  for (let x = ix; x < ix + f; x++) for (let y = iy; y < iy + f; y++) m = Math.max(m, rb.get(x * 1000 + y) || 0);
  return m;
}
function showCell(place) {
  const box = $("cell");
  if (!st.cell || !D) { box.hidden = true; return; }
  const [ix, iy] = st.cell, f = st.cellF || 1, size = D.res * f;
  const lon = D.lon0 + ix * D.res + size / 2, lat = D.lat0 + iy * D.res + size / 2;
  place = place || nearestPlace(lon, lat, 0.4 + size);
  const add = map => (k, t) => { const c = map.get(k); if (c) for (let i = 0; i < 26; i++) t[i] += c[i]; };
  const a = cellSum(ix, iy, f, add(current())), m = st.m;
  const months = Array.from({length:12}, (_, i) => val(a, i + 1)), mx = Math.max(1, ...months);
  const here = SP.map(s => [s, val(cellSum(ix, iy, f, add(s.cells)), m)]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]);
  const hm = here.length ? here[0][1] : 1;
  const label = st.sp != null ? common(byId.get(st.sp)) : "todas las especies";
  box.hidden = false;
  box.innerHTML = `<button class="close" id="cellX" aria-label="Cerrar">×</button>
    <h4>${place ? esc(place.n) : coord(lat, lon)}</h4>
    <p>${place ? esc(place.s) + " · " : ""}zona de ${String(size).replace(".", ",")}° centrada en ${coord(lat, lon)}</p>
    ${ships ? `<p class="trafico">Tráfico: índice <b>${trafficAt(ix, iy, f)}</b> de 100${st.layer === "rie" ? `; riesgo <b>${Math.round(riskAt(ix, iy, f) * 100)}</b> de 100` : ""}.</p>` : ""}
    <p>Días por mes, ${esc(label)}:</p>
    <div class="mini">${months.map((v, i) => `<i class="${v === mx && v > 0 ? "on" : ""}" style="height:${(v / mx * 100).toFixed(1)}%" title="${MES[i + 1]}: ${fmt(v)}"></i>`).join("")}</div>
    <div class="mlab">${MES3.slice(1).map(x => `<span>${x}</span>`).join("")}</div>
    <p>${here.length ? `${here.length} especies ${m ? `en ${MES[m]}` : "a lo largo del año"}:` : `Ningún registro ${m ? `en ${MES[m]}` : ""} en esta celda.`}</p>
    <ul class="bars">${here.slice(0, 12).map(([s, v]) => `<li><button data-sp="${s.id}"><span>${esc(common(s))}</span><small>${fmt(v)}</small><i style="width:${(v / hm * 100).toFixed(1)}%"></i></button></li>`).join("")}</ul>`;
  $("cellX").onclick = () => { st.cell = null; box.hidden = true; draw(); };
}
// ---- silueta a escala junto a un barco de avistamiento de 15 m ----
const BOAT_M = 15, NS = "http://www.w3.org/2000/svg";
let sizeSel = null;
function drawSize(s) {
  sizeSel = s;
  const svg = $("size"), w = svg.clientWidth, h = svg.clientHeight;
  if (!w) return;
  let list = s ? [s] : ["Balaenoptera musculus", "Megaptera novaeangliae", "Tursiops truncatus"].map(n => SP.find(x => x.sci === n)).filter(Boolean);
  list = list.map(x => ({x, L:SHAPES.len(x.sci)})).filter(o => o.L);
  // una sola escala (px por metro) que haga caber a lo ancho y a lo alto barco + animales
  const maxL = Math.max(BOAT_M, ...list.map(o => o.L)), x0 = 20, gaps = 30 + 14 * list.length + 10;
  const altoM = 2.8 + 0.9 + list.reduce((t, o) => t + o.L * 0.32, 0);
  const ppm = Math.min((w - x0 - 250) / maxL, (h - gaps) / altoM);
  const water = Math.round(10 + 2.8 * ppm), u = m => m * ppm, k = 1;
  const shapeH = o => o.L * ppm / 200 * 64;
  const parts = [`<rect x="0" y="${water}" width="${w}" height="${h - water}" fill="var(--shelf)"/>`];
  // regla de metros a lo largo de la superficie
  const step = maxL > 30 ? 10 : 5;
  for (let m = 0; m <= maxL + 0.01; m += step) {
    const x = x0 + u(m);
    parts.push(`<line x1="${x}" x2="${x}" y1="${water - 4}" y2="${water + 4}" stroke="var(--ink)"/><text x="${x}" y="${water + 18}" font-size="13" fill="var(--soft)" text-anchor="${m ? "middle" : "start"}">${m} m</text>`);
  }
  parts.push(`<line x1="0" x2="${w}" y1="${water}" y2="${water}" stroke="var(--ink)" stroke-width="1.5"/>`);
  // barco: casco blanco con franja magenta, cabina y una persona de 1,8 m en proa
  const bs = u(BOAT_M) / 200, by = water - 30 * bs;
  parts.push(`<g transform="translate(${x0},${by}) scale(${bs})">
    <path d="M40,22 L40,-8 L128,-8 C140,-8 148,4 151,22 Z" fill="var(--hull)" stroke="var(--ink)" stroke-width="${1.2 / bs}"/>
    <path d="M54,-2 h18 v10 h-18 Z M80,-2 h18 v10 h-18 Z M106,-2 h18 v10 h-18 Z M130,-2 h6 c4,0 7,4 8,10 h-14 Z" fill="var(--ink)" opacity=".75"/>
    <path d="M2,22 L198,22 C194,30 188,38 176,42 L12,42 L2,36 Z" fill="var(--hull)" stroke="var(--ink)" stroke-width="${1.2 / bs}"/>
    <path d="M6,29 L193,29 L191,32 L8,32 Z" fill="var(--mag)"/>
    <line x1="2" x2="198" y1="22" y2="22" stroke="var(--ink)" stroke-width="${1.2 / bs}"/>
  </g>`);
  const px = x0 + u(BOAT_M * 0.86), ph = u(1.8);
  parts.push(`<g fill="var(--ink)"><circle cx="${px}" cy="${by + 22 * bs - ph + ph * 0.1}" r="${ph * 0.1}"/><rect x="${px - ph * 0.08}" y="${by + 22 * bs - ph * 0.8}" width="${ph * 0.16}" height="${ph * 0.8}" rx="${ph * 0.06}"/></g>`);
  parts.push(`<text x="${x0 + u(BOAT_M) + 10}" y="${by + 10}" font-size="15" fill="var(--ink)">Barco de avistamiento, 15 m</text>`);
  // animales bajo la superficie
  let y = water + 0.9 * ppm + 22;
  for (const o of list) {
    const sh = SHAPES.get(o.x.sci), sc = o.L * ppm / 200, top = y + 12 * sc;
    const marks = (sh.marks || []).map(d => `<path d="${d}" fill="var(--hull)"/>`).join("");
    parts.push(`<g transform="translate(${x0},${top}) scale(${sc})"><path d="${sh.body}" fill="var(--ink)"/><path d="${sh.fin}" fill="var(--ink)"/>${marks}</g>`);
    parts.push(`<text x="${x0 + u(o.L) + 10}" y="${top + 31 * sc + 5}" font-size="15" fill="var(--ink)">${esc(common(o.x))}, ${String(o.L).replace(".", ",")} m</text>`);
    y += (shapeH(o) + 14) * k;
  }
  svg.innerHTML = parts.join("");
  const L = list[0];
  $("sizeTxt").textContent = s && L ? (L.L > BOAT_M ? `Un adulto mide más que el barco: unos ${String(L.L).replace(".", ",")} m frente a 15 m.` : L.L > 5 ? `Un adulto mide unos ${String(L.L).replace(".", ",")} m, ${Math.round(L.L / BOAT_M * 100)} % del barco.` : `Un adulto mide unos ${String(L.L).replace(".", ",")} m, como ${(L.L / 1.8).toFixed(1).replace(".", ",")} personas tumbadas.`)
    : s ? "Sin talla de referencia para esta especie." : "La ballena azul mide más que un barco de avistamiento típico. Elige una especie para compararla.";
}
const sizeRo = new ResizeObserver(() => { if (SP.length) drawSize(sizeSel); });
sizeRo.observe($("size"));

function refresh() { renderHead(); renderList(); if (st.cell) showCell(); draw(); }

$("months").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { stopPlay(); st.m = +b.dataset.m; refresh(); } });
$("allYear").onclick = () => { stopPlay(); st.m = 0; refresh(); };
$("layers").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  st.layer = b.dataset.l;
  const hn = Object.keys(HASH).find(k => HASH[k] === st.layer);
  if (location.hash.slice(1) !== hn) history.replaceState(null, "", "#" + hn);
  for (const x of $("layers").children) x.setAttribute("aria-pressed", x === b);
  $("liveRow").hidden = !live || st.layer === "cet";
  legend(); refresh();
});
const HASH = {cetaceos:"cet", trafico:"tra", riesgo:"rie"};
function fromHash() {
  const l = HASH[location.hash.slice(1)];
  if (l) $("layers").querySelector(`[data-l="${l}"]`).click();
}
addEventListener("hashchange", fromHash);
$("live").onchange = e => { st.live = e.target.checked; draw(); };
$("acoustic").onchange = e => { st.ac = e.target.checked; refresh(); };
$("search").oninput = e => { st.q = e.target.value; renderList(); };
const pick = e => { const b = e.target.closest("button[data-sp]"); if (b) { st.sp = +b.dataset.sp; refresh(); } };
$("species").addEventListener("click", pick);
$("cell").addEventListener("click", pick);
$("groups").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { st.group = b.dataset.g; st.sp = null; refresh(); } });
function stopPlay() { clearInterval(playT); playT = null; $("play").setAttribute("aria-pressed", "false"); $("play").textContent = "▶ Recorrer el año"; }
$("play").onclick = () => {
  if (playT) return stopPlay();
  const step = () => { st.m = st.m % 12 + 1; refresh(); };
  step(); playT = setInterval(step, 1200);
  $("play").setAttribute("aria-pressed", "true"); $("play").textContent = "❚❚ Pausar";
};
$("places").innerHTML = PLACES.map((p, i) => `<button data-i="${i}">${esc(p.n)}<small>${esc(p.s)}</small></button>`).join("");
$("places").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { goPlace(PLACES[+b.dataset.i]); cv.scrollIntoView({block:"nearest"}); } });

new MutationObserver(() => { readColors(); draw(); }).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { readColors(); draw(); });
const ro = new ResizeObserver(resize); ro.observe(cv);
readColors();

// ---- arranque ----
(async () => {
  try {
    const kb = n => `${(n / 1048576).toFixed(1).replace(".", ",")} MB`;
    const [l, , d] = await Promise.all([
      getJSON("data/land.json"),
      getJSON("data/bathy.json").then(b => { bathy = b; }).catch(() => {}),
      getJSON("data/cells.json", n => { $("loading").textContent = `Cargando registros… ${kb(n)}`; })
    ]);
    land = l; D = d; buildLand(); prepare();
    if (bathy) bathyPaths = [ringsPath(bathy[200]), ringsPath(bathy[2000])];
    // tráfico (Banco Mundial/FMI) e instantánea AIS en vivo, si la hay
    getJSON("data/ships.json").then(j => {
      ships = new Map(); for (let i = 0; i < j.c.length; i += 3) ships.set(j.c[i] * 1000 + j.c[i + 1], j.c[i + 2]);
      refresh();
    }).catch(() => {});
    const im = new Image(); im.onload = () => { shipsImg = im; tintShips(); draw(); }; im.src = "data/ships.png";
    getJSON("data/ais_live.json").then(j => {
      live = j;
      const d = new Date(j.generado.replace("Z", ":00Z"));
      $("liveTxt").textContent = `Barcos ahora: instantánea del ${d.toLocaleString("es", {day:"numeric", month:"long", hour:"2-digit", minute:"2-digit"})}, ${fmt(j.barcos.length)} barcos`;
      $("liveRow").hidden = st.layer === "cet"; draw();
    }).catch(() => {});
    const n = SP.reduce((t, s) => t + s.n, 0), y1 = Math.max(...SP.map(s => s.y1));
    $("stats").innerHTML = `${fmt(n)} registros, ${SP.length} especies`;
    $("loading").hidden = true;
    st.sp = SP.find(s => s.sci === "Megaptera novaeangliae")?.id ?? null; st.m = 2;
    refresh(); fromHash();
    try {
      const ds = await getJSON("data/datasets.json");
      $("datasets").innerHTML = ds.map(x => `<li><a href="https://obis.org/dataset/${esc(x.id)}">${esc(x.title)}</a> · ${fmt(x.n)} registros</li>`).join("");
    } catch (e) {}
  } catch (e) {
    $("loading").textContent = "No se pudieron cargar los datos.";
    console.error(e);
  }
})();
}
