// arch.js 1.5 (juego 3.4.0-beta.9) · ARQUITECTURA CON DETALLE REAL · 1.3: toldos de tela 3D sobre las vitrinas (centro real y resto de la ciudad)
// 1.2: también sobre las huellas reales del centro (SB.centro.bld, muros en cualquier ángulo): marcos, puertas,
//      letreros, corredores georgianos del Paseo Baquedano y cornisas por muro.
// Sobre los edificios existentes (lista SB.bld, mismas cajas y mismas colisiones) agrega geometría de verdad:
//  · marcos de ventana con alféizar, alineados a la grilla de ventanas del shader (3,4 m × 3,3 m)
//  · balcones con losa y baranda en torres y edificios residenciales altos
//  · puertas de acceso con marco, peldaño y farol de muro que se enciende de noche
//  · letreros de locales con nombres genéricos (ficticios) sobre los toldos del primer piso
//  · cornisas, estanques y equipos de aire en las azoteas
// Nivel de detalle (LOD) por trozos de 128 m alrededor de la cámara: se arma 1 trozo por cuadro
// y se libera lo que queda lejos. En calidad "baja" no se carga.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.bld && SB.bld.length && SB.blocks && SB.blocks.size) r(); else setTimeout(w, 300); }; w(); });
const { THREE, scene, camera } = SB;
const Q0 = SB.Q;
const ST = { enabled: Q0 !== 'baja', chunks: 0, frames: 0, balc: 0, doors: 0, signs: 0, roofs: 0, cornices: 0, built: 0, freed: 0, R: 0 };
SB.arch = ST;
if (!ST.enabled) { console.info('[arch] calidad baja: sin detalle arquitectónico'); }
else {
const radius = () => { const q = SB.Q; if (q === 'baja') return 0; const t = SB.TOUCH; return q === 'ultra' ? (t ? 220 : 320) : q === 'alta' ? (t ? 160 : 220) : (t ? 120 : 180); };
const CH = 128;
const hq = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- geometrías compartidas ----------
function merge(parts, dropBack) {
  const P = [], N = [], UV = [];
  for (const [g, m] of parts) {
    const gg = g.index ? g.toNonIndexed() : g; gg.applyMatrix4(m);
    const p = gg.attributes.position.array, n = gg.attributes.normal.array, uv = gg.attributes.uv.array;
    const cnt = p.length / 3;
    for (let i = 0; i < cnt; i += 3) {
      if (dropBack && n[i * 3 + 2] < -.9) continue; // cara trasera pegada al muro: no se ve
      for (let j = 0; j < 3; j++) { const k = i + j; P.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]); N.push(n[k * 3], n[k * 3 + 1], n[k * 3 + 2]); UV.push(uv[k * 2], uv[k * 2 + 1]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.computeBoundingSphere(); return g;
}
const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// marco de ventana: vano 2,04 × 1,815 m (igual al shader), perfil 9 cm, alféizar saliente
const WW = 2.04, WH = 1.815, F = .09, D = .09;
const GEO = {
  frame: merge([
    [BX(WW + 2 * F, F, D), M4(0, WH / 2 + F / 2, D / 2)],
    [BX(F, WH, D), M4(-(WW / 2 + F / 2), 0, D / 2)],
    [BX(F, WH, D), M4(WW / 2 + F / 2, 0, D / 2)],
    [BX(WW + 2 * F + .16, .07, .2), M4(0, -WH / 2 - .035, .1)],
  ], true),
  slab: merge([[BX(2.7, .14, 1.15), M4(0, -.07, .575)]], true),
  rail: merge([
    [BX(2.7, .05, .05), M4(0, 1.02, 1.12)], [BX(2.7, .04, .04), M4(0, .12, 1.12)],
    [BX(.05, .05, 1.1), M4(-1.33, 1.02, .57)], [BX(.05, .05, 1.1), M4(1.33, 1.02, .57)],
    ...[-1.08, -.72, -.36, 0, .36, .72, 1.08].map(x => [BX(.025, .9, .025), M4(x, .57, 1.12)]),
    [BX(.04, .9, .04), M4(-1.33, .57, 1.12)], [BX(.04, .9, .04), M4(1.33, .57, 1.12)],
  ], true),
  glass: merge([[BX(2.6, .85, .02), M4(0, .56, 1.1)]], true),
  door: merge([
    [BX(2.28, .48, .12), M4(0, 2.64, .06)], [BX(2.36, .07, .17), M4(0, 2.91, .085)], [BX(.15, 2.4, .14), M4(-1.065, 1.2, .07)], [BX(.15, 2.4, .14), M4(1.065, 1.2, .07)], // tapa entero el vano que dibuja el muro detrás
  ], true),
  // 15.14: puerta de una hoja con tableros, paño fijo al lado y tirador; farol chico; caños, condensadores, medidor y antena
  leaf: merge([[BX(1.46, 2.38, .04), M4(0, 1.19, .02)], ...[[.62, .5], [.62, 1.14], [.5, 1.9]].map(([h, y]) => [BX(.66, h, .035), M4(-.24, y, .05)]), ...[[.7, .54], [.95, 1.62]].map(([h, y]) => [BX(.24, h, .03), M4(.5, y, .05)]), [BX(.045, 2.3, .07), M4(.3, 1.17, .04)]], true).scale(1.36, 1, 1),
  tir: merge([[BX(.03, .34, .05), M4(.1, 1.12, .09)], [BX(.34, .46, .16), M4(1.5, 1.35, .08)], [BX(.03, 1.1, .03), M4(1.5, 2.1, .03)]], true),
  pipe: merge([[BX(.09, 1, .09), M4(0, .5, .05)]], true),
  cond: merge([[BX(.82, .56, .3), M4(0, 0, .2)], [BX(.05, .06, .34), M4(-.3, -.31, .17)], [BX(.05, .06, .34), M4(.3, -.31, .17)], [new THREE.CylinderGeometry(.21, .21, .02, 14).rotateX(Math.PI / 2), M4(-.13, 0, .36)]], true),
  dish: merge([[new THREE.SphereGeometry(.46, 14, 5, 0, 6.2832, 0, .75).rotateX(Math.PI / 2 + .6), M4(0, .62, -.3)], [BX(.05, .8, .05), M4(0, .4, 0)], [BX(.03, .03, .5), new THREE.Matrix4().makeRotationX(-.6).setPosition(0, .78, .25)]], false),
  step: merge([[BX(2.5, .16, .55), M4(0, .08, .275)]], true),
  lamp: merge([[BX(.1, .1, .05), M4(0, .08, .025)], [new THREE.CylinderGeometry(.055, .075, .17, 10), M4(0, 0, .12)], [BX(.03, .03, .1), M4(0, .08, .08)]], true),
  sign: merge([[BX(3.7, .66, .1), M4(0, 0, .05)]], true),
  // corredor de madera del centro histórico (casas georgianas de Iquique): por vano de 3,4 m, instancia en el 2º piso
  gal: merge([
    [BX(3.4, .16, 1.5), M4(0, -.08, .75)], [BX(3.4, .22, .05), M4(0, -.2, 1.5)],
    [BX(.14, 3.3, .14), M4(-1.63, -1.65, 1.42)], [BX(.12, 2.9, .12), M4(-1.63, 1.45, 1.42)],
    [BX(3.4, .08, 1.62), M4(0, 2.95, .81)], [BX(3.4, .16, .05), M4(0, 2.84, 1.6)],
  ], true),
  galRail: merge([
    [BX(3.4, .06, .07), M4(0, 1.0, 1.44)], [BX(3.4, .05, .05), M4(0, .14, 1.44)],
    ...[-1.3, -.95, -.6, -.25, .1, .45, .8, 1.15].map(x => [BX(.04, .84, .04), M4(x, .57, 1.44)]),
  ], true),
  // toldo de tela sobre vitrina: paño inclinado, faldón y dos brazos
  awn: merge([
    [BX(3.9, .035, 1.25), new THREE.Matrix4().makeRotationX(.42).setPosition(0, -.25, .57)],
    [BX(3.9, .24, .03), M4(0, -.61, 1.15)], ...[-1.94, 1.94].map(x => [new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-1.15, -.5), new THREE.Vector2(-1.15, -.72), new THREE.Vector2(0, -.24)]), { depth: .02, bevelEnabled: false }).rotateY(Math.PI / 2), M4(x, 0, 0)]),
    [BX(.035, .035, 1.3), new THREE.Matrix4().makeRotationX(-.32).setPosition(-1.85, -.5, .55)], [BX(.035, .035, 1.3), new THREE.Matrix4().makeRotationX(-.32).setPosition(1.85, -.5, .55)],
  ], true),
  cornice: new THREE.BoxGeometry(1, 1, 1),
  tank: new THREE.CylinderGeometry(.62, .62, 1.5, 10),
  ac: new THREE.BoxGeometry(1, .7, .8),
};
const STD = (c, r, m = 0, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
const MAT = {
  frame: STD(0xe9e5dc, .55), frameDark: STD(0x3b3d40, .45, .5),
  sign: STD(0x26282b, .6, .3), slab: STD(0xcfc9be, .85), rail: STD(0x2a2c2f, .4, .7),
  glass: STD(0x9fb6c2, .08, .1, { transparent: true, opacity: .32, depthWrite: false }),
  door: STD(0xd8d2c6, .6), leaf: STD(0xffffff, .6), tir: STD(0x8d9092, .4, .6), pipe: STD(0xb9b4a8, .7), cond: STD(0xd6d5cf, .55, .1), dish: STD(0xc4c6c7, .5, .3, { side: THREE.DoubleSide }),
  step: STD(0xa8a49b, .9),
  lamp: STD(0x1d1d1d, .5, .3, { emissive: new THREE.Color(1, .78, .5), emissiveIntensity: 0 }),
  gal: STD(0xf1ece2, .7), galRail: STD(0x2f5a52, .6),
  awn0: STD(0x6e2a23, .92), awn1: STD(0x24484d, .92), awn2: STD(0x8b6c35, .92), awn3: STD(0x3a3c3f, .9),
  cornice: STD(0xffffff, .8), tank: STD(0x2b2d30, .6, .2), ac: STD(0xc9cbcc, .5, .4),
};
{ const c = document.createElement('canvas'); c.width = 256; c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 4); g.fillStyle = '#8a8378'; for (let i = 0; i < 12; i += 2) g.fillRect(i * 256 / 12, 0, 256 / 12, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; MAT.awn0.map = MAT.awn2.map = t; MAT.awn0.color.set(0xb0473a); MAT.awn2.color.set(0xc79a4c); for (const k of ['awn0', 'awn1', 'awn2', 'awn3']) MAT[k].side = THREE.DoubleSide; }
const PUERTA = [0x4a3020, 0x5f3b23, 0x2f4a40, 0x6a2b25, 0x33485a, 0xe2ddd0, 0x3a3c3f, 0x7b5a36].map(c => new THREE.Color(c));
// la cara de abajo de losas, cornisas y toldos recibía todo el rebote de la arena y quedaba naranja: se oscurece por vértice
for (const k of ['cornice', 'slab', 'awn', 'gal', 'cond', 'ac']) { const g = GEO[k], n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const d = n.getY(i) < -.5; c[i * 3] = d ? .34 : 1; c[i * 3 + 1] = d ? .38 : 1; c[i * 3 + 2] = d ? .46 : 1; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
for (const k of ['cornice', 'slab', 'awn0', 'awn1', 'awn2', 'awn3', 'gal', 'cond', 'ac']) MAT[k].vertexColors = true;
if (SB.Q === 'media' || SB.TOUCH) MAT.glass.visible = false; // celular: baranda sin vidrio (menos transparencias)

// ---------- letreros: atlas de nombres genéricos ----------
const NAMES = ['Panadería La Tirana', 'Ferretería Norte Grande', 'Botillería El Morro', 'Minimarket Los Héroes', 'Peluquería Brava', 'Óptica Tarapacá', 'Sushi Cavancha', 'Empanadas Doña Rosa',
  'Bazar El Pampino', 'Ciber Café Puerto', 'Zapatería Dragón', 'Librería del Centro', 'Café Camanchaca', 'Botica del Puerto', 'Pollos El Salitre', 'Heladería Costanera',
  // 15.4: 48 nombres inventados en vez de 16, para que no se repita el mismo letrero en la cuadra
  'Relojería El Minuto', 'Cordonería Pampa', 'Carnicería Don Lucho', 'Verdulería Pica', 'Fotocopias Sur', 'Cerrajería La Llave', 'Lavandería Espuma', 'Mueblería Pino Oregón',
  'Repuestos El Pistón', 'Vidriería Norte', 'Florería Camila', 'Dulces de Matilla', 'Jugos Mango y Guayaba', 'Marisquería La Caleta', 'Picá del Muelle', 'Pastelería Chumbeque',
  'Librería Oficina 12', 'Juguetería Trompo', 'Telas La Rueca', 'Bicicletas Dunas', 'Tienda de Surf Ola', 'Celulares Señal', 'Tostaduría Altiplano', 'Barbería Navaja',
  'Costuras Marta', 'Pinturas Arcoíris', 'Eléctrica Voltio', 'Disquería Vinilo', 'Té y Hierbas Colchane', 'Sandwichería Ñato', 'Maletas El Viaje', 'Artesanía Isluga'];
const SCOL = [['#101418', '#f4efe2'], ['#7a1410', '#fff2d8'], ['#0d4b52', '#eafcff'], ['#f2c230', '#1a1a1a'], ['#1f3b8a', '#ffffff'], ['#efe9dc', '#1b2a36'], ['#2e5d2a', '#f6f6e8'], ['#c4561a', '#fff7ea']];
const FIL = NAMES.length / 2, AW = 1024, AH = 2048, CW = 512, CHh = AH / FIL; // 2 columnas × 24 filas
const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const cx = cv.getContext('2d');
NAMES.forEach((n, i) => {
  const x = (i % 2) * CW, y = Math.floor(i / 2) * CHh, [bg, fg] = SCOL[(i + (i >> 3)) % SCOL.length];
  cx.fillStyle = bg; cx.fillRect(x, y, CW, CHh); cx.strokeStyle = fg; cx.globalAlpha = .5; cx.lineWidth = 4; cx.strokeRect(x + 6, y + 6, CW - 12, CHh - 12); cx.globalAlpha = 1;
  cx.fillStyle = fg; let fs = 50; cx.font = `700 ${fs}px system-ui,Arial`; while (cx.measureText(n).width > CW - 50 && fs > 20) { fs -= 2; cx.font = `700 ${fs}px system-ui,Arial`; }
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(n, x + CW / 2, y + CHh / 2 + 2);
});
const signTex = new THREE.CanvasTexture(cv); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = Math.min(8, SB.renderer.capabilities.getMaxAnisotropy()); signTex.generateMipmaps = true;
const MSIGN = STD(0xffffff, .45, 0, { map: signTex, emissiveMap: signTex, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0 });
function signFace(i) { // cara frontal del letrero con su celda del atlas
  const g = new THREE.PlaneGeometry(3.6, .6), u0 = (i % 2) * .5, v1 = 1 - Math.floor(i / 2) / FIL, v0 = v1 - 1 / FIL, uv = g.attributes.uv;
  uv.setXY(0, u0, v1); uv.setXY(1, u0 + .5, v1); uv.setXY(2, u0, v0); uv.setXY(3, u0 + .5, v0); return g;
}

// ---------- fachadas: dónde va cada detalle ----------
const RY = { pz: 0, nz: Math.PI, px: Math.PI / 2, nx: -Math.PI / 2 };
function facades(b) {
  const [x, , z, sx, , sz, , ry] = b; const r = ((ry || 0) % Math.PI + Math.PI) % Math.PI;
  let ex = sx / 2, ez = sz / 2;
  if (Math.abs(r - Math.PI / 2) < .02) [ex, ez] = [ez, ex]; else if (r > .02 && r < Math.PI - .02) return null; // girado en diagonal: se deja tal cual
  return [
    { s: 'pz', u0: x - ex, u1: x + ex, w: z + ez, ax: 'x' }, { s: 'nz', u0: x - ex, u1: x + ex, w: z - ez, ax: 'x' },
    { s: 'px', u0: z - ez, u1: z + ez, w: x + ex, ax: 'z' }, { s: 'nx', u0: z - ez, u1: z + ez, w: x - ex, ax: 'z' },
  ];
}
const pos = (f, u, y, out = 0) => { const o = f.s === 'pz' || f.s === 'px' ? 1 : -1; return f.ax === 'x' ? [u, y, f.w + o * out] : [f.w + o * out, y, u]; };
// ¿Hay otro edificio pegado a esta fachada? (muro medianero: sin puertas ni letreros)
const bldIdx = new Map();
SB.bld.forEach((b, i) => { const k = Math.floor(b[0] / CH) + ',' + Math.floor(b[2] / CH); (bldIdx.get(k) || bldIdx.set(k, []).get(k)).push(i); });

// ---------- centro real: muros de huella libre ----------
const CEN = SB.centro && SB.centro.bld && SB.centro.bld.length ? SB.centro : null;
const cIdx = new Map();
if (CEN) CEN.bld.forEach((b, i) => {
  let cx = 0, cz = 0; for (const q of b.p) { cx += q[0]; cz += q[1]; } cx /= b.p.length; cz /= b.p.length;
  const k = Math.floor(cx / CH) + ',' + Math.floor(cz / CH); (cIdx.get(k) || cIdx.set(k, []).get(k)).push(i);
  // muros que dan a la calle (el punto de afuera cae en calzada, o no choca con otro edificio)
  b.walls = [];
  for (let j = 0; j < b.p.length; j++) {
    const a = b.p[j], c = b.p[(j + 1) % b.p.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 2.4) continue;
    const nx = dz / L, nz = -dx / L, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    const out1 = SB.cenTopAt(mx + nx * 1.2, mz + nz * 1.2), out2 = SB.cenTopAt(mx + nx * 4.2, mz + nz * 4.2);
    const own = SB.collide({ x: mx + nx * .9, z: mz + nz * .9 }, .45);
    b.walls.push({ j, a, c, L, nx, nz, ry: Math.atan2(nx, nz), street: !own && (out1 === null || out2 === null) });
  }
});
const STYI = { geo: 1, hist: 2, mod: 3, res: 0 };
function planC(list, P) {
  for (const bi of list) {
    const b = CEN.bld[bi], g0 = b.g0, H = b.yT - g0, com = b.com, sty = STYI[b.s] || 0;
    const geo = sty === 1, bw = geo ? 2.7 : (sty === 3 ? 3.1 : 3.4), fh = b.s === 'geo' ? 4.1 : b.s === 'hist' ? 3.9 : b.s === 'mod' ? 3.15 : 3;
    const WX0 = geo ? .3 : .2, WX1 = geo ? .7 : .8, WY0 = geo ? .14 : .3, WY1 = geo ? .9 : .85, off = com ? 1.2 : 0, thr = com ? 4.4 : .9;
    const sx = (WX1 - WX0) * bw / WW, sy = (WY1 - WY0) * fh / WH, dark = sty === 3 && hq(bi, 3.3) < .55;
    const tower = sty === 3 && H > 20;
    for (const w of b.walls) {
      if (!w.street || SB.propia && SB.propia.has('c' + bi + ':' + w.j)) continue; // el frente lo dibuja js/contorno.js
      const n = Math.floor(w.L / bw); if (n < 1) continue; const m0 = (w.L - n * bw) / 2;
      const at = (u, y, out = 0) => [w.a[0] + (w.c[0] - w.a[0]) * u / w.L + w.nx * out, y, w.a[1] + (w.c[1] - w.a[1]) * u / w.L + w.nz * out];
      const doorK = !com ? Math.floor(n / 2) : -1;
      for (let k = 0; k < n; k++) {
        const u = m0 + (k + .5) * bw;
        for (let m = 0; m < 40; m++) {
          const yb = off + (m + WY0) * fh, yt = off + (m + WY1) * fh; if (yt > H - 1.1 + .05) break; if (yb < thr - .02) continue;
          if (m === 0 && k === doorK) continue;
          (dark ? P.frameDarkS : P.frameS).push([...at(u, g0 + off + (m + (WY0 + WY1) / 2) * fh), w.ry, sx, sy]);
          if (tower && m >= 2 && hq(bi * 7 + k, m) < .3) { const yf = g0 + off + m * fh + .1; P.slab.push([...at(u, yf), w.ry]); P.rail.push([...at(u, yf), w.ry]); }
        }
        if (geo && H > fh * 1.6) { P.galS.push([...at(u, g0 + fh), w.ry, bw / 3.4, fh / 3.3]); P.galRailS.push([...at(u, g0 + fh), w.ry, bw / 3.4, 1]); }
      }
      if (doorK >= 0) { const u = m0 + (doorK + .5) * bw; P.door.push([...at(u, g0), w.ry]); P.leaf.push([...at(u, g0), w.ry]); if (!geo) P.tir.push([...at(u, g0), w.ry]); P.step.push([...at(u, g0 - .02), w.ry]); if (!geo) P.lamp.push([...at(u + 1.34, g0 + 2.45), w.ry]); }
      if (H < 14) P.pipeS.push([...at(w.L - .18, g0), w.ry, 1, H - .3]);
      if (!geo) for (let k = 0; k < n; k++) for (let m = com ? 2 : 1; m < 7; m++) if ((m + 1) * fh + off < H && hq(bi * 3.7 + k, m + 11) < .1) P.cond.push([...at(m0 + (k + .5) * bw + .2, g0 + off + (m + WY0) * fh - .5), w.ry]);
      if (com && w.L > 5) {
        const ns = Math.floor((w.L - 2 * m0) / 4.6);
        for (let s = 0; s < ns; s++) { const h = hq(s * 3.1 + bi, w.ry * 7); if (h > .62) continue; const u = m0 + (s + .5) * 4.6, y = g0 + 3.95;
          P.sign.push([...at(u, y), w.ry]); P.signFace.push([...at(u, y, .101), w.ry, Math.floor(hq(s, bi * .13 + 1) * NAMES.length)]); }
        for (let s = 0; s < ns; s++) { const h = hq(s * 5.3 + bi, 2.1 + w.ry); if (h > .42) continue; const u = m0 + (s + .5) * 4.6; P['awn' + Math.floor(h / .42 * 4)].push([...at(u, g0 + 3.3), w.ry]); }
      }
    }
  }
  return P;
}
function plan(list) { // lista de instancias por tipo para un trozo
  const P = { awn0: [], awn1: [], awn2: [], awn3: [], frame: [], frameDark: [], slab: [], rail: [], glass: [], door: [], leaf: [], step: [], lamp: [], sign: [], signFace: [], gal: [], galRail: [], pipe: [], cond: [], tir: [], dish: [], frameS: [], frameDarkS: [], galS: [], galRailS: [], pipeS: [] };
  for (const bi of list || []) {
    const b = SB.bld[bi]; const F4 = facades(b); if (!F4) continue;
    const g0 = b[8], H = b[9] - g0, com = b[10] || 0, thr = com ? 4.4 : .9;
    if (H < 3.5) continue;
    const tower = com && H > 24, tall = H > 9.5;
    const dark = hq(bi, 3.3) < (tower ? .7 : .25);
    const gal = !tower && H > 5.5 && H <= 10.5 && Math.abs(b[0]) < 560 && b[2] > -450 && b[2] < 800 && (!com || hq(bi, 9.1) < .5);  // carpintería de aluminio oscuro o blanca
    // puerta: fachada que mira a la calle más cercana (borde de la manzana de 100 m)
    const bx = Math.round(b[0] / 100) * 100, bz = Math.round(b[2] / 100) * 100;
    let best = null, bd = 1e9;
    for (const f of F4) { const d = f.s === 'pz' ? bz + 43 - f.w : f.s === 'nz' ? f.w - (bz - 43) : f.s === 'px' ? bx + 43 - f.w : f.w - (bx - 43); if (d < bd && f.u1 - f.u0 > 4) { bd = d; best = f; } }
    for (const f of F4) {
      const len = f.u1 - f.u0; if (len < 3.6 || SB.propia && SB.propia.has('b' + bi + f.s)) continue;
      const ry = RY[f.s];
      const k0 = Math.ceil((f.u0 + .12) / 3.4 - .2), k1 = Math.floor((f.u1 - .12) / 3.4 - .8);
      const mMax = Math.floor((H - 1.1) / 3.3 - .85 + 1e-3), mMin = Math.max(0, Math.ceil((thr - .2) / 3.3 - .3 - 1e-3));
      const doorK = f === best && bd < 14 ? Math.round(((f.u0 + f.u1) / 2) / 3.4 - .5) : null;
      for (let k = k0; k <= k1; k++) {
        const u = (k + .5) * 3.4;
        const balc = (tower || (tall && !com)) && hq(bi * 7 + k, f.s.charCodeAt(0)) < (tower ? .5 : .32);
        for (let m = mMin; m <= mMax; m++) {
          if (!com && m === 0 && k === doorK) continue;
          const yc = g0 + (m + .575) * 3.3;
          (dark ? P.frameDark : P.frame).push([...pos(f, u, yc), ry]);
          if (balc && m >= (com ? 2 : 1)) { const yf = g0 + m * 3.3 + .1; P.slab.push([...pos(f, u, yf), ry]); P.rail.push([...pos(f, u, yf), ry]); if (tower) P.glass.push([...pos(f, u, yf), ry]); }
        }
      }
      if (doorK != null && !com) {
        const u = (doorK + .5) * 3.4; if (u - 1 > f.u0 && u + 1 < f.u1) {
          P.door.push([...pos(f, u, g0), ry]); P.leaf.push([...pos(f, u, g0), ry]); P.tir.push([...pos(f, u, g0), ry]); P.step.push([...pos(f, u, g0 - .02), ry]); P.lamp.push([...pos(f, u + 1.34, g0 + 2.45), ry]);
        }
      }
      if (H < 14) P.pipeS.push([...pos(f, f.u1 - .18, g0), ry, 1, H - .3]);
      for (let k = k0; k <= k1; k++) for (let m = Math.max(1, mMin); m <= Math.min(mMax, 6); m++) if (hq(bi * 3.7 + k, m + f.s.charCodeAt(0)) < .1) P.cond.push([...pos(f, (k + .5) * 3.4 + .2, g0 + (m + .3) * 3.3 - .45), ry]);
      const galF = gal && f === best && bd < 14;
      if (galF) for (let k = k0; k <= k1; k++) { const u = (k + .5) * 3.4; P.gal.push([...pos(f, u, g0 + 3.3), ry]); P.galRail.push([...pos(f, u, g0 + 3.3), ry]); }
      if (com && len > 5 && !galF) { // letreros sobre los locales (celdas de 4,6 m del shader)
        const s0 = Math.ceil((f.u0 + .2) / 4.6), s1 = Math.floor((f.u1 - .2) / 4.6) - 1;
        for (let s = s0; s <= s1; s++) {
          const h = hq(s * 3.1 + bi, f.s.charCodeAt(0) * .7); if (h > .62) continue;
          const u = (s + .5) * 4.6, y = g0 + 3.95;
          P.sign.push([...pos(f, u, y), ry]); P.signFace.push([...pos(f, u, y, .101), ry, Math.floor(hq(s, bi * .13 + 1) * NAMES.length)]);
        }
        for (let s = s0; s <= s1; s++) { const h = hq(s * 5.3 + bi, 2.1 + f.s.charCodeAt(0)); if (h > .42) continue; P['awn' + Math.floor(h / .42 * 4)].push([...pos(f, (s + .5) * 4.6, g0 + 3.3), ry]); }
      }
    }
  }
  return P;
}
const _o = new THREE.Object3D(), _g = new THREE.Color();
function inst(geo, mat, arr, sc) {
  const im = new THREE.InstancedMesh(geo, mat, arr.length);
  arr.forEach((a, i) => { _o.position.set(a[0], a[1], a[2]); _o.rotation.set(0, a[3], 0); if (sc) _o.scale.set(a[4] || 1, a[5] || 1, 1); else _o.scale.set(1, 1, 1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); });
  im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = true; im.matrixAutoUpdate = false; return im;
}
const chunks = new Map();
const keys = new Set([...bldIdx.keys(), ...cIdx.keys()]);
function build(k) {
  const P = plan(bldIdx.get(k)); if (CEN && cIdx.has(k)) planC(cIdx.get(k), P); const grp = new THREE.Group(); grp.name = 'arch:' + k; const own = [];
  for (const t of ['frame', 'frameDark', 'slab', 'rail', 'glass', 'door', 'leaf', 'step', 'lamp', 'sign', 'gal', 'galRail', 'frameS', 'frameDarkS', 'galS', 'galRailS', 'awn0', 'awn1', 'awn2', 'awn3', 'pipeS', 'cond', 'tir']) {
    if (!P[t].length) continue;
    const sc = t.endsWith('S'), tt = sc ? t.slice(0, -1) : t;
    const geo = tt === 'frameDark' ? GEO.frame : tt.startsWith('awn') ? GEO.awn : GEO[tt];
    const im = inst(geo, MAT[tt], P[t], sc); if (t === 'glass') im.renderOrder = 2; if (t === 'leaf') P[t].forEach((a, i) => im.setColorAt(i, PUERTA[Math.floor(hq(a[0] * .71, a[2] * .37) * PUERTA.length)])); grp.add(im);
  }
  if (P.signFace.length) { // caras con texto: una malla unida por trozo
    const parts = P.signFace.map(a => [signFace(a[4]), new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a[3]), new THREE.Vector3(1, 1, 1))]);
    const g = merge(parts, false); own.push(g); const me = new THREE.Mesh(g, MSIGN); me.matrixAutoUpdate = false; grp.add(me);
  }
  grp.matrixAutoUpdate = false; scene.add(grp);
  const n = { grp, own, P: { f: P.frame.length + P.frameDark.length + P.frameS.length + P.frameDarkS.length, b: P.slab.length, d: P.door.length, s: P.sign.length, g: P.gal.length + P.galS.length } };
  chunks.set(k, n); ST.built++; return n;
}
function free(k) { const n = chunks.get(k); if (!n) return; scene.remove(n.grp); n.grp.children.forEach(c => c.isInstancedMesh && c.dispose()); n.own.forEach(g => g.dispose()); chunks.delete(k); ST.freed++; }

