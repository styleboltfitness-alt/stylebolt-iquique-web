// STYLEBOLT: IQUIQUE · Ciudad viva · city.js 1.9 (beta 15.2: palomas con cuerpo redondeado y alas plegadas; beta 12: puntos de vereda en grilla)
// Reloj y clima en pantalla (camanchaca, viento con arena, llovizna rara), animales (perros, gatos, palomas, gaviotas, pelícanos)
// y peatones que esperan el semáforo y cruzan por los pasos de cebra del centro.
const ready = () => new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const SB = await ready();
await new Promise(r => { const w = () => { if (SB.nico && SB.fighter && SB.mapRoads.length && SB.CLK) r(); else setTimeout(w, 200); }; w(); });
const { THREE, scene, player: P, camera } = SB; const FI = SB.fighter;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const LOW = SB.TOUCH || /baja/.test(localStorage.getItem('sb_q') || '');
const now = () => performance.now() / 1000;

/* ---------------- HUD: reloj + clima ---------------- */
const css = document.createElement('style'); css.textContent = `
#clk{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(122px,env(safe-area-inset-top));font:600 18px "Barlow Condensed",sans-serif;color:#fff;text-shadow:0 2px 0 #000,0 0 8px rgba(0,0,0,.6);text-align:right}
#clk b{font:400 24px Anton,Impact,sans-serif;letter-spacing:.02em;margin-right:6px}
body.touch #clk{top:max(44px,env(safe-area-inset-top));right:18px;font-size:14px}body.touch #clk b{font-size:18px}`;
document.head.appendChild(css);
const clk = document.createElement('div'); clk.id = 'clk'; document.getElementById('hud').appendChild(clk);

/* ---------------- clima ---------------- */
const W = { cur: 'despejado', left: 3, fog: 0, dust: 0, rain: 0, lastH: SB.clock };
const WNAME = { despejado: '☀ Despejado', camanchaca: '☁ Camanchaca', viento: '🌬 Viento sur', llovizna: '🌧 Llovizna' };
function nextWeather(h) {
  const r = Math.random(); let w = 'despejado';
  if (h >= 4 && h < 11) w = r < .55 ? 'camanchaca' : r < .62 ? 'llovizna' : 'despejado';
  else if (h >= 12 && h < 19) w = r < .35 ? 'viento' : r < .38 ? 'llovizna' : 'despejado';
  else w = r < .3 ? 'camanchaca' : 'despejado';
  W.cur = w; W.left = rr(2, 5);
}
const baseFog = new THREE.Color(), lastSet = new THREE.Color(), GREY = new THREE.Color(0xb8c0c8); let fogN0 = scene.fog.near, fogF0 = scene.fog.far;
// partículas alrededor de la cámara (arena o llovizna)
const PN = LOW ? 500 : 1300, pp = new Float32Array(PN * 3), pv = new Float32Array(PN);
for (let i = 0; i < PN; i++) { pp[i * 3] = rr(-45, 45); pp[i * 3 + 1] = rr(0, 26); pp[i * 3 + 2] = rr(-45, 45); pv[i] = rr(.7, 1.3); }
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const dotTex = SB.canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const pm = new THREE.PointsMaterial({ color: 0xd8c09a, size: .09, map: dotTex, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
function updWeather(dt) {
  const h = SB.clock; let dh = h - W.lastH; if (dh < 0) dh += 24; if (dh > 3) dh = 0; W.lastH = h;
  W.left -= dh; if (W.left <= 0) nextWeather(h);
  const tf = W.cur === 'camanchaca' ? 1 : W.cur === 'llovizna' ? .55 : 0, td = W.cur === 'viento' ? 1 : 0, tr = W.cur === 'llovizna' ? 1 : 0;
  const k = Math.min(1, dt * .25); W.fog += (tf - W.fog) * k; W.dust += (td - W.dust) * k; W.rain += (tr - W.rain) * k;
  // niebla: si el núcleo cambió el color (hora del día), lo tomamos como base
  if (!scene.fog.color.equals(lastSet)) baseFog.copy(scene.fog.color);
  scene.fog.color.copy(baseFog).lerp(GREY, W.fog * .75 * (SB.timeIdx === 2 ? .35 : 1)); lastSet.copy(scene.fog.color);
  scene.fog.near = fogN0 * (1 - W.fog * .96); scene.fog.far = fogF0 * (1 - W.fog * .94) * (1 - W.dust * .45);
  // partículas
  const amt = Math.max(W.dust, W.rain); pts.visible = amt > .03; if (!pts.visible) return;
  pm.opacity = amt * (W.rain > W.dust ? .75 : .85); pm.color.set(W.rain > W.dust ? 0xdde6ee : 0xd8c09a); pm.size = W.rain > W.dust ? .16 : .3;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  pts.position.set(Math.round(cx / 4) * 4, Math.max(0, cy - 8), Math.round(cz / 4) * 4);
  for (let i = 0; i < PN; i++) { const j = i * 3;
    if (W.rain > W.dust) { pp[j + 1] -= dt * 9 * pv[i]; pp[j] += dt * 1.2; } else { pp[j] -= dt * 16 * pv[i]; pp[j + 2] += dt * 6 * pv[i]; pp[j + 1] += Math.sin(i + now() * 2) * dt * .6; }
    if (pp[j + 1] < 0) pp[j + 1] += 26; if (pp[j] < -45) pp[j] += 90; if (pp[j] > 45) pp[j] -= 90; if (pp[j + 2] > 45) pp[j + 2] -= 90; }
  pg.attributes.position.needsUpdate = true;
}

/* ---------------- ataques y bocina (los animales huyen) ---------------- */
let scareT = -10, scareX = 0, scareZ = 0;
const scare = () => { scareT = now(); const c = P.car; scareX = c ? c.x : P.x; scareZ = c ? c.z : P.z; };
addEventListener('keydown', e => { if (['KeyJ', 'KeyK'].includes(e.code) && !P.car) scare(); if (e.code === 'KeyG' && P.car) scare(); });
addEventListener('mousedown', () => { if (SB.started && !P.car) scare(); });
for (const id of ['bPunch', 'bKick']) { const el = document.getElementById(id); if (el) el.addEventListener('touchstart', scare, { passive: true }); }

/* ---------------- materiales compartidos ---------------- */
const MC = new Map(); const mat = c => { if (!MC.has(c)) MC.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: .85 })); return MC.get(c); };
const box = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };

