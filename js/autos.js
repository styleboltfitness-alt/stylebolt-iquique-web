// STYLE.BOLT: Iquique · autos.js 1.1 (beta 15.4) · CARROCERÍAS MODELADAS
// Lee models/autos.json (hecho con tools/autos_blender.py) y arma cada auto con sus colores. Dos detalles por modelo:
// "hi" para el auto que se maneja y "lo" para tráfico y estacionados. Si el archivo falta, index.html usa los autos antiguos.
import * as THREE from 'three';
export const AUTOS = { ok: false, d: null };
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const open = o => ({ n: o.n, p: dec(o.p, Int16Array), q: dec(o.q, Int8Array), m: dec(o.m, Uint8Array), i: dec(o.i, o.n < 65536 ? Uint16Array : Uint32Array) });
export async function loadAutos() {
  try {
    const r = await fetch('models/autos.json'); if (!r.ok) throw new Error(r.status); const J = await r.json(), D = { k: J.k, autos: {}, rueda: {} };
    for (const [mk, a] of Object.entries(J.autos)) D.autos[mk] = { hi: open(a.hi), lo: open(a.lo), door: open(a.door), dz: a.dz };
    for (const [k, w] of Object.entries(J.rueda)) D.rueda[k] = open(w);
    AUTOS.d = D; AUTOS.ok = true;
  } catch (e) { console.warn('autos: se usan los modelos anteriores', e); }
}
// 0 carrocería, 1 acento, 2 vidrio, 3 goma, 4 plástico, 5 cromo, 6 luz delantera, 7 luz trasera, 8 blanco, 9 metal oscuro.
// El material CARM reconoce vidrio, goma y plástico por su color: no cambiar estos valores sin mirar CARM en index.html.
const PAL = [0, 0, 0x18222c, 0x0c0c0c, 0x212224, 0x9ea3a8, 0xffffff, 0xff2a12, 0xe9e9e6, 0x6d7074];
const _c = new THREE.Color();
function rgb(body, accent) { return PAL.map((h, k) => { _c.set(k === 0 ? body : k === 1 ? accent : h); if (k < 2) { const l = _c.r * .2126 + _c.g * .7152 + _c.b * .0722; if (l < .03) { const t = .031 - l; _c.r += t; _c.g += t; _c.b += t; } } return [_c.r, _c.g, _c.b]; }); }
// junta partes [{o, x, z, flip}] en una geometría sin índice; pick elige qué materiales entran
function join(parts, C, pick) {
  const k = AUTOS.d.k; let n = 0; for (const { o } of parts) for (let t = 0; t < o.i.length; t += 3) if (pick(o.m[o.i[t]])) n += 3;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3); let w = 0;
  for (const { o, x = 0, y = 0, z = 0 } of parts) for (let t = 0; t < o.i.length; t += 3) {
    if (!pick(o.m[o.i[t]])) continue;
    for (let c = 0; c < 3; c++) { const v = o.i[t + c], a = v * 3, m = C[o.m[v]]; P[w] = o.p[a] / k + x; P[w + 1] = o.p[a + 1] / k + y; P[w + 2] = o.p[a + 2] / k + z; N[w] = o.q[a] / 127; N[w + 1] = o.q[a + 1] / 127; N[w + 2] = o.q[a + 2] / 127; K[w] = m[0]; K[w + 1] = m[1]; K[w + 2] = m[2]; w += 3; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return g;
}
const style = mk => mk === 'suv' || mk === 'pickup' ? 1 : 0;
export function autoWheel(mk, hi) { return join([{ o: AUTOS.d.rueda[(hi ? 'hi' : 'lo') + style(mk)] }], rgb(0, 0), () => true); }
export function autoDoor(mk, body, accent) { return join([{ o: AUTOS.d.autos[mk].door }], rgb(body, accent), () => true); }
function boxPart(w, h, d, x, y, z, m) { // caja en el mismo formato compacto (cartel de taxi)
  const g = new THREE.BoxGeometry(w, h, d), k = AUTOS.d.k; return { n: 24, p: Int16Array.from(g.attributes.position.array, (v, i) => (v + [x, y, z][i % 3]) * k), q: Int8Array.from(g.attributes.normal.array, v => v * 127), m: new Uint8Array(24).fill(m), i: g.index.array };
}
export function autoGeo(mk, M, body, accent, { wheels, taxi, hi }) {
  const A = AUTOS.d.autos[mk], o = hi ? A.hi : A.lo, C = rgb(body, accent), parts = [{ o }];
  if (wheels) { const r = AUTOS.d.rueda[(hi ? 'hi' : 'lo') + style(mk)]; for (const x of [-1, 1]) for (const z of [M.wb, -M.wb]) parts.push({ o: r, x: x * (M.W / 2 - .12), y: .36, z }); }
  if (taxi) { _c.set(0xf2c230); C[10] = [_c.r, _c.g, _c.b]; const ry = Math.max(M.gh[1][1], M.gh[2][1]); parts.push({ o: boxPart(.7, .2, .3, 0, ry + .15, -.15, 10) }, { o: boxPart(.72, .05, .32, 0, ry + .05, -.15, 3) }); }
  return { body: join(parts, C, m => m !== 6 && m !== 7), head: join([{ o }], C, m => m === 6), tail: join([{ o }], C, m => m === 7) };
}
