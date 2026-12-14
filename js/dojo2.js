// STYLEBOLT: IQUIQUE · Dojo II (v1.8) + tiendas del centro
// Torneo STYLE.BOLT con llaves y cinturones, desafío del día, mejoras del dojo que se ven en el mundo,
// y locales del centro con puertas de vidrio que se abren y gente que entra y sale.
const ready = () => new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const SB = await ready();
await new Promise(r => { const w = () => { if (SB.dojo && SB.dojo.RX && SB.combat && SB.places && SB.LOGO) r(); else setTimeout(w, 250); }; w(); });
const { THREE, scene, player: P } = SB; const C = SB.combat, D = SB.dojo, FI = SB.fighter;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const St = () => { const s = C.stats(); s.dojo = s.dojo || { xp: 0, sessions: 0 }; const d = s.dojo; d.up = d.up || {}; d.trophies = d.trophies || 0; d.belt = d.belt || 0; d.daily = d.daily || {}; return s; };
const money = n => '$' + n.toLocaleString('es-CL');
const BELTS = ['Blanco', 'Amarillo', 'Naranjo', 'Verde', 'Azul', 'Café', 'Negro'], BELTC = [0xffffff, 0xf2d230, 0xe08a2a, 0x2fa36b, 0x2d6aa8, 0x7a4a2a, 0x111111];
const MC = new Map(); const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o })); return MC.get(k); };
const B = (w, h, d, x, y, z, c, o, parent = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const ar = SB.LOGO_IMG ? SB.LOGO_IMG.height / SB.LOGO_IMG.width : .46;
const logoPlane = (w, x, y, z, ry, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * ar), new THREE.MeshBasicMaterial({ map: SB.LOGO, transparent: true })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); scene.add(m); return m; };
const fy = D.fy;

