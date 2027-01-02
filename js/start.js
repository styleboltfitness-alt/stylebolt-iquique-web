// STYLE.BOLT: Iquique · start.js 1.4 (beta 15.8) · inicio de sesión
// Punto de aparición elegible, amanecer progresivo, condiciones distintas cada sesión
// y creador de personaje (hombre/mujer, peinado, piel, ropa y colores) guardado en este navegador.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const $ = id => document.getElementById(id);
const OPT_KEY = 'sb_start_v1';
let opt = { spawn: 'auto', hora: 'amanecer' };
try { Object.assign(opt, JSON.parse(localStorage.getItem(OPT_KEY) || '{}')); } catch (_) {}
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(opt)); } catch (_) {} };

/* ---------- puntos de aparición ---------- */
const SPAWNS = [
  { id: 'auto', n: 'Donde quedé', d: 'Retoma la partida en el punto exacto donde la guardaste.', f: () => null },
  { id: 'plaza', n: 'Plaza Prat', z: 'Centro histórico', d: 'La Torre del Reloj, el Teatro Municipal y el Casino Español. El corazón de Iquique.', f: () => [18, 40, Math.PI] },
  { id: 'kine', n: 'Paseo Baquedano', z: 'Barrio histórico', d: 'Casonas de madera y la vereda de tablas. Aquí atiende El Kine Tostado con su carro.', f: () => { const k = SB.kine; return k ? [k.CX + 4, k.CZ + 3, Math.atan2(-4, -3)] : [-50, 125, 0]; } },
  { id: 'centro', n: 'Centro comercial', z: 'Thompson con Patricio Lynch', d: 'Calles reales del centro con tiendas, micros y colectivos. Ideal para salir manejando.', f: () => SB.centro && SB.centro.blocks.length ? [150, 75, Math.PI / 2] : [141.5, 100, 0] },
  { id: 'muelle', n: 'Muelle Prat', z: 'Costanera norte', d: 'Frente a la bahía, junto al muelle de pasajeros y los lobos marinos.', f: () => [-34, -338, -2.5] },
  { id: 'zofri', n: 'Mall ZOFRI', z: 'Zona Franca', d: 'El gran centro comercial de la Zona Franca. Tienda de equipo y estacionamientos.', f: () => [1408, -950, Math.PI] },
  { id: 'term', n: 'Terminal Rodoviario', z: 'Centro norte', d: 'Buses que llegan y salen de la ciudad. Buen punto para misiones de reparto.', f: () => { const p = SB.POIS.find(p => p.n === 'Terminal Rodoviario'); return p ? [p.x, p.z + 100, Math.PI] : null; } },
  { id: 'bella', n: 'Playa Bellavista', z: 'El Morro', d: 'Playa tranquila al sur del centro, junto a la costanera.', f: () => [SB.costX(950) - 22, 950, -Math.PI / 2] },
  { id: 'cav', n: 'Playa Cavancha', z: 'Cavancha', d: 'La playa más conocida de Iquique: arena clara, palmeras y la Picada El Chumbeque.', f: () => [SB.costX(2114) - 24, 2114, -Math.PI / 2] },
  { id: 'pen', n: 'Península de Cavancha', z: 'Cavancha', d: 'La punta con hoteles y vista a toda la bahía.', f: () => [SB.coastX(2470) + 120, 2470, -Math.PI / 2] },
  { id: 'brava', n: 'Playa Brava', z: 'Sector sur', d: 'Oleaje fuerte, bodyboard y el paseo largo de la costanera sur.', f: () => [SB.costX(3800) - 26, 3800, -Math.PI / 2] },
  { id: 'sb', n: 'Style.Bolt Focus Club', z: 'Mar Egeo, Playa Brava', d: 'Tu gimnasio y el dojo. Entrena, haz sparring y entra al torneo.', f: () => [SB.GYM.x + 22, SB.GYM.z + 6, -Math.PI / 2] },
  { id: 'casa', n: 'Mi casa', z: 'Sector Héroes', d: 'Tu departamento frente al Homecenter: dormir, guardar y tu auto propio.', f: () => SB.home ? [SB.home.x, SB.home.z, SB.home.face] : null },
  { id: 'heroes', n: 'Av. Héroes de la Concepción', z: 'Al pie del Dragón', d: 'La avenida larga junto al Cerro Dragón, con los gimnasios Box Dragón y Hierro Norte.', f: () => [SB.cityEast(2400) + 16, 2400, Math.PI] },
];
// busca un punto libre cerca (sin edificios, sobre tierra)
function safe(x, z, jit = 0) {
  if (jit) { const a = Math.random() * 6.28, d = Math.random() * jit; x += Math.cos(a) * d; z += Math.sin(a) * d; }
  for (let r = 0; r < 60; r += 3) for (let k = 0; k < (r ? 12 : 1); k++) {
    const a = k / 12 * Math.PI * 2, p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
    const q = { x: p.x, z: p.z }; SB.collide(q, .45);
    if (Math.hypot(q.x - p.x, q.z - p.z) < .01 && SB.groundAt(p.x, p.z) > .3) return [p.x, p.z];
  }
  return [x, z];
}

