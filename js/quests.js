// STYLE.BOLT: Iquique · quests.js 2.2 (beta 12: pestañas e historia de 11 capítulos) · MISIONES
// Historia principal (7 capítulos), misiones secundarias de personajes (NPC con "!"), encargos al teléfono,
// lugares por descubrir, niveles con XP y desbloqueos. Todo se guarda en stats.q (save.js).
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.nico && SB.combat && SB.dojo && SB.gps && SB.home && SB.start && SB.mapRoads.length) r(); else setTimeout(w, 250); }; w(); });
const { THREE } = SB, C = SB.combat, P = SB.player, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const pos = () => P.car ? [P.car.x, P.car.z] : [P.x, P.z];
const Q = () => { const s = C.stats(); if (!s.q) s.q = {}; const q = s.q; q.story ??= 0; q.side ??= {}; q.found ??= []; q.lvl ??= 1; q.unl ??= []; return q; };
const bonus = () => (Q().unl.includes(6) ? 1.25 : 1);
function reward(money, xp, label) { const m = Math.round(money * bonus()); if (m) C.pay(m); if (xp) C.addXP(xp, label); levelCheck(); SB.save && SB.save(); return m; }

/* ======================= NIVELES ======================= */
const LV = [0, 150, 400, 800, 1400, 2200, 3200, 4500, 6000, 8000, 10500, 13500];
const UNLOCK = {
  2: ['Carrera Costanera', 'La Flaca te espera en Playa Brava'],
  3: ['Encargos mejor pagados', 'Los encargos del teléfono pagan 50% más'],
  4: ['Auto deportivo propio', 'Te espera estacionado frente a tu casa'],
  5: ['Polerón Campeón dorado', 'Nuevo color en el creador de personaje'],
  6: ['Entrenador certificado', '+25% de dinero en todas las misiones'],
};
const xp = () => C.stats().xp || 0;
const lvlOf = x => { let l = 1; while (l < LV.length && x >= LV[l]) l++; return l; };
function levelCheck() {
  const q = Q(), l = lvlOf(xp());
  while (q.lvl < l) { q.lvl++; const u = UNLOCK[q.lvl]; if (u && !q.unl.includes(q.lvl)) { q.unl.push(q.lvl); applyUnlock(q.lvl); }
    setTimeout(() => SB.showZone('¡Nivel ' + q.lvl + '!', u ? 'Desbloqueaste: ' + u[0] + ' · ' + u[1] : 'Sigue así'), 600); }
  drawLv();
}
let sportCar = null;
function applyUnlock(n) {
  if (n === 4 && !sportCar) { const H = SB.home; const a = H.face + Math.PI; sportCar = SB.spawnCar(H.x + Math.sin(a) * 9 + 4, H.z + Math.cos(a) * 9 + 6, H.face, 'hatch', 0x0d0d0d, 0xf2f2ee, { own: true }); }
  if (n === 5 && !SB.PAL.topC.includes(0xc9a227)) SB.PAL.topC.push(0xc9a227);
}
/* ======================= HUD ======================= */
const css = document.createElement('style');
css.textContent = `
#qLv{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 236px);width:190px;font:600 14px "Barlow Condensed",sans-serif;color:#fff;text-shadow:0 1px 2px #000}
@media (max-width:700px){#qLv{width:140px;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 182px)}}
#qLv i{display:block;height:4px;background:rgba(255,255,255,.2);border-radius:2px;margin-top:2px;overflow:hidden}#qLv i b{display:block;height:100%;background:#c86bff}
#qTrack{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 262px);max-width:300px;background:rgba(10,10,12,.7);border-left:3px solid #c86bff;border-radius:4px;padding:6px 10px;font:500 15px/1.25 "Barlow Condensed",sans-serif;color:#fff;display:none;pointer-events:none}
#qTrack b{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#d7b5ff}
@media (max-width:700px){#qTrack{bottom:calc(max(16px,env(safe-area-inset-bottom)) + 206px);max-width:220px;font-size:13px}}
body.touch #qTrack{bottom:auto;top:max(96px,env(safe-area-inset-top));max-width:240px;font-size:13px}
#qBtn{position:absolute;right:calc(max(20px,env(safe-area-inset-right)) + 84px);top:max(160px,env(safe-area-inset-top));font:700 15px "Barlow Condensed",sans-serif;background:rgba(10,10,12,.7);color:#fff;border:1px solid rgba(255,255,255,.45);border-radius:6px;padding:6px 12px;min-height:36px;cursor:pointer;pointer-events:auto;z-index:6}
body.touch #qBtn{top:max(10px,env(safe-area-inset-top));right:236px;padding:4px 10px;min-height:34px}
#qBtn.new::after{content:'!';display:inline-block;margin-left:5px;background:#c86bff;color:#fff;border-radius:50%;width:16px;height:16px;line-height:16px;text-align:center;font-size:12px}
#qP{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(600px,94vw);max-height:88vh;overflow:auto;background:rgba(12,12,14,.96);border:1px solid rgba(255,255,255,.2);border-radius:10px;color:#fff;padding:14px 18px;font:500 16px/1.3 "Barlow Condensed",sans-serif;z-index:50;display:none}
#qP h2{margin:0 0 4px;font:400 28px Anton,Impact,sans-serif}
#qP h3{margin:12px 0 4px;font:600 13px "Barlow Condensed",sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#bbb}
#qP .it{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)}
#qP .it small{color:#aaa;display:block}
#qP .ok{color:#7ee08a}#qP .lk{color:#777}
#qP button{font:600 15px "Barlow Condensed",sans-serif;border-radius:6px;padding:7px 11px;min-height:38px;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:#1a1a1c;color:#fff;white-space:nowrap}
#qP button.pri{background:#f2f2ee;color:#111;border-color:#fff}
#qTimer{position:absolute;left:50%;transform:translateX(-50%);top:max(64px,env(safe-area-inset-top));font:400 34px Anton,Impact,sans-serif;color:#fff;text-shadow:0 2px 0 #000;display:none;pointer-events:none}
body.touch #qTimer{top:max(92px,env(safe-area-inset-top));font-size:26px}`;
document.head.appendChild(css);
const hud = $('hud');
const lvEl = document.createElement('div'); lvEl.id = 'qLv'; hud.appendChild(lvEl);
const track = document.createElement('div'); track.id = 'qTrack'; hud.appendChild(track);
const timerEl = document.createElement('div'); timerEl.id = 'qTimer'; hud.appendChild(timerEl);
const qBtn = document.createElement('button'); qBtn.id = 'qBtn'; qBtn.textContent = 'MISIONES'; hud.appendChild(qBtn);
const panel = document.createElement('div'); panel.id = 'qP'; document.body.appendChild(panel);
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) { qBtn.addEventListener(ev, e => e.stopPropagation()); panel.addEventListener(ev, e => e.stopPropagation()); }
function drawLv() { const x = xp(), l = lvlOf(x), a = LV[l - 1] || 0, b = LV[l] || (a + 3000); lvEl.innerHTML = `Nivel ${l} · ${x.toLocaleString('es-CL')} XP<i><b style="width:${Math.min(100, (x - a) / (b - a) * 100).toFixed(0)}%"></b></i>`; }

