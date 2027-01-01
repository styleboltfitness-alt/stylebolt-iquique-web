// STYLE.BOLT: Iquique · roads2.js 1.1 (v3.4.0-beta.9) · DEMARCACIÓN Y SEÑALÉTICA · 1.1: pasos de cebra y líneas de detención en los cruces reales (OSM)
// Sobre la red de calles real del juego (SB.mapRoads, nombres de calles de Iquique):
//  - en cada cruce: líneas de detención, flechas de dirección por pista, "PARE" pintado y disco PARE
//    donde no hay semáforo, letrero con el nombre de ambas calles en la esquina;
//  - entre cruces: líneas de borde, eje continuo antes del cruce, línea amarilla de no estacionar en las esquinas,
//    parches de asfalto y manchas de aceite repartidos al azar (cada cuadra distinta).
// Todo fusionado por cuadrantes de 300 m que se muestran solo cerca de la cámara (pocas llamadas de dibujo).
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => (SB.mapRoads && SB.mapRoads.length && SB.nico && SB.blocks && SB.blocks.size) ? r() : setTimeout(w, 300); w(); });
const { THREE } = SB;
const LOW = SB.Q === 'baja' || (SB.TOUCH && SB.Q === 'media');
let seed = 9127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);
const IN = (x, z) => z > -2300 && z < 4700 && x > -1300 && x < (LOW ? 1500 : 2600);
const G = (x, z) => SB.groundAt(x, z);
// altura real del asfalto: index.html arma cada calle con muestras cada 12,5 m a lo largo del eje (misma altura a lo ancho)
function roadY(x, z) {
  if (SB.inRZ && SB.inRZ(x, z, -3)) return SB.terrainH(x, z) + .2;
  let y = G(x, z) + .2;
  const xc = 50 + 100 * Math.round((x - 50) / 100), zc = 50 + 100 * Math.round((z - 50) / 100);
  if (Math.abs(x - xc) < 7.6) { const z0 = 50 + 100 * Math.floor((z - 50) / 100), k = Math.floor((z - z0) / 12.5), za = z0 + k * 12.5, t = (z - za) / 12.5; y = Math.max(y, G(xc, za) * (1 - t) + G(xc, za + 12.5) * t + .2); }
  if (Math.abs(z - zc) < 7.6) { const x0 = 50 + 100 * Math.floor((x - 50) / 100), k = Math.floor((x - x0) / 12.5), xa = x0 + k * 12.5, t = (x - xa) / 12.5; y = Math.max(y, G(xa, zc) * (1 - t) + G(xa + 12.5, zc) * t + .2); }
  return y;
}
const gy = (x, z) => G(x, z);

/* ---------------- texturas dibujadas (sin archivos) ---------------- */
function cnv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); return c; }
// atlas de pintura vial 512×512
const PAINT = cnv(512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const wc = 'rgba(238,238,232,.93)';
  const shaft = (x) => { g.fillRect(x - 13, 120, 26, 128); };
  const head = (x, y, dir) => { g.beginPath(); if (dir === 'up') { g.moveTo(x, y - 70); g.lineTo(x + 40, y + 6); g.lineTo(x - 40, y + 6); } g.closePath(); g.fill(); };
  g.fillStyle = wc;
  // 0: recta
  shaft(64); head(64, 120, 'up');
  // 1: recta + derecha
  shaft(192); head(176, 120, 'up'); g.fillRect(176, 170, 34, 22); g.beginPath(); g.moveTo(246, 181); g.lineTo(206, 145); g.lineTo(206, 217); g.closePath(); g.fill(); g.fillRect(163, 120, 26, 128);
  // 2: recta + izquierda
  g.fillRect(323, 120, 26, 128); head(336, 120, 'up'); g.fillRect(302, 170, 34, 22); g.beginPath(); g.moveTo(266, 181); g.lineTo(306, 145); g.lineTo(306, 217); g.closePath(); g.fill();
  // 3: PARE estirado (se lee desde el auto)
  g.save(); g.translate(448, 128); g.scale(1, 2.6); g.font = '900 44px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARE', 0, 0); g.restore();
  // 4: parche de asfalto (256×256)
  const id = g.createImageData(256, 256), d = id.data;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const e = Math.min(x, y, 255 - x, 255 - y) / 26, n = Math.random();
    const a = Math.max(0, Math.min(1, e + (n - .5) * .5)); const v = 26 + n * 18; const i = (y * 256 + x) * 4; d[i] = v; d[i + 1] = v; d[i + 2] = v + 2; d[i + 3] = a * 150; }
  g.putImageData(id, 0, 256);
  g.strokeStyle = 'rgba(10,10,10,.5)'; g.lineWidth = 3; g.strokeRect(6, 262, 244, 244);
  // 5: mancha de aceite
  for (let k = 0; k < 7; k++) { const x = 320 + rr(-22, 22), y = 320 + rr(-22, 22), r = rr(16, 40); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(8,8,10,.45)'); gr.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = gr; g.fillRect(256, 256, 128, 128); }
  // 6: blanco liso, 7: amarillo liso
  g.fillStyle = wc; g.fillRect(392, 264, 112, 112);
  g.fillStyle = 'rgba(240,200,40,.95)'; g.fillRect(392, 392, 112, 112);
});
const R = { ar: [0, 0, 128, 256], arR: [128, 0, 256, 256], arL: [256, 0, 384, 256], pare: [384, 0, 512, 256], patch: [0, 256, 256, 512], oil: [256, 256, 384, 384], white: [400, 272, 496, 368], yellow: [400, 400, 496, 496] };
const uvr = (q, S = 512) => [q[0] / S, 1 - q[1] / S, q[2] / S, 1 - q[3] / S]; // u0, vTop, u1, vBottom

