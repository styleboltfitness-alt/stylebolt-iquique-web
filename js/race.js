// STYLE.BOLT: Iquique · race.js 1.1 (beta 13: sin vueltas en U en el centro y despeja postes y cierres del trazado; beta 12) · CARRERAS URBANAS
// 4 recorridos sobre calles reales del juego, con 3 rivales, puertas de control, medallas, fantasma de tu mejor tiempo
// y salas: si otro jugador de tu sala acepta, corren juntos de verdad (posición sincronizada por net.js, no simulada).
await new Promise(r => { if (window.SB && window.SB.b12) return r(); addEventListener('sb-b12', () => r(), { once: true }); });
const SB = window.SB, B = SB.b12, P = SB.player, C = SB.combat, { THREE } = SB, $ = id => document.getElementById(id);
const cl = SB.clamp, esc = B.esc;
const poi = n => { const p = SB.POIS.find(o => o.n === n || o.n.startsWith(n)); return p ? [p.x, p.z] : [0, 0]; };
const TR = [
  { id: 'costa', n: 'Costanera Brava-Bellavista', d: 'Por Av. Arturo Prat, de Playa Brava a Bellavista', pts: () => [[SB.costX(3500) + 5, 3500], [SB.costX(2500) + 5, 2500], [SB.costX(1600) + 5, 1600], [SB.costX(950) + 5, 950]] },
  { id: 'centro', n: 'Vuelta al centro', d: 'Curvas cerradas entre la plaza y Barros Arana', pts: () => [[150, 90], [400, -60], [450, 384], [211, 484], [95, 376], [150, 100]] },
  { id: 'norte', n: 'Puerto-ZOFRI', d: 'Del centro al Mall ZOFRI por la costanera norte', pts: () => [[SB.costX(-180) + 5, -180], poi('Mall ZOFRI')] },
  { id: 'moto', n: 'Moto Cavancha', d: 'Solo motos, ida y vuelta por la península', moto: true, pts: () => [[SB.costX(1500) + 5, 1500], [SB.costX(2350) + 5, 2350], [SB.costX(2900) + 5, 2900], [420, 2600], [420, 1700], [SB.costX(1500) + 5, 1500]] },
];
const RIV = [['Kata', 0xb02a24], ['El Pampino', 0x2d5e8c], ['Nano', 0xe0a430]];
/* ---------- trazado: ruta del GPS, remuestreada cada 6 m y con las esquinas redondeadas ---------- */
function build(T) {
  if (T.L) return T; const A = T.pts(); let raw = [];
  for (let i = 0; i + 1 < A.length; i++) { const r = SB.gps.route(A[i][0], A[i][1], A[i + 1][0], A[i + 1][1], true); const pp = r && r.pts.length > 1 ? r.pts : [A[i], A[i + 1]]; for (const p of pp) { const q = raw[raw.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1) raw.push([p[0], p[1]]); } }
  // quita retrocesos (la ruta vuelve sobre sí misma al enganchar un punto intermedio)
  for (let k = 0; k < 4; k++) for (let i = 1; i < raw.length - 1; i++) { const a = raw[i - 1], b = raw[i], c = raw[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; if ((ux * vx + uz * vz) / ((Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1) < -.85) { raw.splice(i, 1); i--; } }
  let P0 = []; for (let i = 0; i + 1 < raw.length; i++) { const a = raw[i], b = raw[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6)); for (let k = 0; k < n; k++) P0.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } P0.push(raw[raw.length - 1]);
  for (let k = 0; k < 3; k++) P0 = P0.map((p, i) => i && i < P0.length - 1 ? [(P0[i - 1][0] + p[0] * 2 + P0[i + 1][0]) / 4, (P0[i - 1][1] + p[1] * 2 + P0[i + 1][1]) / 4] : p);
  // separa el trazado de muros y postes (3,8 m a cada lado) y vuelve a suavizar; los autos estacionados se retiran durante la carrera
  if (SB.street) SB.street.clearPath(P0, 8); if (SB.calle) SB.calle.clearPath(P0, 8);
  for (let k = 0; k < 5; k++) { P0 = P0.map(p => { const q = { x: p[0], z: p[1] }; SB.collide(q, 3.8); return Math.hypot(q.x - p[0], q.z - p[1]) < 4 ? [q.x, q.z] : p; }); P0 = P0.map((p, i) => i && i < P0.length - 1 ? [(P0[i - 1][0] + p[0] * 2 + P0[i + 1][0]) / 4, (P0[i - 1][1] + p[1] * 2 + P0[i + 1][1]) / 4] : p); }
  if (SB.street) SB.street.restore(); if (SB.calle) SB.calle.restore();
  T.p = P0; T.s = [0]; for (let i = 1; i < P0.length; i++) T.s.push(T.s[i - 1] + Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1])); T.L = T.s[T.s.length - 1];
  T.h = P0.map((p, i) => { const a = P0[Math.max(0, i - 1)], b = P0[Math.min(P0.length - 1, i + 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); });
  // velocidad posible por curvatura, propagada hacia atrás para frenar antes de la esquina
  const V = T.h.map((h, i) => { const j = Math.min(T.h.length - 1, i + 2), k = Math.max(0, i - 2), d = Math.abs(SB.angDiff(T.h[j], T.h[k])) / Math.max(1, T.s[j] - T.s[k]); return Math.min(T.moto ? 39 : 37, Math.sqrt(9 / Math.max(d, 1e-4))); });
  for (let i = V.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 8 * (T.s[i + 1] - T.s[i]))); T.v = V;
  let t = 0, v = 0; for (let i = 1; i < V.length; i++) { const ds = T.s[i] - T.s[i - 1]; v = Math.min(V[i], Math.sqrt(v * v + 2 * 7 * ds)); t += ds / Math.max(3, v); } T.ideal = t;
  T.med = [t * 1.12, t * 1.3, t * 1.6]; // oro, plata, bronce
  T.cp = []; const n = Math.max(4, Math.round(T.L / 230)); for (let k = 1; k <= n; k++) T.cp.push(T.L * k / n); return T;
}
const at = (T, s) => { s = cl(s, 0, T.L - .01); let lo = 0, hi = T.s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.s[m] <= s) lo = m; else hi = m; } const k = (s - T.s[lo]) / (T.s[hi] - T.s[lo] || 1), a = T.p[lo], b = T.p[hi]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, h: T.h[lo] + SB.angDiff(T.h[hi], T.h[lo]) * k, v: T.v[lo], i: lo }; };
/* ---------- malla: puertas y flechas en el suelo ---------- */
const gate = new THREE.Group(); gate.visible = false; SB.scene.add(gate);
{ const fl = SB.canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 512, 96); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) { g.fillStyle = '#f2f2ee'; g.fillRect(i * 16, j * 16, 16, 16); g.fillRect(416 + i * 16, j * 16, 16, 16); } g.fillStyle = '#fff'; g.font = '700 58px Anton,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STYLE.BOLT', 256, 50); });
  const pm = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: .6 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, 6, 10), pm); m.position.set(s * 8.5, 3, 0); gate.add(m); }
  const b = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.9), new THREE.MeshBasicMaterial({ map: fl })); b.position.y = 5.6; b.rotation.y = Math.PI; gate.add(b); const b2 = b.clone(); b2.rotation.y = 0; b2.position.z = .03; gate.add(b2); }