/* ======================= MARCADORES ======================= */
const ringMat = new THREE.MeshBasicMaterial({ color: 0xc86bff, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, fog: false });
function marker(r = 4) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.2, 40, 1, true), ringMat)); const b = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xc86bff, transparent: true, opacity: .25, depthWrite: false, fog: false })); b.position.y = 30; g.add(b); g.visible = false; SB.scene.add(g); return g; }
const M1 = marker(), M2 = marker(3); M2.children[1].visible = false;
const itemGeo = new THREE.OctahedronGeometry(.45), itemMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xff9a00, emissiveIntensity: .8, roughness: .3 });

/* ======================= MISIÓN ACTIVA ======================= */
// A = { kind, title, giver, pts, i, limit, t, car, items, enemies, money, xp, onDone }
let A = null;
function setTrack() {
  if (!A) { track.style.display = 'none'; timerEl.style.display = 'none'; return; }
  let s = '';
  if (A.kind === 'collect') s = `Recoge los objetos perdidos: ${A.items.filter(m => !m.visible).length}/${A.items.length}`;
  else if (A.kind === 'fight') s = `Derrota a Los Cóndor Negro: ${A.enemies.filter(e => e.state === 'ko' || e.hp <= 0).length}/${A.enemies.length}`;
  else s = (A.pts.length > 1 ? `Punto ${A.i + 1}/${A.pts.length}: ` : '') + (A.pts[A.i][2] || 'Llega al marcador');
  if (A.car && !P.car) s += ' · necesitas un auto';
  track.innerHTML = `<b>${esc(A.giver || 'Misión')}</b>${esc(A.title)}<br>${esc(s)}`; track.style.display = 'block';
}
function begin(m) {
  if (A) abort(true);
  A = Object.assign({ i: 0, t: 0 }, m); SB.showZone(A.title, A.intro || '');
  if (A.kind === 'collect') { A.items = A.spots.map(([x, z]) => { const o = new THREE.Mesh(itemGeo, itemMat); o.position.set(x, SB.groundAt(x, z) + .8, z); SB.scene.add(o); return o; }); SB.gps.clear(); }
  if (A.kind === 'fight') { A.enemies = A.spots.map(([x, z]) => C.spawnEnemy(x, z, { hp: 50 + xp() / 60, lvl: 1 + Math.min(1, xp() / 1500) })); }
  routeNext(); setTrack(); openPanel(false);
}
function routeNext() {
  M1.visible = M2.visible = false;
  if (!A || !A.pts || !A.pts.length) return;
  const p = A.pts[A.i]; M1.position.set(p[0], SB.groundAt(p[0], p[1]), p[1]); M1.visible = true;
  const nx = A.pts[A.i + 1]; if (nx && A.kind === 'race') { M2.position.set(nx[0], SB.groundAt(nx[0], nx[1]), nx[1]); M2.visible = true; }
  try { SB.gps.setDest(p[0], p[1], p[2] || A.title); } catch (_) {}
}
function cleanup() { M1.visible = M2.visible = false; if (A && A.items) for (const o of A.items) o.parent && o.parent.remove(o); timerEl.style.display = 'none'; try { SB.gps.clear(); } catch (_) {} }
function complete() { const m = A; cleanup(); A = null; setTrack(); const got = reward(m.money, m.xp, m.title); SB.showZone('¡Misión cumplida!', m.title + ' · +$' + got.toLocaleString('es-CL') + ' · +' + m.xp + ' XP'); m.onDone && m.onDone(); for (const f of SB.HOOKS.ev || []) f('quest', m.id); }
function abort(silent, why) { const m = A; cleanup(); if (m && m.enemies) for (const e of m.enemies) if (e.state !== 'ko') e.hp = 0; A = null; setTrack(); if (!silent) SB.showZone('Misión fallida', why || (m ? m.title : '')); }
SB.HOOKS.world.push(dt => {
  if (!A) return;
  A.t += dt; const [px, pz] = pos();
  if (A.limit) { const left = A.limit - A.t; timerEl.textContent = Math.max(0, Math.ceil(left)) + ' s'; timerEl.style.display = 'block'; timerEl.style.color = left < 10 ? '#ff6a5a' : '#fff'; if (left <= 0) { abort(false, 'Se acabó el tiempo'); return; } }
  if (A.kind === 'collect') { for (const o of A.items) if (o.visible) { o.rotation.y += dt * 2; o.position.y = SB.groundAt(o.position.x, o.position.z) + .8 + Math.sin(A.t * 3 + o.position.x) * .15; if (Math.hypot(o.position.x - px, o.position.z - pz) < 2.6) { o.visible = false; C.toast('¡Encontrado!'); setTrack(); } }
    if (A.items.every(o => !o.visible)) complete(); return; }
  if (A.kind === 'fight') { if (A.enemies.every(e => e.state === 'ko' || e.hp <= 0)) complete(); else if (Math.floor(A.t * 2) !== Math.floor((A.t - dt) * 2)) setTrack(); return; }
  if (A.pts && A.pts.length) { const p = A.pts[A.i], r = P.car ? 14 : 9;
    if (Math.hypot(p[0] - px, p[1] - pz) < r) { if (A.car && !P.car) { return; } A.i++; if (A.i >= A.pts.length) { complete(); return; } C.toast(A.kind === 'race' ? 'Control ' + A.i + '/' + A.pts.length : '¡Bien! Sigue al próximo punto'); routeNext(); setTrack(); } }
  M1.rotation.y += dt * .6;
});