/* ======================= MEJORAS DEL DOJO ======================= */
const UPS = [
  { id: 'led', n: 'Iluminación LED', p: 600, xp: 40, d: 'Franjas de luz blanca en todo el dojo' },
  { id: 'cartel', n: 'Letrero en la costanera', p: 900, xp: 90, d: 'Logo gigante frente a Playa Brava: llegan más alumnos' },
  { id: 'pesas', n: 'Terraza de fuerza', p: 1000, xp: 60, d: 'Rack, kettlebells y cuerdas al aire libre (entrena fuerza)' },
  { id: 'grada', n: 'Vitrina de trofeos y gradas', p: 1200, xp: 60, d: 'Tus trofeos del torneo a la vista y público en las peleas' },
  { id: 'ring', n: 'Ring profesional', p: 1500, xp: 80, d: 'Lona negra con el logo, esquineros y banner' },
];
const built = {};
const trophyGroup = new THREE.Group(); scene.add(trophyGroup);
function buildUp(id) {
  if (built[id]) return; built[id] = true; const { X0, X1, Z0, Z1, RX, RZ, RS, wallH } = D, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  if (id === 'led') { const L = { emissive: 0xffffff, emissiveIntensity: 1.4 }; B(X1 - X0 - .6, .08, .08, cx, fy + wallH - .3, Z0 + .25, 0xffffff, L); B(X1 - X0 - .6, .08, .08, cx, fy + wallH - .3, Z1 - .25, 0xffffff, L); B(.08, .08, Z1 - Z0 - .6, X0 + .25, fy + wallH - .3, cz, 0xffffff, L); }
  if (id === 'ring') { B(RS - .32, .02, RS - .32, RX, fy + .25, RZ, 0x111114); logoPlane(RS * .62, RX, fy + .265, RZ, Math.PI / 2, -Math.PI / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(.22, 1.3, .22, RX + sx * RS / 2, fy + .95, RZ + sz * RS / 2, sx * sz > 0 ? 0xb02020 : 0x2050b0);
    B(5.2, 5.2 * ar + .3, .06, RX, fy + wallH - 1.5, Z0 + .35, 0x141414); logoPlane(5, RX, fy + wallH - 1.5, Z0 + .39, 0); }
  if (id === 'pesas') { const x0 = X1 + 1.0, w = 5.5; SB.platforms.push({ x0: x0 - .2, x1: x0 + w, z0: Z0, z1: Z0 + 7, y: fy }); B(w, .3, 7, x0 + w / 2, fy - .13, Z0 + 3.5, 0x2a2a2e); B(w, .03, 7, x0 + w / 2, fy + .03, Z0 + 3.5, 0x1b1b1e);
    for (const dx of [-.6, .6]) for (const dz of [-.55, .55]) B(.08, 2.3, .08, x0 + 2 + dx, fy + 1.15, Z0 + 2 + dz, 0xa9adb3); B(1.9, .04, .04, x0 + 2, fy + 1.45, Z0 + 2, 0xcfd2d6);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.14 + i * .015, .16 + i * .015, .28, 10), mat(0x161618)); m.position.set(x0 + 3.4 + i * .45, fy + .14, Z0 + 5.8); scene.add(m); }
    for (const dz of [-.15, .15]) B(3.6, .05, .05, x0 + 3.4, fy + .05, Z0 + 4.2 + dz, 0xd8c8a0); SB.addColC(x0 + 2, Z0 + 2, 1.4, 1.3);
    SB.HOOKS.interact.push(() => { if (Math.hypot(P.x - (x0 + 2), P.z - (Z0 + 3.4)) < 1.8 && !P.car) { SB.places.exercise('dojo', 'Sentadilla en la terraza', { str: 1 }); return true; } if (Math.hypot(P.x - (x0 + 3.8), P.z - (Z0 + 5)) < 1.8 && !P.car) { SB.places.exercise('dojo', 'Kettlebells y cuerdas', { str: .5, res: .5 }); return true; } return false; });
    ACTS.push({ x: x0 + 2, z: Z0 + 3.4, r: 1.8, label: 'Sentadilla en la terraza' }, { x: x0 + 3.8, z: Z0 + 5, r: 1.8, label: 'Kettlebells y cuerdas' }); }
  if (id === 'grada') { const TX = X0 + 14; B(4.2, .9, .5, TX, fy + .45, Z1 - .45, 0x2a2018); B(4.2, .04, .5, TX, fy + .92, Z1 - .45, 0x111111); const gl = B(4.2, 1.2, .5, TX, fy + 1.55, Z1 - .45, 0x9fc3d6, { transparent: true, opacity: .3 }); gl.castShadow = false; SB.addColC(TX, Z1 - .45, 4.2, .6);
    trophyGroup.position.set(TX, fy + .95, Z1 - .45); syncTrophies(); }
  if (id === 'cartel') { const x = SB.costX(D.cz - 60) + 14, z = D.cz - 60; for (const dz of [-3, 3]) B(.35, 9, .35, x, SB.groundAt(x, z) + 4.5, z + dz, 0x2a2a2e); B(.3, 4.4, 9.4, x, SB.groundAt(x, z) + 10.5, z, 0x141414); logoPlane(8.8, x - .17, SB.groundAt(x, z) + 10.5, z, -Math.PI / 2); logoPlane(8.8, x + .17, SB.groundAt(x, z) + 10.5, z, Math.PI / 2); SB.addColC(x, z, .8, 7); }
}
let trophN = -1;
function syncTrophies() { if (trophN === St().dojo.trophies) return; trophN = St().dojo.trophies; while (trophyGroup.children.length) trophyGroup.remove(trophyGroup.children[0]); const n = Math.min(8, St().dojo.trophies);
  for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.set(-1.7 + i * .48, 0, 0); const gold = mat(0xd4a83a, { metalness: .8, roughness: .25 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.12, .06, .2, 12), gold); cup.position.y = .3; const st = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .14, 8), gold); st.position.y = .13; const base = new THREE.Mesh(new THREE.BoxGeometry(.16, .06, .16), mat(0x111111)); base.position.y = .03; g.add(cup, st, base); trophyGroup.add(g); } }
function buyUp(u) { const s = St(); if (s.dojo.up[u.id]) return; if (SB.MIS.money < u.p) { C.toast('Te falta plata: ' + money(u.p)); return; } C.pay(-u.p); s.dojo.up[u.id] = true; buildUp(u.id); D.gainDojo(u.xp); SB.showZone('Mejora lista: ' + u.n, u.d); SB.save && SB.save(); render(); }
const ACTS = []; // acciones extra del dojo (para el aviso en pantalla)

