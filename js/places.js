// STYLEBOLT: IQUIQUE · Lugares v1.6
// Mi casa (edificio genérico en sector Héroes, frente al Homecenter), Homecenter, y 3 gimnasios ficticios con interior:
// Hierro Norte Gym (centro), Pulso Cavancha Fitness (costanera) y Box Dragón (al pie del Dragón).
// Todos se pueden recorrer por dentro, tienen recepción, máquinas y gente entrenando, y se entrenan con un minijuego de ritmo.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const ready = () => new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const SB = await ready();
await new Promise(r => { const w = () => { if (SB.nico && SB.combat && SB.fighter && SB.GYM.x && SB.mapRoads.length) r(); else setTimeout(w, 200); }; w(); });
const { THREE, scene, player: P } = SB; const C = SB.combat, FI = SB.fighter;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const St = () => { const s = C.stats(); s.gyms = s.gyms || {}; s.home = s.home || {}; return s; };

/* ---------- constructor de edificios (geometría combinada = pocas llamadas de dibujo) ---------- */
const VMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .05 });
const GLASS = new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: .08, metalness: .6, transparent: true, opacity: .45, depthWrite: false });
const LIGHT = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
const tmpC = new THREE.Color();
class Kit {
  constructor() { this.parts = { shell: [], roof: [], int: [] }; this.glass = []; this.light = []; this.group = new THREE.Group(); scene.add(this.group); }
  box(w, h, d, x, y, z, c, layer = 'int', ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); this._col(g, c); this.parts[layer].push(g);
  }
  cyl(r1, r2, h, x, y, z, c, layer = 'int', rx = 0, rz = 0, seg = 10) {
    const g = new THREE.CylinderGeometry(r1, r2, h, seg); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); this._col(g, c); this.parts[layer].push(g);
  }
  _col(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); tmpC.set(c); for (let i = 0; i < n; i++) { a[i * 3] = tmpC.r; a[i * 3 + 1] = tmpC.g; a[i * 3 + 2] = tmpC.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.index) { const ng = g.toNonIndexed(); g.copy(ng); } }
  glassBox(w, h, d, x, y, z, layer = 'shell') { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), GLASS); m.position.set(x, y, z); (layer === 'roof' ? (this.roofExtra = this.roofExtra || []) : this.glass).push(m); this.group.add(m); return m; }
  panel(w, d, x, y, z) { const g = new THREE.BoxGeometry(w, .05, d); g.translate(x, y, z); this.light.push(g); }
  finish() {
    this.mesh = {};
    for (const k of ['shell', 'roof', 'int']) { if (!this.parts[k].length) continue; const m = new THREE.Mesh(mergeGeometries(this.parts[k]), VMAT); m.castShadow = k !== 'int'; m.receiveShadow = true; this.group.add(m); this.mesh[k] = m; }
    if (this.light.length) { const m = new THREE.Mesh(mergeGeometries(this.light), LIGHT); this.group.add(m); this.mesh.light = m; }
    this.parts = null; return this;
  }
}
// muro con huecos (puertas/ventanas) a lo largo de x o z
function wall(K, axis, a0, a1, c, y0, h, th, gaps, col, layer = 'shell', collide = true) {
  // gaps: [[desde,hasta],...] en la coordenada del eje
  let cur = a0; const segs = []; for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) { if (g0 > cur) segs.push([cur, g0]); cur = Math.max(cur, g1); } if (cur < a1) segs.push([cur, a1]);
  for (const [s0, s1] of segs) { const L = s1 - s0, m = (s0 + s1) / 2; if (L < .05) continue;
    if (axis === 'x') { K.box(L, h, th, m, y0 + h / 2, c, col, layer); if (collide) SB.addColC(m, c, L, th + .2); }
    else { K.box(th, h, L, c, y0 + h / 2, m, col, layer); if (collide) SB.addColC(c, m, th + .2, L); } }
  // dinteles sobre los huecos
  for (const [g0, g1] of gaps) { const L = g1 - g0, m = (g0 + g1) / 2, dh = h - 2.4; if (dh <= .05) continue;
    if (axis === 'x') K.box(L, dh, th, m, y0 + 2.4 + dh / 2, c, col, layer); else K.box(th, dh, L, c, y0 + 2.4 + dh / 2, m, col, layer); }
}
const floorY = (x0, x1, z0, z1) => { let y = -1e9; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) y = Math.max(y, SB.groundAt(x, z)); return y + .25; };
function signTex(lines, bg = '#141414', fg = '#ffffff', w = 1024, h = 256, font = 'Anton,Impact,sans-serif') {
  return SB.canvasTex(w, h, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    const n = lines.length; lines.forEach((l, i) => { const big = i === 0; c.font = (big ? '400 ' + Math.round(H * (n > 1 ? .5 : .7)) + 'px ' + font : '600 ' + Math.round(H * .22) + 'px "Barlow Condensed",sans-serif'); c.fillText(l, W / 2, n > 1 ? (big ? H * .4 : H * .82) : H / 2); }); });
}
function sign(tex, w, h, x, y, z, ry, group) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; (group || scene).add(m); return m; }

