// STYLE.BOLT: Iquique · kine.js 2.1 (juego 3.4.0-beta.8: carro en el Paseo Baquedano real) · EL KINE TOSTADO
// 3.4: faro visible de lejos + icono en el mapa y primer lugar del GPS, oferta de encargo al llegar (Aceptar / Ahora no)
// y tercer encargo "Ruta de la pausa activa" (3 entregas con consejo de kine en cada una).
// Vendedor ambulante de pan tostado en el Paseo Baquedano, vestido con ambo de kinesiólogo.
// Prepara, tuesta (el pan cambia de color en la plancha y se da vuelta), entrega y cobra a cada cliente.
// Vecinos NPC hacen fila para comprarle, el jugador puede comprar, conversar y aceptar dos encargos.
// En multijugador cada compra se avisa por la presencia: los demás ven al Kine atender a ese jugador. Personaje ficticio.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.nico && SB.combat && SB.start && SB.mapRoads.length) r(); else setTimeout(w, 300); }; w(); });
const { THREE } = SB, P = SB.player, C = SB.combat, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pick = a => a[Math.floor(Math.random() * a.length)], rr = (a, b) => a + Math.random() * (b - a);
const ST = () => { const s = C.stats(); s.npc ??= {}; s.npc.kine ??= { t: 0, m1: 0, m2: 0 }; return s.npc.kine; };
const nm = () => SB.getLook().name || 'Goku';

/* ======================= LUGAR ======================= */
const CX = SB.centro && SB.centro.blocks.length ? 32.6 : -54.6, CZ = SB.centro && SB.centro.blocks.length ? 132 : 122; // carro (lado poniente del Paseo Baquedano real, cerca de Plaza Prat)
const GY = SB.groundAt(CX, CZ);
const KX = CX - 1.05, KZ = CZ;              // donde está parado el Kine (detrás del carro, mirando al oriente)
const FACE_CART = Math.PI / 2;
const SLOT = i => [CX + 1.25 + Math.min(i, 2) * .15, CZ + (i === 0 ? 0 : i * 1.05)];

/* ======================= MATERIALES Y CARRO ======================= */
const M = (c, r = .6, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e ? { emissive: e, emissiveIntensity: 1.4 } : {}) });
const steel = M(0xc9ccd0, .28, .75), dark = M(0x2a2b2e, .5, .4), wood = M(0x7a5232, .7), rubber = M(0x161616, .9);
const coalM = M(0x1a0d08, .95, 0, 0xd84a10), glass = new THREE.MeshStandardMaterial({ color: 0xdfeef2, roughness: .05, metalness: .1, transparent: true, opacity: .28, depthWrite: false });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const mesh = (g, m, p, par, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = sh && !SB.TOUCH; o.receiveShadow = true; par.add(o); return o; };

const cart = new THREE.Group(); cart.position.set(CX, GY, CZ); cart.rotation.y = FACE_CART; SB.scene.add(cart);
// en local: +z = hacia los clientes (oriente), x = a lo largo del paseo
mesh(new THREE.BoxGeometry(1.7, .62, .82), steel, [0, .62, 0], cart);                 // cuerpo
mesh(new THREE.BoxGeometry(1.74, .04, .86), M(0xe8e8e6, .4, .2), [0, .95, 0], cart);    // cubierta
mesh(new THREE.BoxGeometry(1.7, .3, .02), wood, [0, .48, .42], cart);                   // faldón de madera
for (const sx of [-.62, .62]) { const w = mesh(new THREE.CylinderGeometry(.26, .26, .07, 20), rubber, [sx, .26, -.38], cart); w.rotation.x = Math.PI / 2;
  const h = mesh(new THREE.CylinderGeometry(.08, .08, .08, 10), steel, [sx, .26, -.42], cart); h.rotation.x = Math.PI / 2; }
mesh(new THREE.BoxGeometry(.05, .6, .05), steel, [-.8, .55, .45], cart); mesh(new THREE.BoxGeometry(.05, .6, .05), steel, [.8, .55, .45], cart);
// plancha + brasas + rejilla
const grill = new THREE.Group(); grill.position.set(-.38, .97, -.05); cart.add(grill);
mesh(new THREE.BoxGeometry(.7, .1, .5), dark, [0, .05, 0], grill);
const coals = mesh(new THREE.BoxGeometry(.6, .02, .4), coalM, [0, .085, 0], grill, false);
for (let i = 0; i < 18; i++) { const c = mesh(new THREE.DodecahedronGeometry(.016 + Math.random() * .01, 0), M(0x1c1612, .95), [rr(-.27, .27), .1, rr(-.17, .17)], grill, false); c.rotation.set(rr(0, 3), rr(0, 3), 0); }
for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(.012, .012, .46), steel, [-.28 + i * .07, .125, 0], grill, false);
// vitrina con panes
const vit = new THREE.Group(); vit.position.set(.42, .97, -.05); cart.add(vit);
mesh(new THREE.BoxGeometry(.72, .36, .46), glass, [0, .18, 0], vit, false);
mesh(new THREE.BoxGeometry(.74, .02, .48), steel, [0, .36, 0], vit);
const loafM = M(0xd9a35f, .75);
for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(.07, 12, 8), loafM, [-.26 + (i % 4) * .17, .05, i < 4 ? -.08 : .1], vit); l.scale.set(1.3, .7, 1); }
// canasto con pan crudo junto a la plancha
mesh(new THREE.CylinderGeometry(.16, .12, .12, 14, 1, true), wood, [-.38, 1.03, .3], cart);
// quitasol a rayas (se reconoce de lejos)
const umbT = canvasTex(512, 64, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#f4f4f2' : '#1d6c74'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); } });
mesh(new THREE.CylinderGeometry(.025, .025, 2.4, 8), steel, [.82, 1.6, -.36], cart);
const umb = mesh(new THREE.ConeGeometry(1.35, .45, 12, 1, true), new THREE.MeshStandardMaterial({ map: umbT, side: THREE.DoubleSide, roughness: .8 }), [.82, 2.85, -.36], cart);
// letreros (frente y arriba)
const signT = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d6c74'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#1d6c74'; g.font = '700 98px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('EL KINE TOSTADO', w / 2, 118);
  g.fillStyle = '#3a2a1a'; g.font = '600 56px "Barlow Condensed",sans-serif'; g.fillText('Pan tostado con buena postura', w / 2, 200); });
