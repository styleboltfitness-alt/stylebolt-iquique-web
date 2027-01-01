// STYLE.BOLT: Iquique · locals.js 2.3.1 (beta 12) · LUGARES Y GENTE
// Picada costera en Cavancha (comida típica que recupera energía), barra de batidos junto a Style.Bolt,
// clientes sentados, una garzona que atiende, y vecinos con nombre y personalidad que recuerdan cuántas veces
// has hablado con ellos (sus frases cambian con la confianza y la hora). Todo ficticio.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.nico && SB.home && SB.combat && SB.start && SB.dojo && SB.mapRoads.length) r(); else setTimeout(w, 300); }; w(); });
const { THREE } = SB, P = SB.player, C = SB.combat, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pick = a => a[Math.floor(Math.random() * a.length)], rr = (a, b) => a + Math.random() * (b - a);
const ST = () => { const s = C.stats(); s.npc ??= {}; return s; };
const name = () => SB.getLook().name;
const BOXG = new THREE.BoxGeometry(1, 1, 1);
const MATS = {}; const mat = c => MATS[c] || (MATS[c] = new THREE.MeshStandardMaterial({ color: c, roughness: .75 }));
function bx(g, w, h, d, x, y, z, c, ry = 0) { const m = new THREE.Mesh(BOXG, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = !SB.TOUCH; m.receiveShadow = true; g.add(m); return m; }
function sign(text, w, h, bg = '#111', fg = '#fff') { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `700 ${Math.round(c.height * .55)}px "Barlow Condensed",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, c.height / 2 + 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); const g2 = new THREE.Group(); g2.add(m); const b = m.clone(); b.rotation.y = Math.PI; b.position.z = -.01; g2.add(b); return g2; }
const LOOKS = () => { const n = k => Math.floor(Math.random() * SB.PAL[k].length); const sex = pick(['m', 'f']); return { sex, skin: n('skin'), hair: pick(sex === 'f' ? ['cola', 'moño', 'largo', 'corto', 'rulos'] : ['degradado', 'rapado', 'corto', 'rulos']), hairC: n('hairC'), beard: Math.random() < .5 ? 1 : 0, top: pick(sex === 'f' ? ['polera', 'musculosa', 'poleron', 'top'] : ['polera', 'musculosa', 'poleron']), topC: n('topC'), bottom: pick(['short', 'calza', 'buzo']), botC: n('botC'), shoeC: n('shoeC') }; };
const people = []; // {av, x, z, y, face, mode:'sit'|'stand'|'walk', ...}
function sitPose(av) { av.hips.position.y = .52; av.lL.th.rotation.x = av.lR.th.rotation.x = -1.5; av.lL.kn.rotation.x = av.lR.kn.rotation.x = 1.5; av.aL.sh.rotation.x = av.aR.sh.rotation.x = -.5; av.aL.el.rotation.x = av.aR.el.rotation.x = -1.1; }

/* ======================= PICADA EN CAVANCHA ======================= */
const FOOD = [
  { id: 'chumbeque', n: 'Chumbeque iquiqueño', p: 50, d: '+15 salud', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 15); } },
  { id: 'mote', n: 'Mote con huesillo', p: 80, d: 'Energía al máximo', f: () => { P.stam = 1; } },
  { id: 'empanada', n: 'Empanada de mariscos', p: 120, d: '+40 salud', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 40); } },
  { id: 'chorrillana', n: 'Chorrillana para compartir', p: 250, d: 'Salud y energía al máximo', f: () => { P.hp = 100; P.stam = 1; } },
];
const SHAKES = [
  { id: 'batido', n: 'Batido proteico STYLE.BOLT', p: 150, d: 'Energía al máximo · +5 fuerza', f: () => { P.stam = 1; const s = C.stats(); s.str = (s.str || 0) + 5; } },
  { id: 'iso', n: 'Bebida isotónica', p: 60, d: 'Energía +50%', f: () => { P.stam = Math.min(1, (P.stam ?? 1) + .5); } },
  { id: 'barra', n: 'Barra de proteína', p: 90, d: '+20 salud · +2 resistencia', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 20); const s = C.stats(); s.res = (s.res || 0) + 2; } },
];
const SHOPS = [];
function buildPicada() {
  const z = 2010, [x0, z0] = SB.start.safe(SB.costX(z) - 16, z), y = SB.groundAt(x0, z0);
  const g = new THREE.Group(); g.position.set(x0, y, z0); SB.scene.add(g);
  bx(g, 9, .12, 6, 0, .06, 0, 0xc9b79a); // piso de madera
  for (const [px, pz] of [[-4.3, -2.8], [4.3, -2.8], [-4.3, 2.8], [4.3, 2.8]]) bx(g, .16, 3, .16, px, 1.5, pz, 0x6b4a30);
  bx(g, 9.4, .14, 6.4, 0, 3.05, 0, 0xe8e2d2); bx(g, 9.4, .5, .1, 0, 2.8, 3.15, 0x1f6fa8); bx(g, 9.4, .5, .1, 0, 2.8, -3.15, 0x1f6fa8);
  bx(g, 1.2, 1.1, 4.4, 3.6, .6, 0, 0x8a5a3a); bx(g, 1.3, .08, 4.6, 3.6, 1.17, 0, 0xe8e2d2); // mesón
  bx(g, .6, 1.8, 3.4, 4.1, .95, 0, 0x5a5f66); // cocina
  const s = sign('PICADA EL CHUMBEQUE', 5, .8, '#f2f2ee', '#111'); s.position.set(0, 3.6, 3.2); g.add(s);
  const tables = [[-2.5, -1.4], [-2.5, 1.4], [0, -1.4], [0, 1.4]];
  for (const [tx, tz] of tables) { bx(g, 1, .06, 1, tx, .78, tz, 0xf2f2ee); bx(g, .08, .75, .08, tx, .4, tz, 0x888888);
    for (const sx of [-.75, .75]) bx(g, .42, .45, .42, tx + sx, .23, tz, 0x1f6fa8); }
  g.rotation.y = -Math.PI / 2; g.updateMatrixWorld(true);
  const W = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld);
  SB.addColC(W(3.6, 0).x, W(3.6, 0).z, 1.2, 1.2);
  // clientes sentados
  let n = 0; for (const [tx, tz] of tables) for (const sx of [-.75, .75]) { if (Math.random() < .45 || n >= (SB.TOUCH ? 3 : 6)) continue; n++;
    const p = W(tx + sx, tz), av = SB.buildGoku(LOOKS(), { noShadow: true, noLogo: true }); av.root.position.set(p.x, y + .12, p.z); av.root.rotation.y = g.rotation.y + (sx < 0 ? Math.PI / 2 : -Math.PI / 2); people.push({ av, x: p.x, z: p.z, mode: 'sit', t: rr(0, 9) }); }
  // garzona que va y viene entre el mesón y las mesas
  const wa = SB.buildGoku({ sex: 'f', skin: 1, hair: 'moño', hairC: 0, top: 'polera', topC: 1, bottom: 'buzo', botC: 0, shoeC: 0 }, { noShadow: true, noLogo: true });
  const route = [W(2.6, 0), W(.6, -1.4), W(-1.9, 1.4), W(.6, 1.4), W(-1.9, -1.4)];
  people.push({ av: wa, mode: 'walk', route, i: 0, x: route[0].x, z: route[0].z, y: y + .12, wait: 0 });
  const counter = W(2.5, 0);
  SHOPS.push({ id: 'picada', n: 'Picada El Chumbeque', x: counter.x, z: counter.z, r: 2.4, items: FOOD, hello: ['¿Qué se va a servir, mijo?', '¡El chumbeque está recién salido!', 'Hay empanadas de mariscos calientitas'] });
  SB.POIS.push({ n: 'Picada El Chumbeque', x: x0, z: z0, c: '#ff8a3d', i: '🍽' });
}
function buildShakeBar() {
  const G = SB.GYM, [x0, z0] = SB.start.safe(G.x + 24, G.z - 14), y = SB.groundAt(x0, z0);
  const g = new THREE.Group(); g.position.set(x0, y, z0); SB.scene.add(g);
  bx(g, 2.6, 1.1, 1.2, 0, .55, 0, 0x111111); bx(g, 2.8, .08, 1.4, 0, 1.12, 0, 0xf2f2ee); bx(g, 3, .1, 2.2, 0, 2.55, -.3, 0x111111);
  for (const px of [-1.35, 1.35]) bx(g, .1, 2.5, .1, px, 1.25, -1.2, 0x888888);
  for (let i = 0; i < 4; i++) bx(g, .16, .3, .16, -.9 + i * .6, 1.32, -.2, [0xf2f2ee, 0x7a1f2a, 0x2f5a3c, 0xc9a227][i]); // vasos y botellas
  const ar = SB.LOGO_IMG.height / SB.LOGO_IMG.width; const lm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6 * ar), new THREE.MeshBasicMaterial({ map: SB.LOGO, transparent: true })); lm.position.set(0, .6, .62); g.add(lm);
  const s = sign('BATIDOS', 2.4, .5); s.position.set(0, 2.95, .4); g.add(s);
  g.rotation.y = Math.PI / 2; SB.addColC(x0, z0, 1, 1.5);
  const bar = SB.buildGoku({ sex: 'm', skin: 2, hair: 'rulos', hairC: 0, beard: 0, top: 'musculosa', topC: 0, bottom: 'short', botC: 0, shoeC: 1 }, { noShadow: true });
  const bp = new THREE.Vector3(0, 0, -.9).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(g.position);
  bar.root.position.set(bp.x, y, bp.z); bar.root.rotation.y = g.rotation.y; people.push({ av: bar, mode: 'stand', x: bp.x, z: bp.z });
  SHOPS.push({ id: 'batidos', n: 'Barra de batidos STYLE.BOLT', x: x0, z: z0, r: 2.8, items: SHAKES, hello: ['¿Un batido post entreno?', 'El de plátano con avena está la raja', 'Hidrátate, campeón'] });
  SB.POIS.push({ n: 'Batidos STYLE.BOLT', x: x0, z: z0, c: '#ffffff', i: '🥤' });
}

/* ======================= VECINOS CON PERSONALIDAD ======================= */
const NPCS = [
  { id: 'marta', n: 'Tía Marta', at: () => [-30, -18], look: { sex: 'f', skin: 1, hair: 'moño', hairC: 4, top: 'poleron', topC: 4, bottom: 'buzo', botC: 1, shoeC: 2 },
    lines: [['¡Hola mijo! ¿Eres nuevo en el centro?', 'Yo vendo sopaipillas en la plaza hace 30 años.'], ['¡Volviste! ¿Te acordaste de comer?', 'El Teatro Municipal es lo más lindo de Iquique.'], ['Ya eres como de la familia, ' + '{n}' + '.', 'Toma, para que te compres un chumbeque.']], gift: 80 },
  { id: 'kevin', n: 'Kevin', at: () => [SB.costX(2160) - 6, 2160], look: { sex: 'm', skin: 2, hair: 'corto', hairC: 3, beard: 0, top: 'poleron', topC: 3, bottom: 'buzo', botC: 2, shoeC: 3 },
    lines: [['Wena. ¿Andai en skate o puro a pata?', 'La costanera de Cavancha es la mejor pista.'], ['¿Viste la ola de hoy en la península?', 'Al atardecer esto se llena.'], ['Erís buena onda, {n}.', 'Te enseño un truco: corre (Shift) y salta en la rampa.']], gift: 0, xp: 80 },
  { id: 'pato', n: 'Don Pato', at: () => [-700, -470], look: { sex: 'm', skin: 3, hair: 'rapado', hairC: 4, beard: 1, top: 'polera', topC: 3, bottom: 'buzo', botC: 0, shoeC: 2 },
    lines: [['Buenas. Aquí en el muelle salen los lobos marinos.', 'Llevo toda la vida en la mar.'], ['¿Otra vez por acá? Hoy salió buena la cojinova.', 'Los pelícanos se roban todo, ojo.'], ['Usted ya es caleta conocido, {n}.', 'Tome unas lucas por ayudarme con las redes.']], gift: 150 },
  { id: 'javi', n: 'Javi', club: true, at: () => [SB.coastX(3700) + 22, 3700], look: { sex: 'f', skin: 2, hair: 'largo', hairC: 3, top: 'top', topC: 3, bottom: 'short', botC: 3, shoeC: 1 },
    lines: [['¡Hola! Ojo que en Playa Brava la corriente es fuerte.', 'Mejor entrenar en la arena que meterse.'], ['¿Entrenas en Style.Bolt? Yo voy a las 7 de la mañana.', 'El parapente aterriza justo aquí, es un show.'], ['¡{n}! Hagamos sprints en la arena un día.', 'Toma, te regalo un batido.']], gift: 0, shake: true },
  { id: 'ivan', n: 'Profe Iván', club: true, at: () => [SB.dojo.cx + 9, SB.dojo.cz + 9], look: { sex: 'm', skin: 1, hair: 'degradado', hairC: 4, beard: 1, top: 'polera', topC: 1, bottom: 'buzo', botC: 0, shoeC: 0 },
    lines: [['Oss. La técnica le gana a la fuerza.', 'Guardia arriba siempre.'], ['Se nota que vienes entrenando.', 'El bloqueo (L) a tiempo te salva una pelea.'], ['{n}, ya tienes nivel de torneo.', 'Te regalo una sesión de técnica.']], gift: 0, tec: 3 },
  { id: 'lucy', n: 'Lucy', at: () => [SB.home.x + 6, SB.home.z + 12], look: { sex: 'f', skin: 0, hair: 'cola', hairC: 2, top: 'polera', topC: 5, bottom: 'calza', botC: 4, shoeC: 1 },
    lines: [['¡Hola vecino! Vivo en el 3er piso.', 'El Homecenter cierra a las 9.'], ['¿Saliste a trotar? Yo paseo al perro a esta hora.', 'Dicen que en la noche baja la camanchaca.'], ['Qué bueno tener un vecino deportista, {n}.', 'Te dejé unas empanadas, toma.']], gift: 0, heal: true },
];
const locals = [];
function buildLocals() {
  for (const N of NPCS) { const [x, z] = SB.start.safe(...N.at()); const av = SB.buildGoku(Object.assign({ name: N.n }, N.look), { noShadow: SB.TOUCH, noLogo: !N.club }); const y = SB.groundAt(x, z);
    av.root.position.set(x, y, z); const L = { N, av, x, z, home: [x, z], y, tx: x, tz: z, t: rr(2, 6), face: rr(0, 6) }; locals.push(L); people.push({ av, mode: 'local', L }); }
}
function nearLocal() { if (P.car) return null; for (const L of locals) if (Math.hypot(L.x - P.x, L.z - P.z) < 2.6) return L; return null; }
function talkLocal(L) {
  const s = ST(), c = s.npc[L.N.id] = (s.npc[L.N.id] || 0) + 1, tier = Math.min(2, Math.floor((c - 1) / 2));
  const h = SB.clock, greet = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  let [a, b] = L.N.lines[tier]; a = a.replace('{n}', name()); b = b.replace('{n}', name());
  if (c === 1) a = greet + '. ' + a;
  SB.say(() => [L.x, L.y + 2.2, L.z], a, 3); setTimeout(() => SB.say(() => [L.x, L.y + 2.2, L.z], b, 3), 3100);
  L.talkT = 6;
  if (c === 5) { // regalo de confianza (una sola vez)
    if (L.N.gift) C.pay(L.N.gift); if (L.N.xp) C.addXP(L.N.xp, L.N.n); if (L.N.shake) P.stam = 1; if (L.N.heal) P.hp = 100; if (L.N.tec) { s.tec = (s.tec || 0) + L.N.tec; }
    setTimeout(() => SB.showZone(L.N.n + ' te tiene confianza', 'Te hizo un regalo'), 3200); }
  else C.toast(L.N.n + ' · confianza ' + Math.min(5, c) + '/5');
  SB.save && SB.save();
}

/* ======================= TIENDAS: MENÚ ======================= */
const css = document.createElement('style');
css.textContent = `#lcP{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,92vw);background:rgba(12,12,14,.96);border:1px solid rgba(255,255,255,.2);border-radius:10px;color:#fff;padding:14px 18px;font:500 16px/1.3 "Barlow Condensed",sans-serif;z-index:50;display:none}
#lcP h2{margin:0 0 8px;font:400 26px Anton,Impact,sans-serif}#lcP .it{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)}#lcP small{color:#aaa;display:block}
#lcP button{font:600 15px "Barlow Condensed",sans-serif;border-radius:6px;padding:7px 12px;min-height:38px;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:#f2f2ee;color:#111}#lcP button.x{background:#1a1a1c;color:#fff;margin-top:10px}`;
document.head.appendChild(css);
const panel = document.createElement('div'); panel.id = 'lcP'; document.body.appendChild(panel);
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) panel.addEventListener(ev, e => e.stopPropagation());
let shopOpen = null;
function openShop(S) { shopOpen = S; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) {}
  panel.innerHTML = `<h2>${esc(S.n)}</h2>` + S.items.map((it, i) => `<div class="it"><span>${esc(it.n)}<small>${esc(it.d)}</small></span><button data-i="${i}">$${it.p}</button></div>`).join('') + `<button class="x" data-x="1">Cerrar</button>`; panel.style.display = 'block'; }