/* ---------- equipamiento ---------- */
const K0 = 0x161618, GR = 0x3c3f44, ST = 0xa9adb3, RD = 0xb3262a, RUB = 0x26282c;
const EQ = {
  treadmill(K, x, z, y, ry = 0) { const r = (dx, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), z - dx * Math.sin(ry) + dz * Math.cos(ry)];
    const [a, b] = r(0, 0); K.box(.85, .22, 2.0, a, y + .11, b, K0, 'int', ry); K.box(.6, .03, 1.7, a, y + .235, b, 0x2a2a2a, 'int', ry);
    for (const s of [-1, 1]) { const [p, q] = r(s * .38, -.85); K.box(.06, 1.25, .06, p, y + .7, q, GR, 'int', ry); }
    const [c1, c2] = r(0, -.88); K.box(.85, .3, .18, c1, y + 1.35, c2, 0x222428, 'int', ry); },
  bike(K, x, z, y, ry = 0) { const r = (dx, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), z - dx * Math.sin(ry) + dz * Math.cos(ry)];
    const [a, b] = r(0, 0); K.box(.5, .08, 1.1, a, y + .04, b, K0, 'int', ry); K.box(.12, .8, .12, a, y + .45, b, GR, 'int', ry);
    const [s1, s2] = r(0, .25); K.box(.28, .08, .34, s1, y + .95, s2, K0, 'int', ry); const [h1, h2] = r(0, -.42); K.box(.1, 1.0, .1, h1, y + .55, h2, GR, 'int', ry); K.box(.5, .06, .1, h1, y + 1.05, h2, K0, 'int', ry);
    const [f1, f2] = r(0, -.5); K.cyl(.24, .24, .1, f1, y + .3, f2, RD, 'int', 0, Math.PI / 2, 14); },
  rack(K, x, z, y, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry);
    for (const dx of [-.6, .6]) for (const dz of [-.55, .55]) K.box(.08, 2.3, .08, x + dx * c + dz * s, y + 1.15, z - dx * s + dz * c, ST);
    K.box(1.4, .06, .06, x, y + 2.3, z, ST, 'int', ry); K.box(1.9, .04, .04, x - .0 * c, y + 1.45, z, 0xcfd2d6, 'int', ry);
    for (const sd of [-.85, .85]) K.cyl(.22, .22, .06, x + sd * c, y + 1.45, z - sd * s, K0, 'int', 0, Math.PI / 2, 14);
    K.box(1.6, .03, 1.6, x, y + .015, z, 0x2b2016, 'int', ry); },
  bench(K, x, z, y, ry = 0) { K.box(.32, .1, 1.2, x, y + .45, z, K0, 'int', ry); K.box(.08, .4, .08, x, y + .2, z, GR, 'int', ry);
    const c = Math.cos(ry), s = Math.sin(ry); for (const dz of [-.5, .5]) K.box(.4, .06, .08, x + dz * s, y + .05, z + dz * c, GR, 'int', ry); },
  dumbbells(K, x, z, y, ry = 0, n = 8) { const c = Math.cos(ry), s = Math.sin(ry); K.box(.45, .5, n * .32 + .2, x, y + .25, z, GR, 'int', ry); K.box(.45, .04, n * .32 + .2, x, y + .52, z, ST, 'int', ry);
    for (let i = 0; i < n; i++) { const dz = -n * .16 + .16 + i * .32; for (const hh of [.6, .32]) K.cyl(.07 + i * .004, .07 + i * .004, .36, x + dz * s, y + hh, z + dz * c, K0, 'int', 0, Math.PI / 2, 8); } },
  machine(K, x, z, y, ry = 0, col = RD) { const c = Math.cos(ry), s = Math.sin(ry); K.box(1.1, .08, 1.6, x, y + .04, z, K0, 'int', ry);
    for (const dx of [-.45, .45]) K.box(.1, 2.1, .1, x + dx * c - .6 * s, y + 1.05, z - dx * s - .6 * c, col);
    K.box(1.0, .1, .1, x - .6 * s, y + 2.1, z - .6 * c, col, 'int', ry); K.box(.36, 1.0, .2, x - .6 * s, y + .6, z - .6 * c, K0, 'int', ry); K.box(.42, .1, .5, x + .2 * s, y + .5, z + .2 * c, K0, 'int', ry); K.box(.42, .7, .1, x + .5 * s, y + .85, z + .5 * c, K0, 'int', ry); },
  rower(K, x, z, y, ry = 0) { K.box(.3, .12, 2.2, x, y + .2, z, GR, 'int', ry); const c = Math.cos(ry), s = Math.sin(ry); K.cyl(.28, .28, .14, x - 1.0 * s, y + .4, z - 1.0 * c, K0, 'int', 0, Math.PI / 2, 14); K.box(.3, .08, .3, x + .3 * s, y + .33, z + .3 * c, K0, 'int', ry); },
  kettle(K, x, z, y, n = 6) { for (let i = 0; i < n; i++) { const xx = x + (i % 3) * .45, zz = z + Math.floor(i / 3) * .45; K.cyl(.13 + i * .01, .15 + i * .01, .26, xx, y + .13, zz, K0, 'int'); K.box(.18, .1, .04, xx, y + .32, zz, K0); } },
  plyo(K, x, z, y) { K.box(.75, .6, .6, x, y + .3, z, 0x8a6a48); K.box(.75, .45, .6, x + .9, y + .225, z, 0x8a6a48); },
  desk(K, x, z, y, ry = 0, col = 0xf2f2f2) { K.box(2.6, 1.1, .7, x, y + .55, z, col, 'int', ry); K.box(2.7, .06, .8, x, y + 1.13, z, K0, 'int', ry); },
  lockers(K, x, z, y, ry = 0, n = 5, col = 0x52606e) { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const d = -n * .25 + .25 + i * .5; K.box(.46, 1.9, .5, x + d * c, y + .95, z - d * s, i % 2 ? col : 0x5c6b7a, 'int', ry); } },
  mirror(K, x, z, y, w, ry = 0) { K.box(w, 2.0, .04, x, y + 1.4, z, 0xc9dbe6, 'int', ry); },
  plant(K, x, z, y) { K.cyl(.22, .17, .45, x, y + .22, z, 0x6b4a32); K.box(.5, .7, .5, x, y + .8, z, 0x2f6b3a); },
  sofa(K, x, z, y, ry = 0, col = 0x3a3d44) { const c = Math.cos(ry), s = Math.sin(ry); K.box(2.2, .45, .9, x, y + .22, z, col, 'int', ry); K.box(2.2, .5, .2, x + .4 * s, y + .65, z + .4 * c, col, 'int', ry); for (const d of [-1.05, 1.05]) K.box(.2, .6, .9, x + d * c, y + .3, z - d * s, col, 'int', ry); },
};