const s1 = mesh(new THREE.PlaneGeometry(1.62, .4), new THREE.MeshBasicMaterial({ map: signT }), [0, .62, .435], cart, false);
const topSign = new THREE.Group(); topSign.position.set(.82, 2.35, -.36); cart.add(topSign);
const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .32), new THREE.MeshBasicMaterial({ map: signT, side: THREE.DoubleSide })); topSign.add(s2);
const priceT = canvasTex(512, 384, (g, w, h) => { g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 46px "Barlow Condensed",sans-serif'; g.textAlign = 'left';
  ['Mantequilla  $30', 'Palta  $60', 'Queso tomate  $70', 'Manjar  $40', 'Combo Rehab  $110'].forEach((t, i) => g.fillText(t, 26, 66 + i * 66)); });
const board = mesh(new THREE.PlaneGeometry(.5, .38), new THREE.MeshBasicMaterial({ map: priceT, side: THREE.DoubleSide }), [.95, .55, .5], cart, false); board.rotation.y = .5;
mesh(new THREE.BoxGeometry(.03, .42, .03), wood, [.95, .25, .5], cart);
SB.addColC(CX, CZ, 1.0, 1.8);
SB.POIS.push({ n: 'El Kine Tostado', x: CX, z: CZ, c: '#4fc0c8', i: '🍞' });

/* humo de la plancha */
const smokeT = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(240,240,240,.55)'); r.addColorStop(1, 'rgba(240,240,240,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const smoke = []; for (let i = 0; i < (SB.TOUCH ? 5 : 9); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: 0 })); s.userData.t = i / 9 * 2.4; SB.scene.add(s); smoke.push(s); }
const grillW = new THREE.Vector3();

/* ======================= PAN ======================= */
const RAW = new THREE.Color(0xeedcb4), TOAST = new THREE.Color(0xa8692c), BURNT = new THREE.Color(0x6a3a17);
const breadShape = (() => { const s = new THREE.Shape(), w = .055, h = .045; s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h * .2); s.quadraticCurveTo(w, h * 1.25, 0, h * 1.25); s.quadraticCurveTo(-w, h * 1.25, -w, h * .2); s.closePath(); return s; })();
const breadG = new THREE.ExtrudeGeometry(breadShape, { depth: .02, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }); breadG.center();
function makeBread() { const m = new THREE.Mesh(breadG, new THREE.MeshStandardMaterial({ color: RAW.clone(), roughness: .85 })); m.castShadow = false; m.scale.setScalar(1.35); return m; }
const napkinM = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: .9, side: THREE.DoubleSide });
function wrap(b) { const n = new THREE.Mesh(new THREE.PlaneGeometry(.13, .07), napkinM); n.position.set(0, -.03, .013); b.add(n); return b; }
const handOf = av => av.handR || av.aR.el;
function holdIn(av, obj) { const h = handOf(av); h.add(obj); obj.rotation.set(0, 0, 0); if (av.handR) { obj.position.set(0, .02, .05); obj.rotation.set(Math.PI / 2, 0, 0); } else obj.position.set(0, -.3, .06); }
const drop = o => o && o.parent && o.parent.remove(o);

/* ======================= EL KINE ======================= */
const KLOOK = { name: 'El Kine', sex: 'm', skin: 0, hair: 'corto', hairC: 1, beard: 1, top: 'polera', topC: 0, bottom: 'buzo', botC: 0, shoeC: 0,
  topHex: 0x1f6d78, botHex: 0x1f6d78, shoeHex: 0xf0f0ee };
const kine = SB.buildGoku(KLOOK, { noLogo: true, hi: true });
kine.root.position.set(KX, GY, KZ); kine.root.rotation.y = FACE_CART;
// credencial en el pecho
const badgeT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d6c74'; g.fillRect(0, 0, w, 34); g.fillStyle = '#fff'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText('KINESIOLOGÍA', w / 2, 26);
  g.fillStyle = '#222'; g.font = '700 40px "Barlow Condensed",sans-serif'; g.fillText('KINE TOSTADO', w / 2, 92); });
const badge = new THREE.Mesh(new THREE.PlaneGeometry(.075, .038), new THREE.MeshBasicMaterial({ map: badgeT })); badge.position.set(-.09, .38, .135); badge.visible = true;
const K = { ph: 'idle', t: 0, cur: null, bread: null, face: FACE_CART, served: 0, lineT: rr(6, 12) };
const orders = [];
const kpos = () => [KX, GY + 2.15, KZ];
const nearKine = () => !P.car && Math.hypot(P.x - (CX + .9), P.z - CZ) < 2.6;