/* ---------- condiciones de cada sesión ---------- */
const EVENTS = [
  { n: 'Camanchaca matinal', d: 'La niebla costera tapa el Dragón hasta media mañana', w: 'camanchaca' },
  { n: 'Viento sur', d: 'Sopla fuerte en la costanera: arena en el aire', w: 'viento' },
  { n: 'Llovizna rara', d: 'Cae una llovizna fina, cosa poco común en Iquique', w: 'llovizna' },
  { n: 'Mañana despejada', d: 'Energía al máximo para entrenar', w: 'despejado', fx: P => { P.stam = 1; P.hp = 100; } },
  { n: 'Día de pago', d: 'Te depositaron $250 por clases en Style.Bolt', w: 'despejado', fx: () => { SB.MIS.money += 250; const m = $('money'); if (m) m.textContent = '$' + SB.MIS.money.toLocaleString('es-CL'); } },
];
function chileHour() { try { const s = new Date().toLocaleTimeString('es-CL', { timeZone: 'America/Santiago', hour12: false }); const [h, m] = s.split(':').map(Number); return h + m / 60; } catch (_) { const d = new Date(); return d.getHours() + d.getMinutes() / 60; } }

addEventListener('sb-restored', e => {
  const had = e.detail && e.detail.hadSave;
  // aparición
  let sp = opt.spawn;
  if (sp === 'auto' && !had) sp = 'cav';
  let at = null;
  if (sp !== 'auto') { const S = SPAWNS.find(s => s.id === sp); const p = S && S.f(); if (p) { const [x, z] = safe(p[0], p[1], 2.5); SB.respawn(x, z, p[2]); at = [x, z]; } }
  if (sp !== 'auto') { opt.last = sp; saveOpt(); }
  // hora: amanecer progresivo (5:30–6:30, varía cada sesión), hora real de Chile o la guardada
  if (opt.hora === 'amanecer') SB.setClock(6.05 + Math.random() * .45);
  else if (opt.hora === 'real') SB.setClock(chileHour());
  // condición del día
  const ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
  if (SB.city) SB.city.setWeather(ev.w);
  if (ev.fx) ev.fx(SB.player);
  const L = SB.getLook(), S = SPAWNS.find(s => s.id === sp);
  setTimeout(() => SB.showZone(ev.n, ev.d), had && sp === 'auto' ? 2600 : 200);
  if (S && sp !== 'auto') setTimeout(() => SB.showZone('Hola, ' + L.name, S.n), 5200);
  SB.session = { spawn: sp, event: ev.n, hora: opt.hora, at: at || [SB.player.x, SB.player.z] };
});