/* ======================= HISTORIA ======================= */
const dragonPOI = () => SB.POIS.find(p => p.n === 'Cerro Dragón');
const STORY = [ // 7 capítulos originales + 4 de la beta 12
  { t: 'Bienvenido a Iquique', d: 'Llega al Style.Bolt Focus Club, frente a Playa Brava', at: () => [SB.GYM.x, SB.GYM.z], chk: { near: () => [SB.GYM.x, SB.GYM.z, 45] }, money: 300, xp: 100 },
  { t: 'Primer entrenamiento', d: 'Entrena en una máquina o pégale al saco del dojo', at: () => [SB.GYM.x, SB.GYM.z], chk: { ev: ['gym', 'bag'] }, money: 300, xp: 120 },
  { t: 'El sensei', d: 'Gana un sparring en el dojo STYLE.BOLT', at: () => [SB.dojo.cx, SB.dojo.cz], chk: { ev: ['spar'], ok: v => v === true }, money: 500, xp: 180 },
  { t: 'Reparto para el club', d: 'Completa un Reparto Style.Bolt (círculos amarillos)', at: () => { const s = SB.MIS.starts[0]; return s ? [s.x, s.z] : null; }, chk: { ev: ['rep'] }, money: 500, xp: 200 },
  { t: 'Rivales en la costanera', d: 'Gana una pelea callejera contra Los Cóndor Negro', at: null, chk: { ev: ['street'] }, money: 700, xp: 250 },
  { t: 'Torneo STYLE.BOLT', d: 'Gana una pelea del torneo (habla con el sensei)', at: () => [SB.dojo.cx, SB.dojo.cz], chk: { ev: ['tround'], ok: v => v === true }, money: 1000, xp: 350 },
  { t: 'Leyenda del Norte', d: 'Sube a la cima del Cerro Dragón y mira Iquique entero', at: () => { const p = dragonPOI(); return p ? [p.x, p.z] : null; }, chk: { near: () => { const p = dragonPOI(); return p ? [p.x, p.z, 140] : null; } }, money: 2000, xp: 500 },
  // beta 12: la historia continúa con las actividades nuevas
  { t: 'La ola de Cavancha', d: 'Corre una ola completa en bodyboard (tabla roja en la arena de Cavancha)', at: () => SB.surf && [SB.surf.spots[0].x, SB.surf.spots[0].z], chk: { ev: ['surf'], ok: v => v >= 300 }, money: 600, xp: 250 },
  { t: 'Postales para el club', d: 'Saca 3 postales con la cámara (tecla B o MISIONES > Postales)', at: null, chk: { ev: ['postal'], ok: v => v >= 3 }, money: 800, xp: 250 },
  { t: 'Motor y corazón', d: 'Gana una medalla en cualquier carrera urbana', at: null, chk: { ev: ['race'], ok: v => v >= 1 }, money: 1200, xp: 400 },
  { t: 'Memoria del norte', d: 'Encuentra 3 Memorias del Salitre (aparecen con camanchaca o de madrugada)', at: null, chk: { ev: ['memoria'], ok: v => v >= 3 }, money: 1500, xp: 500 },
];
function storyStep() { return STORY[Q().story] || null; }
function storyAdvance() {
  const q = Q(), s = STORY[q.story]; if (!s) return; q.story++;
  const got = reward(s.money, s.xp, 'Historia');
  const n = STORY[q.story];
  SB.showZone('Capítulo ' + q.story + ' completado: ' + s.t, '+$' + got.toLocaleString('es-CL') + (n ? ' · Siguiente: ' + n.t : ' · ¡Terminaste la historia!'));
  qBtn.classList.add('new'); drawStory();
}
SB.HOOKS.ev = SB.HOOKS.ev || [];
SB.HOOKS.ev.push((name, v) => { const s = storyStep(); if (s && s.chk.ev && s.chk.ev.includes(name) && (!s.chk.ok || s.chk.ok(v))) storyAdvance(); });
let storyT = 0;
SB.HOOKS.world.push(dt => { storyT += dt; if (storyT < .5 || !SB.started) return; storyT = 0; const s = storyStep(); if (s && s.chk.near) { const n = s.chk.near(); if (n) { const [px, pz] = pos(); if (Math.hypot(n[0] - px, n[1] - pz) < n[2]) storyAdvance(); } } discover(); });
function drawStory() { if (A) return; const s = storyStep(); if (!s) { track.style.display = 'none'; return; } track.innerHTML = `<b>Historia · Capítulo ${Q().story + 1}/${STORY.length}</b>${esc(s.t)}<br>${esc(s.d)}`; track.style.display = 'block'; }