const LINES = [
  'Tostadita bien hecha: crujiente por fuera, alineada por dentro.',
  'Este pan hizo su calentamiento antes de entrar a la plancha.',
  '¿Dolor lumbar? Primero tostada, después elongación.',
  'Diagnóstico: hambre aguda. Tratamiento: dos tostadas cada ocho horas.',
  'Tres series de diez mordiscos, con descanso activo entre series.',
  'Ojo con la postura al morder, espalda derechita.',
  'Me titulé de kinesiólogo, pero la vocación me llegó por el olfato.',
  'Pausa activa: sube la tostada, bájala, ahora a la boca. ¡Eso!',
  'La palta es hass, el pan es marraqueta y el kine es iquiqueño.',
  'Aquí no se dan licencias médicas, pero sí servilletas.',
  'Con mantequilla, que las articulaciones también tienen sentimientos.',
  'La plancha está a temperatura de fisioterapia.',
];
const SHOUT = ['¡Salió una con palta!', '¡Pase el que sigue, sin apurarse que se tensa el trapecio!', '¡Calientita, vecina!', '¡Una de manjar para el joven!', '¡Mantequilla con harto cariño!'];
const ITEMS = [
  { id: 'mant', n: 'Tostada con mantequilla', p: 30, d: '+12 salud', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 12); } },
  { id: 'palta', n: 'Tostada con palta', p: 60, d: '+25 salud', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 25); } },
  { id: 'qt', n: 'Tostada con queso y tomate', p: 70, d: '+20 salud y energía llena', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 20); P.stam = 1; } },
  { id: 'manjar', n: 'Tostada con manjar', p: 40, d: 'Energía llena', f: () => { P.stam = 1; } },
  { id: 'combo', n: 'Combo Rehabilitación', p: 110, d: '2 tostadas + jugo: +45 salud, energía llena', f: () => { P.hp = Math.min(100, (P.hp ?? 100) + 45); P.stam = 1; } },
];
const say = (t, d = 3.2) => SB.say(kpos, t, d);

/* ======================= CLIENTES NPC ======================= */
const LOOKS = () => { const n = k => Math.floor(Math.random() * SB.PAL[k].length); const sex = pick(['m', 'f']); return { sex, skin: n('skin'), hair: pick(sex === 'f' ? ['cola', 'moño', 'largo', 'corto', 'rulos'] : ['degradado', 'rapado', 'corto', 'rulos']), hairC: n('hairC'), beard: Math.random() < .5 ? 1 : 0, top: pick(sex === 'f' ? ['polera', 'musculosa', 'poleron', 'top'] : ['polera', 'musculosa', 'poleron']), topC: n('topC'), bottom: pick(['short', 'calza', 'buzo']), botC: n('botC'), shoeC: n('shoeC') }; };
const buyers = []; const line = [];
const EXITS = () => [CX + rr(3, 6.5), CZ + pick([-1, 1]) * rr(25, 60)];
function newBuyer(b) { if (b && b.av) { drop(b.av.root); } const av = SB.buildGoku(LOOKS(), { noShadow: true, noLogo: true });
  const [x, z] = [CX + rr(3, 7), CZ + pick([-1, 1]) * rr(14, 30)]; av.root.position.set(x, SB.groundAt(x, z), z);
  return Object.assign(b || {}, { av, x, z, st: 'in', face: 0, wait: 0, bread: null, eat: 0 }); }
for (let i = 0; i < (SB.TOUCH ? 2 : 3); i++) { const b = newBuyer(); if (i === 0) { b.x = CX + 2.6; b.z = CZ + 3; } else { b.st = 'off'; b.wait = 4 + i * 7; } buyers.push(b); }

function enqueue(o, front = false) { if (front) orders.unshift(o); else orders.push(o); }

/* ======================= JUGADOR: MENÚ, CHARLA, ENCARGOS ======================= */
const css = document.createElement('style');
css.textContent = `#kineP{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,92vw);max-height:86vh;overflow:auto;background:rgba(12,14,15,.96);border:1px solid rgba(79,192,200,.45);border-radius:10px;color:#fff;padding:14px 18px;font:500 16px/1.3 "Barlow Condensed",sans-serif;z-index:50;display:none}
#kineP h2{margin:0 0 2px;font:400 26px Anton,Impact,sans-serif}#kineP .q{color:#9fd9de;margin:0 0 8px;font-style:italic}#kineP .it{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)}#kineP small{color:#aaa;display:block}
#kineP button{font:600 15px "Barlow Condensed",sans-serif;border-radius:6px;padding:7px 12px;min-height:38px;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:#f2f2ee;color:#111}#kineP button:disabled{opacity:.4}#kineP .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}#kineP .row button{flex:1}#kineP button.x{background:#1a1a1c;color:#fff}
#kineHud{position:fixed;left:50%;top:64px;transform:translateX(-50%);background:rgba(12,14,15,.85);border:1px solid rgba(79,192,200,.5);color:#fff;border-radius:8px;padding:5px 14px;font:600 17px "Barlow Condensed",sans-serif;z-index:20;display:none;pointer-events:none}`;
document.head.appendChild(css);
const panel = document.createElement('div'); panel.id = 'kineP'; document.body.appendChild(panel);
const hud = document.createElement('div'); hud.id = 'kineHud'; document.body.appendChild(hud);
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) panel.addEventListener(ev, e => e.stopPropagation());
let open = false, myBuys = 0, pending = 0;
function ui() {
  const S = ST(), mis = MIS.cur;
  panel.innerHTML = `<h2>EL KINE TOSTADO</h2><p class="q">"${esc(pick(LINES))}"</p>` +
    ITEMS.map((it, i) => `<div class="it"><span>${esc(it.n)}<small>${esc(it.d)}</small></span><button data-i="${i}" ${pending >= 2 ? 'disabled' : ''}>$${it.p}</button></div>`).join('') +
    (pending ? `<small style="margin-top:6px">Tienes ${pending} pedido(s) en la plancha…</small>` : '') +
    `<div class="row"><button data-a="talk">Conversar</button>` +
    (mis ? `<button data-a="abort">Dejar encargo</button>` : `<button data-a="m1">Encargo: reparto a la Plaza</button>` + `<button data-a="m2" ${S.t < 2 ? 'disabled' : ''}>Encargo: pan perdido${S.t < 2 ? ' (confianza 2)' : ''}</button>` + `<button data-a="m3" ${S.t < 4 ? 'disabled' : ''}>Ruta de la pausa activa${S.t < 4 ? ' (confianza 4)' : ''}</button>`) +
    `</div><div class="row"><button class="x" data-a="x">Cerrar</button></div><small>Confianza con el Kine: ${S.t}</small>`;
}
function openP() { open = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) {} ui(); panel.style.display = 'block'; }
function closeP() { open = false; panel.style.display = 'none'; }
function buy(it) {
  if (SB.MIS.money < it.p) { C.toast('No te alcanza'); say('Tranquilo, la primera consulta es gratis… la tostada no.'); return false; }
  if (pending >= 2) return false;
  C.pay(-it.p); pending++; myBuys++; const S = ST(); S.t = Math.min(20, S.t + 1); C.save && C.save();
  enqueue({ who: 'me', it, pos: () => [P.x, P.z] }, true);
  say(pick(['¡Altiro, ' + nm() + '! Pasa adelante.', 'Una ' + it.n.toLowerCase() + ', sale con buena postura.', 'Siéntate derechito mientras esperas… bueno, parado también vale.']));
  return true;
}
const TALK = [
  ['¿Cómo llegaste a vender tostadas, Kine?', 'Hacía pausas activas en la ZOFRI y siempre llevaba pan. Un día la gente pidió más pan que pausas.'],
  ['¿Y el ambo?', 'Es mi uniforme de trabajo. Si alguien se tuerce un tobillo en el paseo, le vendo una tostada y le hago un vendaje.'],
  ['¿Cuál es la mejor tostada?', 'La de palta. Grasas buenas para la rodilla y para el ánimo.'],
  ['¿Qué opinas del Style.Bolt?', 'Buen gimnasio. Mándame a los alumnos después del entrenamiento, que la recuperación es con carbohidratos.'],
  ['¿Algún consejo, Kine?', 'Calienta antes de entrenar, hidrátate, y nunca muerdas una tostada recién salida. Eso último lo aprendí a la mala.'],
  ['¿Te va bien aquí en Baquedano?', 'Pasan turistas, oficinistas y los del tranvía. Y la camanchaca me tiene el pan siempre fresquito.'],
];
function talk() { const S = ST(); const [a, b] = TALK[S.tk = ((S.tk ?? -1) + 1) % TALK.length];
  closeP(); SB.say(() => [P.x, (P.y ?? GY) + 2.1, P.z], a, 3); setTimeout(() => say(b, 4.6), 2800);
  K.talkT = 7.5; }