/* ---------------- puntos de vereda cerca del jugador ---------------- */
const streets = SB.mapRoads.filter(r => r.kind === 'street');
// puntos de vereda de toda la ciudad en una grilla de 40 m: buscar uno cerca no depende de la suerte
let swG = null;
function swGrid() {
  swG = new Map();
  for (const r of streets) for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, o = r.w ? r.w / 2 + 1.7 : 8.6;
    for (let d = 5; d < L; d += 9) for (const s of [-1, 1]) { const x = a[0] + dx * d - dz * o * s, z = a[1] + dz * d + dx * o * s, k = Math.floor(x / 40) + ',' + Math.floor(z / 40); (swG.get(k) || swG.set(k, []).get(k)).push([x, z, dx, dz]); } }
}
function sidewalkPoint(px, pz, rmin, rmax) {
  if (!swG) swGrid(); const c = [], R = Math.ceil(rmax / 40), i0 = Math.floor(px / 40), j0 = Math.floor(pz / 40);
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const q of swG.get((i0 + i) + ',' + (j0 + j)) || []) { const d = Math.hypot(q[0] - px, q[1] - pz); if (d >= rmin && d <= rmax) c.push(q); }
  for (let k = 0; k < 12 && c.length; k++) { const q = c.splice(Math.floor(Math.random() * c.length), 1)[0]; if (SB.collide({ x: q[0], z: q[1] }, .6) || SB.groundAt(q[0], q[1]) < .3) continue; return { x: q[0], z: q[1], dx: q[2], dz: q[3] }; }
  return null;
}