/* ---------- UI en la pantalla de inicio ---------- */
const css = document.createElement('style');
css.textContent = `
#sbStart{display:flex;flex-wrap:wrap;gap:8px 10px;justify-content:center;margin-top:14px;font:600 15px "Barlow Condensed",sans-serif;color:#f3e6dc}
#sbStart label{display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#cbbfb6}
#sbStart select{font:600 16px "Barlow Condensed",sans-serif;background:#141414;color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:6px 8px;min-height:40px;max-width:230px}
#ccBtn{align-self:flex-end;font:600 16px "Barlow Condensed",sans-serif;background:#f2f2ee;color:#111;border:0;border-radius:6px;padding:8px 14px;min-height:40px;cursor:pointer}
#cc{position:fixed;inset:0;display:none;z-index:40;pointer-events:none}
#cc.on{display:block}
#ccP{pointer-events:auto;position:absolute;right:0;top:0;bottom:0;width:min(400px,44vw);overflow:auto;background:rgba(10,10,12,.9);backdrop-filter:blur(6px);color:#fff;padding:16px 18px 90px;font:500 15px "Barlow Condensed",sans-serif;border-left:1px solid rgba(255,255,255,.15)}
#ccP h2{margin:0 0 4px;font:400 28px Anton,Impact,sans-serif;letter-spacing:.02em}
#ccP .sub{color:#aaa;margin-bottom:10px}
#ccP .row{margin:10px 0 0}
#ccP .row>b{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#bbb;margin-bottom:5px}
#ccP .ch{display:inline-block;margin:0 6px 6px 0;padding:7px 11px;border-radius:6px;border:1px solid rgba(255,255,255,.3);background:#1a1a1c;color:#fff;cursor:pointer;min-height:36px;font:600 15px "Barlow Condensed",sans-serif}
#ccP .ch.on{background:#f2f2ee;color:#111;border-color:#fff}
#ccP .sw{display:inline-block;width:34px;height:34px;margin:0 6px 6px 0;border-radius:50%;border:2px solid rgba(255,255,255,.25);cursor:pointer;vertical-align:middle}
#ccP .sw.on{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.35)}
#ccP input{font:600 17px "Barlow Condensed",sans-serif;background:#141414;color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:7px 10px;width:100%;box-sizing:border-box;min-height:40px}
#ccBar{pointer-events:auto;position:absolute;right:0;bottom:0;width:min(400px,44vw);display:flex;gap:8px;padding:12px 18px;box-sizing:border-box;background:rgba(10,10,12,.96);border-top:1px solid rgba(255,255,255,.15)}
#ccBar button{flex:1;font:600 16px "Barlow Condensed",sans-serif;border-radius:6px;padding:9px 6px;min-height:42px;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:#1a1a1c;color:#fff}
#ccBar #ccOk{background:#f2f2ee;color:#111;border-color:#fff;font-size:18px}
#ccHint{position:absolute;left:16px;bottom:16px;font:500 14px "Barlow Condensed",sans-serif;color:#ddd;text-shadow:0 1px 2px #000}
@media (max-height:480px) and (orientation:landscape){#ccP{padding:10px 14px 66px;width:47vw}#ccP h2{font-size:22px}#ccBar{width:47vw;padding:8px 12px}#ccP .row{margin-top:7px}}
@media (orientation:portrait){
 #ccP{left:0;right:0;top:auto;width:auto;height:52vh;border-left:0;border-top:1px solid rgba(255,255,255,.15);padding-bottom:80px}
 #ccBar{width:auto;left:0}
 #ccHint{top:12px;bottom:auto}
}`;
document.head.appendChild(css);

const go = $('go');
const box = document.createElement('div'); box.id = 'sbStart';
box.innerHTML = `<label>Aparecer en<select id="spSel">${SPAWNS.map(s => `<option value="${s.id}">${s.n}</option>`).join('')}</select></label>
<label>Hora de inicio<select id="hrSel"><option value="amanecer">Amanecer</option><option value="guardada">Donde quedé</option><option value="real">Hora real de Chile</option></select></label>
<button id="ccBtn" type="button">Personaje</button>`;
go.insertAdjacentElement('beforebegin', box);
$('spSel').value = opt.spawn; $('hrSel').value = opt.hora;
$('spSel').onchange = e => { opt.spawn = e.target.value; saveOpt(); };
$('hrSel').onchange = e => { opt.hora = e.target.value; saveOpt(); };
const intro = () => { const L = SB.getLook(); const n = $('nico'); if (n) n.innerHTML = `<b>${L.name.replace(/[<&>]/g, '')}</b> · STYLE.BOLT Focus Club. Entrena en Mar Egeo, frente a Playa Brava, y recorre Iquique de punta a punta.`; };
intro();