/* ======================= DESAFÍO DEL DÍA ======================= */
const DAILY = [
  { id: 'bag', t: 'Haz 250 puntos en una sesión de saco', ev: 'bag', ok: v => v >= 250, n: 1 },
  { id: 'spar', t: 'Gana 2 sparrings en el ring', ev: 'spar', ok: v => v === true, n: 2 },
  { id: 'gym', t: 'Entrena en una máquina de cualquier gimnasio', ev: 'gym', ok: v => v > 0, n: 1 },
  { id: 'tround', t: 'Gana una pelea del torneo', ev: 'tround', ok: v => v === true, n: 1 },
  { id: 'rep', t: 'Completa 2 repartos de Style.Bolt', ev: 'rep', ok: () => true, n: 2 },
  { id: 'street', t: 'Gana una pelea callejera contra Los Cóndor Negro', ev: 'street', ok: () => true, n: 1 },
];
const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function daily() { const s = St(), k = dayKey(); if (s.dojo.daily.day !== k) s.dojo.daily = { day: k, i: k % DAILY.length, prog: 0, done: false }; return s.dojo.daily; }
function ev(name, v) { const d = daily(), c = DAILY[d.i]; if (d.done || c.ev !== name || !c.ok(v)) return; d.prog++; if (d.prog >= c.n) { d.done = true; C.pay(500); D.gainDojo(80); SB.showZone('¡Desafío del día completado!', c.t + ' · +$500'); SB.save && SB.save(); } else C.toast('Desafío: ' + d.prog + '/' + c.n); render(); }
SB.HOOKS.ev = SB.HOOKS.ev || []; SB.HOOKS.ev.push(ev);
const emit = (n, v) => { for (const f of SB.HOOKS.ev) f(n, v); };
let lastStreak = SB.MIS.streak, lastWins = St().wins || 0;

/* ======================= TORNEO STYLE.BOLT ======================= */
const NAMES = ['Matías "Tornado" Rivera', 'Camila "Relámpago" Soto', 'Diego "Cóndor" Fuentes', 'Javiera "Pantera" Muñoz', 'Bastián "Roca" Díaz', 'Fernanda "Huracán" Rojas', 'Ignacio "Tiburón" Vega', 'Antonia "Cobra" Reyes'];
const ROUNDS = [{ n: 'Cuartos de final', lv: 1.25, hp: 75 }, { n: 'Semifinal', lv: 1.7, hp: 95 }, { n: 'Final', lv: 2.3, hp: 120 }];
let TO = null;
function startTour() { const s = St(); if (TO || D.busy) return; if (SB.MIS.money < 200) { C.toast('La inscripción cuesta $200'); return; }
  C.pay(-200); const names = [...NAMES].sort(() => Math.random() - .5); TO = { r: 0, names, mode: pick(['kickboxing', 'taekwondo']), e: null, wait: 1.5 }; closeMenu();
  SB.showZone('Torneo STYLE.BOLT', 'Inscripción $200 · 3 peleas · modalidad ' + TO.mode); }
function spawnRound() { const R = ROUNDS[TO.r]; C.select('fists'); P.x = D.RX + 1.8; P.z = D.RZ; P.face = -Math.PI / 2; P.hp = Math.max(P.hp, 70);
  const lv = R.lv + St().dojo.belt * .08, belt = BELTC[Math.min(6, 2 + TO.r * 2)];
  TO.e = C.spawnEnemy(D.RX - 1.8, D.RZ, { spar: true, hp: R.hp, lvl: lv, gi: true, top: 0xf4f4f4, bottom: 0xf4f4f4, belt, glove: 0xb02020, mode: TO.mode, name: TO.names[TO.r], onKO() { roundWon(); } });
  const e = TO.e; e.face = Math.PI / 2; e.state = 'fight';
  SB.showZone(R.n + ' · ' + TO.mode, 'vs ' + TO.names[TO.r]); SB.say(() => [e.x, e.y + 2.1, e.z], pick(['¡Que gane el mejor!', '¡No me la vai a hacer fácil!', 'Con respeto, Goku.', '¡Vamos con todo!']), 2.4); }