function closeShop() { shopOpen = null; panel.style.display = 'none'; }
panel.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !shopOpen) return; if (b.dataset.x) { closeShop(); return; }
  const it = shopOpen.items[+b.dataset.i]; if (SB.MIS.money < it.p) { C.toast('No te alcanza'); return; } C.pay(-it.p); it.f(); C.toast(it.n + ' · ' + it.d); for (const f of SB.HOOKS.ev || []) f('food', it.id); closeShop(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && shopOpen) closeShop(); });
const nearShop = () => { if (P.car) return null; for (const S of SHOPS) if (Math.hypot(S.x - P.x, S.z - P.z) < S.r + 1.2) return S; return null; };
SB.HOOKS.interact.push(() => { const S = nearShop(); if (S) { openShop(S); return true; } const L = nearLocal(); if (L) { talkLocal(L); return true; } return false; });
SB.HOOKS.post.push(() => { const pr = $('prompt'); if (!pr) return; const tag = SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ';
  const S = nearShop(); if (S) { pr.style.display = 'block'; pr.innerHTML = tag + 'Pedir en ' + esc(S.n); $('bCar').classList.add('hot'); return; }
  const L = nearLocal(); if (L) { pr.style.display = 'block'; pr.innerHTML = tag + 'Conversar con ' + esc(L.N.n); $('bCar').classList.add('hot'); } });

