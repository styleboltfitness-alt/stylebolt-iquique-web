// STYLE.BOLT: Iquique · spawnsel.js 1.0.1 (beta 12) · selección del punto de inicio
// Pantalla previa a entrar al mundo: mapa real del juego (el mismo del GPS) con marcadores de cada punto
// de aparición, vista previa en vivo del sector (la cámara vuela sobre el lugar elegido), nombre, descripción,
// opción "Donde quedé" (posición guardada) y la última ubicación elegida recordada entre sesiones.
// La aparición real la hace start.js (SB.start.SPAWNS + safe()) al restaurar la partida.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => (SB.start && SB.mapC) ? r() : setTimeout(w, 200); w(); });
const { THREE } = SB, $ = id => document.getElementById(id);
const OPT_KEY = 'sb_start_v1';
const saved = () => { try { const d = JSON.parse(localStorage.getItem('sb_save_v1') || 'null'); return d && isFinite(d.x) && isFinite(d.z) ? d : null; } catch (_) { return null; } };

const css = document.createElement('style');
css.textContent = `
#spk{position:fixed;inset:0;z-index:45;display:none;pointer-events:none;color:#fff;font-family:"Barlow Condensed",sans-serif}
#spk.on{display:block;animation:spkIn .5s ease}
@keyframes spkIn{from{opacity:0}to{opacity:1}}
#spkHead{position:absolute;left:calc(min(420px,40vw) + 3vw);top:4vh;right:3vw;text-shadow:0 2px 14px rgba(0,0,0,.7)}
#spkHead b{display:block;font:400 clamp(24px,4vw,44px)/1 Anton,Impact,sans-serif;letter-spacing:.04em}
#spkHead span{font:500 clamp(13px,1.8vw,17px)/1.3 "Barlow Condensed",sans-serif;letter-spacing:.14em;text-transform:uppercase;opacity:.85}
#spkMap{pointer-events:auto;position:absolute;left:0;top:0;bottom:0;width:min(420px,40vw);background:#0d2236;border-right:1px solid rgba(255,255,255,.18);overflow:hidden;box-shadow:8px 0 30px rgba(0,0,0,.45)}
#spkMap canvas{position:absolute;left:0;top:0;width:100%;height:100%}
#spkMap .ttl{position:absolute;left:12px;top:10px;font:600 13px "Barlow Condensed",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#cfe3f3;text-shadow:0 1px 4px #000}
#spkMap .nrt{position:absolute;right:12px;top:8px;font:700 14px "Barlow Condensed",sans-serif;color:#fff;text-align:center;line-height:1}
.spkPin{all:unset;position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.spkPin i{display:block;width:13px;height:13px;border-radius:50%;background:#fff;border:2px solid #111;box-shadow:0 0 0 3px rgba(255,255,255,.25);transition:transform .2s}
.spkPin.last i{background:#7fe3d0}.spkPin.auto i{background:#ffcf5a;border-radius:3px}
.spkPin.on i{transform:scale(1.55);background:#ff4f6d;box-shadow:0 0 0 5px rgba(255,79,109,.35)}
.spkPin em{position:absolute;left:24px;top:50%;transform:translateY(-50%);white-space:nowrap;font:700 14px "Barlow Condensed",sans-serif;font-style:normal;letter-spacing:.04em;padding:2px 6px;border-radius:4px;background:rgba(0,0,0,.72);display:none}
.spkPin.on em,.spkPin:hover em{display:block}
#spkCard{pointer-events:auto;position:absolute;right:3vw;bottom:5vh;width:min(400px,46vw);background:rgba(10,12,16,.9);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:14px 16px 12px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#spkCard .z{font:600 12px "Barlow Condensed",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#9fc4dc}
#spkCard h3{margin:2px 0 6px;font:400 clamp(24px,3vw,32px)/1.05 Anton,Impact,sans-serif;letter-spacing:.03em}
#spkCard p{margin:0 0 8px;font:500 16px/1.3 "Barlow Condensed",sans-serif;color:#ddd;min-height:42px}
#spkCard .tag{display:inline-block;font:700 11px "Barlow Condensed",sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:2px 7px;border-radius:3px;background:#7fe3d0;color:#062;margin-left:6px;vertical-align:middle}
#spkList{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:thin}
#spkList button{all:unset;flex:none;cursor:pointer;font:600 14px "Barlow Condensed",sans-serif;padding:5px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.28);color:#ddd;white-space:nowrap}
#spkList button.on{background:#f2f2ee;color:#111;border-color:#fff}
#spkBtns{display:flex;gap:8px}
#spkBtns button{all:unset;cursor:pointer;flex:1;text-align:center;font:700 18px "Barlow Condensed",sans-serif;letter-spacing:.1em;text-transform:uppercase;padding:11px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.35);min-height:24px}
#spkBtns #spkGo{flex:2;background:#f2f2ee;color:#111;border-color:#fff}
#spkBtns button:disabled{opacity:.4;cursor:default}
#cineUI.pick #cineM,#cineUI.pick #cineO,#cineUI.pick #cineT{display:none!important}
@media (orientation:portrait) and (max-width:760px){
 #spkMap{width:58vw;top:0;bottom:auto;height:calc(100% - 250px)}
 #spkHead{left:calc(58vw + 10px);top:12px;right:8px}#spkHead b{font-size:22px}#spkHead span{display:none}
 #spkCard{left:8px;right:8px;bottom:8px;width:auto;padding:10px 12px}
 #spkCard p{font-size:15px;min-height:0}
}
@media (max-height:520px){
 #spkHead{top:10px}#spkHead b{font-size:24px}#spkHead span{display:none}
 #spkCard{bottom:8px;right:8px;padding:9px 12px 9px;width:min(380px,52vw)}#spkCard h3{font-size:22px;margin:0 0 3px}#spkCard p{font-size:14px;min-height:0;margin-bottom:5px}
 #spkBtns button{padding:8px 6px;font-size:16px}
}`;
document.head.appendChild(css);