/* ---------- gente entrenando ---------- */
const SKIN = [0x8e5c40, 0xc08a68, 0x6e4630, 0xd2a07e, 0xa8714f], HAIR = [0x111111, 0x2a1a10, 0x4a3220, 0x0c0c0c];
const people = [];
function person(x, z, y, face, role, top, bottom = 0x1f1f1f) {
  const F = FI.buildFighter({ skin: pick(SKIN), top, bottom, shoe: pick([0xf2f2f2, 0x111111, 0x3a7bd5]), hair: pick(HAIR) });
  scene.add(F.root); const p = { F, x, z, y, face, role, ph: Math.random() * 6 }; people.push(p); return p;
}
function animPeople(t, dt, px, pz) {
  for (const p of people) { const near = Math.hypot(px - p.x, pz - p.z) < 70; p.F.root.visible = near; if (!near) continue;
    const F = p.F; F.root.position.set(p.x, p.y, p.z); F.root.rotation.set(0, p.face, 0);
    if (p.role === 'run') { FI.poseWalk(F, 4.2, dt); F.root.position.y = p.y + .24; }
    else if (p.role === 'walk') { FI.poseWalk(F, 1.6, dt); F.root.position.y = p.y + .24; }
    else if (p.role === 'bike') { FI.poseWalk(F, 0, dt); const a = t * 5 + p.ph; F.hips.position.y = .72; F.lL.th.rotation.x = -1.3 + Math.sin(a) * .35; F.lR.th.rotation.x = -1.3 - Math.sin(a) * .35; F.lL.kn.rotation.x = 1.3 + Math.cos(a) * .3; F.lR.kn.rotation.x = 1.3 - Math.cos(a) * .3; F.spine.rotation.x = .35; F.aL.sh.rotation.x = -1.0; F.aR.sh.rotation.x = -1.0; }
    else if (p.role === 'press') { FI.poseWalk(F, 0, dt); const k = (Math.sin(t * 1.6 + p.ph) + 1) / 2; F.aL.sh.rotation.z = -.3; F.aR.sh.rotation.z = .3; F.aL.sh.rotation.x = -3.0 + k * .9; F.aR.sh.rotation.x = -3.0 + k * .9; F.aL.el.rotation.x = -k * 1.4; F.aR.el.rotation.x = -k * 1.4; }
    else if (p.role === 'squat') { FI.poseWalk(F, 0, dt); const k = (Math.sin(t * 1.4 + p.ph) + 1) / 2; F.hips.position.y = 1 - k * .42; F.lL.th.rotation.x = F.lR.th.rotation.x = -k * 1.3; F.lL.kn.rotation.x = F.lR.kn.rotation.x = k * 1.9; F.spine.rotation.x = k * .4; F.aL.sh.rotation.x = F.aR.sh.rotation.x = -2.6; F.aL.el.rotation.x = F.aR.el.rotation.x = -1.8; }
    else if (p.role === 'curl') { FI.poseWalk(F, 0, dt); const k = (Math.sin(t * 2.2 + p.ph) + 1) / 2; F.aL.el.rotation.x = -k * 2.2; F.aR.el.rotation.x = -(1 - k) * 2.2; }
    else if (p.role === 'desk') { FI.poseWalk(F, 0, dt); F.aR.sh.rotation.x = -.4 + Math.sin(t * 1.3 + p.ph) * .15; F.head.rotation.y = Math.sin(t * .6 + p.ph) * .4; }
    else if (p.role === 'swing') { FI.poseWalk(F, 0, dt); const k = Math.sin(t * 3 + p.ph); F.hips.position.y = .9 + k * .06; F.spine.rotation.x = .3 - k * .5; F.aL.sh.rotation.x = F.aR.sh.rotation.x = -1.2 - k * 1.0; }
    else FI.poseWalk(F, 0, dt); }
}

/* ---------- registro de lugares ---------- */
const PLACES = [];
function place(o) { o.inside = () => P.x > o.x0 && P.x < o.x1 && P.z > o.z0 && P.z < o.z1 && Math.abs(P.y - o.fy) < 2.8; PLACES.push(o);
  if (o.poi) SB.POIS.push(o.poi); return o; }