/* ---------------- perros callejeros ---------------- */
const DOGC = [[0x8a5a32, 0xe8d3b0], [0x2a221c, 0xc8a070], [0xc9a46a, 0xf0e2c4], [0x6e5a48, 0x3a2e24], [0xe8dcc8, 0xb08a60], [0x1c1a18, 0x1c1a18]];
function buildDog() {
  const [c1, c2] = pick(DOGC), s = rr(.85, 1.2); const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(s);
  body.add(box(.32, .3, .78, c1, 0, .52, 0)); body.add(box(.26, .14, .5, c2, 0, .4, 0));
  const head = new THREE.Group(); head.position.set(0, .72, .42); body.add(head); head.add(box(.24, .22, .26, c1)); head.add(box(.14, .12, .18, c2, 0, -.04, .18)); head.add(box(.06, .05, .05, 0x111111, 0, 0, .28));
  for (const sx of [-1, 1]) { const e = box(.07, .14, .05, c1, sx * .09, .15, -.04); e.rotation.z = sx * .35; head.add(e); }
  const tail = new THREE.Group(); tail.position.set(0, .64, -.38); body.add(tail); const tm = box(.06, .06, .3, c1, 0, 0, -.14); tail.add(tm); tail.rotation.x = .7;
  const legs = []; for (const [lx, lz] of [[-.1, .28], [.1, .28], [-.1, -.28], [.1, -.28]]) { const L = new THREE.Group(); L.position.set(lx, .42, lz); body.add(L); L.add(box(.08, .4, .08, c1, 0, -.2, 0)); legs.push(L); }
  scene.add(g); return { g, head, tail, legs, s };
}
const dogs = []; const ND = LOW ? 4 : 7;
for (let i = 0; i < ND; i++) dogs.push({ ...buildDog(), x: 0, z: 0, h: 0, st: 'off', t: 0, v: 0, ph: Math.random() * 6, friendly: Math.random() < .45, bark: 0 });
function placeDog(d, px, pz) { const p = sidewalkPoint(px, pz, 50, 130); if (!p) return; d.x = p.x; d.z = p.z; d.h = Math.atan2(p.dx, p.dz) * (Math.random() < .5 ? 1 : -1); d.st = 'walk'; d.t = rr(3, 9); d.g.visible = true; }
const tryMove = (o, nx, nz) => { const g0 = SB.groundAt(o.x, o.z), g1 = SB.groundAt(nx, nz); if (Math.abs(g1 - g0) > .45) return false; const p = { x: nx, z: nz }; SB.collide(p, .35); o.x = p.x; o.z = p.z; return true; };
function updDogs(dt, t, px, pz, running) {
  for (const d of dogs) {
    if (d.st === 'off') { placeDog(d, px, pz); continue; }
    const dx = px - d.x, dz = pz - d.z, dist = Math.hypot(dx, dz);
    if (dist > 170) { d.st = 'off'; d.g.visible = false; continue; }
    d.t -= dt; d.bark -= dt;
    if (now() - scareT < .3 && Math.hypot(scareX - d.x, scareZ - d.z) < 14) { d.st = 'flee'; d.t = 6; d.bark = 3; }
    if (d.st !== 'flee') {
      if (d.friendly && dist < 12 && !P.car) d.st = 'follow';
      else if (d.st === 'follow' && (dist > 30 || P.car)) { d.st = 'walk'; d.t = 4; }
      if ((running || P.car) && dist < 9 && d.bark <= 0) { d.bark = rr(4, 8); SB.say(() => [d.x, SB.groundAt(d.x, d.z) + 1.3, d.z], pick(['¡Guau!', '¡Guau, guau!', '¡Grrr… guau!']), 1.4); }
    }
    let sp = 0;
    if (d.st === 'walk') { sp = 1.2; if (d.t < 0) { d.st = Math.random() < .35 ? 'sit' : 'walk'; d.t = rr(3, 8); d.h += rr(-1.2, 1.2); } }
    else if (d.st === 'sit') { sp = 0; if (d.t < 0) { d.st = 'walk'; d.t = rr(3, 8); } }
    else if (d.st === 'follow') { const want = Math.atan2(dx, dz); d.h += SB.angDiff(want, d.h) * Math.min(1, dt * 4); sp = dist > 3 ? clamp(dist * .9, 1.5, 6.5) : 0; }
    else if (d.st === 'flee') { const want = Math.atan2(-(scareX - d.x), -(scareZ - d.z)); d.h += SB.angDiff(want, d.h) * Math.min(1, dt * 5); sp = 6.5; if (d.t < 0) { d.st = 'walk'; d.t = 5; } }
    if (sp > 0 && !tryMove(d, d.x + Math.sin(d.h) * sp * dt, d.z + Math.cos(d.h) * sp * dt)) d.h += Math.PI * .6;
    d.v += (sp - d.v) * Math.min(1, dt * 6); d.ph += dt * (2 + d.v * 2.2);
    const sw = Math.sin(d.ph) * Math.min(1, d.v / 1.2) * .6; d.legs[0].rotation.x = sw; d.legs[3].rotation.x = sw; d.legs[1].rotation.x = -sw; d.legs[2].rotation.x = -sw;
    const sit = d.st === 'sit'; d.legs[2].rotation.x = sit ? -1.3 : d.legs[2].rotation.x; d.legs[3].rotation.x = sit ? -1.3 : d.legs[3].rotation.x;
    d.tail.rotation.y = Math.sin(t * (d.st === 'follow' ? 14 : 4)) * (d.st === 'flee' ? .1 : .5); d.tail.rotation.x = d.st === 'flee' ? -.3 : .7;
    d.head.rotation.x = d.bark > 0 && d.bark < .4 ? -.3 : 0;
    d.g.position.set(d.x, SB.groundAt(d.x, d.z) - (sit ? .12 : 0), d.z); d.g.rotation.set(sit ? -.25 : 0, d.h, 0);
  }
}