const el = document.createElement('div'); el.id = 'spk';
el.innerHTML = `<div id="spkMap"><canvas></canvas><div class="ttl">Iquique</div><div class="nrt">▲<br>N</div></div>
<div id="spkHead"><b>¿Dónde empiezas?</b><span>Elige un punto en el mapa · vista previa en vivo</span></div>
<div id="spkCard"><div class="z"></div><h3></h3><p></p><div id="spkList"></div><div id="spkBtns"><button id="spkBack" type="button">Volver</button><button id="spkGo" type="button">Comenzar aquí</button></div></div>`;
document.body.appendChild(el);
for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'wheel']) el.addEventListener(ev, e => e.stopPropagation());
const mapBox = $('spkMap'), cv = mapBox.querySelector('canvas'), card = $('spkCard');

// recorte del mapa: zona urbana con todos los puntos
const X0 = -1150, X1 = 2600, Z0 = -2250, Z1 = 4300;
let fit = null;
function drawMap() {
  const r = mapBox.getBoundingClientRect(), f = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(r.width * f); cv.height = Math.round(r.height * f);
  const g = cv.getContext('2d'), M = SB.mapC;
  const k = Math.min(r.width / (X1 - X0), r.height / (Z1 - Z0)) * 1.04; // todo el sector urbano a la vista
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  fit = { k, ox: r.width / 2 - cx * k, oy: r.height / 2 - cz * k };
  g.setTransform(f, 0, 0, f, 0, 0); g.fillStyle = '#16304a'; g.fillRect(0, 0, r.width, r.height);
  // mapC: 1 px = MS m, origen (MX0,MZ0)
  const sx = (x) => fit.ox + x * k, sz = (z) => fit.oy + z * k;
  g.imageSmoothingEnabled = true;
  g.drawImage(M, sx(SB.MX0), sz(SB.MZ0), M.width * SB.MS * k, M.height * SB.MS * k);
  // viñeta y escala
  const gr = g.createLinearGradient(0, 0, 0, r.height); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.15, 'rgba(0,0,0,0)'); gr.addColorStop(.85, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, r.width, r.height);
  g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '600 12px "Barlow Condensed"'; g.fillText('1 km', 12, r.height - 18); g.fillRect(12, r.height - 12, 1000 * k, 3);
  g.save(); g.font = 'italic 600 15px "Barlow Condensed"'; g.fillStyle = 'rgba(190,225,255,.55)'; g.translate(sx(-900), sz(1400)); g.rotate(-Math.PI / 2); g.fillText('OCÉANO PACÍFICO', 0, 0); g.restore();
  for (const b of pins) { b.el.style.left = sx(b.x) + 'px'; b.el.style.top = sz(b.z) + 'px'; }
}

