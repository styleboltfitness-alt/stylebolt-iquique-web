// STYLE.BOLT: Iquique · autos.js 2.0 (beta 15.12) · CARROCERÍAS MODELADAS
// Lee models/autos.json (hecho con tools/autos3.py) y arma cada auto con sus colores. Dos detalles por modelo:
// "hi" para el auto que se maneja y "lo" para tráfico y estacionados. Si el archivo falta, index.html usa los autos antiguos.
import * as THREE from 'three';
export const AUTOS = { ok: false, d: null };
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const leer = o => ({ n: o.n, p: dec(o.p, Int16Array), q: dec(o.q, Int8Array), m: dec(o.m, Uint8Array), i: dec(o.i, o.n < 65536 ? Uint16Array : Uint32Array) });
// el archivo trae media carrocería ("s"), que aquí se refleja, y las piezas que van una sola vez ("a")
const open = o => {
  const S = o.s && leer(o.s), A = o.a && leer(o.a); if (!S) return A; const a = A || { n: 0, p: [], q: [], m: [], i: [] }, n = S.n * 2 + a.n, L = S.i.length, r = { n, p: new Int16Array(n * 3), q: new Int8Array(n * 3), m: new Uint8Array(n), i: new Uint32Array(L * 2 + a.i.length) };
  r.p.set(S.p); r.p.set(S.p, S.n * 3); r.p.set(a.p, S.n * 6); r.q.set(S.q); r.q.set(S.q, S.n * 3); r.q.set(a.q, S.n * 6); r.m.set(S.m); r.m.set(S.m, S.n); r.m.set(a.m, S.n * 2);
  for (let k = S.n * 3; k < S.n * 6; k += 3) { r.p[k] = -r.p[k]; r.q[k] = -r.q[k]; }
  r.i.set(S.i); for (let k = 0; k < L; k += 3) { r.i[L + k] = S.i[k] + S.n; r.i[L + k + 1] = S.i[k + 2] + S.n; r.i[L + k + 2] = S.i[k + 1] + S.n; } for (let k = 0; k < a.i.length; k++) r.i[L * 2 + k] = a.i[k] + S.n * 2; return r;
};
export async function loadAutos() {
  try {
    const r = await fetch('models/autos.json'); if (!r.ok) throw new Error(r.status); const J = await r.json(), D = { k: J.k, autos: {}, rueda: {} };
    for (const [mk, a] of Object.entries(J.autos)) D.autos[mk] = { hi: open(a.hi), lo: open(a.lo), far: open(a.far), door: open(a.door), dz: a.dz };
    for (const [k, w] of Object.entries(J.rueda)) D.rueda[k] = open(w);
    AUTOS.d = D; AUTOS.ok = true;
  } catch (e) { console.warn('autos: se usan los modelos anteriores', e); }
}
// 0 carrocería, 1 acento, 2 vidrio, 3 goma, 4 plástico, 5 cromo, 6 luz delantera, 7 luz trasera, 8 blanco, 9 metal oscuro.
// El material CARM reconoce vidrio, goma y plástico por su color: no cambiar estos valores sin mirar CARM en index.html.
// 10 cristal de foco, 11 ámbar, 12 plata, 13 techo de taxi, 15 disco de freno, 16 cristal rojo.
const PAL = [0, 0, 0x18222c, 0x0c0c0c, 0x212224, 0x9ea3a8, 0xffffff, 0xff2a12, 0xe9e9e6, 0x6d7074, 0x8e959c, 0xb8601c, 0xb8bcc0, 0xf2b81e, 0x18222c, 0x5c5e60, 0x5a0a0a];
const _c = new THREE.Color();
function rgb(body, accent) { return PAL.map((h, k) => { _c.set(k === 0 || k === 13 ? body : k === 1 ? accent : h); if (k < 2 || k === 13) { const l = _c.r * .2126 + _c.g * .7152 + _c.b * .0722; if (l < .03) { const t = .031 - l; _c.r += t; _c.g += t; _c.b += t; } } return [_c.r, _c.g, _c.b]; }); }
// junta partes [{o, x, y, z}] en una geometría con índice; pick elige qué materiales entran. Con índice ocupa menos de la mitad de memoria.
const FORMA = new Map(); // los autos manejables del mismo modelo comparten forma: solo cambia el color
function join(parts, C, pick, key) {
  const H = key && FORMA.get(key);
  const k = AUTOS.d.k; let nv = 0, ni = 0; for (const { o } of parts) { for (let v = 0; v < o.n; v++) if (pick(o.m[v])) nv++; for (let t = 0; t < o.i.length; t += 3) if (pick(o.m[o.i[t]])) ni += 3; }
  if (H) { const K = new Float32Array(nv * 3); let w = 0; for (const { o } of parts) for (let v = 0; v < o.n; v++) if (pick(o.m[v])) { K.set(C[o.m[v]], w); w += 3; } const g = new THREE.BufferGeometry(); g.setAttribute('position', H.p); g.setAttribute('normal', H.n); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(H.i); return g; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let w = 0, q = 0;
  for (const { o, x = 0, y = 0, z = 0 } of parts) { const map = new Int32Array(o.n);
    for (let v = 0; v < o.n; v++) { if (!pick(o.m[v])) continue; const a = v * 3, b = w * 3, m = C[o.m[v]]; P[b] = o.p[a] / k + x; P[b + 1] = o.p[a + 1] / k + y; P[b + 2] = o.p[a + 2] / k + z; N[b] = o.q[a] / 127; N[b + 1] = o.q[a + 1] / 127; N[b + 2] = o.q[a + 2] / 127; K[b] = m[0]; K[b + 1] = m[1]; K[b + 2] = m[2]; map[v] = w++; }
    for (let t = 0; t < o.i.length; t += 3) if (pick(o.m[o.i[t]])) { I[q++] = map[o.i[t]]; I[q++] = map[o.i[t + 1]]; I[q++] = map[o.i[t + 2]]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); if (key) FORMA.set(key, { p: g.attributes.position, n: g.attributes.normal, i: g.index }); return g;
}
const style = mk => mk === 'suv' || mk === 'pickup' || mk === 'van' ? 1 : 0;
export function autoWheel(mk, hi) { return join([{ o: AUTOS.d.rueda[(hi ? 'hi' : 'lo') + style(mk)] }], rgb(0, 0), () => true); }
export function autoDoor(mk, body, accent) { return join([{ o: AUTOS.d.autos[mk].door }], rgb(body, accent), () => true); }
function boxPart(w, h, d, x, y, z, m) { // caja en el mismo formato compacto (letrero de techo)
  const g = new THREE.BoxGeometry(w, h, d), k = AUTOS.d.k; return { n: 24, p: Int16Array.from(g.attributes.position.array, (v, i) => (v + [x, y, z][i % 3]) * k), q: Int8Array.from(g.attributes.normal.array, v => v * 127), m: new Uint8Array(24).fill(m), i: g.index.array };
}
// letras de 5 x 5 puntos para el letrero de techo; cada tramo horizontal es una tablilla fina por los dos lados
const ABC = { T: '1111100100001000010000100', A: '0111010001111111000110001', X: '1000101010001000101010001', I: '0111000100001000010001110', C: '0111110000100001000001111', O: '0111010001100011000101110', L: '1000010000100001000011111', E: '1111110000111101000011111', V: '1000110001100010101000100' };
function sign(t, y, z) {
  const col = t === 'c', w = col ? .62 : .46, txt = col ? 'COLECTIVO' : 'TAXI', u = col ? .0108 : .0165, P = [boxPart(w, .15, .13, 0, y + .085, z, col ? 8 : 10), boxPart(w + .03, .025, .17, 0, y + .008, z, 4)];
  for (const s of [1, -1]) { let x = -(txt.length * 6 - 1) * u / 2; for (const ch of txt) { const G = ABC[ch]; for (let r = 0; r < 5; r++) for (let a = 0; a < 5;) { if (G[r * 5 + a] !== '1') { a++; continue; } let b = a; while (b < 5 && G[r * 5 + b] === '1') b++; P.push(boxPart((b - a) * u, u, .002, s * (x + (a + b) / 2 * u), y + .085 + (2 - r) * u, z + s * .066, 3)); a = b; } x += 6 * u; } }
  return P;
}
// el vidrio lleva dos avisos para el sombreador en su color: verde más alto = cabina alta; azul más alto = va alguien manejando
const vid = (mk, drv) => { _c.set(style(mk) ? (drv ? 0x1a2630 : 0x1a262c) : drv ? 0x1a2230 : 0x1a222c); return [_c.r, _c.g, _c.b]; };
export function autoGeo(mk, M, body_, accent, { wheels, taxi, hi, drv, far }) {
  const A = AUTOS.d.autos[mk], o = far ? A.far : hi ? A.hi : A.lo, C = rgb(body_, accent), parts = [{ o }]; C[2] = vid(mk, drv);
  if (wheels) { const r = AUTOS.d.rueda[(far ? 'far' : hi ? 'hi' : 'lo') + style(mk)]; for (const x of [-1, 1]) for (const z of [M.wb, -M.wb]) parts.push({ o: r, x: x * (M.W / 2 - .12), y: .36, z }); }
  // Decreto 212, art. 76: taxi básico negro con techo amarillo hasta la base de los pilares; colectivo urbano negro
  if (taxi) { _c.set(0xf2b81e); const am = [_c.r, _c.g, _c.b]; C[10 + 7] = am; if (taxi !== 'c') C[13] = am; for (const q of sign(taxi, M.gh[1][1] > 1.6 ? M.gh[1][1] + .06 : M.gh[2][1] + (mk === 'sedan' ? .0 : .04), -.12)) { if (q.m[0] === 10) q.m.fill(17); parts.push({ o: q }); } }
  const body = join(parts, C, m => m !== 6 && m !== 7, hi && !wheels ? mk + '|' + (taxi || '') : ''); if (far) return body;
  body.userData.far = () => autoGeo(mk, M, body_, accent, { wheels, taxi, drv, far: 1 }); // de lejos: malla propia de ~2.000 triángulos, no una simplificación al vuelo (lod.js)
  return { body, head: join([{ o }], C, m => m === 6), tail: join([{ o }], C, m => m === 7) };
}
// quien maneja se ve tras el vidrio solo mientras va manejando
export function autoDriver(geo, mk, on) { const c = geo.attributes.color, a = c.array, [r, g, b] = vid(mk, !on), v = vid(mk, on)[2]; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - r) < 1e-4 && Math.abs(a[i + 1] - g) < 1e-4 && Math.abs(a[i + 2] - b) < 1e-4) a[i + 2] = v; c.needsUpdate = true; }