// letreros de calle: placa azul con borde blanco (512×80) + disco PARE
const NAMES = [];
for (const r of SB.mapRoads) if (r.name && !NAMES.includes(r.name) && r.pts.some(p => IN(p[0], p[1]))) NAMES.push(r.name);
NAMES.length = Math.min(NAMES.length, 96);
const SIGN = cnv(2048, 2048, (g) => {
  g.fillStyle = '#1f2a33'; g.fillRect(0, 0, 2048, 2048);
  NAMES.forEach((n, i) => { const x = (i % 4) * 512, y = Math.floor(i / 4) * 80;
    g.fillStyle = '#103e86'; g.fillRect(x + 2, y + 2, 508, 76); g.strokeStyle = '#f4f4f4'; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, 496, 64);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 46; g.font = `700 ${fs}px "Barlow Condensed",Arial Narrow,sans-serif`;
    while (g.measureText(n.toUpperCase()).width > 460 && fs > 24) { fs -= 2; g.font = `700 ${fs}px "Barlow Condensed",Arial Narrow,sans-serif`; }
    g.fillText(n.toUpperCase(), x + 256, y + 42); });
  // PARE (octógono) en 1920..2048
  const cx = 64, cy = 1984; g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; g.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); } g.closePath(); g.fill();
  g.fillStyle = '#c4161c'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; g.lineTo(cx + Math.cos(a) * 55, cy + Math.sin(a) * 55); } g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.font = '800 34px "Barlow Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARE', cx, cy + 2);
});
const nameUV = n => { const i = NAMES.indexOf(n); if (i < 0) return null; const x = (i % 4) * 512, y = Math.floor(i / 4) * 80; return uvr([x + 4, y + 4, x + 508, y + 76], 2048); };
const PARE_UV = uvr([2, 1922, 126, 2046], 2048);

const tex = (c, aniso) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const AN = Math.min(8, SB.renderer.capabilities.getMaxAnisotropy());
const paintMat = new THREE.MeshStandardMaterial({ map: tex(PAINT, AN), transparent: true, depthWrite: false, roughness: .8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide });
// 15.14: pintura de calle gastada por las ruedas y el polvo
paintMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPw;').replace('#include <project_vertex>', '#include <project_vertex>\nvPw=(modelMatrix*vec4(transformed,1.)).xz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vPw;float pH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float pN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pH(i),pH(i+vec2(1,0)),f.x),mix(pH(i+vec2(0,1)),pH(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 q=mod(vPw,512.);float cc=1.-smoothstep(14.,50.,length(vViewPosition)),g=pN(q*.9)*.55+pN(q*3.7)*.45,f=pN(q*38.)*.6+pN(q*83.)*.4;diffuseColor.rgb*=mix(vec3(.66,.64,.6),vec3(.92),g);diffuseColor.a*=mix(.8,smoothstep(.16,.42,f+(g-.5)*.9+.12),cc);}'); };
const signMat = new THREE.MeshStandardMaterial({ map: window.SBV ? SBV.suelta(tex(SIGN, AN)) : tex(SIGN, AN), roughness: .45, metalness: .1 });
const poleMat = new THREE.MeshStandardMaterial({ color: 0x8d9298, roughness: .55, metalness: .6 });