/* ---------------- gatos ---------------- */
const CATC = [0x1a1a1a, 0xe08a3a, 0x9a9a9a, 0xf2efe8, 0x6a4a30];
const cats = []; const NC = LOW ? 2 : 4;
for (let i = 0; i < NC; i++) { const c = pick(CATC), g = new THREE.Group(); g.add(box(.16, .16, .42, c, 0, .24, 0)); g.add(box(.15, .14, .15, c, 0, .36, .24)); for (const sx of [-1, 1]) g.add(box(.04, .07, .03, c, sx * .05, .45, .22));
  const tail = box(.04, .04, .32, c, 0, .32, -.32); tail.rotation.x = -.8; g.add(tail); for (const [lx, lz] of [[-.05, .14], [.05, .14], [-.05, -.14], [.05, -.14]]) g.add(box(.05, .18, .05, c, lx, .09, lz));
  scene.add(g); cats.push({ g, tail, x: 0, z: 0, h: 0, st: 'off', t: 0 }); }
function updCats(dt, t, px, pz) {
  for (const c of cats) {
    if (c.st === 'off') { const p = sidewalkPoint(px, pz, 40, 110); if (!p) continue; c.x = p.x + rr(-1, 1); c.z = p.z; c.h = rr(0, 6.28); c.st = 'sit'; c.t = rr(4, 12); c.g.visible = true; continue; }
    const dist = Math.hypot(px - c.x, pz - c.z); if (dist > 150) { c.st = 'off'; c.g.visible = false; continue; }
    c.t -= dt; let sp = 0;
    if ((dist < 4.5 || (now() - scareT < .3 && Math.hypot(scareX - c.x, scareZ - c.z) < 12)) && c.st !== 'flee') { c.st = 'flee'; c.t = 3; c.h = Math.atan2(c.x - px, c.z - pz); }
    if (c.st === 'flee') { sp = 7; if (c.t < 0) { c.st = 'off'; c.g.visible = false; continue; } }
    else if (c.st === 'walk') { sp = .9; if (c.t < 0) { c.st = 'sit'; c.t = rr(4, 12); } }
    else if (c.t < 0) { c.st = 'walk'; c.t = rr(2, 5); c.h += rr(-1.5, 1.5); }
    if (sp > 0 && !tryMove(c, c.x + Math.sin(c.h) * sp * dt, c.z + Math.cos(c.h) * sp * dt)) c.h += 1.8;
    c.tail.rotation.y = Math.sin(t * 2 + c.x) * .4; c.g.position.set(c.x, SB.groundAt(c.x, c.z), c.z); c.g.rotation.set(0, c.h, 0);
  }
}