function removeE(e) { setTimeout(() => { const i = C.enemies.indexOf(e); if (i >= 0) { scene.remove(e.F.root); C.enemies.splice(i, 1); } }, 2500); }
function roundWon() { const e = TO.e; removeE(e); TO.e = null; emit('tround', true); P.hp = Math.min(100, P.hp + 30);
  if (TO.r >= ROUNDS.length - 1) { const s = St(); s.dojo.trophies++; const up = s.dojo.belt < 6; if (up) s.dojo.belt++; C.pay(1500); D.gainDojo(150); s.tec += 5; syncTrophies();
    SB.showZone('¡CAMPEÓN DEL TORNEO STYLE.BOLT!', '+$1.500 · trofeo #' + s.dojo.trophies + (up ? ' · cinturón ' + BELTS[s.dojo.belt] : '')); TO = null; SB.save && SB.save(); render(); return; }
  TO.r++; TO.wait = 3.5; SB.showZone('¡Ganaste! Pasas a ' + ROUNDS[TO.r].n, 'Recuperas algo de salud · siguiente pelea en segundos'); }
function tourLost(why) { if (TO.e) { TO.e.state = 'done'; removeE(TO.e); } SB.showZone('Quedaste fuera del torneo', why + ' · ' + ROUNDS[TO.r].n); TO = null; render(); }
// mientras hay torneo, E en el ring no inicia otro sparring
SB.HOOKS.interact.unshift(() => !!TO && D.inside());

/* ======================= PANEL DEL SENSEI ======================= */
const css = document.createElement('style'); css.textContent = `
#dj2{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);max-height:84vh;overflow:auto;background:rgba(12,12,16,.95);border:1px solid rgba(255,255,255,.3);border-radius:12px;padding:14px 16px;color:#fff;font:500 15px/1.35 "Barlow Condensed",sans-serif;display:none;z-index:30}
#dj2 h3{margin:0 0 4px;font:400 24px Anton,Impact,sans-serif;letter-spacing:.02em}#dj2 h4{margin:12px 0 4px;font:700 16px "Barlow Condensed",sans-serif;text-transform:uppercase;opacity:.8}
#dj2 button{display:block;width:100%;text-align:left;background:rgba(255,255,255,.08);border:0;color:#fff;font:600 16px "Barlow Condensed",sans-serif;padding:8px 10px;margin:4px 0;border-radius:6px;cursor:pointer;min-height:40px}
#dj2 button:hover{background:rgba(255,255,255,.2)}#dj2 button.dis{opacity:.45}#dj2 small{display:block;opacity:.7;font-weight:500}#dj2 .x{text-align:center;background:#fff;color:#111}`;
document.head.appendChild(css);
const menu = document.createElement('div'); menu.id = 'dj2'; document.body.appendChild(menu);
function render() { if (menu.style.display !== 'block') return; const s = St(), d = daily(), c = DAILY[d.i];
  menu.innerHTML = `<h3>DOJO STYLE.BOLT</h3><div>Cinturón ${BELTS[s.dojo.belt]} · Trofeos ${s.dojo.trophies} · Nivel ${D.lvl()} · Alumnos ${D.students()}</div>
  <h4>Torneo</h4><button data-a="tour">Inscribirme en el Torneo STYLE.BOLT · $200<small>3 peleas seguidas en el ring (cuartos, semi y final). Premio $1.500, trofeo y cinturón.</small></button>
  <h4>Desafío del día</h4><button class="dis">${d.done ? '✓ ' : ''}${c.t}<small>${d.done ? 'Completado · vuelve mañana' : 'Progreso ' + d.prog + '/' + c.n + ' · premio $500'}</small></button>
  <h4>Mejoras del dojo</h4>${UPS.map(u => `<button data-u="${u.id}" class="${s.dojo.up[u.id] ? 'dis' : ''}">${s.dojo.up[u.id] ? '✓ ' : ''}${u.n} · ${money(u.p)}<small>${u.d}</small></button>`).join('')}
  <button class="x" data-a="close">Cerrar</button>`;
  menu.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.a === 'tour') startTour(); else if (b.dataset.a === 'close') closeMenu(); else if (b.dataset.u) buyUp(UPS.find(u => u.id === b.dataset.u)); });
}
function openMenu() { document.exitPointerLock?.(); menu.style.display = 'block'; render(); }
function closeMenu() { menu.style.display = 'none'; }
addEventListener('keydown', e => { if (e.code === 'Escape') closeMenu(); });
const nearSensei = () => D.inside() && Math.hypot(P.x - D.sensei.x, P.z - D.sensei.z) < 2.2;
SB.HOOKS.interact.push(() => { if (nearSensei() && !TO) { openMenu(); return true; } return false; });