let pins = [], sel = null, cb = null, mode = 'new', target = new THREE.Vector3(), camT = 0, from = null;
function pointsList() {
  const S = SB.start.SPAWNS, out = [], sv = saved(), last = SB.start.opt.last;
  for (const s of S) {
    let p = null;
    if (s.id === 'auto') { if (!sv) continue; p = [sv.x, sv.z, sv.face || 0]; }
    else { try { p = s.f(); } catch (_) { p = null; } }
    if (!p) continue;
    let zn = s.z; if (s.id === 'auto') { try { zn = (SB.zoneAt(p[0], p[1]) || [])[0] || 'Tu partida guardada'; } catch (_) { zn = 'Tu partida guardada'; } }
    out.push({ id: s.id, n: s.n, d: s.d || '', z: zn, x: p[0], zz: p[1], last: s.id === last });
  }
  return out;
}
function build() {
  for (const p of pins) p.el.remove();
  pins = pointsList().map(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'spkPin' + (p.id === 'auto' ? ' auto' : '') + (p.last ? ' last' : ''); b.innerHTML = `<i></i><em>${p.n}</em>`; b.title = p.n; b.onclick = () => choose(p.id); mapBox.appendChild(b); return { ...p, z: p.zz, zone: p.z, el: b }; });
  $('spkList').innerHTML = pins.map(p => `<button type="button" data-id="${p.id}">${p.id === 'auto' ? '⟲ ' : ''}${p.n}</button>`).join('');
  $('spkList').onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.id); };
}
function choose(id) {
  const p = pins.find(p => p.id === id) || pins[0]; if (!p) return; sel = p;
  for (const q of pins) q.el.classList.toggle('on', q === p);
  for (const b of $('spkList').children) { const on = b.dataset.id === p.id; b.classList.toggle('on', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  card.querySelector('.z').textContent = p.zone || '';
  card.querySelector('h3').innerHTML = p.n + (p.last ? '<span class="tag">Última elegida</span>' : '') + (p.id === 'auto' ? '<span class="tag">Guardada</span>' : '');
  card.querySelector('p').textContent = p.d;
  target.set(p.x, (SB.groundAt(p.x, p.z) || 0) + 2, p.z);
  from = { p: SB.camera.position.clone(), q: SB.camera.quaternion.clone() }; camT = 0;
}
// cámara de vista previa: vuelo hasta el lugar y giro lento alrededor
const tmp = new THREE.Vector3(), qa = new THREE.Quaternion(), m4 = new THREE.Matrix4();
function preview(dt, t) {
  const c = SB.camera; camT = Math.min(1, camT + dt / 1.6);
  const a = t * .06 + 2.2, R = 95, H = 48;
  tmp.set(target.x + Math.cos(a) * R, target.y + H, target.z + Math.sin(a) * R);
  if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); }
  if (from && camT < 1) { const e = camT * camT * (3 - 2 * camT); m4.lookAt(tmp, target, c.up); qa.setFromRotationMatrix(m4); c.position.lerpVectors(from.p, tmp, e); c.quaternion.copy(from.q).slerp(qa, e); }
  else { c.position.copy(tmp); c.lookAt(target); }
}
let clockPrev = null;
function open(m, done) {
  mode = m; cb = done; build();
  const last = SB.start.opt.last, has = id => pins.some(p => p.id === id);
  el.classList.add('on'); const ui = $('cineUI'); if (ui) ui.classList.add('pick');
  $('spkGo').textContent = m === 'online' ? 'Comenzar y abrir sala' : 'Comenzar aquí';
  requestAnimationFrame(drawMap);
  choose(m === 'cont' && has('auto') ? 'auto' : has(last) ? last : has('auto') ? 'auto' : 'plaza');
  if (clockPrev === null) { clockPrev = SB.clock; if (SB.clock < 8 || SB.clock > 18) SB.setClock(11.5); }
  SB.HOOKS.preview = preview; SB.spawnSel.isOpen = true;
}
function close(go) {
  el.classList.remove('on'); SB.spawnSel.isOpen = false;
  if (!go) { const ui = $('cineUI'); if (ui) ui.classList.remove('pick'); if (SB.HOOKS.preview === preview) SB.HOOKS.preview = null; if (clockPrev !== null) SB.setClock(clockPrev); clockPrev = null; return; }
  const id = sel ? sel.id : 'auto';
  try { const o = SB.start.opt; if (id !== 'auto') o.spawn = id; localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (_) {}
  const f = cb; cb = null; if (f) f(id);
}
$('spkGo').onclick = () => close(true);
$('spkBack').onclick = () => close(false);
addEventListener('keydown', e => {
  if (!el.classList.contains('on')) return;
  const i = pins.indexOf(sel);
  if (e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); close(true); }
  else if (e.code === 'Escape') { e.preventDefault(); close(false); }
  else if (['ArrowRight', 'ArrowDown'].includes(e.code)) { e.preventDefault(); choose(pins[(i + 1) % pins.length].id); }
  else if (['ArrowLeft', 'ArrowUp'].includes(e.code)) { e.preventDefault(); choose(pins[(i - 1 + pins.length) % pins.length].id); }
}, true);
addEventListener('resize', () => { if (el.classList.contains('on')) drawMap(); });
SB.spawnSel = { open, close, choose, get sel() { return sel && sel.id; }, get pins() { return pins.map(p => ({ id: p.id, n: p.n, x: p.x, z: p.z, last: p.last })); }, isOpen: false };