panel.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.i != null) { if (buy(ITEMS[+b.dataset.i])) closeP(); else ui(); return; }
  const a = b.dataset.a; if (a === 'x') closeP(); else if (a === 'talk') talk(); else if (a === 'm1') { startM1(); closeP(); } else if (a === 'm2') { startM2(); closeP(); } else if (a === 'm3') { startM3(); closeP(); } else if (a === 'abort') { endMis(false, 'Encargo cancelado'); closeP(); } });
addEventListener('keydown', e => { if (e.code === 'Escape' && open) closeP(); });
SB.HOOKS.interact.push(() => { if (nearKine()) { openP(); return true; } if (MIS.cur && MIS.cur.onE && MIS.cur.onE()) return true; return false; });
SB.HOOKS.post.push(() => { const pr = $('prompt'); if (!pr) return; const tag = SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ';
  const hint = MIS.cur && MIS.cur.hint && MIS.cur.hint();
  if (nearKine() || hint) { pr.style.display = 'block'; pr.innerHTML = tag + (hint || 'Hablar con El Kine Tostado'); $('bCar') && $('bCar').classList.add('hot'); } });

/* ----- encargos ----- */
const MIS = { cur: null };
const ringM = new THREE.MeshBasicMaterial({ color: 0x4fc0c8, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 2.4, 36, 1, true), ringM); ring.visible = false; SB.scene.add(ring);
function setRing(x, z, r = 2.6) { ring.position.set(x, SB.groundAt(x, z) + 1.2, z); ring.scale.set(r / 2.6, 1, r / 2.6); ring.visible = true; }
function endMis(ok, msg, pay = 0) { const m = MIS.cur; if (!m) return; MIS.cur = null; ring.visible = false; hud.style.display = 'none'; if (SB.gps) SB.gps.clear();
  for (const o of m.objs || []) drop(o); if (m.npc) drop(m.npc.root); if (m.carry) drop(m.carry);
  if (ok) { C.pay(pay); const S = ST(); S.t = Math.min(20, S.t + 2); S[m.id] = (S[m.id] || 0) + 1; C.save && C.save(); SB.showZone('Encargo cumplido', msg + ' · +$' + pay); for (const f of SB.HOOKS.ev || []) f('kine', m.id); }
  else SB.showZone('El Kine Tostado', msg); }