/* ======================= TIENDAS DEL CENTRO ======================= */
const fronts = [];
for (const b of SB.blocks.values()) { if (b.style !== 'centro') continue;
  for (const a of [0, 1, 2]) { if ((b.cx === 0 && b.cz > 0 && b.cz < 1400 && a === 0) || (b.cx === -100 && b.cz > 0 && b.cz < 1400 && a === 2)) continue;
    for (const sz of [-1, 1]) fronts.push({ x: b.cx - 26 + a * 26, z: b.cz + sz * 38.45, sz, y: b.top }); } }
const GL = new THREE.MeshStandardMaterial({ color: 0xa8c8d8, roughness: .05, metalness: .5, transparent: true, opacity: .5 });
const FR = mat(0x2a2c30);
const ND = SB.TOUCH ? 10 : 18; const doors = [];
for (let i = 0; i < ND; i++) { const g = new THREE.Group(); const fr = [new THREE.Mesh(new THREE.BoxGeometry(2.6, .15, .14), FR), new THREE.Mesh(new THREE.BoxGeometry(.12, 2.5, .14), FR), new THREE.Mesh(new THREE.BoxGeometry(.12, 2.5, .14), FR)];
  fr[0].position.set(0, 2.5, 0); fr[1].position.set(-1.3, 1.25, 0); fr[2].position.set(1.3, 1.25, 0); g.add(...fr);
  const l = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.4, .04), GL), r = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.4, .04), GL); l.position.y = r.position.y = 1.22; g.add(l, r);
  const sg = new THREE.Mesh(new THREE.BoxGeometry(.9, .22, .03), new THREE.MeshBasicMaterial({ color: 0x2fe07a })); sg.position.set(.75, 2.75, 0); g.add(sg);
  g.visible = false; scene.add(g); doors.push({ g, l, r, o: 0, f: null }); }
const SH = [0xe2574c, 0x3a7bd5, 0xf2f2f2, 0xf2c230, 0x2fa36b, 0x8a4fa0, 0x222222, 0xff8a3d], PA = [0x2b3a55, 0x1f1f1f, 0x6b5a45, 0x3d5a80, 0xc9b99a], SK = [0x8e5c40, 0xc08a68, 0x6e4630, 0xd2a07e, 0xa8714f];
const shoppers = []; for (let i = 0; i < (SB.TOUCH ? 3 : 5); i++) { const F = FI.buildFighter({ skin: pick(SK), top: pick(SH), bottom: pick(PA), shoe: pick([0x222222, 0xf2f2f2]), hair: pick([0x111111, 0x2a1a10, 0x4a3220, 0x777777]) }); F.root.visible = false; scene.add(F.root); shoppers.push({ F, st: 'off', d: null }); }
let assignT = 0;
function updShops(dt, t, px, pz) {
  assignT -= dt;
  if (assignT < 0) { assignT = 1.5; const near = fronts.map(f => [Math.hypot(f.x - px, f.z - pz), f]).filter(a => a[0] < 140).sort((a, b) => a[0] - b[0]).slice(0, ND).map(a => a[1]);
    const used = new Set(doors.map(d => d.f).filter(f => near.includes(f)));
    for (const d of doors) { if (d.f && near.includes(d.f)) continue; const f = near.find(q => !used.has(q)); if (f && !shoppers.some(s => s.d === d && s.st !== 'off')) { used.add(f); d.f = f; d.g.position.set(f.x, f.y, f.z + f.sz * .08); d.g.rotation.y = f.sz > 0 ? 0 : Math.PI; d.g.visible = true; } else if (!f) { d.g.visible = false; d.f = null; } } }
  for (const d of doors) { if (!d.f) continue; const f = d.f; let open = Math.hypot(px - f.x, pz - (f.z + f.sz * 1.4)) < 3.2; for (const s of shoppers) if (s.d === d && s.st !== 'off' && Math.hypot(s.x - f.x, s.z - f.z) < 3) open = true;
    d.o += ((open ? 1 : 0) - d.o) * Math.min(1, dt * 6); d.l.position.x = -.62 - d.o * 1.1; d.r.position.x = .62 + d.o * 1.1; }
  for (const s of shoppers) {
    if (s.st === 'off') { const cand = doors.filter(d => d.f && Math.hypot(d.f.x - px, d.f.z - pz) > 15 && !shoppers.some(o => o.d === d && o.st !== 'off')); if (!cand.length) continue; const d = pick(cand), f = d.f;
      const side = Math.random() < .5 ? -1 : 1; s.d = d; s.st = 'walk'; s.x = f.x + rr(8, 16) * side; s.z = f.z + f.sz * 2.2; s.path = [[f.x, f.z + f.sz * 1.8], [f.x, f.z - f.sz * 1.2]]; s.then = 'shop'; s.F.root.visible = true; continue; }
    const f = s.d && s.d.f; if (!f) { s.st = 'off'; s.F.root.visible = false; s.d = null; continue; }
    if (s.st === 'shop') { s.t -= dt; if (s.t < 0) { s.st = 'walk'; s.F.root.visible = true; s.x = f.x; s.z = f.z - f.sz * .9; const side = Math.random() < .5 ? -1 : 1; s.path = [[f.x, f.z + f.sz * 2.4], [f.x + rr(12, 22) * side, f.z + f.sz * 2.4]]; s.then = 'off'; } continue; }
    const sp = 1.3, tg = s.path[0], dx = tg[0] - s.x, dz = tg[1] - s.z, L = Math.hypot(dx, dz);
    if (L < .3) { s.path.shift(); if (!s.path.length) { if (s.then === 'shop') { s.st = 'shop'; s.t = rr(6, 14); s.F.root.visible = false; } else { s.st = 'off'; s.F.root.visible = false; s.d = null; } continue; } }
    else { s.x += dx / L * sp * dt; s.z += dz / L * sp * dt; s.face = Math.atan2(dx, dz); }
    s.F.root.position.set(s.x, SB.groundAt(s.x, s.z), s.z); s.F.root.rotation.set(0, s.face || 0, 0); FI.poseWalk(s.F, sp, dt);
  }
}

