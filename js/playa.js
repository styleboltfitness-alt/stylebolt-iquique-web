// STYLE.BOLT: Iquique · playa.js 1.1 (beta 15.8) · GENTE Y QUITASOLES DE CAVANCHA Y PLAYA BRAVA
// Bañistas con cuerpo real (los mismos modelos de los peatones, con traje de baño y pies descalzos): en el agua, sentados en la
// orilla, tendidos y caminando. Quitasoles agrupados con faldón, sillas y neveras. Vendedor ficticio de baldes y palas.
// Se arma de a poco y solo al acercarse a la playa, para no alargar la carga.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => SB.costa && window.SBH && SBH.crowd && SBH.crowd.ready ? r() : setTimeout(w, 400); w(); });
const { THREE } = SB, H = SBH.playa, LOW = SB.TOUCH || SB.Q === 'baja', Y = SB.terrainH, X = SB.coastX;
let sd = 90211; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
const COSAS = [], O = new THREE.Object3D(), C = new THREE.Color();
const inst = (g, m, L, sh = !LOW) => { const im = new THREE.InstancedMesh(g, m, Math.max(1, L.length)); im.count = L.length; L.forEach((l, i) => { O.position.set(l[0], l[1], l[2]); O.rotation.set(l[5] || 0, l[3] || 0, l[6] || 0); O.scale.setScalar(l[7] || 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, C.set(l[4] ?? 0xffffff)); }); im.castShadow = sh; im.receiveShadow = true; im.computeBoundingSphere(); SB.scene.add(im); COSAS.push(im); return im; };
const std = (r = .85, x = {}) => new THREE.MeshStandardMaterial({ roughness: r, envMapIntensity: .5, ...x });
// distancia a la orilla del agua (metros tierra adentro) -> punto sobre la arena
const borde = z => { let x = X(z) + 34; for (let i = 0; i < 140 && Y(x, z) > 0; i++) x -= .5; return x; };