function startM1() {
  const [tx, tz] = SB.start.safe(16, 26), y = SB.groundAt(tx, tz);
  const npc = SB.buildGoku({ name: 'Don Ramón', sex: 'm', skin: 2, hair: 'rapado', hairC: 3, beard: 1, top: 'poleron', topC: 2, bottom: 'buzo', botC: 1, shoeC: 1 }, { noShadow: true, noLogo: true });
  npc.root.position.set(tx, y, tz);
  const bag = new THREE.Group(); const pb = new THREE.Mesh(new THREE.BoxGeometry(.22, .26, .12), M(0xc9a777, .95)); bag.add(pb); holdIn(SB.nico, bag);
  MIS.cur = { id: 'm1', T: 150, tx, tz, npc, carry: bag, label: 'Reparto a la Plaza',
    hint: () => Math.hypot(P.x - tx, P.z - tz) < 4 && !P.car ? 'Entregar tostadas a Don Ramón' : null,
    onE: () => { if (Math.hypot(P.x - tx, P.z - tz) < 4 && !P.car) { SB.say(() => [tx, y + 2.1, tz], '¡Calientitas todavía! Dile al Kine que es un genio.', 3.5); endMis(true, 'Don Ramón recibió sus tostadas', 150); return true; } return false; } };
  setRing(tx, tz, 3); SB.gps && SB.gps.setDest(tx, tz, 'Don Ramón (Plaza Prat)');
  say('Llévale estas tres tostadas a Don Ramón, en la Plaza Prat. ¡Antes de que se enfríen!', 4);
}
function startM2() {
  const [bx2, bz2] = SB.start.safe(-44.5, 412), y = SB.groundAt(bx2, bz2);
  const bag = new THREE.Group(); const b1 = new THREE.Mesh(new THREE.BoxGeometry(.4, .34, .26), M(0xe9e2d0, .95)); b1.position.y = .17; bag.add(b1);
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), loafM); l.position.set(-.1 + i * .1, .37, 0); l.scale.set(1.3, .7, 1); bag.add(l); }
  bag.position.set(bx2, y, bz2); SB.scene.add(bag);
  const m = MIS.cur = { id: 'm2', T: 240, stage: 0, label: 'Pan perdido', objs: [bag],
    hint: () => { if (P.car) return null; if (m.stage === 0 && Math.hypot(P.x - bx2, P.z - bz2) < 2.6) return 'Recoger la bolsa de marraquetas'; if (m.stage === 1 && nearKine()) return 'Devolver la bolsa al Kine'; return null; },
    onE: () => { if (P.car) return false;
      if (m.stage === 0 && Math.hypot(P.x - bx2, P.z - bz2) < 2.6) { m.stage = 1; drop(bag); holdIn(SB.nico, bag); bag.position.set(0, -.18, 0); bag.scale.setScalar(.6); m.objs = []; m.carry = bag;
        setRing(CX + .9, CZ, 2); SB.gps && SB.gps.setDest(CX, CZ, 'El Kine Tostado'); C.toast('¡La encontraste! Llévala al Kine'); return true; }
      return false; } };
  // la entrega se hace en el mismo carro: interceptamos antes del menú
  setRing(bx2, bz2, 2); SB.gps && SB.gps.setDest(bx2, bz2, 'Bolsa de pan (tranvía)');
  say('¡Se me quedó la bolsa de marraquetas junto al tranvía! ¿Me la traes?', 4);
}
SB.HOOKS.interact.unshift(() => { const m = MIS.cur; if (m && m.id === 'm2' && m.stage === 1 && nearKine()) {
  endMis(true, 'El Kine recuperó su pan', 90); P.hp = Math.min(100, (P.hp ?? 100) + 25); P.stam = 1;
  say('¡Mi pan! Toma, una de palta por la casa. Y estira esos isquiotibiales.', 4); return true; } return false; });

/* ======================= MULTIJUGADOR ======================= */
(SB.HOOKS.netOut ??= []).push(st => { st.kb = myBuys; });
(SB.HOOKS.netIn ??= []).push((R, pr) => { const kb = Math.max(0, Math.min(1e6, +pr.kb || 0));
  if (R.kbSeen === undefined) { R.kbSeen = kb; return; }
  if (kb > R.kbSeen) { const n = Math.min(2, kb - R.kbSeen); R.kbSeen = kb;
    if (R.av && Math.hypot((R.x ?? R.tx) - CX, (R.z ?? R.tz) - CZ) < 30) for (let i = 0; i < n; i++) enqueue({ who: 'remote', R, pos: () => [R.x ?? R.tx, R.z ?? R.tz] }); } });

/* ======================= POSES ======================= */
function arms(av, rs, re, ls, le, rz = 0, lz = 0) { av.aR.sh.rotation.x = rs; av.aR.el.rotation.x = re; av.aL.sh.rotation.x = ls; av.aL.el.rotation.x = le; av.aR.sh.rotation.z = rz; av.aL.sh.rotation.z = lz; }
const lerp = (a, b, k) => a + (b - a) * k, ss = k => k * k * (3 - 2 * k);
function kinePose(t, dt) {
  const ph = K.ph, k = Math.min(1, K.t / (DUR[ph] || 1));
  if (ph === 'idle') { arms(kine, -.45 + Math.sin(t * .7) * .04, -.95, -.45, -.95); if (K.talkT > 0) kine.aR.el.rotation.x = -1.2 + Math.sin(t * 5) * .25; }
  else if (ph === 'prep') { // mano al canasto, toma el pan y lo lleva a la plancha
    const a = ss(Math.min(1, k * 2)), b = ss(Math.max(0, k * 2 - 1));
    arms(kine, lerp(-.45, -.85, a) + lerp(0, -.15, b), lerp(-.95, -.35, a) + lerp(0, -.5, b), -.6, -1.0, lerp(0, .35, a) - lerp(0, .5, b));
  } else if (ph === 'toast') { // dos manos sobre la plancha; la derecha voltea el pan con la espátula
    const flip = Math.max(0, Math.sin(k * Math.PI * 2 - .4)); arms(kine, -.95 - flip * .25, -.75 + flip * .45, -.85, -1.05, -.12);
  } else if (ph === 'hand') { const a = ss(Math.min(1, k * 1.6)); arms(kine, lerp(-.9, -1.35, a), lerp(-.8, -.12, a), -.5, -.95); }
  else if (ph === 'charge') { const a = ss(Math.min(1, k * 2)), b = ss(Math.max(0, k * 2 - 1)); // palma arriba, luego al bolsillo
    arms(kine, lerp(-.5, .15, b), lerp(-.9, -.4, b), lerp(-.5, -1.15, a) + lerp(0, .9, b), lerp(-.9, -.35, a) + lerp(0, -.4, b)); }
}
const DUR = { prep: 1.1, toast: 2.8, hand: 1.2, charge: 1.1, rest: .6 };