/* ======================= ANIMACIÓN ======================= */
SB.HOOKS.world.push((dt, t) => {
  const cam = SB.camera.position;
  for (const p of people) {
    const ax = p.mode === 'local' ? p.L.x : p.x, az = p.mode === 'local' ? p.L.z : p.z, d = Math.hypot(ax - cam.x, az - cam.z);
    if (d > 180) { p.av.root.visible = false; continue; } p.av.root.visible = true;
    if (p.mode === 'sit') { p.t += dt; SB.animGoku(p.av, dt, { speed: 0, crouch: 0, air: false, turn: 0, t: t + p.x, flinch: 0 }); sitPose(p.av); p.av.aR.el.rotation.x = -1.1 - Math.max(0, Math.sin(p.t * .9)) * .9; continue; }
    if (p.mode === 'stand') { SB.animGoku(p.av, dt, { speed: 0, crouch: 0, air: false, turn: 0, t, flinch: 0 }); continue; }
    if (p.mode === 'walk') { const q = p.route[p.i]; const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz); let sp = 0;
      if (p.wait > 0) p.wait -= dt; else if (L < .15) { p.i = (p.i + 1) % p.route.length; p.wait = rr(1, 3); } else { sp = 1.2; p.x += dx / L * sp * dt; p.z += dz / L * sp * dt; p.av.root.rotation.y = Math.atan2(dx, dz); }
      p.av.root.position.set(p.x, p.y, p.z); SB.animGoku(p.av, dt, { speed: sp, crouch: 0, air: false, turn: 0, t, flinch: 0 }); continue; }
    if (p.mode === 'local') { const L = p.L; let sp = 0;
      if (L.talkT > 0) { L.talkT -= dt; const want = Math.atan2(P.x - L.x, P.z - L.z); L.face += SB.angDiff(want, L.face) * Math.min(1, dt * 5); }
      else { L.t -= dt; if (L.t <= 0) { L.t = rr(4, 9); const a = rr(0, 6.28), r = rr(0, 6); L.tx = L.home[0] + Math.cos(a) * r; L.tz = L.home[1] + Math.sin(a) * r; }
        const dx = L.tx - L.x, dz = L.tz - L.z, dd = Math.hypot(dx, dz); if (dd > .3 && Math.hypot(P.x - L.x, P.z - L.z) > 1.6) { sp = 1.1; const nx = L.x + dx / dd * sp * dt, nz = L.z + dz / dd * sp * dt; const q = { x: nx, z: nz }; SB.collide(q, .3); L.x = q.x; L.z = q.z; L.face += SB.angDiff(Math.atan2(dx, dz), L.face) * Math.min(1, dt * 4); } }
      L.y = SB.groundAt(L.x, L.z); p.av.root.position.set(L.x, L.y, L.z); p.av.root.rotation.y = L.face; SB.animGoku(p.av, dt, { speed: sp, crouch: 0, air: false, turn: 0, t: t + L.home[0], flinch: 0 }); }
  }
});

buildPicada(); buildShakeBar(); buildLocals();
SB.locals = { SHOPS, locals, people, openShop, talkLocal, FOOD, SHAKES };