/* ---------- creador de personaje ---------- */
const hex = c => '#' + c.toString(16).padStart(6, '0');
const CH = {
  clasico: [[0, 'Persona real'], [1, 'Clásico editable']],
  sex: [['m', 'Hombre'], ['f', 'Mujer']],
  hair: [['degradado', 'Degradado'], ['rapado', 'Rapado'], ['corto', 'Corto'], ['rulos', 'Rulos'], ['cola', 'Cola'], ['moño', 'Moño'], ['largo', 'Largo']],
  beard: [[1, 'Con barba'], [0, 'Sin barba']],
  top: [['polera', 'Polera'], ['musculosa', 'Musculosa'], ['poleron', 'Polerón'], ['top', 'Top deportivo']],
  bottom: [['short', 'Short'], ['calza', 'Calza'], ['buzo', 'Buzo']],
};
const PRESET_F = { sex: 'f', skin: 1, hair: 'cola', hairC: 1, beard: 0, top: 'top', topC: 0, bottom: 'calza', botC: 0, shoeC: 1 };
const cc = document.createElement('div'); cc.id = 'cc';
cc.innerHTML = `<div id="ccHint">Arrastra para girar al personaje</div><div id="ccP"></div><div id="ccBar"><button id="ccRnd">Aleatorio</button><button id="ccDef">Goku</button><button id="ccOk">Listo</button></div>`;
document.body.appendChild(cc);
let L = SB.getLook(), open = false, yaw = 0, drag = null, pend = 0;
function rowCh(k, t) { return `<div class="row"><b>${t}</b>${CH[k].map(([v, n]) => `<span class="ch${(L[k] ?? 0) === v ? ' on' : ''}" data-k="${k}" data-v="${v}">${n}</span>`).join('')}</div>`; }
function rowSw(k, t) { return `<div class="row"><b>${t}</b>${SB.PAL[k].map((c, i) => `<span class="sw${L[k] === i ? ' on' : ''}" style="background:${hex(c)}" data-k="${k}" data-v="${i}" title="${t} ${i + 1}"></span>`).join('')}</div>`; }
const nuevo = () => !!(window.SBG && SBG.on);
function rowCara() { return `<div class="row"><b>Rostro</b>${SBG.CARAS[L.sex].map((_, i) => `<span class="ch${(L.cara | 0) === i ? ' on' : ''}" data-k="cara" data-v="${i}">${i + 1}</span>`).join('')}</div>`; }
function render() {
  $('ccP').innerHTML = `<h2>TU PERSONAJE</h2><div class="sub">Cada jugador elige su look en su propio celular o PC. Ropa con el logo STYLE.BOLT.</div>
  <div class="row"><b>Nombre de jugador</b><input id="ccName" maxlength="16" value="${L.name.replace(/"/g, '')}"></div>
  ${nuevo() ? rowCh('clasico', 'Modelo') : ''}${rowCh('sex', 'Cuerpo')}${nuevo() && !L.clasico ? `${rowCara()}${rowSw('skin', 'Tono de piel')}${rowSw('topC', 'Color de la polera')}${rowSw('botC', 'Color del pantalón')}<div class="sub">Para cambiar peinado, barba o tipo de ropa, elige Clásico editable.</div>` : `${rowSw('skin', 'Tono de piel')}${rowCh('hair', 'Peinado')}${rowSw('hairC', 'Color de pelo')}${L.sex === 'm' ? rowCh('beard', 'Barba') : ''}
  ${rowCh('top', 'Parte de arriba')}${rowSw('topC', 'Color arriba')}${rowCh('bottom', 'Parte de abajo')}${rowSw('botC', 'Color abajo')}${rowSw('shoeC', 'Zapatillas')}`}`;
  $('ccName').oninput = e => { L.name = e.target.value.trim().slice(0, 16) || 'Jugador'; try { localStorage.setItem('sb_look_v1', JSON.stringify(SB.lookFix(L))); } catch (_) {} intro(); };
}
function apply() { L = SB.lookFix(L); clearTimeout(pend); pend = setTimeout(() => SB.setLook(L), 30); render(); }
$('ccP').addEventListener('click', e => {
  const t = e.target.closest('[data-k]'); if (!t) return;
  const k = t.dataset.k; PV.cara = k === 'cara' || k === 'skin' || k === 'hair' || k === 'beard'; let v = t.dataset.v; if (k !== 'sex' && k !== 'hair' && k !== 'top' && k !== 'bottom') v = +v;
  if (k === 'sex' && v !== L.sex) { L = Object.assign({}, v === 'f' ? PRESET_F : SB.LOOK_DEF, { name: L.name, clasico: L.clasico | 0 }); }
  else L[k] = v;
  apply();
});
$('ccRnd').onclick = () => {
  const p = a => a[Math.floor(Math.random() * a.length)], n = k => Math.floor(Math.random() * SB.PAL[k].length);
  const sex = p(['m', 'f']);
  L = { name: L.name, sex, skin: n('skin'), hair: p(sex === 'f' ? ['cola', 'moño', 'largo', 'corto', 'rulos'] : ['degradado', 'rapado', 'corto', 'rulos', 'moño']), hairC: n('hairC'), beard: p([0, 1]),
    top: p(sex === 'f' ? ['top', 'polera', 'musculosa', 'poleron'] : ['polera', 'musculosa', 'poleron']), topC: n('topC'), bottom: p(['short', 'calza', 'buzo']), botC: n('botC'), shoeC: n('shoeC'), clasico: L.clasico | 0, cara: Math.floor(Math.random() * 7) };
  apply();
};
$('ccDef').onclick = () => { L = Object.assign({}, SB.LOOK_DEF); apply(); intro(); };
$('ccOk').onclick = () => close();
function openCC() {
  if (!SB.nico) return; L = SB.getLook(); open = true; yaw = -Math.PI / 2; render(); cc.classList.add('on'); $('intro').style.display = 'none';
  SB.HOOKS.preview = previewCam;
}
function close() {
  open = false; cc.classList.remove('on'); SB.setLook(L); SB.HOOKS.preview = null; SB.camera.clearViewOffset(); SB.camera.fov = 50; SB.camera.updateProjectionMatrix();
  $('intro').style.display = ''; intro();
}
$('ccBtn').onclick = openCC;
// cámara de vitrina: el personaje a la izquierda (PC) o arriba (celular), girable con el dedo o el mouse
const PV = { x: 0, z: 0 };
function previewCam(dt, t) {
  const n = SB.nico, P = SB.player; if (!n) return;
  if (!PV.set) { PV.set = true; PV.z = 2080; PV.x = SB.coastX(PV.z) + 14; }
  const y = SB.groundAt(PV.x, PV.z);
  n.root.visible = true; n.root.position.set(PV.x, y, PV.z); if (!drag) yaw += dt * .25; n.root.rotation.y = yaw;
  SB.animGoku(n, dt, { speed: 0, crouch: 0, air: false, turn: 0, t, flinch: 0 });
  const cam = SB.camera, W = innerWidth, H = innerHeight, port = H > W;
  cam.fov = port ? 56 : 30; const z = PV.zf = (PV.zf || 0) + ((PV.cara ? 1 : 0) - (PV.zf || 0)) * Math.min(1, dt * 5), hy = L.sex === 'f' ? 1.55 : 1.66; cam.position.set(PV.x - 4.4 + z * 2.9, y + 1.1 + z * (hy - 1.08), PV.z + .2 * (1 - z)); cam.lookAt(PV.x, y + .92 + z * (hy - .96), PV.z);
  if (port) cam.setViewOffset(W, H, 0, H * .23, W, H); else cam.setViewOffset(W, H, W * .2, 0, W, H);
  cam.updateProjectionMatrix();
}
addEventListener('pointerdown', e => { if (!open || e.target.closest('#ccP,#ccBar')) return; drag = { x: e.clientX, y0: yaw }; });
addEventListener('pointermove', e => { if (drag) yaw = drag.y0 + (e.clientX - drag.x) * .012; });
addEventListener('pointerup', () => { drag = null; });
// al iniciar el juego se cierra el creador
go.addEventListener('click', () => { if (open) close(); });

SB.start = { SPAWNS, EVENTS, opt, openCC, close: () => open && close(), safe };