/* ======================= LOOP ======================= */
let audioT = 0;
let AC = null;
function coin() { if (Math.hypot(P.x - CX, P.z - CZ) > 12) return; try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); for (const [f, d] of [[1320, 0], [1760, .07]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, AC.currentTime + d); g.gain.exponentialRampToValueAtTime(.08, AC.currentTime + d + .01); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d + .18); o.connect(g).connect(AC.destination); o.start(AC.currentTime + d); o.stop(AC.currentTime + d + .2); } } catch (_) {} }
function nextPhase() {
  const o = K.cur, nx = { prep: 'toast', toast: 'hand', hand: 'charge', charge: 'rest', rest: 'idle' }[K.ph]; K.ph = nx; K.t = 0;
  if (nx === 'toast') { drop(K.bread); grill.add(K.bread); K.bread.position.set(rr(-.12, .12), .145, rr(-.08, .08)); K.bread.rotation.set(-Math.PI / 2, 0, rr(-.4, .4)); }
  if (nx === 'hand') { drop(K.bread); wrap(K.bread); holdIn(kine, K.bread); }
  if (nx === 'charge') { // el pan pasa al cliente
    const b = K.bread; K.bread = null;
    if (o.who === 'npc' && o.b.av) { drop(b); holdIn(o.b.av, b); o.b.bread = b; o.b.st = 'got'; o.b.wait = 1.3; }
    else if (o.who === 'remote' && o.R.av) { drop(b); holdIn(o.R.av, b); setTimeout(() => drop(b), 5000); }
    else if (o.who === 'me') { drop(b); holdIn(SB.nico, b); setTimeout(() => drop(b), 3500); o.it.f(); pending = Math.max(0, pending - 1); C.toast(o.it.n + ' · ' + o.it.d); for (const f of SB.HOOKS.ev || []) f('food', 'tostada_' + o.it.id); }
    else drop(b);
    coin(); K.served++;
    if (o.who !== 'me' && Math.random() < .35 && Math.hypot(P.x - CX, P.z - CZ) < 25) say(pick(SHOUT), 2.4);
  }
  if (nx === 'idle') K.cur = null;
}
SB.HOOKS.world.push((dt, t) => {
  dt *= window.__kineSpeed || 1;
  const cam = SB.camera.position, dCam = Math.hypot(cam.x - CX, cam.z - CZ);
  // jugador: tiempo de encargos
  const m = MIS.cur;
  if (m) { m.T -= dt; hud.style.display = 'block'; hud.textContent = '🍞 ' + m.label + ' · ' + Math.floor(Math.max(0, m.T) / 60) + ':' + String(Math.floor(Math.max(0, m.T) % 60)).padStart(2, '0');
    ring.rotation.y += dt * .6; ringM.opacity = .4 + Math.sin(t * 3) * .15; if (m.T <= 0) endMis(false, m.id === 'm3' ? 'Se acabó la pausa activa… ¡la próxima con más ritmo!' : m.id === 'm1' ? 'Las tostadas se enfriaron… ¡otra vez será!' : 'Se puso dura la marraqueta. ¡Otra vez será!'); }
  // máquina de estados del Kine (corre aunque esté lejos, así la fila avanza)
  K.t += dt; if (K.talkT > 0) K.talkT -= dt;
  if (K.ph === 'idle') { if (orders.length && !(K.talkT > 0)) { K.cur = orders.shift(); K.ph = 'prep'; K.t = 0; K.bread = makeBread(); holdIn(kine, K.bread); } }
  else if (K.t >= DUR[K.ph]) nextPhase();
  if (K.ph === 'toast' && K.bread) { const k = Math.min(1, K.t / DUR.toast); K.bread.material.color.copy(RAW).lerp(TOAST, ss(k)); if (k > .5 && !K.bread.userData.f) { K.bread.userData.f = 1; K.bread.rotation.x = Math.PI / 2; } }
  coals.material.emissiveIntensity = (K.ph === 'toast' ? 1.5 : .9) + Math.sin(t * 7) * .15 + Math.sin(t * 13.1) * .06;
  // a dónde mira
  let want = FACE_CART; const o = K.cur;
  if (o && (K.ph === 'hand' || K.ph === 'charge')) { const [ox, oz] = o.pos(); want = Math.atan2(ox - KX, oz - KZ); }
  else if (K.talkT > 0 || (K.ph === 'idle' && nearKine())) want = Math.atan2(P.x - KX, P.z - KZ);
  K.face += SB.angDiff(want, K.face) * Math.min(1, dt * 5);
  if (!badge.parent && (kine.handR || window.__noHuman || (t > 20 && !window.SBH))) kine.spine.add(badge); // después de vestir al humano
  const vis = dCam < 220; kine.root.visible = vis; cart.visible = dCam < 420;
  if (vis) { kine.root.position.set(KX, GY, KZ); kine.root.rotation.y = K.face; SB.animGoku(kine, dt, { speed: 0, crouch: 0, air: false, turn: 0, t, flinch: 0 }); kinePose(t, dt); }
  // linea suelta de vez en cuando si el jugador anda cerca
  K.lineT -= dt; if (K.lineT <= 0) { K.lineT = rr(14, 26); if (Math.hypot(P.x - CX, P.z - CZ) < 14 && !open && !(K.talkT > 0)) say(pick(LINES), 3.6); }
  // humo
  if (dCam < 160) { grill.getWorldPosition(grillW); const hot = K.ph === 'toast' ? 1 : .45;
    for (const s of smoke) { s.userData.t = (s.userData.t + dt) % 2.4; const u = s.userData.t / 2.4; s.position.set(grillW.x + Math.sin(u * 6 + s.id) * .12, grillW.y + .15 + u * 1.6, grillW.z + Math.cos(u * 5) * .08); s.scale.setScalar(.25 + u * .9); s.material.opacity = Math.sin(u * Math.PI) * .32 * hot; s.visible = true; } }
  else for (const s of smoke) s.visible = false;
  // clientes NPC
  for (const b of buyers) {
    if (b.st === 'off') { b.wait -= dt; b.av.root.visible = false; if (b.wait <= 0) newBuyer(b); continue; }
    let tx = b.x, tz = b.z, sp = 0;
    if (b.st === 'in' || b.st === 'wait') { const i = line.indexOf(b); [tx, tz] = SLOT(i < 0 ? line.length : i); }
    else if (b.st === 'got') { b.wait -= dt; if (b.wait <= 0) { b.st = 'out'; const li = line.indexOf(b); if (li >= 0) line.splice(li, 1); [b.ex, b.ez] = EXITS(); } }
    if (b.st === 'out') { tx = b.ex; tz = b.ez; b.eat += dt; }
    const dx = tx - b.x, dz = tz - b.z, L = Math.hypot(dx, dz);
    if (L > .12 && b.st !== 'got') { sp = b.st === 'out' ? 1.15 : 1.3; const st = Math.min(L, sp * dt); b.x += dx / L * st; b.z += dz / L * st; b.face += SB.angDiff(Math.atan2(dx, dz), b.face) * Math.min(1, dt * 6); }
    else if (b.st === 'in') { b.st = 'wait'; if (!line.includes(b)) line.push(b); enqueue({ who: 'npc', b, pos: () => [b.x, b.z] }); }
    else if (b.st === 'wait' || b.st === 'got') { const want = Math.atan2(KX - b.x, KZ - b.z); b.face += SB.angDiff(want, b.face) * Math.min(1, dt * 4); }
    if (b.st === 'in' && !line.includes(b) && L < 4) line.push(b);
    if (b.st === 'out' && L < .5) { drop(b.bread); b.bread = null; b.st = 'off'; b.wait = rr(6, 16); }
    const dc = Math.hypot(cam.x - b.x, cam.z - b.z); b.av.root.visible = dc < 170; if (!b.av.root.visible) continue;
    b.av.root.position.set(b.x, SB.groundAt(b.x, b.z), b.z); b.av.root.rotation.y = b.face;
    SB.animGoku(b.av, dt, { speed: sp, crouch: 0, air: false, turn: 0, t: t + b.x, flinch: 0 });
    if (b.st === 'out' && b.bread) { const bite = Math.max(0, Math.sin(b.eat * 1.6)); b.av.aR.sh.rotation.x = -.55 - bite * .5; b.av.aR.el.rotation.x = -1.5 - bite * .55; }
    else if (b.st === 'got') { b.av.aR.sh.rotation.x = -.9; b.av.aR.el.rotation.x = -.9; b.av.aL.sh.rotation.x = -1.05; b.av.aL.el.rotation.x = -.4; } // recibe y paga
  }
});

