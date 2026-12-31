// STYLE.BOLT: Iquique · contorno.js 1.0 (beta 15.11) · FRENTES DE LOS EDIFICIOS COMUNES QUE RODEAN LA PLAZA PRAT
// Los volúmenes, alturas y colisiones son los de siempre (SB.centro.bld con plantas de OSM, y SB.bld). Aquí solo se les pone delante un frente
// con ventanas, puertas y vitrinas de verdad en vez de las pintadas. Los diseños y los locales son inventados: no copian un edificio real.
import { Paño, kit, poner } from './baquedano.js';
import './plaza.js';
const SB = window.SB, { THREE } = SB, LOW = SB.TOUCH || SB.Q === 'baja', CEN = SB.centro;
const hq = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, pk = (a, v) => a[Math.min(.999, v) * a.length | 0], c0 = new THREE.Color(), tono = (c, l) => c0.set(c).offsetHSL(0, 0, l).getHex();
// colores apagados por el sol: estuco y madera de la zona
const MU = [0xcdb074, 0x96ad93, 0xc38f70, 0x86a3ad, 0xd2c29a, 0xb67a62, 0xb5a690, 0xa6b483, 0xcaa58c], TR = [0xd3cfc3, 0xcbc4b4, 0xd6d3cb], PU = [0x4a3224, 0x2f4a42, 0x5b2f29, 0x33424c, 0x5d452f], PE = [0x47685b, 0x5a7680, 0x7a4a34, 0x7a3f35], TO = [0x7a2f27, 0x2b5054, 0x8c6d38, 0x3f4d3a];
// letreros del atlas de arch.js (nombres ficticios) según lo que muestra la vitrina: 2 cafetería, 3 artesanía y tienda, 4 librería
const LE = { 2: [12, 0, 15, 45, 31], 3: [47, 8, 34, 33, 44], 4: [11, 32, 43] }, us = { 2: 0, 3: 0, 4: 0 }, LET = [];
const GR = {}, grupo = k => GR[k] || (GR[k] = { E: new Paño(), D: new Paño(), x: 0, z: 0, n: 0 });
const propia = SB.propia = new Set(), ST = { frentes: 0, ventanas: 0, locales: 0, metros: 0 };