/* ---------------- aves (instanciadas): palomas en Plaza Prat, gaviotas y pelícanos en la costa ---------------- */
function birdMeshes(n, bodyC, wingC, size) {
  const bg = new THREE.SphereGeometry(.5, 7, 5); bg.scale(.19 * size, .17 * size, .36 * size);
  const hg = new THREE.SphereGeometry(.5, 6, 4); hg.scale(.1 * size, .11 * size, .12 * size); hg.translate(0, .11 * size, .17 * size);
  const tg = new THREE.BoxGeometry(.1 * size, .02 * size, .16 * size); tg.translate(0, .01 * size, -.22 * size);
  const body = new THREE.InstancedMesh(mergeG([bg, hg, tg]), mat(bodyC), n);
  const wg = new THREE.BoxGeometry(.5 * size, .02 * size, .22 * size); wg.translate(.25 * size, 0, 0);
  const wl = new THREE.InstancedMesh(wg, mat(wingC), n), wr = new THREE.InstancedMesh(wg, mat(wingC), n);
  for (const m of [body, wl, wr]) { m.frustumCulled = false; scene.add(m); }
  return { body, wl, wr, n, size };
}
function mergeG(gs) { // fusión simple de BoxGeometry (no indexadas)
  const parts = gs.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
const o3 = new THREE.Object3D(), mW = new THREE.Matrix4(), mB = new THREE.Matrix4(), mR = new THREE.Matrix4();
function setBird(B, i, x, y, z, h, flap, pitch = 0) {
  o3.position.set(x, y, z); o3.rotation.set(pitch, h, 0, 'YXZ'); o3.scale.set(1, 1, 1); o3.updateMatrix(); B.body.setMatrixAt(i, o3.matrix); mB.copy(o3.matrix);
  if (flap > 1.3) { // posada: alas plegadas contra el cuerpo
    for (const [m, s] of [[B.wr, 1], [B.wl, -1]]) { mR.makeRotationZ(-1.25 * s); mR.scale(o3.scale.set(.24 * s, 1.4, 1.05)); mR.setPosition(s * .075 * B.size, .045 * B.size, -.03 * B.size); mW.multiplyMatrices(mB, mR); m.setMatrixAt(i, mW); } return; }
  mR.makeRotationZ(flap); mW.multiplyMatrices(mB, mR); B.wr.setMatrixAt(i, mW);
  mR.makeRotationZ(Math.PI - flap); mW.multiplyMatrices(mB, mR); B.wl.setMatrixAt(i, mW);
}
const upd = B => { B.body.instanceMatrix.needsUpdate = B.wl.instanceMatrix.needsUpdate = B.wr.instanceMatrix.needsUpdate = true; };
const vis = (B, v) => { B.body.visible = B.wl.visible = B.wr.visible = v; };
// palomas
const PIG = birdMeshes(LOW ? 14 : 26, 0x7d8189, 0x5d6169, .95); const pig = [];
for (let i = 0; i < PIG.n; i++) { const a = rr(0, 6.28), r = rr(6, 34); pig.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0, h: rr(0, 6.28), st: 'ground', t: rr(0, 3), ph: rr(0, 6), tx: 0, tz: 0 }); }
function updPigeons(dt, t, px, pz, running) {
  const near = Math.hypot(px, pz) < 260; vis(PIG, near); if (!near) return;
  const scared = (now() - scareT < .3 && Math.hypot(scareX, scareZ) < 60);
  pig.forEach((b, i) => {
    const g = SB.groundAt(b.x, b.z);
    if (b.st === 'ground') { b.t -= dt; const d = Math.hypot(px - b.x, pz - b.z); if (d < (running || P.car ? 9 : 4.5) || scared) { b.st = 'fly'; b.t = rr(4, 7); b.tx = rr(-35, 35); b.tz = rr(-35, 35); b.vy = rr(4, 6); }
      if (b.t < 0) { b.t = rr(1, 3); b.h += rr(-1, 1); } if (b.t > 2.2) { b.x += Math.sin(b.h) * dt * .4; b.z += Math.cos(b.h) * dt * .4; }
      b.y = g + .1; setBird(PIG, i, b.x, b.y, b.z, b.h, 1.35, Math.max(0, Math.sin(t * 6 + b.ph)) * .6); }
    else { b.t -= dt; const want = Math.atan2(b.tx - b.x, b.tz - b.z); b.h += SB.angDiff(want, b.h) * Math.min(1, dt * 2); b.x += Math.sin(b.h) * dt * 7; b.z += Math.cos(b.h) * dt * 7;
      const alt = b.t > 1.4 ? 10 : 0; b.y += ((g + alt + .1) - b.y) * Math.min(1, dt * 1.5); if (b.t <= 0 && b.y < g + .5) { b.st = 'ground'; b.t = rr(1, 3); }
      setBird(PIG, i, b.x, b.y, b.z, b.h, Math.sin(t * 22 + b.ph) * .9, -.1); }
  }); upd(PIG);
}
// gaviotas y pelícanos sobre la costa
const GUL = birdMeshes(LOW ? 8 : 16, 0xf2f2f0, 0xd9dcdf, 1.3), gul = []; for (let i = 0; i < GUL.n; i++) gul.push({ a: rr(0, 6.28), r: rr(20, 70), y: rr(12, 38), w: rr(.25, .45) * (Math.random() < .5 ? 1 : -1), oz: rr(-200, 200), ox: rr(-60, 20), ph: rr(0, 6) });
const PEL = birdMeshes(5, 0x6e6a64, 0x4a4642, 2.4), pel = { s: 0 };
function updCoastBirds(dt, t, px, pz) {
  const coast = SB.coastX(pz), near = Math.abs(px - coast) < 700; vis(GUL, near); vis(PEL, near); if (!near) return;
  gul.forEach((b, i) => { b.a += b.w * dt; const cx = coast + b.ox, cz = pz + b.oz; const x = cx + Math.cos(b.a) * b.r, z = cz + Math.sin(b.a) * b.r; const h = Math.atan2(-Math.sin(b.a), Math.cos(b.a)) * Math.sign(b.w) + (b.w > 0 ? 0 : Math.PI);
    const glide = Math.sin(t * .7 + b.ph) > .2; setBird(GUL, i, x, b.y + Math.sin(t + b.ph) * 2, z, h, glide ? .15 : Math.sin(t * 9 + b.ph) * .7, 0); });
  pel.s = (pel.s + dt * 9) % 1600; for (let i = 0; i < PEL.n; i++) { const z = pz - 800 + pel.s - i * 7, x = coast - 120 - i * 3.5; setBird(PEL, i, x, 5 + Math.sin(t * .8 + i) * .6, z, 0, Math.sin(t * 2.4 - i * .5) * .35 + .05, 0); }
  upd(GUL); upd(PEL);
}