/* ======================= LUGARES POR DESCUBRIR ======================= */
const PLACES = ['Plaza Prat', 'Paseo Baquedano', 'Muelle Prat', 'Puerto', 'Mall ZOFRI', 'Terminal Rodoviario', 'Playa Cavancha', 'Península Cavancha', 'Playa Brava', 'Playa Bellavista', 'Cerro Dragón', 'Mi casa', 'Hierro Norte Gym', 'Pulso Cavancha Fitness', 'Box Dragón', 'Dojo STYLE.BOLT', 'Style.Bolt Focus Club'];
function discover() {
  const q = Q(), [px, pz] = pos();
  for (const n of PLACES) { if (q.found.includes(n)) continue; const p = SB.POIS.find(o => o.n === n || o.n.startsWith(n)); if (!p) continue;
    if (Math.hypot(p.x - px, p.z - pz) < (n === 'Cerro Dragón' ? 160 : 70)) { q.found.push(n); reward(60, 40, 'Lugar descubierto'); C.toast('Descubriste ' + n + ' (' + q.found.length + '/' + PLACES.length + ')'); if (q.found.length === PLACES.length) { reward(1500, 300, 'Explorador de Iquique'); SB.showZone('¡Explorador de Iquique!', 'Descubriste todos los lugares · +$1.500'); } } }
}