/* ---------------- constructores por cuadrante ---------------- */
const T0 = performance.now();
const TILE = 300, tiles = new Map();
function T(x, z) { const k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE); let t = tiles.get(k); if (!t) { t = { x: (Math.floor(x / TILE) + .5) * TILE, z: (Math.floor(z / TILE) + .5) * TILE, p: { P: [], U: [] }, s: { P: [], U: [] }, pole: [] }; tiles.set(k, t); } return t; }
// cuadrilátero en el piso: centro, dirección d (largo l), ancho w a la derecha
function decal(cx, cz, dx, dz, l, w, q, y0 = .2) {
  const t = T(cx, cz).p, rx = -dz, rz = dx, [u0, vt, u1, vb] = uvr(q);
  const A = [cx - rx * w / 2 + dx * l / 2, cz - rz * w / 2 + dz * l / 2], B = [cx + rx * w / 2 + dx * l / 2, cz + rz * w / 2 + dz * l / 2],
    C = [cx + rx * w / 2 - dx * l / 2, cz + rz * w / 2 - dz * l / 2], D = [cx - rx * w / 2 - dx * l / 2, cz - rz * w / 2 - dz * l / 2];
  const V = [[...A, u0, vt], [...B, u1, vt], [...C, u1, vb], [...D, u0, vb]];
  for (const i of [0, 2, 1, 0, 3, 2]) { const v = V[i]; t.P.push(v[0], roadY(v[0], v[1]) + y0 - .2, v[1]); t.U.push(v[2], v[3]); }
}
// línea larga que sigue el terreno (tramos de 6 m)
function line(x0, z0, x1, z1, w, q, off = 0) {
  const L = Math.hypot(x1 - x0, z1 - z0); if (L < .5) return; const dx = (x1 - x0) / L, dz = (z1 - z0) / L, n = Math.max(1, Math.ceil(L / 6));
  for (let k = 0; k < n; k++) { const a = k / n * L, b = (k + 1) / n * L, m = (a + b) / 2; decal(x0 + dx * m - dz * off, z0 + dz * m + dx * off, dx, dz, b - a, w, q, .195); }
}
// placa vertical con UV (dos caras) mirando hacia +n
function plate(t, cx, cy, cz, ang, w, h, uv) {
  const ca = Math.cos(ang), sa = Math.sin(ang), [u0, vt, u1, vb] = uv;
  for (const side of [1, -1]) {
    const ox = sa * .02 * side, oz = ca * .02 * side; // separadas del soporte
    const P = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([a, b]) => [cx + a * ca * side + ox, cy + b, cz - a * sa * side + oz]);
    const UV = [[u0, vt], [u1, vt], [u1, vb], [u0, vb]];
    for (const i of [0, 2, 1, 0, 3, 2]) { t.s.P.push(...P[i]); t.s.U.push(...UV[i]); }
  }
}
function free(x, z, r) { const p = { x, z }; SB.collide(p, r); return Math.hypot(p.x - x, p.z - z) < .01; }

/* ---------------- cruces de la red real ---------------- */
const NS = [], EW = [];
for (const r of SB.mapRoads) { if (r.kind !== 'street' || r.pts.length < 2) continue; const a = r.pts[0], b = r.pts[r.pts.length - 1];
  if (Math.abs(a[0] - b[0]) < .5) NS.push({ x: a[0], z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), n: r.name });
  else if (Math.abs(a[1] - b[1]) < .5) EW.push({ z: a[1], x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), n: r.name }); }
let nX = 0, nPare = 0, nSign = 0;
const X = []; // cruces
for (const s of NS) for (const e of EW) { if (s.x < e.x0 - .5 || s.x > e.x1 + .5 || e.z < s.z0 - .5 || e.z > s.z1 + .5) continue; if (!IN(s.x, e.z)) continue;
  X.push({ x: s.x, z: e.z, s, e, N: e.z - s.z0 > 20, S: s.z1 - e.z > 20, W: s.x - e.x0 > 20, E: e.x1 - s.x > 20 }); }