const chev = (() => { const s = new THREE.Shape(); s.moveTo(-1.3, -.7); s.lineTo(0, .7); s.lineTo(1.3, -.7); s.lineTo(1.3, -1.3); s.lineTo(0, .1); s.lineTo(-1.3, -1.3); const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xf2f2ee, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 400); m.frustumCulled = false; m.visible = false; SB.scene.add(m); return m; })();
const o3 = new THREE.Object3D();
function drawChev(T) { let n = 0; for (let s = 14; s < T.L && n < 400; s += Math.max(16, T.L / 398)) { const q = at(T, s); o3.position.set(q.x, SB.groundAt(q.x, q.z) + .3, q.z); o3.rotation.set(0, q.h, 0); o3.scale.setScalar(1.35); o3.updateMatrix(); chev.setMatrixAt(n++, o3.matrix); } chev.count = n; chev.instanceMatrix.needsUpdate = true; chev.visible = true; }
/* ---------- carrera ---------- */
let R = null, inv = null, lone = null;
const ghostKey = id => 'sb_ghost_' + id, fmt = t => { const m = Math.floor(t / 60), s = (t % 60).toFixed(1).padStart(4, '0').replace('.', ','); return m + ':' + s; };
function mkCar(model, col, op) { const G = SB.carGeo(model, col, 0x141414, { wheels: true }); const mt = op ? new THREE.MeshBasicMaterial({ color: 0xbfeee4, transparent: true, opacity: .28, depthWrite: false }) : SB.CARM; const g = new THREE.Group(); const m = new THREE.Mesh(G.body, mt); m.castShadow = !op; g.add(m); g.rotation.order = 'YXZ'; SB.scene.add(g); return g; }
function dropLoaner() { if (!lone) return; const c = lone; lone = null; if (P.car === c) SB.respawn(c.x + Math.cos(c.h) * 2.2, c.z - Math.sin(c.h) * 2.2, c.h); const i = SB.cars.indexOf(c); if (i >= 0) SB.cars.splice(i, 1); SB.scene.remove(c.g); }
function start(id, wait = 0) {
  const T = build(TR.find(t => t.id === id)); if (P.seq || !B.begin('carrera', () => finish(false))) return; SB.quests.openPanel(false); dropLoaner();
  const q = at(T, 2); let c = P.car && !!P.car.M.moto === !!T.moto ? P.car : null;
  if (!c) { if (P.car) SB.respawn(P.car.x, P.car.z, P.car.h); c = lone = SB.spawnCar(q.x, q.z, q.h, T.moto ? 'moto' : 'hatch', 0x141416, 0xf2f2ee, { unlocked: true }); SB.enterCar(c); }
  const lx = Math.cos(q.h), lz = -Math.sin(q.h); c.x = q.x + lx * 2.2; c.z = q.z + lz * 2.2; c.h = q.h; c.vx = c.vz = c.w = 0; c.damage = Math.min(c.damage, .2); c.engine = false; SB.cam.yaw = q.h + Math.PI; SB.cam.init = false;
  if (SB.street) SB.street.clearPath(T.p); if (SB.calle) SB.calle.clearPath(T.p);
  SB.noTraffic = true; for (const o of SB.cars) if (o !== c && T.p.some(p => (p[0] - o.x) ** 2 + (p[1] - o.z) ** 2 < 36)) { o.g.visible = false; o._rx = o.x; o.x += 1e6; }
  let gh = null; try { gh = JSON.parse(localStorage.getItem(ghostKey(id)) || 'null'); } catch (_) {}
  const online = B.online(); const f = 1 + Math.min(.05, (B.st().race[id]?.n || 0) * .012);
  R = { T, c, t: -3.2 - wait, cp: 0, s: 0, i: 0, rec: [], recT: 0, last: 9, bad: 0, gh, gm: gh && gh.d ? mkCar(T.moto ? 'moto' : 'hatch', 0xffffff, true) : null,
    riv: RIV.map(([n, col], k) => ({ n, s: -k * 7 + 5, v: 0, off: [-2.6, 2.6, -2.2][k], k: [.965, .93, .885][k] * f, g: mkCar(T.moto ? 'moto' : ['hatch', 'sedan', 'hatch'][k], col), fin: 0 })), online };
  if (online) R.riv.forEach(r => { r.k *= .97; }); drawChev(T); setGate(); SB.showZone(T.n, 'Oro ' + fmt(T.med[0]) + ' · ' + (T.L / 1000).toFixed(1).replace('.', ',') + ' km · calle cerrada al tráfico');
}
function setGate() { const T = R.T, s = T.cp[R.cp]; if (s === undefined) return; const q = at(T, s); gate.position.set(q.x, SB.groundAt(q.x, q.z), q.z); gate.rotation.y = q.h; gate.visible = true; B.dots = [{ x: q.x, z: q.z, c: '#f2f2ee', r: 9 }]; }
function finish(ok) {
  const r = R; if (!r) return; R = null; B.end(); B.dots = []; gate.visible = false; chev.visible = false; SB.noTraffic = false; if (SB.street) SB.street.restore(); if (SB.calle) SB.calle.restore(); for (const v of r.riv) SB.scene.remove(v.g); if (r.gm) SB.scene.remove(r.gm); for (const o of SB.cars) if (o._rx !== undefined) { o.x = o._rx; delete o._rx; o.g.visible = true; }
  r.c.engine = P.car === r.c; if (!ok) { SB.showZone('Carrera abandonada', r.T.n); return; }
  const T = r.T, t = r.t, pos = 1 + r.riv.filter(v => v.fin && v.fin < t).length, m = t <= T.med[0] ? 3 : t <= T.med[1] ? 2 : t <= T.med[2] ? 1 : 0, S = B.st().race, old = S[T.id] || { m: 0, t: 0, n: 0 };
  const first = m > old.m; const pay = Math.round(([0, 300, 700, 1300][m] * (first ? 1 : .3) + [500, 250, 100, 0][pos - 1]) / 10) * 10, best = !old.t || t < old.t;
  if (best) { try { localStorage.setItem(ghostKey(T.id), JSON.stringify({ t, d: r.rec })); } catch (_) {} }
  S[T.id] = { m: Math.max(old.m, m), t: best ? +t.toFixed(2) : old.t, n: old.n + (pos === 1 ? 1 : 0) };
  B.reward(pay, 60 + m * 60 + (pos === 1 ? 80 : 0), 'Carrera'); if (m) B.ev('race', m);
  SB.showZone(pos + '.º lugar · ' + fmt(t), (['Sin medalla', 'Medalla de bronce', 'Medalla de plata', 'Medalla de ORO'][m]) + (best ? ' · nuevo récord personal' : ' · tu récord: ' + fmt(old.t)) + ' · +$' + pay.toLocaleString('es-CL'));
}
SB.HOOKS.world.push(dt => {
  if (inv && Date.now() > inv.until) inv = null;
  if (!R) { if (lone && P.car !== lone && Math.hypot(lone.x - P.x, lone.z - P.z) > 60) dropLoaner(); return; }
  const r = R, T = r.T, c = r.c, t0 = r.t; r.t += dt;
  if (P.car !== c) { if (!P.seq) finish(false); return; }
  if (r.t < 0) { c.engine = false; c.vx = c.vz = 0; const n = Math.ceil(-r.t); if (n !== r.last && n <= 3) { r.last = n; B.count(n); } } else if (t0 < 0) { c.engine = true; B.count('¡YA!'); SB.sfx.horn && SB.sfx.horn(); }
  // progreso del jugador: busca el tramo más cercano alrededor del último
  let bi = r.i, bd = 1e9; for (let i = Math.max(0, r.i - 6); i < Math.min(T.p.length, r.i + 26); i++) { const d = (T.p[i][0] - c.x) ** 2 + (T.p[i][1] - c.z) ** 2; if (d < bd) { bd = d; bi = i; } } r.i = bi; r.s = T.s[bi]; bd = Math.sqrt(bd);
  const g = T.cp[r.cp], q = at(T, g), dg = Math.hypot(q.x - c.x, q.z - c.z);
  if (r.t > 0 && (dg < 13 || (r.s > g && bd < 14))) { r.cp++; if (r.cp >= T.cp.length) { finish(true); return; } C.toast('Control ' + r.cp + '/' + T.cp.length + ' · ' + fmt(r.t)); setGate(); }
  // perdido o volcado: vuelve al último control
  if (r.s > (r.ms || 0) + 4) { r.ms = r.s; r.mt = r.t; } r.bad = r.t > 4 && (bd > 45 || c.y < -.5 || r.t - (r.mt || 0) > 4 && Math.abs(c.speed) < 5) ? r.bad + dt : 0; if (r.bad > 3) { r.bad = 0; r.ms = 0; c.w = 0; c.damage = Math.min(c.damage, .5); const b = at(T, r.cp ? T.cp[r.cp - 1] : 4); c.x = b.x; c.z = b.z; c.h = b.h; c.vx = c.vz = 0; r.i = b.i; SB.cam.init = false; SB.cam.yaw = b.h + Math.PI; C.toast('De vuelta al último control'); }
  if (r.t > 0) { r.recT -= dt; if (r.recT <= 0) { r.recT += .2; r.rec.push(Math.round(c.x * 10), Math.round(c.z * 10), Math.round(c.h * 100)); }
    if (r.gm) { const u = r.t / .2, i = Math.floor(u) * 3, d = r.gh.d; if (i + 5 < d.length) { const k = u % 1; r.gm.visible = true; r.gm.position.set((d[i] + (d[i + 3] - d[i]) * k) / 10, 0, (d[i + 1] + (d[i + 4] - d[i + 1]) * k) / 10); r.gm.position.y = SB.groundAt(r.gm.position.x, r.gm.position.z); r.gm.rotation.y = d[i + 2] / 100; } else r.gm.visible = false; } }
  for (const v of r.riv) {
    const a = at(T, Math.max(0, v.s)); if (r.t > 0) { const gap = v.s - r.s, rb = cl(1 - gap / 700, .9, 1.07); let vt = a.v * v.k * rb; for (const o of r.riv) if (o !== v && o.s > v.s && o.s - v.s < 6 && Math.abs(o.off - v.off) < 1.6) vt = Math.min(vt, o.v * .95); if (v.fin) vt = 0; v.v = vt > v.v ? Math.min(vt, v.v + dt * 7.4) : Math.max(vt, v.v - dt * 12); v.s += v.v * dt; if (!v.fin && v.s >= T.L) v.fin = r.t; }
    const lx = Math.cos(a.h), lz = -Math.sin(a.h); let x = a.x + lx * v.off, z = a.z + lz * v.off; const ex = v.s < 0 ? v.s : 0; x += Math.sin(a.h) * ex; z += Math.cos(a.h) * ex;
    const H = SB.hitCars(c, x, z, a.h, 4.1, T.moto ? .8 : 1.8); if (H) { c.x += H.nx * H.pen; c.z += H.nz * H.pen; const vn = (c.vx - Math.sin(a.h) * v.v) * H.nx + (c.vz - Math.cos(a.h) * v.v) * H.nz; if (vn < 0) { c.vx -= vn * .7 * H.nx; c.vz -= vn * .7 * H.nz; if (-vn > 3) { SB.sfx.crash(Math.min(1, -vn / 25)); SB.shake(.15); } v.v *= .94; } }
    v.g.position.set(x, SB.groundAt(x, z), z); const pr = v.h ?? a.h; v.h = pr + SB.angDiff(a.h, pr) * Math.min(1, dt * 9); v.g.rotation.set(0, v.h, T.moto ? -cl(SB.angDiff(a.h, pr) * 6, -.7, .7) : 0);
  }
  const all = r.riv.map(v => ({ n: v.n, s: v.s })); for (const o of SB.net.remote.values()) if (o.rc && o.rc[0] === T.id) all.push({ n: o.name, s: o.rc[1], on: 1 }); const pos = 1 + all.filter(v => v.s > r.s).length, ah = all.filter(v => v.s > r.s).sort((a, b) => a.s - b.s)[0];
  B.text(`<b>${pos}.º</b>/${all.length + 1} &nbsp; ${r.t < 0 ? 'Prepárate' : fmt(r.t)} <small>· control ${r.cp + 1}/${T.cp.length}${ah ? ' · ' + esc(ah.n) + ' a ' + Math.round(ah.s - r.s) + ' m' : ' · vas primero'}</small>`);
});
/* ---------- sala: invitación y posiciones reales de los demás ---------- */
let myInv = null;
(SB.HOOKS.netOut ??= []).push(st => { if (R) st.rc = [R.T.id, Math.round(R.s)]; if (myInv && Date.now() < myInv.until) st.rv = [myInv.id, myInv.k]; });
(SB.HOOKS.netIn ??= []).push((r, pr) => { r.rc = Array.isArray(pr.rc) && TR.some(t => t.id === pr.rc[0]) ? [pr.rc[0], +pr.rc[1] || 0] : null;
  if (Array.isArray(pr.rv) && TR.some(t => t.id === pr.rv[0]) && r.rvk !== pr.rv[1]) { r.rvk = pr.rv[1]; if (!R && !B.cur) { inv = { id: pr.rv[0], n: r.name, until: Date.now() + 11000 }; SB.showZone(r.name + ' abre una carrera', TR.find(t => t.id === inv.id).n + ' · MISIONES > Carreras para unirte'); } } });