// ---------- azoteas y cornisas (toda la ciudad, una sola llamada por tipo) ----------
(function roofs() {
  const corn = [], tank = [], ac = [], dish = []; const c = new THREE.Color();
  SB.bld.forEach((b, i) => {
    const H = b[9] - b[8]; if (H < 5 || b[3] < 4 || b[5] < 4) return;
    if (H < 10 && !b[10] && hq(i, 77) < .45) dish.push([b[0] + (hq(i, 78) - .5) * (b[3] - 2), b[9], b[2] + (hq(i, 79) - .5) * (b[5] - 2), -Math.PI / 2 + hq(i, 80) * .3]);
    corn.push([b[0], b[9] - .18, b[2], b[3] + .36, .36, b[5] + .36, b[7] || 0, b[6]]);
    if (b[3] > 7 && b[5] > 7) {
      const n = 1 + Math.floor(hq(i, 9) * (b[10] ? 3 : 2));
      for (let j = 0; j < n; j++) {
        const lx = (hq(i, j * 2 + 1) - .5) * (b[3] - 3), lz = (hq(i, j * 2 + 2) - .5) * (b[5] - 3), r = b[7] || 0, cs = Math.cos(r), sn = Math.sin(r);
        const wx = b[0] + lx * cs + lz * sn, wz = b[2] - lx * sn + lz * cs;
        if (hq(i, j + 5) < .45) tank.push([wx, b[9] + .75, wz]); else ac.push([wx, b[9] + .35, wz, r]);
      }
    }
  });
  if (CEN) CEN.bld.forEach((b, i) => { const H = b.yT - b.g0; if (H < 3.5) return; const ht = b.s === 'geo' || b.s === 'hist' ? .55 : .32, o = b.s === 'geo' ? .32 : .2;
    for (const w of b.walls) { const mx = (w.a[0] + w.c[0]) / 2 + w.nx * o / 2, mz = (w.a[1] + w.c[1]) / 2 + w.nz * o / 2; corn.push([mx, b.yT - ht / 2, mz, w.L + o * 1.1, ht, o + .02, w.ry, b.c]); }
    if (H > 7) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of b.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      const n = 1 + Math.floor(hq(i, 19) * 2); for (let j = 0; j < n; j++) { const wx = x0 + (x1 - x0) * (.35 + .3 * hq(i, j + 31)), wz = z0 + (z1 - z0) * (.35 + .3 * hq(i, j + 37));
        if (hq(i, j + 41) < .4) tank.push([wx, b.yT + .75, wz]); else ac.push([wx, b.yT + .35, wz, hq(i, 3) * 3]); } } });
  const cm = new THREE.InstancedMesh(GEO.cornice, MAT.cornice, corn.length);
  corn.forEach((a, i) => { _o.position.set(a[0], a[1], a[2]); _o.rotation.set(0, a[6], 0); _o.scale.set(a[3], a[4], a[5]); _o.updateMatrix(); cm.setMatrixAt(i, _o.matrix); c.set(a[7]); { const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(_g.setRGB(l, l, l), .3).multiplyScalar(1.08); } cm.setColorAt(i, c); });
  cm.receiveShadow = true; cm.computeBoundingSphere(); scene.add(cm);
  _o.scale.set(1, 1, 1);
  const tm = inst(GEO.tank, MAT.tank, tank.map(a => [...a, 0])), am = inst(GEO.ac, MAT.ac, ac);
  tm.castShadow = am.castShadow = !SB.TOUCH; const dm = inst(GEO.dish, MAT.dish, dish); dm.castShadow = !SB.TOUCH; scene.add(tm, am, dm);
  ST.cornices = corn.length; ST.roofs = tank.length + ac.length;
})();