/* ======================= PERSONAJES CON MISIONES ======================= */
const safe = (x, z) => SB.start.safe(x, z);
const road = (x, z, car = true) => { const s = SB.gps.snap(x, z, car); return s ? [s.x, s.z] : [x, z]; };
const nearRoad = (cx, cz, r) => { for (let k = 0; k < 20; k++) { const p = road(cx + rr(-r, r), cz + rr(-r, r)); if (Math.hypot(p[0] - cx, p[1] - cz) > r * .35) return p; } return road(cx, cz); };
const poi = n => { const p = SB.POIS.find(o => o.n === n || o.n.startsWith(n)); return p ? [p.x, p.z] : [0, 0]; };
const GIVERS = [
  { id: 'lucho', n: 'Don Lucho', role: 'Suplementero de Plaza Prat', at: () => [32, 22], look: { sex: 'm', skin: 1, hair: 'rapado', hairC: 4, beard: 1, top: 'poleron', topC: 3, bottom: 'buzo', botC: 1, shoeC: 2 },
    mk: () => { const pts = [0, 1, 2].map(() => nearRoad(0, 250, 450)); return { id: 'lucho', kind: 'courier', title: 'Diarios del día', giver: 'Don Lucho', intro: 'Reparte 3 diarios por el centro en 4 minutos', pts: pts.map((p, i) => [p[0], p[1], 'Entrega ' + (i + 1)]), limit: 240, money: 450, xp: 140 }; } },
  { id: 'vale', n: 'Vale', role: 'Salvavidas de Cavancha', at: () => [SB.coastX(1960) + 26, 1960], look: { sex: 'f', skin: 1, hair: 'cola', hairC: 3, top: 'top', topC: 4, bottom: 'short', botC: 4, shoeC: 3 },
    mk: () => { const spots = []; for (let i = 0; i < 5; i++) { const z = rr(1700, 2250); spots.push(safe(SB.coastX(z) + rr(10, 45), z)); } return { id: 'vale', kind: 'collect', title: 'Cosas perdidas en la playa', giver: 'Vale', intro: 'Encuentra 5 objetos perdidos en la arena de Cavancha', spots, limit: 210, money: 500, xp: 160 }; } },
  { id: 'wilson', n: 'Don Wilson', role: 'Comerciante de ZOFRI', at: () => [1290, -1700], look: { sex: 'm', skin: 3, hair: 'corto', hairC: 0, beard: 0, top: 'polera', topC: 2, bottom: 'buzo', botC: 0, shoeC: 0 },
    mk: () => { const t = road(...poi('Terminal Rodoviario')); return { id: 'wilson', kind: 'drive', title: 'Pedido urgente al Terminal', giver: 'Don Wilson', intro: 'Maneja hasta el Terminal Rodoviario en menos de 2 minutos', pts: [[t[0], t[1], 'Terminal Rodoviario']], car: true, limit: 120, money: 650, xp: 180 }; } },
  { id: 'flaca', n: 'La Flaca', role: 'Piloto de la costanera', lvl: 2, at: () => [SB.costX(3560) - 14, 3560], look: { sex: 'f', skin: 3, hair: 'largo', hairC: 0, top: 'poleron', topC: 4, bottom: 'calza', botC: 0, shoeC: 1 },
    mk: () => { const pts = []; for (let z = 3350; z >= 1500; z -= 370) pts.push([SB.costX(z) + 6, z, 'Control']); return { id: 'flaca', kind: 'race', title: 'Carrera Costanera', giver: 'La Flaca', intro: 'De Playa Brava a Cavancha por los controles en 75 segundos', pts, car: true, limit: 75, money: 1200, xp: 300 }; } },
  { id: 'rosa', n: 'Sra. Rosa', role: 'Vecina del Sector Héroes', at: () => [SB.home.x + 14, SB.home.z - 30], look: { sex: 'f', skin: 0, hair: 'moño', hairC: 4, top: 'poleron', topC: 4, bottom: 'buzo', botC: 2, shoeC: 2 },
    mk: () => { const [hx, hz] = [SB.home.x + 30, SB.home.z - 70]; const spots = [0, 1, 2].map(() => safe(hx + rr(-12, 12), hz + rr(-12, 12))); return { id: 'rosa', kind: 'fight', title: 'Tranquilidad en el barrio', giver: 'Sra. Rosa', intro: 'Unos Cóndor Negro molestan en el pasaje: sácalos del barrio', spots, money: 900, xp: 260 }; } },
];
const givers = [];
for (const G of GIVERS) {
  const [x, z] = safe(...G.at()); const av = SB.buildGoku(Object.assign({ name: G.n }, G.look), { noShadow: SB.TOUCH, noLogo: true });
  av.root.position.set(x, SB.groundAt(x, z), z); av.root.rotation.y = Math.random() * 6;
  const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#c86bff'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 46px Anton,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 32, 34);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.scale.set(.6, .9, 1); sp.position.set(x, SB.groundAt(x, z) + 2.55, z); sp.renderOrder = 9; SB.scene.add(sp);
  SB.addColC(x, z, .35, .35);
  SB.POIS.push({ n: G.n + ' (misión)', x, z, c: '#c86bff', i: '!' });
  givers.push({ G, x, z, av, sp });
}
SB.HOOKS.world.push((dt, t) => {
  const cam = SB.camera.position;
  for (const g of givers) { const d = Math.hypot(g.x - cam.x, g.z - cam.z); if (d > 220) { g.av.root.visible = false; continue; } g.av.root.visible = true;
    const pd = Math.hypot(g.x - P.x, g.z - P.z); if (pd < 8) g.av.root.rotation.y += SB.angDiff(Math.atan2(P.x - g.x, P.z - g.z), g.av.root.rotation.y) * Math.min(1, dt * 4);
    SB.animGoku(g.av, dt, { speed: 0, crouch: 0, air: false, turn: 0, t: t + g.x, flinch: 0 }); g.sp.position.y = SB.groundAt(g.x, g.z) + 2.55 + Math.sin(t * 2.4) * .08;
    g.sp.visible = !(A && A.id === g.G.id); }
});
function nearGiver() { if (P.car) return null; for (const g of givers) if (Math.hypot(g.x - P.x, g.z - P.z) < 3.2) return g; return null; }
function talk(g) {
  const lv = lvlOf(xp());
  if (g.G.lvl && lv < g.G.lvl) { SB.say(() => [g.x, SB.groundAt(g.x, g.z) + 2.2, g.z], 'Vuelve cuando seas nivel ' + g.G.lvl + ', campeón.', 3); return; }
  if (A && A.id === g.G.id) { SB.say(() => [g.x, SB.groundAt(g.x, g.z) + 2.2, g.z], '¡Apúrate, que el tiempo corre!', 2.5); return; }
  const m = g.G.mk(); const done = Q().side[g.G.id] || 0;
  SB.say(() => [g.x, SB.groundAt(g.x, g.z) + 2.2, g.z], pick(['¡Oye, ' + SB.getLook().name + '! Te tengo una pega.', '¿Me echai una mano?', 'Necesito ayuda, compadre.', '¡Justo a ti te buscaba!']), 2.6);
  m.onDone = () => { Q().side[g.G.id] = done + 1; };
  if (done) { m.money = Math.round(m.money * (1 + Math.min(1, done * .15))); }
  begin(m);
}
SB.HOOKS.interact.push(() => { const g = nearGiver(); if (!g) return false; talk(g); return true; });
SB.HOOKS.post.push(() => { const g = nearGiver(); if (!g) return; const pr = $('prompt'); if (!pr) return; pr.style.display = 'block'; pr.innerHTML = (SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ') + 'Hablar con ' + esc(g.G.n) + ' · ' + esc(g.G.role); $('bCar').classList.add('hot'); });

/* ======================= ENCARGOS AL TELÉFONO (aleatorios) ======================= */
let offers = [], offerT = 90;
const CLIENTS = ['Socia del club', 'Profe de spinning', 'Alumno del dojo', 'Tienda de suplementos', 'Cafetería de Cavancha', 'Barbería del centro'];
const DESTS = ['Plaza Prat', 'Muelle Prat', 'Mall ZOFRI', 'Terminal Rodoviario', 'Playa Cavancha', 'Playa Brava', 'Paseo Baquedano', 'Playa Bellavista', 'Hierro Norte Gym', 'Pulso Cavancha Fitness', 'Box Dragón', 'Mi casa'];
function makeOffer() {
  const [px, pz] = pos(); const cands = DESTS.map(n => { const p = SB.POIS.find(o => o.n === n || o.n.startsWith(n)); return p && { n, x: p.x, z: p.z, d: Math.hypot(p.x - px, p.z - pz) }; }).filter(o => o && o.d > 400 && o.d < 4500);
  if (!cands.length) return null; const d = pick(cands), car = Math.random() < .5, r = road(d.x, d.z, car);
  const tlim = Math.round(d.d / (car ? 11 : 4.2) + 40), k = Q().unl.includes(3) ? 1.5 : 1;
  return { id: 'tel', kind: car ? 'drive' : 'courier', title: (car ? 'Entrega en auto a ' : 'Encargo a pie a ') + d.n, giver: '📱 ' + pick(CLIENTS), intro: 'Tienes ' + tlim + ' s', pts: [[r[0], r[1], d.n]], car, limit: tlim, money: Math.round((150 + d.d * .18) * k / 10) * 10, xp: Math.round(40 + d.d / 30) };
}
SB.HOOKS.world.push(dt => { if (!SB.started) return; offerT -= dt; if (offerT > 0) return; offerT = rr(150, 260); if (offers.length >= 3) offers.shift(); const o = makeOffer(); if (o) { offers.push(o); C.toast('📱 Nuevo encargo: ' + o.title.replace(/^.* a /, '') + ' · $' + o.money); qBtn.classList.add('new'); } });

/* ======================= PANEL DE MISIONES ======================= */
let open = false;
function openPanel(v) { open = v ?? !open; panel.style.display = open ? 'block' : 'none'; if (open) { qBtn.classList.remove('new'); draw(); try { document.exitPointerLock && document.exitPointerLock(); } catch (_) {} } }
let tab = 'mis';
function draw() {
  const tabs = SB.HOOKS.qtabs || [], T = tabs.find(t => t.id === tab);
  const bar = tabs.length ? `<div id="qTabs"><button data-tab="mis" class="${T ? '' : 'on'}">Misiones</button>` + tabs.map(t => `<button data-tab="${t.id}" class="${t === T ? 'on' : ''}">${esc(t.label)}</button>`).join('') + '<button data-a="close">✕</button></div>' : '';
  if (T) { panel.innerHTML = bar + T.html(); return; }
  const q = Q(), lv = lvlOf(xp()), s = storyStep();
  let h = `<h2>MISIONES</h2><div>Nivel ${lv} · ${xp().toLocaleString('es-CL')} XP${LV[lv] ? ' · faltan ' + (LV[lv] - xp()).toLocaleString('es-CL') + ' para el nivel ' + (lv + 1) : ''}</div>`;
  if (A) h += `<h3>En curso</h3><div class="it"><span>${esc(A.title)}<small>${esc(A.giver || '')}</small></span><button data-a="abort">Abandonar</button></div>`;
  h += `<h3>Historia: El sueño Style.Bolt</h3>` + STORY.map((st, i) => `<div class="it"><span class="${i < q.story ? 'ok' : i > q.story ? 'lk' : ''}">${i < q.story ? '✓' : i + 1 + '.'} ${esc(st.t)}<small>${esc(st.d)} · $${st.money} · ${st.xp} XP</small></span>${i === q.story && st.at && st.at() ? '<button data-a="gps-story">GPS</button>' : ''}</div>`).join('');
  h += `<h3>Personajes con misiones (!)</h3>` + GIVERS.map(G => { const lock = G.lvl && lv < G.lvl; return `<div class="it"><span class="${lock ? 'lk' : ''}">${esc(G.n)} · ${esc(G.role)}<small>${lock ? 'Se desbloquea en nivel ' + G.lvl : 'Completada ' + (q.side[G.id] || 0) + ' veces'}</small></span><button data-a="gps-g" data-g="${G.id}">GPS</button></div>`; }).join('');
  h += `<h3>Encargos del teléfono</h3>` + (offers.length ? offers.map((o, i) => `<div class="it"><span>${esc(o.title)}<small>${esc(o.giver)} · $${o.money} · ${o.xp} XP · ${o.limit} s${o.car ? ' · en auto' : ''}</small></span><button class="pri" data-a="take" data-i="${i}">Aceptar</button></div>`).join('') : '<div class="it"><small>Sin encargos por ahora; te avisaremos al teléfono.</small></div>');
  h += `<h3>Lugares descubiertos ${q.found.length}/${PLACES.length}</h3><div class="it"><small>${PLACES.map(n => q.found.includes(n) ? '<span class="ok">' + esc(n) + '</span>' : '<span class="lk">???</span>').join(' · ')}</small></div>`;
  h += `<h3>Desbloqueos por nivel</h3>` + Object.entries(UNLOCK).map(([l, u]) => `<div class="it"><span class="${q.unl.includes(+l) ? 'ok' : 'lk'}">Nivel ${l}: ${esc(u[0])}<small>${esc(u[1])}</small></span></div>`).join('');
  h += `<div style="margin-top:10px"><button data-a="close">Cerrar</button></div>`;
  panel.innerHTML = bar + h;
}
panel.addEventListener('click', e => {
  const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; draw(); panel.scrollTop = 0; return; }
  const cu = e.target.closest('[data-do]'); if (cu) { const T = (SB.HOOKS.qtabs || []).find(t => t.id === tab); if (T) { T.act(cu.dataset.do, cu.dataset.v, cu); if (open) draw(); } return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'close') openPanel(false);
  else if (a === 'abort') { abort(false, 'Abandonaste la misión'); draw(); }
  else if (a === 'take') { const o = offers.splice(+b.dataset.i, 1)[0]; if (o) begin(o); }
  else if (a === 'gps-story') { const p = storyStep().at(); if (p) { SB.gps.setDest(p[0], p[1], storyStep().t); openPanel(false); } }
  else if (a === 'gps-g') { const g = givers.find(g => g.G.id === b.dataset.g); if (g) { SB.gps.setDest(g.x, g.z, g.G.n); openPanel(false); } }
});
qBtn.onclick = e => { e.stopPropagation(); openPanel(); };
addEventListener('keydown', e => { if (!SB.started || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return; if (e.code === 'KeyO') { openPanel(); e.preventDefault(); } if (e.code === 'Escape' && open) openPanel(false); });

/* ======================= ARRANQUE ======================= */
addEventListener('sb-restored', () => { const q = Q(); for (const l of q.unl) applyUnlock(l); levelCheck(); drawStory(); });
if (SB.restored) { const q = Q(); for (const l of q.unl) applyUnlock(l); levelCheck(); drawStory(); }
setInterval(() => { drawLv(); if (!A) drawStory(); }, 2000);
drawLv();
SB.quests = { STORY, GIVERS, givers, begin, abort, get active() { return A; }, offers, makeOffer, Q, reward, draw, openPanel, openTab(t) { tab = t; openPanel(true); }, lvlOf, LV, storyAdvance, levelCheck };