function invite(id) { myInv = { id, k: Math.floor(Math.random() * 1e6), until: Date.now() + 11000 }; start(id, 11); }
/* ---------- panel ---------- */
const MED = ['–', 'Bronce', 'Plata', 'ORO'];
(SB.HOOKS.qtabs ??= []).push({ id: 'race', label: 'Carreras', html() { const S = B.st().race;
  return `<h2>CARRERAS URBANAS</h2><div>Te prestamos vehículo si no tienes uno. Derrapa con ${SB.TOUCH ? 'DERRAPE' : 'Espacio'}.</div>` + (inv ? `<div class="it"><span class="ok">${esc(inv.n)} te espera en ${esc(TR.find(t => t.id === inv.id).n)}</span><button class="pri" data-do="join">Unirme</button></div>` : '') +
    TR.map(T => { const s = S[T.id]; return `<div class="it"><span>${T.n}<small>${T.d}${s ? '<br>' + MED[s.m] + (s.t ? ' · récord ' + fmt(s.t) : '') : ''}</small></span><span style="white-space:nowrap"><button class="pri" data-do="go" data-v="${T.id}">Correr</button>${B.online() ? ` <button data-do="inv" data-v="${T.id}">Con la sala</button>` : ''}</span></div>`; }).join('') + `<div class="it"><small>El fantasma celeste es tu mejor tiempo. En sala, los demás corredores son personas conectadas; Kata, El Pampino y Nano son rivales del juego.</small></div>`; },
  act(a, v) { if (a === 'go') start(v); else if (a === 'inv') invite(v); else if (a === 'join' && inv) { const l = Math.max(0, (inv.until - Date.now()) / 1000 - .2), id = inv.id; inv = null; start(id, l); } } });
SB.race = { TR, build, at, start, finish, fmt, get R() { return R; }, get lone() { return lone; } };