// ---------- bucle: LOD alrededor de la cámara ----------
let tick = 0;
SB.HOOKS.world.push(() => {
  if ((tick++ & 3) !== 0) return; // cada 4 cuadros
  const R = radius(); ST.R = R; const cxp = camera.position.x, czp = camera.position.z;
  let near = null, nd = 1e9;
  for (const k of keys) {
    const [i, j] = k.split(',').map(Number); const d = Math.hypot((i + .5) * CH - cxp, (j + .5) * CH - czp) - CH * .7;
    const has = chunks.has(k);
    if (has && d > R + 80) free(k);
    else if (!has && d < R && d < nd) { nd = d; near = k; }
  }
  if (near) build(near); // un trozo por vez: sin tirones
  if (window.__archFast) for (const k of keys) if (!chunks.has(k)) { const [i, j] = k.split(',').map(Number); if (Math.hypot((i + .5) * CH - cxp, (j + .5) * CH - czp) - CH * .7 < R) build(k); }
  let f = 0, b = 0, d = 0, s = 0; for (const n of chunks.values()) { f += n.P.f; b += n.P.b; d += n.P.d; s += n.P.s; }
  ST.chunks = chunks.size; ST.frames = f; ST.balc = b; ST.doors = d; ST.signs = s;
  // faroles y letreros iluminados de noche
  const h = SB.clock, night = h == null ? 0 : (h < 6 ? 1 : h < 7.2 ? 1 - (h - 6) / 1.2 : h > 19.6 ? 1 : h > 18.4 ? (h - 18.4) / 1.2 : 0);
  MAT.lamp.emissiveIntensity = night * 2.4; MSIGN.emissiveIntensity = night * .55;
});
ST.cara = (l) => new THREE.Mesh(merge(l.map(a => [signFace(a[4]), new THREE.Matrix4().makeRotationY(a[3]).setPosition(a[0], a[1], a[2])]), false), MSIGN); // letreros del mismo atlas para js/contorno.js
ST.plan = plan; ST.idx = bldIdx;
ST.rebuild = () => { for (const k of [...chunks.keys()]) free(k); };
console.info('[arch] listo', { edificios: SB.bld.length, cornisas: ST.cornices, azoteas: ST.roofs });
}