/* ======================= BUCLE ======================= */
const sPanel = () => document.getElementById('dojoP');
SB.HOOKS.post.push((dt, carNear) => {
  const pr = document.getElementById('prompt'); if (!pr || carNear) return; const tag = SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ';
  if (nearSensei() && !TO) { pr.innerHTML = tag + 'Hablar con el sensei (torneo, desafío y mejoras)'; pr.style.display = 'block'; }
  if (TO && D.inside()) { pr.innerHTML = '<b>TORNEO</b> ' + ROUNDS[TO.r].n + (TO.e ? ' · vs ' + TO.e.name : ' · prepárate'); pr.style.display = 'block'; }
  for (const a of ACTS) if (Math.hypot(P.x - a.x, P.z - a.z) < a.r && !P.car) { pr.innerHTML = tag + a.label; pr.style.display = 'block'; }
});
SB.HOOKS.world.push((dt, t, px, pz) => {
  // torneo
  if (TO) { if (!TO.e) { TO.wait -= dt; if (TO.wait <= 0) spawnRound(); }
    else { if (P.hp < 25) tourLost('Te dejaron sin aire'); else if (Math.hypot(P.x - D.RX, P.z - D.RZ) > D.RS) tourLost('Saliste del ring'); } }
  // eventos del mundo para el desafío
  if (SB.MIS.streak > lastStreak) emit('rep'); lastStreak = SB.MIS.streak; const w = St().wins || 0; if (w > lastWins) emit('street'); lastWins = w;
  // panel del dojo con datos nuevos
  const p = sPanel();
  if (p && D.inside()) { const s = St(); p.innerHTML += `<br>Cinturón ${BELTS[s.dojo.belt]} · Trofeos ${s.dojo.trophies}` + (TO ? `<br><b>TORNEO</b> ${ROUNDS[TO.r].n}` : ''); }
  if (menu.style.display === 'block' && !D.inside()) closeMenu();
  if (Math.hypot(px, pz) < 1500) updShops(dt, t, px, pz); else for (const d of doors) d.g.visible = false;
});
// mejoras ya compradas (partida guardada)
setInterval(() => { const s = St(); for (const u of UPS) if (s.dojo.up[u.id]) buildUp(u.id); if (built.grada) syncTrophies(); }, 3000);
SB.dojo2 = { startTour, get TO() { return TO; }, buyUp, UPS, daily, ev, openMenu, fronts, doors, shoppers };