/* ---------------- peatones que cruzan con el semáforo (centro) ---------------- */
const SH = [0xe2574c, 0x3a7bd5, 0xf2f2f2, 0xf2c230, 0x2fa36b, 0x8a4fa0, 0x222222, 0xff8a3d, 0x5ec6d8], PA = [0x2b3a55, 0x1f1f1f, 0x6b5a45, 0x3d5a80, 0xc9b99a];
const SKIN = [0x8e5c40, 0xc08a68, 0x6e4630, 0xd2a07e, 0xa8714f];
const cross = []; const NX = LOW ? 4 : 8;
for (let i = 0; i < NX; i++) { const F = FI.buildFighter({ skin: pick(SKIN), top: pick(SH), bottom: pick(PA), shoe: pick([0x222222, 0xf2f2f2, 0x6b4a32]), hair: pick([0x111111, 0x2a1a10, 0x4a3220, 0x777777]) }); F.root.visible = false; scene.add(F.root); cross.push({ F, st: 'off', ix: 0, iz: 0 }); }
// cruce: a lo largo de x (cruza la calle N-S) usa luz ns roja; a lo largo de z usa luz ew roja
function assign(c, px, pz) {
  const ix = Math.round((px - 50) / 100) + Math.floor(rr(-1, 2)), iz = Math.round((pz - 50) / 100) + Math.floor(rr(-1, 2)); const cx = ix * 100 + 50, cz = iz * 100 + 50;
  if (!SB.inSig(cx, cz) || Math.hypot(cx - px, cz - pz) > 170) return false;
  c.ix = ix; c.iz = iz; c.cx = cx; c.cz = cz; c.side = Math.random() < .5 ? -1 : 1; c.axis = Math.random() < .5 ? 'x' : 'z'; c.dir = Math.random() < .5 ? -1 : 1; c.n = 0;
  startWait(c); c.F.root.visible = true; return true;
}
function startWait(c) { c.st = 'wait'; c.t = rr(.5, 3); const off = 10.5 * c.side, e = 9.6 * c.dir;
  if (c.axis === 'x') { c.x = c.cx - e; c.z = c.cz + off; c.tx = c.cx + e; c.tz = c.z; } else { c.z = c.cz - e; c.x = c.cx + off; c.tz = c.cz + e; c.tx = c.x; } c.face = Math.atan2(c.tx - c.x, c.tz - c.z); }