/* ======================= MI CASA + HOMECENTER (sector Héroes) ======================= */
const HZ = 2700; const heroes = SB.mapRoads.find(r => r.name === 'Av. Héroes de la Concepción');
const hxAt = z => { if (!heroes) return SB.cityEast(z) + 16; let b = heroes.pts[0]; for (const p of heroes.pts) if (Math.abs(p[1] - z) < Math.abs(b[1] - z)) b = p; return b[0]; };
const AVX = hxAt(HZ);
{ // edificio de departamentos genérico (4 pisos); el departamento de Goku está en el primer piso
  const X1 = AVX - 22, X0 = X1 - 20, Z0 = HZ - 15, Z1 = HZ + 15, cx = (X0 + X1) / 2, fy = floorY(X0 - 2, X1 + 2, Z0 - 2, Z1 + 2), H1 = 3.2, K = new Kit();
  SB.platforms.push({ x0: X0 - 3, x1: X1 + 9, z0: Z0 - 3, z1: Z1 + 3, y: fy });
  K.box(X1 - X0 + 12, 1.2, Z1 - Z0 + 6, cx + 3, fy - .6, HZ, 0x9b968c, 'shell'); // terreno nivelado y vereda
  K.box(X1 - X0, .05, Z1 - Z0, cx, fy + .03, HZ, 0xb89a74, 'int'); // piso flotante
  const WC = 0xe9e2d4, TR = 0x6f7b86;
  wall(K, 'x', X0, X1, Z0, fy, H1, .25, [[X0 + 4, X0 + 6], [X0 + 13, X0 + 15]], WC);
  wall(K, 'x', X0, X1, Z1, fy, H1, .25, [[X0 + 4, X0 + 6], [X0 + 13, X0 + 15]], WC);
  wall(K, 'z', Z0, Z1, X0, fy, H1, .25, [[HZ - 6, HZ - 4], [HZ + 4, HZ + 6]], WC);
  wall(K, 'z', Z0, Z1, X1, fy, H1, .25, [[HZ - 1.1, HZ + 1.1], [Z0 + 3, Z0 + 6], [Z1 - 6, Z1 - 3]], WC); // puerta al oriente (Av. Héroes)
  // tabiques interiores: dormitorio (norponiente) y cocina (surponiente)
  wall(K, 'z', Z0, HZ - 3, X0 + 9, fy, H1 - .2, .12, [[Z0 + 7, Z0 + 9]], 0xf4efe6, 'int');
  wall(K, 'x', X0, X0 + 9, HZ - 3, fy, H1 - .2, .12, [], 0xf4efe6, 'int');
  // vidrios de ventanas
  for (const xx of [X0 + 5, X0 + 14]) for (const zz of [Z0, Z1]) K.glassBox(2, 1.6, .06, xx, fy + 1.4, zz);
  for (const zz of [HZ - 5, HZ + 5]) K.glassBox(.06, 1.6, 2, X0, fy + 1.4, zz);
  for (const zz of [Z0 + 4.5, Z1 - 4.5]) K.glassBox(.06, 1.6, 3, X1, fy + 1.4, zz);
  // pisos superiores + techo (se ocultan adentro)
  K.box(X1 - X0 + .4, .3, Z1 - Z0 + .4, cx, fy + H1 + .15, HZ, 0xd8d2c6, 'roof');
  for (let f = 1; f < 4; f++) { const y = fy + H1 * f + .3; K.box(X1 - X0, H1 - .3, Z1 - Z0, cx, y + (H1 - .3) / 2, HZ, f % 2 ? 0xece5d7 : 0xe4dccc, 'roof');
    for (const zz of [Z0 + 4, HZ, Z1 - 4]) { K.box(1.6, .1, 3.2, X1 + .8, y + .05, zz, 0xd0d0d0, 'roof'); K.box(.06, 1.0, 3.2, X1 + 1.6, y + .55, zz, 0x8fb0c0, 'roof'); K.box(.04, 1.5, 2.6, X1 + .03, y + 1.3, zz, 0x6f8fa3, 'roof'); }
    for (const xx of [X0 + 5, X0 + 14]) for (const zz of [Z0 - .03, Z1 + .03]) K.box(2, 1.5, .04, xx, y + 1.3, zz, 0x6f8fa3, 'roof'); }
  K.box(X1 - X0 + .6, .5, Z1 - Z0 + .6, cx, fy + H1 * 4 + .25, HZ, 0xcfc8ba, 'roof'); K.box(3, 2, 3, cx - 4, fy + H1 * 4 + 1.5, HZ + 6, 0xbdb6a8, 'roof');
  // reja y jardín del frente, estacionamiento
  for (const zz of [Z0 - 1.5, Z1 + 1.5]) { K.box(8, 1.2, .1, X1 + 4, fy + .6, zz, TR, 'shell'); SB.addColC(X1 + 4, zz, 8, .3); }
  K.box(3, .3, 6, X1 + 2, fy + .15, Z0 + 5, 0x4f7a3d, 'shell'); EQ.plant(K, X1 + 2, Z0 + 3, fy + .3); EQ.plant(K, X1 + 2, Z0 + 7, fy + .3);
  for (const zz of [HZ + 6, HZ + 10]) K.box(.12, .02, 5, X1 + 5.5, fy + .04, zz - 2.5, 0xf2f2f2, 'shell');
  // living
  EQ.sofa(K, X1 - 6, HZ + 2, fy, Math.PI); K.box(3.2, .02, 2.4, X1 - 6, fy + .06, HZ + .2, 0x8a7458); K.box(1.1, .4, .6, X1 - 6, fy + .2, HZ + .2, 0x5a4636);
  K.box(2.4, .5, .45, X1 - 6, fy + .25, HZ - 3.3, 0x2a2a2a); const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9 * (SB.LOGO_IMG ? SB.LOGO_IMG.height / SB.LOGO_IMG.width : .46)), new THREE.MeshBasicMaterial({ map: SB.LOGO, transparent: true }));
  K.box(2.0, 1.15, .06, X1 - 6, fy + 1.15, HZ - 3.42, 0x0c0c0c); tv.position.set(X1 - 6, fy + 1.15, HZ - 3.38); K.group.add(tv);
  EQ.plant(K, X1 - 1, HZ - 3, fy);
  // rincón de entrenamiento en casa
  K.box(2.2, .03, 1.6, X1 - 2, fy + .05, Z1 - 3, 0x1b1b1e); EQ.dumbbells(K, X1 - 3.6, Z1 - 1.2, fy, Math.PI / 2, 4);
  // cocina (surponiente)
  K.box(.7, .92, 6, X0 + .6, fy + .46, Z1 - 6, 0xf2f2f2); K.box(.72, .05, 6, X0 + .6, fy + .94, Z1 - 6, 0x333333); K.box(.75, 1.9, .75, X0 + .6, fy + .95, Z1 - 1.5, 0xdadada);
  K.box(1.4, .76, .9, X0 + 5, fy + .38, Z1 - 6, 0x8a6a48); for (const d of [-.6, .6]) K.box(.45, .45, .45, X0 + 5 + d, fy + .23, Z1 - 7, 0x5a4636);
  // dormitorio (norponiente)
  K.box(1.8, .5, 2.2, X0 + 3, fy + .25, Z0 + 2.2, 0xf4f4f4); K.box(1.8, .2, .8, X0 + 3, fy + .55, Z0 + 1.3, 0xe8e8e8); K.box(1.8, .9, .1, X0 + 3, fy + .7, Z0 + 1.05, 0x5a4636);
  K.box(1.8, .06, 1.4, X0 + 3, fy + .53, Z0 + 2.6, 0x1b1b1e); K.box(.5, .5, .5, X0 + 4.4, fy + .25, Z0 + 1.2, 0x8a6a48); K.box(2.2, 2.2, .6, X0 + 7.4, fy + 1.1, Z0 + .45, 0xd8cfc0);
  for (const [x, z] of [[X1 - 6, HZ], [X0 + 4, Z0 + 4], [X0 + 4, Z1 - 5]]) K.panel(1.2, 1.2, x, fy + H1 - .05, z);
  K.finish();
  const sg = sign(signTex(['EDIFICIO LOS HÉROES', 'Av. Héroes de la Concepción'], '#2d3440', '#f2f2f2', 1024, 220), 6, 1.3, X1 + .15, fy + H1 + .9, HZ, Math.PI / 2, K.group);
  const own = SB.spawnCar(X1 + 5.5, HZ + 8, 0, 'suv', 0x161616, 0xf2f2f2, { own: true });
  const H = place({ id: 'home', name: 'Mi casa', x0: X0, x1: X1, z0: Z0, z1: Z1, fy, K, poi: { n: 'Mi casa', x: X1 + 4, z: HZ, c: '#ffffff', i: '⌂', home: true },
    acts: [
      { x: X0 + 3, z: Z0 + 2.4, r: 2.2, label: 'Dormir y guardar', run: sleep },
      { x: X0 + .9, z: Z1 - 1.5, r: 1.8, label: 'Comer algo del refri', run: () => { P.hp = Math.min(100, (P.hp || 100) + 35); P.stam = 1; SB.showZone('Batido de proteína y fruta', 'Salud +35 · energía al máximo'); } },
      { x: X1 - 6, z: HZ + 1.2, r: 2, label: 'Ver tele', run: () => SB.showZone(pick(['Noticias: camanchaca hasta el mediodía', 'Deportes: Dragón Celeste juega el domingo', 'Pronóstico: viento sur en Playa Brava, buenas olas', 'Ofertas en ZOFRI este fin de semana']), 'Canal regional') },
      { x: X1 - 2, z: Z1 - 3, r: 1.8, label: 'Entrenar en casa', run: () => exercise('casa', 'Rutina en casa', { str: .5, res: .5 }) },
    ] });
  SB.home = { x: X1 + 3, z: HZ, face: -Math.PI / 2, car: own, place: H };
}
function sleep() {
  const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .8s;z-index:50;pointer-events:none'; document.body.appendChild(f);
  requestAnimationFrame(() => f.style.opacity = 1);
  setTimeout(() => { if (SB.setClock) SB.setClock(7.5); else SB.setTime(1); P.hp = 100; P.stam = 1; St().home.spawn = true; SB.save && SB.save(); SB.showZone('Buenos días, '+(SB.getLook?SB.getLook().name:'Goku')+' · 07:30', 'Dormiste bien · partida guardada · despertarás en casa'); f.style.opacity = 0; setTimeout(() => f.remove(), 900); }, 1000);
}
{ // Homecenter (tienda genérica de construcción y hogar) frente a la casa
  const X0 = AVX + 60, X1 = X0 + 80, Z0 = HZ - 50, Z1 = HZ + 50, fy = floorY(AVX + 10, X1, Z0, Z1), K = new Kit();
  SB.platforms.push({ x0: AVX + 10, x1: X1 + 2, z0: Z0 - 2, z1: Z1 + 2, y: fy });
  K.box(X1 - AVX - 10, 1.4, Z1 - Z0 + 4, (AVX + 10 + X1) / 2, fy - .7, HZ, 0x55575c, 'shell');
  for (let i = 0; i < 14; i++) K.box(.15, .02, 5, AVX + 18 + i * 3, fy + .02, Z0 + 12, 0xf2f2f2, 'shell'), K.box(.15, .02, 5, AVX + 18 + i * 3, fy + .02, Z1 - 12, 0xf2f2f2, 'shell');
  K.box(X1 - X0, 11, Z1 - Z0, (X0 + X1) / 2, fy + 5.5, HZ, 0xd9d4c8, 'shell'); SB.addColC((X0 + X1) / 2, HZ, X1 - X0, Z1 - Z0);
  K.box(.3, 2.2, Z1 - Z0, X0 - .15, fy + 9.6, HZ, 0x1f3f7a, 'shell'); K.box(.4, 3.6, 16, X0 - .2, fy + 1.8, HZ, 0x2d3440, 'shell'); K.box(.1, 3.2, 14, X0 - .45, fy + 1.6, HZ, 0x9fc3d6, 'shell');
  K.box(6, .3, 40, X0 - 3, fy + 4, HZ, 0xcfcfcf, 'shell'); for (const z of [HZ - 18, HZ - 6, HZ + 6, HZ + 18]) K.box(.25, 4, .25, X0 - 5.6, fy + 2, z, 0x9a9a9a, 'shell');
  K.finish(); sign(signTex(['HOMECENTER', 'Construcción · Hogar · Jardín'], '#1f3f7a', '#ffffff', 1024, 220), 22, 4.6, X0 - .35, fy + 8.6, HZ, -Math.PI / 2);
  for (const [z, m, c] of [[Z0 + 12, 'pickup', 0xe8e8e8], [Z1 - 12, 'sedan', 0x9a9da2]]) SB.spawnCar(AVX + 27, z, Math.PI / 2, m, c, 0x222222);
  SB.POIS.push({ n: 'Homecenter (Héroes)', x: X0 - 8, z: HZ, c: '#4f7ad8', i: 'H' });
}