/* ---------- quitasoles agrupados ---------- */
function quitasol(rayas) { // 8 paños con faldón; rayas: paños alternados blancos
  const P = [], K = [], N = 8, R = 1.25, a = i => i / N * Math.PI * 2, v = (r, y, i) => [Math.sin(a(i)) * r, y, Math.cos(a(i)) * r];
  const tri = (p, q, r, c) => { P.push(...p, ...q, ...r); for (let k = 0; k < 3; k++) K.push(...c); };
  for (let i = 0; i < N; i++) { const c = rayas && i % 2 ? [.93, .92, .9] : rayas ? rayas : [1, 1, 1], T = [0, 2.42, 0], m0 = v(R * .55, 2.27, i), m1 = v(R * .55, 2.27, i + 1), e0 = v(R, 2.0, i), e1 = v(R, 2.0, i + 1), f0 = v(R * 1.01, 1.86, i), f1 = v(R * 1.01, 1.86, i + 1), fm = v(R * .95, 1.80, i + .5);
    tri(T, m0, m1, c); tri(m0, e0, m1, c); tri(m1, e0, e1, c); tri(e0, f0, e1, c); tri(e1, f0, f1, c); tri(f0, fm, f1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; }
const SOL = [], ROJ = [], AZU = [], PALO = [], SILLA = [], NEV = [], GR = [];
const poner = (x, z, tipo) => { const y = Y(x, z), l = [x, y, z, rr(0, 6), 0xffffff, rr(-.1, .1), rr(-.1, .1), rr(.95, 1.25)]; PALO.push([...l]); if (tipo < .62) { l[4] = pick([0xf1efe8, 0xf1efe8, 0xe9cf4a, 0xe9cf4a, 0xd98aa0, 0x3f7fae, 0xc8553c, 0x4f8f6a]); SOL.push(l); } else (tipo < .82 ? ROJ : AZU).push(l); return y; };
for (const [z0, z1, n] of [[1655, 2195, LOW ? 30 : 40], [2900, 3170, LOW ? 5 : 8]]) for (let g = 0; g < n; g++) {
  const zc = z0 + (z1 - z0) * (g + rr(.15, .85)) / n, dc = rr(21, 44); if (Math.abs(zc - 1800) < 9 || Math.abs(zc - 1850) < 9) continue; GR.push([zc, dc]);
  const m = 3 + (rnd() * 4 | 0); for (let k = 0; k < m; k++) { const z = zc + (k - m / 2) * rr(2.4, 3.1), x = borde(z) + dc + rr(-1.8, 1.8); if (x > SB.costX(z) - 36) continue; poner(x, z, rnd());
    if (rnd() < .6) { const w = z + rr(-.6, .6); SILLA.push([x - 1.4, Y(x - 1.4, w), w, -Math.PI / 2 + rr(-.5, .5), pick([0x2c5f8c, 0x9c3a2e, 0x3f7a58, 0x20242a])]); } if (rnd() < .5) NEV.push([x + .7, Y(x + .7, z + .7), z + .7, rr(0, 6), pick([0x2c6aa0, 0xb0382c, 0xe4e2da])]); } }
{ const V = std(.8, { vertexColors: true, side: THREE.DoubleSide }); inst(quitasol(), V, SOL, SB.Q !== 'baja'); inst(quitasol([.72, .10, .10]), V, ROJ, SB.Q !== 'baja'); inst(quitasol([.10, .27, .55]), V, AZU, SB.Q !== 'baja');
  inst(new THREE.CylinderGeometry(.018, .022, 2.4, 6).translate(0, 1.2, 0), std(.4, { color: 0xd8d8d4, metalness: .3 }), PALO, false);
  const s = [], bx = (w, h, d, x, y, z, rx = 0) => s.push(new THREE.BoxGeometry(w, h, d).toNonIndexed().rotateX(rx).translate(x, y, z)); bx(.52, .03, .48, 0, .3, 0); bx(.52, .62, .03, 0, .6, -.32, -.32); for (const q of [-.27, .27]) { bx(.03, .03, .6, q, .52, 0); bx(.03, .56, .03, q, .27, .2, .25); bx(.03, .56, .03, q, .27, -.2, -.25); }
  const P = [], N = []; for (const g of s) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); inst(G, std(.8), SILLA);
  inst(new THREE.BoxGeometry(.5, .34, .34).translate(0, .17, 0), std(.6), NEV); }

/* ---------- gente ---------- */
const VAR = [
  { sex: 'm', skin: 2, hair: 'corto', hairC: 0, beard: 0, top: 'nada', topC: 0, bottom: 'short', botC: 0, shoeC: 0 },
  { sex: 'f', skin: 2, hair: 'cola', hairC: 0, beard: 0, top: 'top', topC: 0, bottom: 'short', botC: 0, shoeC: 0 },
  { sex: 'm', skin: 2, hair: 'degradado', hairC: 0, beard: 1, top: 'polera', topC: 0, bottom: 'short', botC: 0, shoeC: 0 },
  { sex: 'f', skin: 2, hair: 'largo', hairC: 0, beard: 0, top: 'musculosa', topC: 0, bottom: 'calza', botC: 0, shoeC: 0 }];
const NW = 6, PZ = { pie: NW, agua: NW + 1, sent: NW + 2, boca: NW + 3, espalda: NW + 4 }, NP = NW + 5;
const SK = [0xcfa07c, 0xc2916c, 0xb98562, 0xa87452, 0x8e5c40, 0x774a34], HC = [0x0c0907, 0x17100b, 0x2a1a10, 0x3a2416], TOP = [0x16181b, 0x1f3550, 0x8c2f2a, 0xd8d6cf, 0x2f6a5c, 0xc9708a, 0x4a3a66], BOT = [0x14161a, 0x14161a, 0x1d2f4a, 0x6d2430, 0x2a4a3c, 0x3a3d42];
const G = []; const gente = (v, pose, x, z, h, o = {}) => { G.push({ v, pose, x, z, y: o.y ?? Y(x, z), h, sk: new THREE.Color(pick(SK)), ha: new THREE.Color(pick(HC)), t: new THREE.Color(pick(TOP)), b: new THREE.Color(pick(BOT)), s: (v % 2 ? .95 : 1) * (o.s || 1) * rr(.97, 1.04), bu: rr(-.6, .8), ph: rnd(), w: 0, fv: rnd(), z0: z, ...o.x }); };
const MAR = -Math.PI / 2, Q = LOW ? .62 : 1;
for (const [z0, z1, k] of [[1650, 2195, 1], [2880, 3160, .35]]) { const en = n => Math.round(n * Q * k), mar = k < 1; // Playa Brava: sin bañistas en el agua, no es apta
  if (!mar) { for (let i = 0; i < en(44); i++) { const z = rr(z0, z1), p = rnd() < .45, d = rr(-13, -2); for (let q = 0; q < (p ? 2 : 1); q++) { const zz = z + q * rr(.8, 1.3), x = borde(zz) + d + rr(-.4, .4); gente(rnd() * 4 | 0, PZ.agua, x, zz, MAR + rr(-1.4, 1.4), { s: q && rnd() < .5 ? .72 : 1 }); } }
    for (let i = 0; i < en(30); i++) { const z = rr(z0, z1), x = borde(z) - rr(17, 34); gente(rnd() * 4 | 0, PZ.agua, x, z, rr(0, 6), { y: -1.28, x: { flota: 1 } }); } }
  for (let i = 0; i < en(16); i++) { const z = rr(z0, z1), d = rr(4, 11); for (let q = 0; q < 1 + (rnd() * 2 | 0); q++) { const zz = z + q * rr(.7, 1), x = borde(zz) + d; gente(rnd() * 4 | 0, PZ.sent, x, zz, MAR + rr(-.5, .5)); } }
  for (let i = 0; i < en(18); i++) { const z = rr(z0, z1), d = rr(5, 22); gente(rnd() * 4 | 0, PZ.pie, borde(z) + d, z, rr(0, 6), { s: rnd() < .2 ? .7 : 1 }); }
  for (let i = 0; i < en(16); i++) { const z = rr(z0 + 5, z1 - 5); gente(rnd() * 4 | 0, 0, borde(z) + 5, z, 0, { x: { anda: rnd() < .5 ? 1 : -1, d: rr(3, 13), vel: rr(.9, 1.35), z0, z1 } }); } }
for (const [zc, dc] of GR) for (let k = 0; k < (LOW ? 3 : 4); k++) { const z = zc + rr(-6, 6), x = borde(z) + dc + rr(-3.4, 1.5); gente(rnd() * 4 | 0, pick([PZ.sent, PZ.sent, PZ.boca, PZ.espalda, PZ.pie]), x, z, MAR + rr(-.7, .7)); }

inst(new THREE.BoxGeometry(.85, .025, 1.95).translate(0, .012, 0), std(.95), G.filter(g => !g.anda && (g.pose === PZ.boca || g.pose === PZ.espalda)).map(g => [g.x, g.y + .01, g.z, g.h, pick([0xb84a3c, 0x3a6a8c, 0xe0d9c6, 0x46795c, 0xd8b84c, 0x7d5a86])]), false);
const MS = []; let paso = 0, listo = false, rigs = null;
function pose(R, p) { const z = (o, x = 0, y = 0, w = 0) => o.rotation.set(x, y, w); R.hips.position.y = 1; for (const o of [R.hips, R.spine, R.head]) z(o); for (const l of [R.lL, R.lR]) { z(l.th); z(l.kn); z(l.ft); }
  if (p < NW || p === PZ.pie) { const wk = p < NW, sp = 1.1, ph = p / NW * Math.PI * 2; R.ph = ph - (wk ? sp * Math.PI / SB.stepLenAt(sp) : 0); R.pose = {}; R.psp = undefined; R.acc = 0; SB.animGoku(R, 1, { speed: wk ? sp : 0, crouch: 0, air: false, turn: 0, t: 1, flinch: 0 }); return; }
  z(R.aL.sh, .05, 0, -.12); z(R.aR.sh, .05, 0, .12); z(R.aL.el, -.25); z(R.aR.el, -.25);
  if (p === PZ.agua) { z(R.aL.sh, -.35, 0, -.55); z(R.aR.sh, -.25, 0, .6); z(R.aL.el, -.8); z(R.aR.el, -.7); z(R.lL.th, -.22); z(R.lL.kn, .3); z(R.lR.th, .06); z(R.lR.kn, .1); z(R.spine, .1); }
  if (p === PZ.sent) { R.hips.position.y = .11; z(R.hips, -.18); z(R.spine, .42); z(R.head, -.12); z(R.lL.th, -1.98, 0, -.1); z(R.lL.kn, 1.25); z(R.lL.ft, .35); z(R.lR.th, -1.72, 0, .12); z(R.lR.kn, .75); z(R.lR.ft, .3); z(R.aL.sh, -.95, 0, .05); z(R.aR.sh, -.9, 0, -.05); z(R.aL.el, -.7); z(R.aR.el, -.8); }
  if (p === PZ.boca) { R.hips.position.y = .15; z(R.hips, 1.5); z(R.spine, -.12); z(R.head, -.35); z(R.aL.sh, -2.5, 0, -.5); z(R.aR.sh, -2.5, 0, .5); z(R.aL.el, -1.5); z(R.aR.el, -1.5); z(R.lR.kn, .1); }
  if (p === PZ.espalda) { R.hips.position.y = .15; z(R.hips, -1.5); z(R.spine, .1); z(R.head, .2); z(R.aL.sh, .1, 0, -.35); z(R.aR.sh, .1, 0, .35); z(R.lL.th, -.75); z(R.lL.kn, 1.35); } }
// 15.8: los bañistas son personas de gente.js; lo de abajo queda de respaldo
let TR = null, pide = false; const NV = 32, IDS = ['hB', 'mB', 'hD', 'h01'], cual = g => g.vende ? 3 : g.v % 2 ? 1 : g.v === 2 && (g.anda || g.pose === PZ.pie) ? 2 : 0;
function nuevas() { pide = true; const N = window.SBG, caps = [0, 0, 0, 0]; for (const g of G) { caps[cual(g)]++; const c = g.vende ? [0, 0, 0, 0] : [g.b.r, g.b.g, g.b.b, .9]; g.c1 = g.vende ? [.06, .13, .2, .85] : g.v === 1 ? [0, 0, 0, 0] : [g.t.r, g.t.g, g.t.b, .9]; g.c2 = c; g.c3 = .74 + g.fv * .3; }
  const P = []; for (let i = 0; i < NV; i++) P.push(R => pose(R, i / NV * NW)); for (const p of [PZ.pie, PZ.agua, PZ.sent, PZ.boca, PZ.espalda]) P.push(R => pose(R, p));
  return N.tropa('playa', IDS, caps, P, SB.Q !== 'baja').then(t => { TR = t; listo = true; for (const o of SB.CAV.old || []) o.visible = false; if (SB.CAV.swim) SB.CAV.swim.visible = false; }, e => { console.warn('[playa]', e.message); pide = 'no'; }); }
function hornear() { // un cuadro por llamada
  if (window.SBG && pide !== 'no') { if (SBG.on) { if (!pide) nuevas(); return; } if (!SBG.falla) return; }
  const vi = Math.floor(paso / NP), p = paso % NP; if (vi >= VAR.length) { for (const V of MS) for (let f = 0; f < NW; f++) for (const m of V[f]) m.geometry.setAttribute('posN', V[(f + 1) % NW][0].geometry.attributes.position); listo = true; for (const o of SB.CAV.old || []) o.visible = false; for (const k of ['swim']) if (SB.CAV[k]) SB.CAV[k].visible = false; rigs = null; return; }
  if (!p) { const R = H.fakeRig(); R.look = { ...SB.lookFix({ ...VAR[vi], top: VAR[vi].top === 'nada' ? 'polera' : VAR[vi].top }), top: VAR[vi].top, barefoot: true }; R.opt = { noLogo: true, lod: 'lo' }; const g = H.buildHuman(R, 'lo'); R.h = { g }; const M = g.userData.M; H.marcar(R, g, M); rigs = { R, g, M, st: null }; MS.push([]); }
  const { R, g, M } = rigs; pose(R, p); H.drive(R); const b = H.bakeFrame(R, g);
  if (!rigs.st) { const st = rigs.st = { slot: new THREE.Float32BufferAttribute(b.slot, 1), rest: new THREE.Float32BufferAttribute(b.rest, 3), idx: new THREE.Uint16BufferAttribute(b.idx, 1) }; const q = new THREE.BufferGeometry(); q.setAttribute('position', st.rest); q.setAttribute('slot', st.slot); q.setIndex(st.idx); st.far = H.lodIndex(q, .034, 'slot'); }
  const st = rigs.st, n = Math.max(1, G.filter(q => q.v === vi && (p < NW ? q.anda : q.pose === p)).length);
  MS[vi].push([0, 1].map(far => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', b.pos); geo.setAttribute('normal', b.nor); geo.setAttribute('posN', b.pos); geo.setAttribute('slot', st.slot); geo.setAttribute('rest', st.rest); geo.setIndex(far ? st.far : st.idx);
    const im = new THREE.InstancedMesh(geo, H.crowdMaterial(M), n); im.count = 0; im.visible = false; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = SB.Q !== 'baja' && !(far && LOW); im.userData.q = 1; for (const [a, s] of [['cSkin', 3], ['cTop', 3], ['cBot', 3], ['cHair', 3], ['cVar', 4]]) geo.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s)); SB.scene.add(im); return im; }));
  if (p === NP - 1) g.userData.skel.dispose(); paso++; }
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _f = new THREE.Frustum(), _b = new THREE.Sphere(new THREE.Vector3(), 1.4);