// frente de ancho W y alto H, centrado en (x, z), mirando hacia ry; y = vereda
function frente(G, x, y, z, ry, W, H, o) {
  const { E, D } = G, h = o.h, T = pk(TR, hq(h, 1)), c = o.c ?? pk(MU, hq(h, 2)), P = pk(PU, hq(h, 3)), S = pk(PE, hq(h, 4)), mad = o.mad, K = kit(E, D, T, P), h1 = o.com ? 4.15 : 3.9, Z = .1, n = H - h1 < 2.9 ? 0 : Math.max(1, Math.round((H - h1 - .7) / 3.5)), hp = n ? (H - h1 - .7) / n : 0, C = tono(c, -.09);
  G.x += x; G.z += z; G.n++; ST.frentes++; ST.metros += W; E.f(x, y, z, ry); D.f(x, y, z, ry);
  E.box(W, H + 1, Z, 0, -1, Z / 2, c, mad ? 1 : 0, 'flr');
  const PT = [], puerta = (u, a, h2, s) => { K.door(u, .02, Z, a, h2, s); PT.push([u - a / 2 - .2, u + a / 2 + .2]); };
  const np = W > 11 ? 3 : 2, w = W - .9;
  for (let i = 0; i < np; i++) { const u = -W / 2 + .24 + i * (W - .48) / (np - 1); if (o.esq || i && i < np - 1 || np === 2) { E.box(.42, H - .3, .1, u, .4, Z + .05, T, 0, 'flr'); E.box(.54, .62, .17, u, .02, Z + .085, T, 0, 'flrt'); D.box(.54, .2, .18, u, H - .95, Z + .09, T, 0, 'flrb'); if (n) D.box(.54, .16, .17, u, h1 - .42, Z + .085, T, 0, 'flrb'); } }
  // piso alto: ventanas parejas, con el remate que toque; balcón en el paño del centro
  if (n) { E.box(W + .1, .2, .22, 0, h1 - .22, Z + .11, T, 0, 'flrtb'); E.box(W + .16, .09, .34, 0, h1 - .02, Z + .17, T, 0, 'flrtb'); }
  const nv = Math.max(1, Math.floor(w / (o.mod ? 3 : 2.45))), pw = w / nv, ww = Math.min(o.mod ? 2.1 : 1.22, pw - .85), sty = o.mod ? 3 : hq(h, 5) * 3 | 0, per = mad && pw - ww > 1.25 ? Math.min(.5, (pw - ww) / 2 - .24) : 0;
  for (let f = 0; f < n; f++) { const yb = h1 + f * hp, al = Math.min(2.25, hp - 1.3); for (let i = 0; i < nv; i++) { const u = -w / 2 + (i + .5) * pw, bal = !o.mod && f === 0 && nv > 2 && (nv % 2 ? i === (nv - 1) / 2 : 0) && hq(h, 6) < .75; ST.ventanas++; K.win(u, bal ? yb + .12 : yb + .72, Z, ww, bal ? al + .6 : al, sty, per, S);
      if (bal) { E.box(ww + 1.3, .16, .85, u, yb - .06, Z + .42, T); for (const e of [-1, 1]) { D.box(.14, .42, .42, u + e * (ww / 2 + .3), yb - .48, Z + .21, T); E.rail(u + e * (ww / 2 + .58), Z + .02, u + e * (ww / 2 + .58), Z + .78, yb + .1, .9, T); } E.rail(u - ww / 2 - .6, Z + .78, u + ww / 2 + .6, Z + .78, yb + .1, .9, T); }
      else if (o.mod) { E.box(ww + .5, .62, .06, u, yb + .02, Z + .03, C, 0, 'flrtb'); } else D.box(ww + .1, .34, .03, u, yb + .2, Z + .015, C, 0, 'flrtb'); }
    if (f) E.box(W + .06, .13, .16, 0, yb - .1, Z + .08, T, 0, 'flrtb'); }
  // piso bajo
  if (o.com) { const nl = Math.max(1, Math.round(w / 6.4)), lw = w / nl; for (let i = 0; i < nl; i++) { const u = -w / 2 + (i + .5) * lw, tipo = 2 + (hq(h * 3 + i, 7) * 3 | 0), iz = hq(h + i, 8) < .5 ? -1 : 1, pd = 1.35, vw = Math.min(3.9, lw - pd - 1.25), tot = vw + pd + .62, ud = u + iz * (tot / 2 - pd / 2 - .08), uv = u - iz * (tot / 2 - vw / 2 - .1); if (vw < 1.1) { puerta(u, 1.3, 2.9); continue; }
      ST.locales++; puerta(ud, pd, 3.02); K.vitrina(uv, .02, Z, vw, 2.88, tipo); D.box(tot, .5, .05, u, 3.3, Z + .025, P, 7, 'flrtb');
      const L = LE[tipo], id = us[tipo] < L.length ? L[us[tipo]++] : -1; if (id >= 0 && tot > 3.8) { const p = E.w([u, 3.55, Z + .16]); LET.push([p[0], p[1], p[2], ry, id]); E.box(3.7, .66, .1, u, 3.22, Z + .1, 0x26282b, 0, 'flrtb'); }
      if (hq(h + i * 5, 9) < .62) { const t = pk(TO, hq(h + i, 10)), a = uv - vw / 2 - .2, b = uv + vw / 2 + .2, y1 = 3.16, y0 = 2.56, z1 = 1.35, m = Math.round((b - a) / .42), l = Math.hypot(y1 - y0, z1), N = [0, z1 / l, (y1 - y0) / l]; for (let q = 0; q < m; q++) { const x0 = a + q * (b - a) / m, x1 = a + (q + 1) * (b - a) / m, k = q % 2 ? 0xe9e1cf : t; E.quad([x0, y0, Z + z1], [x1, y0, Z + z1], [x1, y1, Z + .02], [x0, y1, Z + .02], N, k); E.quad([x1, y0, Z + z1], [x0, y0, Z + z1], [x0, y1 - .02, Z + .02], [x1, y1 - .02, Z + .02], [0, -N[1], -N[2]], tono(k, -.12)); E.quad([x0, y0 - .24, Z + z1], [x1, y0 - .24, Z + z1], [x1, y0, Z + z1], [x0, y0, Z + z1], [0, 0, 1], k); } for (const e of [a + .06, b - .06]) D.box(.03, .03, 1.28, e, y0 - .05, Z + .66, 0x2a2c2e, 0, 'flrtb'); } }
  } else { const m = Math.max(1, Math.floor(w / 2.7)), q = w / m, d = o.puerta === false ? -1 : m >> 1; for (let i = 0; i < m; i++) { const u = -w / 2 + (i + .5) * q; if (i === d) { puerta(u, 1.35, 3, sty === 1 ? 1 : 0); for (const e of [-1, 1]) K.farol(u + e * 1.12, 2.35, Z); } else { ST.ventanas++; K.win(u, .82, Z, Math.min(1.25, q - .8), 2.1, sty, q > 2.55 ? per : 0, S); } } }
  // zócalo cortado en las puertas
  PT.sort((a, b) => a[0] - b[0]); let z0 = -W / 2 - .01; for (const [a, b] of [...PT, [W / 2 + .01, 0]]) { if (a - z0 > .05) E.box(a - z0, 1.4, .07, (a + z0) / 2, -1, Z + .035, 0x9c9384, 0, 'flrt'); z0 = b; }
  // cornisa, dentículos y remate: antepecho liso, balaustrada o frontón partido
  E.box(W + .2, .34, .3, 0, H - .5, Z + .15, T, 0, 'flrb'); E.box(W + .5, .18, .62, 0, H - .16, Z + .2, T); E.box(W + .62, .1, .74, 0, H + .02, Z + .2, T); const nd = Math.round(W / .46); for (let i = 0; i < nd; i++) D.box(.16, .17, .16, -W / 2 + (i + .5) * W / nd, H - .33, Z + .37, T, 0, 'flrb');
  const r = o.mod ? 0 : hq(h, 11); if (r < .4) { E.box(W, .62, .25, 0, H + .1, 0, c, 0, 'flrkt'); E.box(W + .12, .1, .38, 0, H + .72, 0, T, 0, 'flrktb'); } else if (r < .72 && !mad) { E.rail(-W / 2 + .3, .02, W / 2 - .3, .02, H + .1, .8, T); for (const e of [-1, 1]) E.box(.42, 1, .36, e * (W / 2 - .21), H + .1, .02, T, 0, 'flrkt'); } else { E.box(W, .5, .25, 0, H + .1, 0, c, 0, 'flrkt'); E.box(W + .1, .09, .36, 0, H + .6, 0, T, 0, 'flrktb'); const fw = Math.min(4.4, W * .45); E.box(fw, .5, .3, 0, H + .6, .02, c, 0, 'flrkt'); E.front(fw + .4, fw * .2, .34, 0, H + 1.1, .2, T); }
}