/* ======================= GIMNASIOS ======================= */
const GYMS = {};
function gymBase(o) {
  const { id, name, X0, X1, Z0, Z1, fy, door, wallC, floorC, K } = o; const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, H = o.h || 4.6;
  K.box(X1 - X0, .05, Z1 - Z0, cx, fy + .03, cz, floorC, 'int');
  const gx = door.side === 'x0' || door.side === 'x1', g = [[door.c - 1.6, door.c + 1.6]];
  wall(K, 'x', X0, X1, Z0, fy, H, .3, door.side === 'z0' ? g.concat(o.winZ0 || []) : (o.winZ0 || []), wallC);
  wall(K, 'x', X0, X1, Z1, fy, H, .3, door.side === 'z1' ? g.concat(o.winZ1 || []) : (o.winZ1 || []), wallC);
  wall(K, 'z', Z0, Z1, X0, fy, H, .3, door.side === 'x0' ? g.concat(o.winX0 || []) : (o.winX0 || []), wallC);
  wall(K, 'z', Z0, Z1, X1, fy, H, .3, door.side === 'x1' ? g.concat(o.winX1 || []) : (o.winX1 || []), wallC);
  K.box(X1 - X0 + .6, .35, Z1 - Z0 + .6, cx, fy + H + .17, cz, o.roofC || 0x2a2c30, 'roof');
  for (let x = X0 + 3; x < X1 - 2; x += 5) for (let z = Z0 + 3; z < Z1 - 2; z += 5) K.panel(1.6, .5, x, fy + H - .05, z);
  return { cx, cz, H };
}
// puerta automática de vidrio (se abre al acercarse)
const doors = [];
function autoDoor(group, x, z, fy, along, col = 0x9fc3d6) {
  const mk = s => { const m = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? 1.55 : .06, 2.3, along === 'x' ? .06 : 1.55), GLASS); m.position.set(x + (along === 'x' ? s * .8 : 0), fy + 1.15, z + (along === 'z' ? s * .8 : 0)); group.add(m); return m; };
  doors.push({ x, z, along, a: mk(-1), b: mk(1), o: 0 });
}