SB.kine = { startM3, offer, get offerOpen() { return offerOpen; }, get dbg() { return { upT, wasNear, offerCool, open }; }, ST, K, orders, buyers, line, ITEMS, buy, openP, talk, startM1, startM2, MIS, get myBuys() { return myBuys; }, kine, cart, CX, CZ, KX, KZ };


/* ======================= 3.4: FARO, OFERTA DE ENCARGO Y RUTA DE LA PAUSA ACTIVA ======================= */
// Encargo 3: repartir tostadas a 3 vecinos del paseo; en cada entrega el Kine (por radio) da un consejo de postura.
const ROUTE = [[-51, 48, 'Sra. Inés (Teatro)', 'Gracias, mijo. Dígale al Kine que ya no me duele la cadera… cuando me siento.'], [-36, 196, 'Pato el lustrabotas', '¡Buena! Con esta aguanto hasta las seis. Y ojo, que lustro agachado pero con la espalda recta.'], [-52, 300, 'Guardia del tranvía', 'Llegó justo. El Kine dice que estire la pantorrilla cada hora. Yo la estiro… hacia el pan.']];
const TIPS = ['Consejo del Kine: hombros abajo, cuello largo. ¡Corre como modelo!', 'Consejo del Kine: respira por la nariz, el pan se huele mejor.', 'Consejo del Kine: la última entrega con rodillas suaves. ¡Vamos!'];
function startM3() {
  const pts = ROUTE.map(([x, z, n, l]) => { const [tx, tz] = SB.start.safe(x, z); return { x: tx, z: tz, n, l }; });
  const bag = new THREE.Group(); bag.add(new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .2), M(0xc9a777, .95))); holdIn(SB.nico, bag);
  const npcs = pts.map((p, i) => { const a = SB.buildGoku(LOOKS(), { noShadow: true, noLogo: true }); a.root.position.set(p.x, SB.groundAt(p.x, p.z), p.z); a.root.rotation.y = Math.atan2(CX - p.x, CZ - p.z); return a; });
  const m = MIS.cur = { id: 'm3', T: 200, i: 0, label: 'Ruta de la pausa activa', carry: bag, objs: npcs.map(a => a.root),
    hint: () => { const p = pts[m.i]; return p && !P.car && Math.hypot(P.x - p.x, P.z - p.z) < 3.6 ? 'Entregar tostada a ' + p.n : null; },
    onE: () => { const p = pts[m.i]; if (!p || P.car || Math.hypot(P.x - p.x, P.z - p.z) > 3.6) return false;
      SB.say(() => [p.x, SB.groundAt(p.x, p.z) + 2.1, p.z], p.l, 3.6); const a = npcs[m.i]; a.aR.sh.rotation.x = -1; m.i++;
      if (m.i >= pts.length) { endMis(true, 'Ruta de la pausa activa completa', 300); P.stam = 1; return true; }
      const q = pts[m.i]; setRing(q.x, q.z, 2.6); SB.gps && SB.gps.setDest(q.x, q.z, q.n); C.toast(TIPS[m.i - 1]); m.T += 25; return true; } };
  setRing(pts[0].x, pts[0].z, 2.6); SB.gps && SB.gps.setDest(pts[0].x, pts[0].z, pts[0].n);
  say('Tres vecinos esperan su tostada por el paseo. ¡Calentamiento y partimos!', 4);
}
// Faro: columna de luz suave y letrero flotante, visibles de lejos para encontrar el puesto
const beacon = new THREE.Group(); SB.scene.add(beacon);
const beamM = new THREE.MeshBasicMaterial({ color: 0x4fc0c8, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, fog: false });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 5, 16, 1, true), beamM); beam.position.y = 6.5; beacon.add(beam);
const tagT = canvasTex(512, 160, (g, w, h) => { g.fillStyle = 'rgba(12,40,44,.88)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 34); g.fill(); g.strokeStyle = '#4fc0c8'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#fff'; g.font = '700 58px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('🍞 EL KINE TOSTADO', w / 2, 76); g.font = '600 34px "Barlow Condensed",sans-serif'; g.fillStyle = '#bff4f7'; g.fillText('Tostadas y pausas activas', w / 2, 126); });
const tagS = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagT, transparent: true, depthWrite: false, fog: false })); tagS.scale.set(9, 2.8, 1); tagS.position.y = 9; beacon.add(tagS);
beacon.position.set(CX, SB.groundAt(CX, CZ), CZ);
// Oferta al llegar: el Kine propone su encargo y el jugador acepta o no
const offerEl = document.createElement('div'); offerEl.id = 'kineOffer'; document.body.appendChild(offerEl);
const ocss = document.createElement('style'); ocss.textContent = `#kineOffer{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:34;display:none;width:min(420px,92vw);background:rgba(10,30,33,.94);border:2px solid #4fc0c8;border-radius:12px;padding:12px 14px;color:#fff;font:500 16px "Barlow Condensed",system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)}
#kineOffer b{font:400 21px Anton,Impact,sans-serif;letter-spacing:.03em;color:#bff4f7}#kineOffer p{margin:6px 0 10px;line-height:1.3}#kineOffer .r{display:flex;gap:8px}#kineOffer button{flex:1;min-height:46px;border-radius:8px;font:700 16px "Barlow Condensed",system-ui;cursor:pointer;border:1px solid #4fc0c8;background:#4fc0c8;color:#062326}#kineOffer button.no{background:none;color:#fff;border-color:#888}`;
document.head.appendChild(ocss);
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) offerEl.addEventListener(ev, e => e.stopPropagation());
let offerOpen = false, offerCool = 0, offerId = null;
const OFFERS = { m1: ['Reparto a la Plaza', 'Llévale tres tostadas calientes a Don Ramón en la Plaza Prat. Paga $150.'], m2: ['Pan perdido', 'Se me quedó la bolsa de marraquetas junto al tranvía. ¿Me la traes? Paga $90 y una de palta.'], m3: ['Ruta de la pausa activa', 'Reparte tostadas a 3 vecinos del paseo, con consejo de kine incluido. Paga $300.'] };
function nextOffer() { const S = ST(); const av = ['m1', ...(S.t >= 2 ? ['m2'] : []), ...(S.t >= 4 ? ['m3'] : [])]; return av.sort((a, b) => (S[a] || 0) - (S[b] || 0))[0]; }
function offer(id = nextOffer()) {
  if (MIS.cur || offerOpen) return; offerId = id; offerOpen = true; const [t, d] = OFFERS[id];
  offerEl.innerHTML = `<b>EL KINE TOSTADO · ENCARGO</b><p>"${esc(d)}"</p><div class="r"><button data-o="si">Aceptar: ${esc(t)}</button><button class="no" data-o="no">Ahora no</button></div>`;
  offerEl.style.display = 'block'; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) {}
  say(pick(['¡' + nm() + '! Justo a ti te necesitaba.', 'Oye, ¿andas con las piernas buenas? Tengo un encargo.', 'Te veo con buena postura. ¿Me haces un favor?']), 3);
}
function closeOffer(acc) { offerEl.style.display = 'none'; offerOpen = false; offerCool = acc ? 30 : 150;
  if (acc) ({ m1: startM1, m2: startM2, m3: startM3 })[offerId](); else say(pick(['Tranqui, aquí estaré tostando.', 'Otro día entonces. ¡Estira antes de irte!']), 2.6); }
offerEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) closeOffer(b.dataset.o === 'si'); });
addEventListener('keydown', e => { if (!offerOpen) return; if (e.code === 'KeyY' || e.code === 'Enter') closeOffer(true); else if (e.code === 'KeyN' || e.code === 'Escape') closeOffer(false); });
let wasNear = false, upT = 0;
SB.HOOKS.world.push((dt, t) => {
  const cam = SB.camera.position, d = Math.hypot(cam.x - CX, cam.z - CZ);
  beacon.visible = d > 22 && d < (SB.TOUCH ? 900 : 1400); const f = Math.min(1, (d - 22) / 40);
  beamM.opacity = .3 * f + Math.sin(t * 2) * .05 * f; tagS.material.opacity = f; const s = Math.min(4, Math.max(1, d / 70)); tagS.scale.set(9 * s, 2.8 * s, 1); tagS.position.y = 9 + (s - 1) * 4;
  if (offerCool > 0) offerCool -= dt; if (!SB.started) upT = 0; else if (!upT) upT = performance.now();
  const near = upT && performance.now() - upT > 2500 && !P.car && Math.hypot(P.x - CX, P.z - CZ) < 7;
  if (near && !wasNear && !MIS.cur && !open && offerCool <= 0) offer();
  if (offerOpen && (!near || MIS.cur)) { offerEl.style.display = 'none'; offerOpen = false; offerCool = 20; }
  wasNear = near;
});