/* ---------- cuáles: los que miran a la plaza desde el poniente, el norte y el oriente ---------- */
if (CEN && SB.scene) {
  // manzanas del poniente (SB.bld): cada volumen de 25 m se parte en tres frentes angostos, como los lotes de la cuadra
  (SB.bld || []).forEach((b, i) => { if (b[0] < -80 || b[0] > -55 || b[2] < -80 || b[2] > 40 || b[7]) return; const H = b[9] - b[8], xe = b[0] + b[3] / 2, z0 = b[2] - b[5] / 2; propia.add('b' + i + 'px'); let u = 0; const N = 3, an = [.95 + .3 * hq(i, 1), .9 + .35 * hq(i, 2), .95 + .3 * hq(i, 3)], s = an[0] + an[1] + an[2];
    for (let k = 0; k < N; k++) { const W = b[5] * an[k] / s, h = i * 7 + k * 3.3, zc = z0 + u + W / 2; u += W; frente(grupo('o'), xe, b[8], zc, Math.PI / 2, W, H + [0, .55, .2][(k + i) % 3], { h, com: hq(h, 12) < .72, mad: hq(h, 13) < .4, esq: 1 }); } });
  // centro real: se usa la misma prueba de arch.js para saber qué muros dan a la calle
  const den = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const zona = CEN.bld.map((b, i) => [i, b.p]).filter(([, p]) => p.some(q => Math.abs(q[0]) < 90 && q[1] > -120 && q[1] < 80)), hay = (yo, x, z) => zona.some(([i, p]) => i !== yo && den(p, x, z)), top = (x, z) => SB.cenTopAt(x, z) !== null, L = [];
  CEN.bld.forEach((b, i) => { const H = b.yT - b.g0; if (H < 4.5 || H > 15) return; b.p.forEach((a, j) => { const c = b.p[(j + 1) % b.p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 2.4) return; const tx = (c[0] - a[0]) / l, tz = (c[1] - a[1]) / l, nx = tz, nz = -tx, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; if (mx < -48 || mx > 56 || mz < -90 || mz > 53) return;
      const calle = !top(mx + nx * 1.2, mz + nz * 1.2) || !top(mx + nx * 4.2, mz + nz * 4.2), plaza = mx < 50 && mz > -63 && -(mx * nx + mz * nz) > .5 * Math.hypot(mx, mz); if (!calle && !plaza && !(l < 4 && mz > -58)) return;
      // tramo del muro que queda a la vista: lo tapado por un vecino no se dibuja
      const m = Math.ceil(l / .25), v = u => { for (const d of [.5, 1.6, 3, ...(calle ? [] : [6, 10])]) if (hay(i, a[0] + tx * u + nx * d, a[1] + tz * u + nz * d)) return false; return !(SB.collide({ x: a[0] + tx * u + nx * .9, z: a[1] + tz * u + nz * .9 }, .1) && SB.collide({ x: a[0] + tx * u + nx * 1.7, z: a[1] + tz * u + nz * 1.7 }, .1)); };
      let best = [0, 0], s0 = -1, f = 0; for (let k = 0; k <= m; k++) { if (k < m && v((k + .5) * l / m)) { if (s0 < 0) s0 = k; f = k; } else if (s0 >= 0 && (k === m || k - f > 6)) { if (f + 1 - s0 > best[1] - best[0]) best = [s0, f + 1]; s0 = -1; } }
      const u0 = best[0] * l / m, u1 = best[1] * l / m; if (u1 - u0 < 2.2) return; L.push({ i, j, b, H, ry: Math.atan2(nx, nz), nx, nz, a: [a[0] + tx * u0, a[1] + tz * u0], tx, tz, l: u1 - u0 }); }); });
  for (const { i, j, b, H, ry, a, tx, tz, l } of L) { const pub = /Banco|Municipal/.test(b.n), N = Math.max(1, Math.round(l / 10.5)), W = l / N; propia.add('c' + i + ':' + j); for (let k = 0; k < N; k++) { const u = (k + .5) * W, x = a[0] + tx * u, z = a[1] + tz * u, h = i * 5 + 1.7 + (N > 1 && !pub ? k * 2.9 : 0); frente(grupo(x > 38 ? 'e' : 'n'), x, b.g0, z, ry, W, H, { h, com: b.com && !pub && l > 5, mad: b.s === 'geo' || !pub && b.s === 'hist' && hq(h, 13) < .35, mod: b.s === 'mod', esq: 1, puerta: l > 5 }); } }
}
/* ---------- mallas por costado, con el detalle fino solo de cerca ---------- */
const M = Object.values(GR).filter(g => g.n).map(g => ({ x: g.x / g.n, z: g.z / g.n, E: poner(g.E), D: SB.Q === 'baja' ? [] : poner(g.D, false) }));
let ti = 1; SB.HOOKS.world.push(dt => { if ((ti += dt) < .3) return; ti = 0; const c = SB.camera.position; for (const m of M) { const d = Math.hypot(c.x - m.x, c.z - m.z); for (const q of m.D) q.visible = d < (LOW ? 78 : 140); for (const q of m.E) q.visible = d < 1500; } });
// los letreros usan la imagen de arch.js, que puede terminar después
const pon = () => { if (!SB.arch || SB.arch.enabled && !SB.arch.cara) return setTimeout(pon, 200); if (!SB.arch.enabled) return; if (LET.length) { const m = SB.arch.cara(LET); m.receiveShadow = true; SB.scene.add(m); } SB.arch.rebuild(); }; if (M.length) pon();
SB.contorno = Object.assign(ST, { grupos: M.length });