{ // HIERRO NORTE GYM — centro, fierro pesado
  const [bx, bz] = SB.RESV.hierro; const b = SB.blocks.get(Math.round(bx / 100) + ',' + Math.round(bz / 100)); const fy = b ? b.top : floorY(bx - 30, bx + 30, bz - 30, bz + 30);
  const X0 = bx - 24, X1 = bx + 24, Z0 = bz - 38, Z1 = bz - 4, K = new Kit();
  const g = gymBase({ id: 'hierro', X0, X1, Z0, Z1, fy, K, door: { side: 'z0', c: bx }, wallC: 0x6a6e75, floorC: 0x33353a, roofC: 0x1b1c1f, winZ0: [[X0 + 4, X0 + 12], [X1 - 12, X1 - 4]], h: 5 });
  for (const xx of [X0 + 8, X1 - 8]) K.glassBox(8, 2.6, .06, xx, fy + 1.3, Z0);
  K.box(14, 2.2, .3, bx, fy + 6.2, Z0 - .2, 0x111111, 'shell');
  // estacionamiento de la manzana
  K.box(86, .02, 40, bx, fy + .01, bz + 22, 0x3b3d42, 'shell'); for (let i = 0; i < 12; i++) K.box(.15, .02, 5, bx - 33 + i * 6, fy + .03, bz + 12, 0xf2f2f2, 'shell');
  // interior
  EQ.desk(K, bx + 6, Z0 + 3.2, fy, 0, 0x2b2d31); EQ.lockers(K, X1 - .5, Z0 + 6, fy, Math.PI / 2, 7);
  for (let i = 0; i < 4; i++) EQ.rack(K, X0 + 4 + i * 4, Z1 - 4, fy, 0);
  for (let i = 0; i < 4; i++) EQ.bench(K, X0 + 4 + i * 4, Z1 - 4, fy + .0, 0);
  EQ.dumbbells(K, X0 + .8, (Z0 + Z1) / 2, fy, Math.PI / 2, 12); EQ.mirror(K, X0 + .2, (Z0 + Z1) / 2, fy, 10, Math.PI / 2);
  for (let i = 0; i < 4; i++) EQ.machine(K, X1 - 4 - i * 4.2, (Z0 + Z1) / 2 + 2, fy, Math.PI, 0xb3262a);
  for (let i = 0; i < 3; i++) EQ.treadmill(K, X0 + 5 + i * 1.4, Z0 + 4, fy, Math.PI);
  K.box(10, .03, 8, bx + 2, fy + .06, Z1 - 12, RUB); EQ.plant(K, bx - 3, Z0 + 1.5, fy);
  K.finish();
  sign(signTex(['HIERRO NORTE GYM', 'PESAS · POWERLIFTING · DESDE 1998'], '#111111', '#ffffff', 1024, 220), 13, 2.0, bx, fy + 6.2, Z0 - .4, Math.PI, K.group);
  autoDoor(K.group, bx, Z0, fy, 'x');
  const sh = [0x222222, 0x8a1e1e, 0x444444, 0x2d5e8c, 0x111111];
  person(X0 + 4, Z1 - 4, fy, 0, 'squat', pick(sh)); person(X0 + 12, Z1 - 4, fy, 0, 'squat', pick(sh)); person(X0 + 2.2, (Z0 + Z1) / 2 + 1, fy, -Math.PI / 2, 'curl', pick(sh)); person(X0 + 2.2, (Z0 + Z1) / 2 - 1.5, fy, -Math.PI / 2, 'curl', pick(sh));
  person(X1 - 4, (Z0 + Z1) / 2 + 2.3, fy, 0, 'press', pick(sh)); person(X0 + 5, Z0 + 4, fy, 0, 'run', pick(sh)); person(bx + 6, Z0 + 4.2, fy, Math.PI, 'desk', 0x111111);
  GYMS.hierro = place({ id: 'hierro', name: 'Hierro Norte Gym', price: 400, x0: X0, x1: X1, z0: Z0, z1: Z1, fy, K, poi: { n: 'Hierro Norte Gym', x: bx, z: Z0 - 6, c: '#d8d8d8', i: 'G' },
    acts: [{ x: bx + 6, z: Z0 + 4.4, r: 2.2, label: 'Recepción', run: () => reception('hierro') },
      ...[0, 1, 2, 3].map(i => ({ x: X0 + 4 + i * 4, z: Z1 - 5.6, r: 1.6, label: 'Sentadilla en rack', run: () => exercise('hierro', 'Sentadilla con barra', { str: 1 }) })),
      { x: X0 + 2.2, z: (Z0 + Z1) / 2, r: 2, label: 'Mancuernas', run: () => exercise('hierro', 'Curl y press con mancuernas', { str: .8, tec: .2 }) },
      ...[0, 1, 2, 3].map(i => ({ x: X1 - 4 - i * 4.2, z: (Z0 + Z1) / 2 + 3.2, r: 1.6, label: 'Máquina de poleas', run: () => exercise('hierro', 'Máquina de poleas', { str: .9 }) })),
      ...[0, 1, 2].map(i => ({ x: X0 + 5 + i * 1.4, z: Z0 + 5.6, r: 1, label: 'Trotadora', run: () => exercise('hierro', 'Trotadora', { res: 1 }) }))] });
}
{ // PULSO CAVANCHA FITNESS — moderno, cardio frente a la playa
  const [bx, bz] = SB.RESV.pulso; const b = SB.blocks.get(Math.round(bx / 100) + ',' + Math.round(bz / 100)); const fy = b ? b.top : floorY(bx - 30, bx + 30, bz - 30, bz + 30);
  const X0 = bx - 38, X1 = bx + 8, Z0 = bz - 17, Z1 = bz + 17, K = new Kit();
  const g = gymBase({ id: 'pulso', X0, X1, Z0, Z1, fy, K, door: { side: 'x0', c: bz }, wallC: 0xf2f2f2, floorC: 0x8e9aa6, roofC: 0xe8e8e8, winX0: [[Z0 + 2, bz - 2.2], [bz + 2.2, Z1 - 2]], h: 5 });
  K.glassBox(.08, 4.2, bz - 2.2 - Z0 - 2, X0, fy + 2.4, (Z0 + 2 + bz - 2.2) / 2); K.glassBox(.08, 4.2, Z1 - 2 - bz - 2.2, X0, fy + 2.4, (bz + 2.2 + Z1 - 2) / 2);
  K.box(.4, .6, Z1 - Z0 + .4, X0 - .1, fy + 5.2, bz, 0x0fa3a3, 'shell');
  // segundo piso (vista al mar) como volumen
  K.box(X1 - X0, 4.6, Z1 - Z0, (X0 + X1) / 2, fy + 5.35 + 2.3, bz, 0xf4f4f4, 'roof'); K.box(.06, 3, Z1 - Z0 - 4, X0 - .05, fy + 7.6, bz, 0x6f8fa3, 'roof');
  // interior: fila de trotadoras mirando al mar, bicis, máquinas, sala de clases
  for (let i = 0; i < 8; i++) EQ.treadmill(K, X0 + 4, Z0 + 3 + i * 1.3 + (i > 3 ? 3.5 : 0), fy, -Math.PI / 2);
  for (let i = 0; i < 6; i++) EQ.bike(K, X0 + 8, Z0 + 3.5 + i * 1.6 + (i > 2 ? 3.5 : 0), fy, -Math.PI / 2);
  for (let i = 0; i < 4; i++) EQ.machine(K, X0 + 16 + i * 3.5, Z1 - 3, fy, Math.PI, 0x0fa3a3);
  EQ.dumbbells(K, X0 + 22, Z0 + .8, fy, 0, 10); EQ.mirror(K, X0 + 22, Z0 + .2, fy, 10, 0); EQ.bench(K, X0 + 20, Z0 + 4, fy, Math.PI / 2); EQ.bench(K, X0 + 24, Z0 + 4, fy, Math.PI / 2);
  EQ.desk(K, X1 - 5, bz, fy, Math.PI / 2, 0xffffff); EQ.lockers(K, X1 - .5, Z0 + 5, fy, Math.PI / 2, 6, 0x0fa3a3); EQ.plant(K, X0 + 2, Z0 + 1.5, fy); EQ.plant(K, X0 + 2, Z1 - 1.5, fy);
  K.finish();
  sign(signTex(['PULSO CAVANCHA', 'FITNESS · CARDIO · CLASES'], '#0fa3a3', '#ffffff', 1024, 220), 12, 2.4, X0 - .35, fy + 5.35 + 3.4, bz, -Math.PI / 2, K.group);
  autoDoor(K.group, X0, bz, fy, 'z');
  const sh = [0x0fa3a3, 0xf2f2f2, 0xe2574c, 0x3a7bd5, 0x222222, 0x8a4fa0];
  for (const i of [0, 2, 5, 7]) person(X0 + 4, Z0 + 3 + i * 1.3 + (i > 3 ? 3.5 : 0), fy, -Math.PI / 2, 'run', pick(sh));
  for (const i of [1, 4]) person(X0 + 8, Z0 + 3.5 + i * 1.6 + (i > 2 ? 3.5 : 0), fy, -Math.PI / 2, 'bike', pick(sh));
  person(X0 + 20, Z0 + 2.4, fy, Math.PI, 'curl', pick(sh)); person(X1 - 4.2, bz, fy, -Math.PI / 2, 'desk', 0x0fa3a3);
  GYMS.pulso = place({ id: 'pulso', name: 'Pulso Cavancha Fitness', price: 350, x0: X0, x1: X1, z0: Z0, z1: Z1, fy, K, poi: { n: 'Pulso Cavancha Fitness', x: X0 - 8, z: bz, c: '#0fa3a3', i: 'G' },
    acts: [{ x: X1 - 6.2, z: bz, r: 2.2, label: 'Recepción', run: () => reception('pulso') },
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: X0 + 4.2, z: Z0 + 3 + i * 1.3 + (i > 3 ? 3.5 : 0), r: .7, label: 'Trotadora con vista al mar', run: () => exercise('pulso', 'Trotadora', { res: 1 }) })),
      ...[0, 1, 2, 3, 4, 5].map(i => ({ x: X0 + 8.4, z: Z0 + 3.5 + i * 1.6 + (i > 2 ? 3.5 : 0), r: .8, label: 'Bicicleta', run: () => exercise('pulso', 'Bicicleta', { res: .8, str: .2 }) })),
      ...[0, 1, 2, 3].map(i => ({ x: X0 + 16 + i * 3.5, z: Z1 - 4.2, r: 1.5, label: 'Máquina', run: () => exercise('pulso', 'Circuito de máquinas', { str: .7, res: .3 }) }))] });
}
{ // BOX DRAGÓN — entrenamiento funcional al pie del cerro
  const Zc = 3050, ax = hxAt(Zc), X0 = ax + 22, X1 = X0 + 26, Z0 = Zc - 10, Z1 = Zc + 10, fy = floorY(ax + 10, X1 + 2, Z0 - 2, Z1 + 2), K = new Kit();
  SB.platforms.push({ x0: ax + 10, x1: X1 + 2, z0: Z0 - 4, z1: Z1 + 4, y: fy });
  K.box(X1 - ax - 10, 1.4, Z1 - Z0 + 8, (ax + 10 + X1) / 2, fy - .7, Zc, 0x7d6a55, 'shell');
  gymBase({ id: 'box', X0, X1, Z0, Z1, fy, K, door: { side: 'x0', c: Zc }, wallC: 0x9a8a78, floorC: 0x232427, roofC: 0x5a5148, h: 6 });
  // portón grande abierto (estilo bodega) + rig de dominadas
  const RX = X0 + 13; for (let i = 0; i < 5; i++) { K.box(.12, 3, .12, RX - 6 + i * 3, fy + 1.5, Zc - 4, 0x111111); K.box(.12, 3, .12, RX - 6 + i * 3, fy + 1.5, Zc - 2, 0x111111); K.box(.08, .08, 2, RX - 6 + i * 3, fy + 2.9, Zc - 3, 0x111111); }
  K.box(12.2, .1, .1, RX, fy + 2.4, Zc - 4, 0x111111); K.box(12.2, .1, .1, RX, fy + 2.4, Zc - 2, 0x111111);
  EQ.kettle(K, X0 + 3, Z1 - 2.5, fy, 6); EQ.plyo(K, X0 + 3, Zc + 2, fy); EQ.plyo(K, X0 + 3, Zc + 4, fy);
  for (let i = 0; i < 4; i++) EQ.rower(K, X1 - 3 - i * 1.6, Z1 - 2.5, fy, 0);
  K.cyl(1.0, 1.0, .45, X1 - 4, fy + .23, Zc, 0x1a1a1a, 'int', 0, 0, 16); // neumático
  K.box(3, .03, 6, X0 + 8, fy + .06, Zc + 4, RUB); EQ.desk(K, X1 - 2, Z0 + 2, fy, Math.PI / 2, 0x9a8a78);
  K.finish();
  sign(signTex(['BOX DRAGÓN', 'FUNCIONAL · CROSS TRAINING · HIIT'], '#c06a2a', '#ffffff', 1024, 220), 10, 2.2, X0 - .4, fy + 7.2, Zc, -Math.PI / 2, K.group);
  const sh = [0xc06a2a, 0x222222, 0xf2f2f2, 0x2fa36b];
  person(RX - 3, Zc - 3, fy, Math.PI / 2, 'press', pick(sh)); person(X0 + 4.5, Z1 - 2.5, fy, -Math.PI / 2, 'swing', pick(sh)); person(X0 + 4.5, Zc + 2, fy, -Math.PI / 2, 'squat', pick(sh)); person(X1 - 2.5, Z0 + 2, fy, -Math.PI / 2, 'desk', 0xc06a2a);
  GYMS.box = place({ id: 'box', name: 'Box Dragón', price: 300, x0: X0, x1: X1, z0: Z0, z1: Z1, fy, K, poi: { n: 'Box Dragón', x: X0 - 8, z: Zc, c: '#c06a2a', i: 'G' },
    acts: [{ x: X1 - 3.3, z: Z0 + 2, r: 2, label: 'Recepción', run: () => reception('box') },
      { x: RX, z: Zc - 3, r: 3, label: 'Dominadas en el rig', run: () => exercise('box', 'Dominadas', { str: .8, tec: .2 }) },
      { x: X0 + 4, z: Z1 - 2.5, r: 2, label: 'Kettlebell swing', run: () => exercise('box', 'Kettlebell swing', { str: .5, res: .5 }) },
      { x: X0 + 4.2, z: Zc + 3, r: 1.8, label: 'Saltos al cajón', run: () => exercise('box', 'Saltos al cajón', { res: .7, tec: .3 }) },
      ...[0, 1, 2, 3].map(i => ({ x: X1 - 3 - i * 1.6, z: Z1 - 4, r: .8, label: 'Remo', run: () => exercise('box', 'Remo', { res: .8, str: .2 }) }))] });
}
// Style Bolt y dojo arriba en la lista del GPS
for (const n of ['Dojo STYLE.BOLT', 'Stylebolt Fitness', 'Mi casa']) { const i = SB.POIS.findIndex(p => p.n === n); if (i > 0) SB.POIS.unshift(SB.POIS.splice(i, 1)[0]); }
{ const s = SB.POIS.find(p => p.n === 'Stylebolt Fitness'); if (s) s.n = 'Style.Bolt Focus Club'; }