function updCross(dt, t, px, pz) {
  for (const c of cross) {
    if (c.st === 'off') { if (!SB.inSig(px, pz) || P.car && Math.hypot(P.car.vx || 0, P.car.vz || 0) > 25) continue; assign(c, px, pz); continue; }
    if (Math.hypot(px - c.cx, pz - c.cz) > 200) { c.st = 'off'; c.F.root.visible = false; continue; }
    const st = SB.sigState(c.ix, c.iz, t), red = c.axis === 'x' ? st[0] === 'r' : st[1] === 'r';
    c.t -= dt; let sp = 0;
    if (c.st === 'wait') { if (red && c.t < 0) c.st = 'walk'; }
    if (c.st === 'walk') { sp = 1.45; const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); if (d < .3) { c.n++;
        if (c.n > 3 || Math.random() < .25) { c.st = 'off'; c.F.root.visible = false; continue; }
        // dobla la esquina y espera el siguiente cruce
        c.axis = c.axis === 'x' ? 'z' : 'x'; const nx = c.x, nz = c.z; if (c.axis === 'x') { c.side = Math.sign(nz - c.cz) || 1; c.dir = nx < c.cx ? 1 : -1; } else { c.side = Math.sign(nx - c.cx) || 1; c.dir = nz < c.cz ? 1 : -1; }
        startWait(c); c.t = rr(.3, 1.5); continue; }
      c.x += dx / d * sp * dt; c.z += dz / d * sp * dt; c.face = Math.atan2(dx, dz); }
    const F = c.F; F.root.position.set(c.x, SB.groundAt(c.x, c.z), c.z); F.root.rotation.set(0, c.face, 0); FI.poseWalk(F, sp, dt);
    if (c.st === 'wait') { F.head.rotation.y = Math.sin(t * .8 + c.cx) * .5; F.aR.sh.rotation.x = Math.sin(t * .5 + c.cz) > .7 ? -1.6 : 0; F.aR.el.rotation.x = Math.sin(t * .5 + c.cz) > .7 ? -1.8 : 0; }
  }
}

/* ---------------- bucle ---------------- */
let hudT = 0;
SB.HOOKS.world.push((dt, t, px, pz) => {
  updWeather(dt);
  const running = !P.car && (SB.keys.ShiftLeft || SB.keys.ShiftRight);
  updDogs(dt, t, px, pz, running); updCats(dt, t, px, pz); updPigeons(dt, t, px, pz, running); updCoastBirds(dt, t, px, pz); updCross(dt, t, px, pz);
  hudT -= dt; if (hudT < 0) { hudT = .5; const h = SB.clock, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    clk.innerHTML = `<b>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b>${WNAME[W.cur]}${SB.CLK.mode ? ' · fija' : ''}`; }
});
SB.city = { W, buildDog, sidewalkPoint, dogs, cats, pig, cross, setWeather(w) { W.cur = w; W.left = 3; }, scare };