for (const c of X) {
  nX++; const sig = SB.inSig(c.x, c.z), busy = Math.abs(c.x) < 1000 && c.z > -900 && c.z < 1500;
  // aproximaciones: d = sentido de circulación hacia el cruce
  const app = []; if (c.N) app.push([0, 1, 'ns']); if (c.S) app.push([0, -1, 'ns']); if (c.W) app.push([1, 0, 'ew']); if (c.E) app.push([-1, 0, 'ew']);
  const through = d => d[2] === 'ns' ? (d[1] > 0 ? c.S : c.N) : (d[0] > 0 ? c.E : c.W);
  for (const d of app) {
    const [dx, dz, ax] = d, rx = -dz, rz = dx; // derecha del conductor
    const px = (s) => c.x - dx * s, pz = (s) => c.z - dz * s;
    // línea de detención (pista derecha)
    decal(px(13.4) + rx * 3.5, pz(13.4) + rz * 3.5, dx, dz, .5, 6.6, R.white);
    // eje continuo los últimos 18 m y bordes
    line(px(13.4 + 18), pz(13.4 + 18), px(13.4), pz(13.4), .16, R.white);
    // flecha según salidas posibles (derecha = giro hacia rx)
    const right = (ax === 'ns') ? (rx > 0 ? c.E : c.W) : (rz > 0 ? c.S : c.N), left = (ax === 'ns') ? (rx > 0 ? c.W : c.E) : (rz > 0 ? c.N : c.S);
    const q = !through(d) ? (right ? R.arR : R.arL) : (right && rnd() < .5 ? R.arR : left && rnd() < .3 ? R.arL : R.ar);
    if (!LOW || busy) decal(px(23) + rx * 3.5, pz(23) + rz * 3.5, dx, dz, 6.4, 2.1, q);
    // sin semáforo: las calles N-S ceden (PARE pintado + disco)
    if (!sig && ax === 'ns') {
      decal(px(17.5) + rx * 3.5, pz(17.5) + rz * 3.5, dx, dz, 4.2, 3.2, R.pare);
      const sx = px(12) + rx * 9.2, sz = pz(12) + rz * 9.2;
      if (free(sx, sz, .5)) { const t = T(sx, sz), y = gy(sx, sz); t.pole.push([sx, y, sz, 2.6]); plate(t, sx, y + 2.35, sz, Math.atan2(-dx, -dz), .8, .8, PARE_UV); SB.addColC(sx, sz, .18, .18); nPare++; }
    }
    // manchas de aceite donde esperan los autos y amarillo de no estacionar junto a la esquina
    if (rnd() < .55) decal(px(rr(15, 24)) + rx * rr(2.8, 4.2), pz(rr(15, 24)) + rz * rr(2.8, 4.2), dx, dz, rr(1.2, 2.2), rr(1, 1.8), R.oil);
    line(px(12.5), pz(12.5), px(22.5), pz(22.5), .14, R.yellow, 6.78);
  }
  // letrero de nombres en la esquina NE (uno por cruce; en zonas tranquilas uno de cada dos)
  if (busy || (Math.round(c.x / 100) + Math.round(c.z / 100)) % 2 === 0) {
    const sx = c.x + 9.3, sz = c.z - 9.3, uE = nameUV(c.e.n), uN = nameUV(c.s.n);
    if ((uE || uN) && free(sx, sz, .5)) { const t = T(sx, sz), y = gy(sx, sz); t.pole.push([sx, y, sz, 3.25]);
      if (uE) plate(t, sx, y + 3.0, sz + .02, 0, 1.7, .27, uE);
      if (uN) plate(t, sx + .02, y + 2.66, sz, Math.PI / 2, 1.7, .27, uN);
      SB.addColC(sx, sz, .18, .18); nSign++; }
  }
}
/* ---------------- centro real (OSM): pasos de cebra y líneas de detención en cada cruce ---------------- */
let nZebra = 0, nStop = 0;
const CN = SB.centro && SB.centro.nodes;
function pAt(t, s) { const P = t.pts, c = t.c; s = Math.max(0, Math.min(c[c.length - 1], s)); let i = 1; while (i < c.length - 1 && c[i] < s) i++; const a = P[i - 1], b = P[i], L = (c[i] - c[i - 1]) || 1, u = (s - c[i - 1]) / L; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
if (CN) for (const n of CN) {
  for (const r of n.arms) {
    const t = r.t; if (t.syn || t.k !== 'car') continue; const L = t.c[t.c.length - 1];
    const o = Math.max(...n.arms.filter(q => q.t !== t).map(q => q.t.w)) / 2;
    for (const sg of [1, -1]) {
      if (sg > 0 ? r.s + o + 9 > L : r.s - o - 9 < 0) continue;
      const d0 = o + 1.1, zc = pAt(t, r.s + sg * (d0 + 1.5)); let dx = zc[2] * sg, dz = zc[3] * sg; // d: alejándose del cruce
      const rx = -dz, rz = dx, wz = t.w - .9; nZebra++;
      for (let k = 0, m = Math.floor(wz / 1); k < m; k++) { const off = -wz / 2 + .5 + k * (wz - .5) / Math.max(1, m - 1); decal(zc[0] + rx * off, zc[1] + rz * off, dx, dz, 3, .5, R.white, .21); }
      // detención: los autos que llegan al cruce por este brazo (sentido único: solo si la calle corre hacia el nodo)
      const inc = t.ow ? sg < 0 : true; if (!inc) continue;
      const st = pAt(t, r.s + sg * (d0 + 3.9)); dx = st[2] * sg; dz = st[3] * sg; const ex = -dx, ez = -dz, qx = -ez, qz = ex; // e: sentido de marcha (hacia el cruce), q: derecha del conductor
      if (t.ow) decal(st[0], st[1], ex, ez, .45, t.w - .8, R.white, .21);
      else decal(st[0] + qx * t.w / 4, st[1] + qz * t.w / 4, ex, ez, .45, t.w / 2 - .5, R.white, .21);
      nStop++;
    }
  }
}
// entre cruces: bordes, parches
for (const s of NS) for (let z = s.z0; z < s.z1; z += 100) { const a = z + 14, b = Math.min(s.z1, z + 100) - 14; if (b - a < 10 || !IN(s.x, (a + b) / 2)) continue;
  for (const o of [-6.38, 6.38]) line(s.x, a, s.x, b, .13, R.white, o);
  const n = LOW ? 0 : Math.floor(rr(0, 3.2)); for (let k = 0; k < n; k++) decal(s.x + rr(-4.5, 4.5), rr(a, b), 0, 1, rr(1.6, 5), rr(1.2, 3.5), R.patch); }
for (const e of EW) for (let x = e.x0; x < e.x1; x += 100) { const a = x + 14, b = Math.min(e.x1, x + 100) - 14; if (b - a < 10 || !IN((a + b) / 2, e.z)) continue;
  for (const o of [-6.38, 6.38]) line(a, e.z, b, e.z, .13, R.white, o);
  const n = LOW ? 0 : Math.floor(rr(0, 3.2)); for (let k = 0; k < n; k++) decal(rr(a, b), e.z + rr(-4.5, 4.5), 1, 0, rr(1.6, 5), rr(1.2, 3.5), R.patch); }

/* ---------------- mallas ---------------- */
const poleGeo = new THREE.CylinderGeometry(.045, .055, 1, 6).translate(0, .5, 0);
let draws = 0;
for (const t of tiles.values()) {
  t.objs = [];
  const mk = (D, M) => { if (!D.P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(D.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(D.U, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, M); m.renderOrder = 1; m.matrixAutoUpdate = false; m.receiveShadow = true; SB.scene.add(m); t.objs.push(m); draws++; };
  // decals: normales hacia arriba
  if (t.p.P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t.p.U, 2)); const N = new Float32Array(t.p.P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, paintMat); m.renderOrder = 1; m.matrixAutoUpdate = false; m.receiveShadow = true; SB.scene.add(m); t.objs.push(m); draws++; }
  mk(t.s, signMat);
  if (t.pole.length) { const im = new THREE.InstancedMesh(poleGeo, poleMat, t.pole.length), o = new THREE.Object3D(); t.pole.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.set(1, p[3], 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = !LOW; im.computeBoundingSphere(); SB.scene.add(im); t.objs.push(im); draws++; }
  t.p = t.s = null;
}
const SHOW = LOW ? 300 : 480;
function cull() { const c = SB.camera.position; let on = 0; for (const t of tiles.values()) { const d = Math.max(Math.abs(c.x - t.x), Math.abs(c.z - t.z)) - TILE / 2; const v = d < SHOW; if (v) on++; for (const o of t.objs) o.visible = v; } return on; }
let lastC = 0; SB.HOOKS.world.push(() => { const n = performance.now(); if (n - lastC > 350) { lastC = n; cull(); } });
// también mientras está la intro / selector (la cámara vuela sin HOOKS.world del jugador)
const pv = setInterval(() => { if (SB.started) { clearInterval(pv); } cull(); }, 500);
cull();
SB.roads2 = { ms: Math.round(performance.now() - T0), tiles, near: (x, z, r = 120) => X.filter(c => Math.hypot(c.x - x, c.z - z) < r).map(c => [c.x, c.z, c.N, c.S, c.W, c.E, SB.inSig(c.x, c.z)].join(' ')), cruces: nX, cebras: nZebra, detencion: nStop, pare: nPare, letreros: nSign, nombres: NAMES.length, cuadrantes: tiles.size, draws, cull };
console.log('[roads2]', JSON.stringify(SB.roads2));