/* ---------- recepción y membresías ---------- */
function reception(id) {
  const G = GYMS[id]; if (St().gyms[id]) { SB.showZone(G.name, 'Membresía activa · elige una máquina y presiona ' + (SB.TOUCH ? 'AUTO' : 'E')); return; }
  if (SB.MIS.money < G.price) { SB.showZone('Membresía: $' + G.price.toLocaleString('es-CL'), 'No te alcanza. Haz repartos o gana sparring en el dojo.'); return; }
  C.pay(-G.price); St().gyms[id] = true; SB.save && SB.save(); SB.showZone('¡Bienvenido a ' + G.name + '!', 'Membresía comprada · -$' + G.price.toLocaleString('es-CL'));
}

/* ---------- minijuego de ritmo para cualquier ejercicio ---------- */
const css = document.createElement('style'); css.textContent = `
#exr{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);background:rgba(10,10,14,.84);border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:12px 20px;color:#fff;text-align:center;display:none;min-width:240px;font:600 16px "Barlow Condensed",sans-serif}
#exr .k{font:400 54px/1.1 Anton,Impact,sans-serif}#exr .bar{height:8px;background:#333;border-radius:4px;overflow:hidden;margin-top:6px}#exr .bar i{display:block;height:100%;background:#fff;width:0}
#placeP{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(130px,env(safe-area-inset-top));background:rgba(10,10,14,.82);border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:8px 12px;color:#fff;font:500 15px/1.35 "Barlow Condensed",sans-serif;display:none;min-width:170px}
body.touch #placeP{top:auto;bottom:230px;font-size:13px}`;
document.head.appendChild(css);
const exr = document.createElement('div'); exr.id = 'exr'; exr.innerHTML = '<div class="t"></div><div class="k"></div><div class="bar"><i></i></div><div class="s"></div>'; document.getElementById('hud').appendChild(exr);
const panel = document.createElement('div'); panel.id = 'placeP'; document.getElementById('hud').appendChild(panel);
let EX = null;
function exercise(gymId, name, gain) {
  if (gymId !== 'casa' && gymId !== 'dojo' && !St().gyms[gymId]) { SB.showZone('Necesitas membresía', 'Pásate por la recepción de ' + GYMS[gymId].name); return; }
  if (P.stam !== undefined && P.stam < .1) { SB.showZone('Estás sin energía', 'Come algo o descansa un rato'); return; }
  EX = { name, gain, t: 0, dur: 20, score: 0, combo: 0, best: 0, want: null, win: 0, next: .8, x: P.x, z: P.z };
  P.moveMul = 0; exr.style.display = 'block'; exr.querySelector('.t').textContent = name.toUpperCase();
  SB.showZone(name, (SB.TOUCH ? 'Toca GOLPE o PATADA' : 'Presiona J o K') + ' cuando aparezca');
}
function press(k) { if (!EX || !EX.want) return; if (k === EX.want) { EX.combo++; EX.best = Math.max(EX.best, EX.combo); EX.score += 10 + EX.combo * 2; EX.flash = '¡Bien!'; } else { EX.combo = 0; EX.flash = 'Fallaste'; } EX.want = null; EX.next = rr(.3, .7); }
addEventListener('keydown', e => { if (!EX) return; if (e.code === 'KeyJ') press('J'); else if (e.code === 'KeyK') press('K'); else if (e.code === 'Escape') endEx(); }, true);
for (const [id, k] of [['bPunch', 'J'], ['bKick', 'K']]) { const el = document.getElementById(id); if (el) el.addEventListener('touchstart', () => press(k), { passive: true }); }
function endEx() { const T = EX; EX = null; P.moveMul = 1; exr.style.display = 'none'; const pts = Math.round(T.score / 10);
  const g = T.gain; const add = k => { const v = Math.round(pts * (g[k] || 0) * .5); const s = St(); s[k] = (s[k] || 0) + v; return v; };
  const a = add('str'), b = add('res'), c = add('tec'); P.stam = Math.max(0, (P.stam ?? 1) - .25); C.addXP(pts * 2, T.name); for (const f of (SB.HOOKS.ev || [])) f('gym', pts);
  SB.showZone(T.name + ': ' + T.score + ' pts', `Fuerza +${a} · Resistencia +${b}` + (c ? ` · Técnica +${c}` : '') + ' · mejor combo x' + T.best); SB.save && SB.save(); }