/* ---------- vendedor de baldes ---------- */
const VN = new THREE.Group(); { const B = [], A = [], cols = [0xd8352b, 0x2166b8, 0xf0c21f, 0x2f9e58, 0xe8742a, 0x25a6a0, 0xe06a90]; for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 * 5, r = .34 + .16 * rnd(), l = i % 2 ? -1 : 1; B.push([l * (.34 + .20 * rnd()), .72 + rnd() * .62, Math.sin(a) * r * .8, rnd() * 6, cols[i % 7], rr(-.7, .7), rr(-.7, .7), rr(.85, 1.15)]); }
  const g = new THREE.CylinderGeometry(.125, .085, .2, 12, 1, true), t = new THREE.TorusGeometry(.115, .006, 4, 12, Math.PI).translate(0, .1, 0), m = std(.45, { side: THREE.DoubleSide }), w = std(.5);
  const a = inst(g, m, B), b = inst(t, w, B, false), hat = new THREE.Mesh(new THREE.CylinderGeometry(.09, .115, .1, 16).translate(0, 1.76, 0), std(.95, { color: 0xc8ab78 })), ala = new THREE.Mesh(new THREE.CylinderGeometry(.235, .245, .012, 20).translate(0, 1.715, 0), hat.material), palo = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, 1.35, 6).rotateZ(Math.PI / 2).translate(0, 1.4, -.06), std(.8, { color: 0x7a5a3a }));
  VN.add(a, b, hat, ala, palo); VN.sombrero = [hat, ala]; for (const o of [a, b]) o.frustumCulled = false; SB.scene.add(VN); }