function updEx(dt) { const T = EX; T.t += dt; P.x = T.x; P.z = T.z;
  if (!T.want) { T.next -= dt; if (T.next <= 0) { T.want = Math.random() < .5 ? 'J' : 'K'; T.win = 1.1 - Math.min(.5, T.t / 50); } }
  else { T.win -= dt; if (T.win <= 0) { T.want = null; T.combo = 0; T.flash = 'Tarde'; T.next = .4; } }
  exr.querySelector('.k').textContent = T.want ? (SB.TOUCH ? (T.want === 'J' ? 'GOLPE' : 'PATADA') : T.want) : (T.flash || '');
  exr.querySelector('.bar i').style.width = (T.want ? clamp(T.win / 1.1, 0, 1) * 100 : 0) + '%';
  exr.querySelector('.s').textContent = Math.ceil(T.dur - T.t) + ' s · ' + T.score + ' pts · combo x' + T.combo;
  if (T.t >= T.dur) endEx(); }

/* ---------- interacción ---------- */
function current() { for (const p of PLACES) if (p.inside()) return p; return null; }
function nearAct(p) { let best = null, bd = 1e9; for (const a of p.acts) { const d = Math.hypot(P.x - a.x, P.z - a.z); if (d < a.r && d < bd) { bd = d; best = a; } } return best; }
SB.HOOKS.interact.push(() => { if (EX) { endEx(); return true; } const p = current(); if (!p) return false; const a = nearAct(p); if (!a) return false; a.run(); return true; });
SB.HOOKS.post.push((dt, carNear) => {
  if (EX) { updEx(dt); return; }
  const p = current(); const pr = document.getElementById('prompt'); if (!p || carNear || !pr) return; const a = nearAct(p);
  if (a) { pr.innerHTML = (SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ') + a.label + (p.price && !St().gyms[p.id] && a.label !== 'Recepción' ? ' (requiere membresía)' : ''); pr.style.display = 'block'; }
});
let wasIn = null;
SB.HOOKS.world.push((dt, t, px, pz) => {
  const ins = current();
  for (const p of PLACES) { const near = Math.hypot(px - (p.x0 + p.x1) / 2, pz - (p.z0 + p.z1) / 2) < 260; const m = p.K.mesh;
    if (m.int) m.int.visible = near; if (m.roof) m.roof.visible = !(ins === p); if (m.light) m.light.visible = near; if (p.K.roofExtra) for (const r of p.K.roofExtra) r.visible = ins !== p; }
  for (const d of doors) { const near = Math.hypot(px - d.x, pz - d.z) < 4.5 || people.some(q => q.role === 'walk' && Math.hypot(q.x - d.x, q.z - d.z) < 3); d.o += ((near ? 1 : 0) - d.o) * Math.min(1, dt * 5);
    const off = .8 + d.o * 1.45; if (d.along === 'x') { d.a.position.x = d.x - off; d.b.position.x = d.x + off; } else { d.a.position.z = d.z - off; d.b.position.z = d.z + off; } }
  animPeople(t, dt, px, pz);
  if (ins !== wasIn) { wasIn = ins; if (ins) SB.showZone(ins.name, ins.id === 'home' ? 'Sector Héroes' : (St().gyms[ins.id] ? 'Membresía activa' : 'Membresía $' + ins.price.toLocaleString('es-CL') + ' en recepción')); }
  panel.style.display = ins && ins.id !== 'home' ? 'block' : 'none';
  if (ins && ins.id !== 'home') panel.innerHTML = `<b>${ins.name.toUpperCase()}</b><br>${St().gyms[ins.id] ? 'Membresía activa' : 'Sin membresía · $' + ins.price.toLocaleString('es-CL')}<br>Fuerza ${St().str || 0} · Resistencia ${St().res || 0} · Técnica ${St().tec || 0}`;
});
SB.places = { PLACES, GYMS, exercise, reception, sleep, get EX() { return EX; } };