gente(2, 0, borde(1800) + 19, 1800, 0, { s: .97, x: { anda: 1, d: 19, vel: .62, z0: 1700, z1: 2150, vende: 1 } }); G[G.length - 1].t.set(0x4a6076); G[G.length - 1].b.set(0x23262c);

let tt = 0, esNoche = false;
SB.HOOKS.world.push((dt, t) => { const P = SB.player, cam = SB.camera, cp = cam.position, cer = cp.z > 1350 && cp.z < 3500 && Math.abs(cp.x - X(cp.z)) < 420 || Math.abs(P.x - X(P.z)) < 420 && P.z > 1350 && P.z < 3500;
  if (!cer) { if (listo) { for (const V of MS) for (const f of V) for (const m of f) m.visible = false; if (TR) for (const V of TR) for (const m of V) m.visible = false; } VN.visible = false; return; }
  if (!listo) { if ((tt += dt) > .04) { tt = 0; hornear(); } VN.visible = false; return; }
  const noche = SB.U.night.value > .8; if (noche !== esNoche) { esNoche = noche; for (const o of COSAS) if (o.parent === SB.scene) o.visible = !noche; } // de noche se guardan los quitasoles y queda poca gente caminando
  const far2 = (LOW ? 230 : 340) ** 2, mid2 = (LOW ? 13 : 26) ** 2; cam.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const V of MS) for (const f of V) f[0].count = f[1].count = 0; if (TR) for (const V of TR) for (const m of V) m.count = 0; const d0 = ((LOW ? 5 : 8)) ** 2, d1 = ((LOW ? 16 : 28)) ** 2;
  for (const g of G) { let w = 0, f = g.pose;
    if (g.anda) { g.z += g.anda * g.vel * dt; if (g.z > g.z1) g.anda = -1; if (g.z < g.z0) g.anda = 1; if ((g.nx = (g.nx || 0) - dt) <= 0) { g.nx = .25; g.bx = borde(g.z) + g.d; } g.x += (g.bx - g.x) * Math.min(1, dt * 2); g.y = Y(g.x, g.z); g.h = g.anda > 0 ? 0 : Math.PI; g.ph += g.vel * dt / (2 * SB.stepLenAt(1.1)); const a = (g.ph % 1) * NW; f = Math.floor(a) % NW; w = a - Math.floor(a);
      if (g.vende) { VN.visible = !noche; VN.position.set(g.x, g.y + Math.abs(Math.sin(g.ph * 6.283)) * .02, g.z);for (const o of VN.sombrero) o.position.y = TR ? -.115 : 0; VN.rotation.y = g.h; if (TR && !VN.puesto) { VN.puesto = 1; const [c, a] = VN.sombrero; c.scale.set(1.35, 1.2, 1.5); c.position.set(0, -.442, .075); a.scale.set(1.2, 1, 1.25); a.position.set(0, -.11, .075); } } }
    if (noche && (!g.anda || g.vende || g.fv > .4)) continue;
    const dx = g.x - cp.x, dz = g.z - cp.z, d2 = dx * dx + dz * dz; if (d2 > far2) continue; _b.center.set(g.x, g.y + .9, g.z); if (!_f.intersectsSphere(_b)) continue;
    const y = g.flota ? g.y + Math.sin(t * 1.1 + g.ph * 6.3) * .12 : g.y;
    if (TR) { _m.compose(_p.set(g.x, y, g.z), _q.setFromAxisAngle(_u, g.h), _s.setScalar(g.s * .96)); const V = TR[cual(g)], fr = g.anda ? Math.floor((g.ph % 1) * NV) : NV + f - NW; for (let l = d2 < d0 ? 0 : d2 < d1 ? 1 : 2; l < 3; l++) if (SBG.pon(V[l], _m, fr, g.c1, g.c2, g.c3)) break; continue; }
    const im = MS[g.v][f][d2 < mid2 ? 0 : 1]; if (im.count >= im.instanceMatrix.count) continue; const j = im.count++;
    _m.compose(_p.set(g.x, y, g.z), _q.setFromAxisAngle(_u, g.h), _s.setScalar(g.s)); im.setMatrixAt(j, _m); const A = im.geometry.attributes; A.cSkin.setXYZ(j, g.sk.r, g.sk.g, g.sk.b); A.cTop.setXYZ(j, g.t.r, g.t.g, g.t.b); A.cBot.setXYZ(j, g.b.r, g.b.g, g.b.b); A.cHair.setXYZ(j, g.ha.r, g.ha.g, g.ha.b); A.cVar.setXYZW(j, w, g.bu, .9, g.fv); }
  if (TR) for (const V of TR) for (const m of V) SBG.fin(m);
  for (const V of MS) for (const f of V) for (const m of f) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; const A = m.geometry.attributes; for (const a of ['cSkin', 'cTop', 'cBot', 'cHair', 'cVar']) A[a].needsUpdate = true; } } });
SB.playa = { gente: G.length, quitasoles: PALO.length, get listo() { return listo; }, borde, G };
