// STYLE.BOLT: Iquique · cine.js 1.3.1 (beta 13: nombre; beta.10: tomas del puerto y Baquedano reales) · INTRO CINEMATOGRÁFICA Y MENÚ PRINCIPAL (etapa 2 del plan profesional)
// Mientras el jugador está en el menú, una cámara de cine recorre Iquique en tomas aéreas encadenadas
// (Cavancha, Playa Brava, Plaza Prat, Paseo Baquedano, Cerro Dragón, el puerto), con barras de cine y títulos.
// Menú: Continuar, Iniciar partida, Modo online, Personaje y Opciones. Al empezar, la cámara baja desde el aire
// hasta quedar detrás del personaje y el control pasa al jugador. Usa el botón #go original por debajo,
// así que el guardado, los puntos de aparición y el multijugador funcionan igual que antes.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.start && SB.nico && SB.camera) r(); else setTimeout(w, 150); }; w(); });
const { THREE } = SB, $ = id => document.getElementById(id), go = $('go');
if (SB.started) await new Promise(() => {}); // el juego ya empezó (p. ej. pruebas automáticas): no hay intro
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const hasSave = () => { try { return !!localStorage.getItem('sb_save_v1'); } catch (_) { return false; } };

/* ======================= TOMAS ======================= */
// cada toma: posición y mirada al inicio y al final (metros), duración, título y subtítulo, hora del día
function shots() {
  const cx = SB.coastX, cs = SB.costX, G = SB.GYM;
  const gy = (x, z) => SB.groundAt(x, z);
  return [
    { a: V(cx(2950) - 420, 95, 2700), b: V(cx(2950) - 150, 55, 2880), la: V(cx(2950) + 60, 10, 2950), lb: V(cx(2950) + 120, 5, 2980), d: 9, t: 'IQUIQUE', s: 'Región de Tarapacá · Chile', h: 18.4 },
    { a: V(cs(3200) - 60, 26, 3150), b: V(cs(3900) - 55, 34, 3850), la: V(cs(3300) + 40, 8, 3350), lb: V(cs(4050) + 30, 8, 4050), d: 8, t: 'PLAYA BRAVA', s: 'La costanera de punta a punta', h: 18.6 },
    { a: V(G.x - 70, 40, G.z - 40), b: V(G.x - 45, 22, G.z + 25), la: V(G.x, 6, G.z), lb: V(G.x + 5, 4, G.z + 5), d: 7, t: 'STYLE.BOLT FOCUS CLUB', s: 'Frente al mar, en Mar Egeo', h: 18.8 },
    { a: V(95, gy(0, 0) + 62, 120), b: V(-30, gy(0, 0) + 44, 105), la: V(0, gy(0, 0) + 12, 0), lb: V(0, gy(0, 0) + 10, 0), d: 8, t: 'PLAZA PRAT', s: 'La Torre del Reloj, desde 1878', h: 18.3 },
    { a: V(37, gy(37, 300) + 8, 300), b: V(37, gy(37, 190) + 5.5, 190), la: V(35, gy(35, 120) + 2, 120), lb: V(34, gy(34, 110) + 1.5, 110), d: 7, t: 'PASEO BAQUEDANO', s: 'Casas de pino oregón y El Kine Tostado', h: 18.0 },
    { a: V(cx(1700) - 600, 260, 1500), b: V(cx(1700) - 380, 180, 2100), la: V(SB.duneX ? SB.duneX(2600) : 900, 150, 2600), lb: V(SB.duneX ? SB.duneX(2900) : 900, 160, 2900), d: 9, t: 'CERRO DRAGÓN', s: 'La duna urbana más grande del mundo', h: 18.7 },
    { a: V(260, 70, -330), b: V(150, 45, -420), la: V(-450, 8, -700), lb: V(-300, 6, -640), d: 8, t: 'PUERTO DE IQUIQUE', s: 'La dársena, el Muelle Prat y la Corbeta', h: 18.9 },
  ];
}
let S = null, si = 0, st = 0, clockSave = null, leaving = false;

/* ======================= INTERFAZ ======================= */
const css = document.createElement('style');
css.textContent = `
#intro.cine{background:none!important;pointer-events:none}#intro.cine #card{display:none}
#cineUI{position:fixed;inset:0;z-index:30;pointer-events:none;font-family:"Barlow Condensed",sans-serif;color:#fff}
#cineUI .bar{position:absolute;left:0;right:0;height:11vh;background:#000;transition:height 1.2s cubic-bezier(.6,0,.3,1)}#cineUI .bar.t{top:0}#cineUI .bar.b{bottom:0}
#cineUI.out .bar{height:0}
#cineFade{position:fixed;inset:0;background:#000;opacity:1;pointer-events:none;z-index:31;transition:opacity .9s}
#cineT{position:absolute;left:6vw;bottom:15vh;opacity:0;transition:opacity 1.1s,transform 1.1s;transform:translateY(8px);text-shadow:0 2px 18px rgba(0,0,0,.65)}
#cineT.on{opacity:1;transform:none}#cineT b{display:block;font:400 clamp(30px,6vw,64px)/1 Anton,Impact,sans-serif;letter-spacing:.04em}#cineT span{font:500 clamp(14px,2.2vw,20px)/1.3 "Barlow Condensed",sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.85}
#cineM{position:absolute;right:6vw;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:8px;align-items:stretch;pointer-events:auto;min-width:min(300px,70vw)}
#cineM .izq,#cineM .der{display:contents}#cineM .load{order:9}
#cineM .logo{width:min(300px,62vw);margin:0 0 14px auto;filter:drop-shadow(0 6px 20px rgba(0,0,0,.6))}
#cineM .sub{font:400 clamp(22px,4vw,34px)/1 Anton,Impact,sans-serif;letter-spacing:.12em;text-align:right;margin:-8px 0 4px;text-shadow:0 2px 12px rgba(0,0,0,.6)}
#cineM .sub2{font:700 15px/1 "Barlow Condensed",sans-serif;letter-spacing:.3em;text-align:right;margin:0 0 14px;opacity:.85}
#cineM button{all:unset;cursor:pointer;text-align:right;font:600 clamp(19px,3vw,26px)/1.1 "Barlow Condensed",sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:9px 16px;border-right:3px solid transparent;color:rgba(255,255,255,.82);text-shadow:0 2px 10px rgba(0,0,0,.7);transition:all .2s;min-height:30px}
#cineM button:hover,#cineM button:focus-visible,#cineM button.main{color:#fff;border-right-color:#fff;background:linear-gradient(270deg,rgba(0,0,0,.45),transparent)}
#cineM button:disabled{opacity:.35;cursor:default}
#cineM .pbar{height:3px;background:rgba(255,255,255,.2);margin:6px 0 2px auto;width:min(260px,60vw);border-radius:2px;overflow:hidden}#cineM .pbar i{display:block;height:100%;background:#fff;transition:width .4s}#cineM .pc{font-size:13px;opacity:.7}
#cineM .load{text-align:right;font:500 16px "Barlow Condensed",sans-serif;letter-spacing:.1em;opacity:.8;margin-top:6px}
#cineO{position:absolute;right:6vw;bottom:13vh;background:rgba(8,8,10,.88);border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:12px 14px;pointer-events:auto;display:none;max-width:min(360px,88vw)}
#cineO.on{display:block}#cineO #sbStart{display:flex!important;flex-direction:column;gap:8px}
#cineUI.out #cineM,#cineUI.out #cineO,#cineUI.out #cineT{display:none}
/* 15.9.1 · teléfono acostado: marca a la izquierda y botones a la derecha, para que nada quede fuera de la pantalla */
@media (max-height:520px) and (min-aspect-ratio:1/1){#cineUI .bar{height:7vh}#cineUI.out .bar{height:0}#cineT{display:none}
#cineM{left:max(5vw,env(safe-area-inset-left));right:max(5vw,env(safe-area-inset-right));top:8vh;bottom:8vh;transform:none;flex-direction:row;align-items:center;justify-content:space-between;gap:24px;min-width:0}
#cineM .izq{display:flex;flex-direction:column;align-items:flex-start;flex:0 1 48%;min-width:0}#cineM .der{display:flex;flex-direction:column;justify-content:center;gap:2px;flex:0 0 auto;max-height:100%;overflow-y:auto}
#cineM .logo{width:min(200px,26vw);max-height:38vh;object-fit:contain;object-position:left;margin:0 0 10px}#cineM .sub{margin:0 0 6px;text-align:left;font-size:clamp(22px,4vw,32px);white-space:nowrap}#cineM .sub2{font-size:13px;margin:0;text-align:left;letter-spacing:.2em;white-space:nowrap}#cineM .load{text-align:left;font-size:14px}#cineM .load .pbar{margin-left:0}
#cineM button{box-sizing:border-box;padding:4px 14px;font-size:18px;height:min(38px,13vh);min-height:0;display:flex;align-items:center;justify-content:flex-end}
#cineO{right:max(5vw,env(safe-area-inset-right));top:4vh;bottom:auto;max-height:92vh;overflow-y:auto;box-sizing:border-box}}`;
document.head.appendChild(css);
const ui = document.createElement('div'); ui.id = 'cineUI';
ui.innerHTML = `<div class="bar t"></div><div class="bar b"></div><div id="cineT"><b></b><span></span></div>
<div id="cineM"><div class="izq"><img class="logo" alt="STYLE.BOLT Focus Club"><div class="sub">GTA IQUIQUE ONLINE</div><div class="sub2">EVOLUCIÓN 2026 · BETA 15.9.1</div><div class="load"></div></div>
<div class="der"><button data-a="cont" class="main">Continuar</button><button data-a="new">Iniciar partida</button><button data-a="online">Modo online</button><button data-a="cc">Personaje</button><button data-a="opt">Opciones</button><button data-a="code">Código de partida</button></div></div>
<div id="cineO"></div>`;
document.body.appendChild(ui);
const fade = document.createElement('div'); fade.id = 'cineFade'; document.body.appendChild(fade);
const M = $('cineM'), O = $('cineO'), T = $('cineT');
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) { M.addEventListener(ev, e => e.stopPropagation()); O.addEventListener(ev, e => e.stopPropagation()); }
$('intro').classList.add('cine');
const logo = () => { const img = M.querySelector('.logo'); const src = document.querySelector('#intro .sblogo')?.src; if (src && img.src !== src) img.src = src; };
// opciones existentes (aparición, hora, borrar partida) se mudan al panel de opciones
const sbStart = $('sbStart'); if (sbStart) { O.appendChild(sbStart); const cc = $('ccBtn'); if (cc) cc.style.display = 'none'; }
function refresh() {
  logo(); const ready = !go.disabled, save = hasSave();
  const b = k => M.querySelector(`[data-a="${k}"]`);
  b('cont').style.display = save ? '' : 'none'; b('new').classList.toggle('main', !save); b('cont').classList.toggle('main', save);
  for (const k of ['cont', 'new', 'online']) b(k).disabled = !ready;
  { const L = M.querySelector('.load'), steps = ['marca', 'costa', 'calles', 'barrios', 'Plaza', 'vida', 'mapa'], t = go.textContent || '';
    const i = steps.findIndex(k => t.includes(k)), pc = ready ? 100 : Math.round(((i < 0 ? 0 : i) + .5) / (steps.length + .5) * 100);
    L.innerHTML = ready ? '' : `<div>${t}</div><div class="pbar"><i style="width:${pc}%"></i></div><div class="pc">${pc}%</div>`; }
  const ng = $('newg'); if (ng && ng.parentElement !== O) { ng.textContent = 'Borrar partida y empezar de cero'; O.appendChild(ng); }
}
const refT = setInterval(() => { if (SB.started) { clearInterval(refT); return; } refresh(); }, 400); refresh();

/* ======================= CÁMARA DE CINE ======================= */
const cam = SB.camera, tmpL = V(0, 0, 0);
function title(sh) { T.querySelector('b').textContent = sh.t; T.querySelector('span').textContent = sh.s; T.classList.add('on'); setTimeout(() => T.classList.remove('on'), (sh.d - 1.6) * 1000); }
function startShot(i) { si = i % S.length; st = 0; const sh = S[si]; if (SB.setClock) SB.setClock(sh.h); title(sh); fade.style.opacity = 0; }
function cine(dt, t) {
  if (!S) { S = shots(); clockSave = { h: SB.clock, mode: SB.CLK ? SB.CLK.mode : 1 }; startShot(0); }
  const sh = S[si]; st += dt; const k = Math.min(1, st / sh.d), e = ease(k);
  cam.position.lerpVectors(sh.a, sh.b, e); cam.position.y += Math.sin(t * .7) * .25 + Math.sin(t * 1.3) * .12; // cámara en mano suave
  tmpL.lerpVectors(sh.la, sh.lb, e); cam.lookAt(tmpL);
  if (cam.fov !== 42) { cam.fov = 42; cam.updateProjectionMatrix(); }
  if (sh.d - st < .9) fade.style.opacity = 1;
  if (k >= 1) startShot(si + 1);
}
function keepCine() { if (!SB.started && !SB.HOOKS.preview && !leaving) SB.HOOKS.preview = cine; }
const keepT = setInterval(() => { if (SB.started) { clearInterval(keepT); return; } keepCine(); }, 250); keepCine();
setTimeout(() => { fade.style.opacity = 0; }, 400);

/* ======================= AMBIENTE (olas + acorde suave) ======================= */
let AC = null, amb = null;
function ambience() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination); g.gain.linearRampToValueAtTime(.22, AC.currentTime + 3);
  const n = AC.createBufferSource(), b = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + (Math.random() * 2 - 1) * .015; d[i] = l * 3; } n.buffer = b; n.loop = true;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .11; lg.gain.value = 380; lfo.connect(lg).connect(lp.frequency); n.connect(lp).connect(g); n.start(); lfo.start();
  for (const f of [110, 164.8, 220, 277.2]) { const o = AC.createOscillator(), og = AC.createGain(); o.type = 'sine'; o.frequency.value = f; og.gain.value = .035; const v = AC.createOscillator(), vg = AC.createGain(); v.frequency.value = .07 + Math.random() * .05; vg.gain.value = .02; v.connect(vg).connect(og.gain); o.connect(og).connect(g); o.start(); v.start(); }
  amb = g; } catch (_) {} }
function ambienceOff() { if (!AC || !amb) return; amb.gain.cancelScheduledValues(AC.currentTime); amb.gain.setValueAtTime(amb.gain.value, AC.currentTime); amb.gain.linearRampToValueAtTime(0, AC.currentTime + 2.5); setTimeout(() => { try { AC.close(); } catch (_) {} }, 3000); }
addEventListener('pointerdown', ambience, { once: true }); addEventListener('keydown', ambience, { once: true });

/* ======================= EMPEZAR: del aire al personaje ======================= */
let pend = null;
function begin(mode, picked) {
  if (leaving || go.disabled) return; ambience();
  // v3.4: antes de entrar se elige el punto de inicio (spawnsel.js); __noPick lo salta en pruebas antiguas
  if (!picked && SB.spawnSel && !window.__noPick) { SB.spawnSel.open(mode, id => begin(mode, id)); return; }
  const o = SB.start.opt; pend = { mode, keep: { spawn: o.spawn, hora: o.hora } };
  if (picked === 'auto' || (!picked && mode === 'cont')) { o.spawn = 'auto'; o.hora = 'guardada'; pend.restore = true; }
  else if (picked) { o.spawn = picked; pend.keep.spawn = picked; }
  leaving = true; fade.style.opacity = 1; T.classList.remove('on');
  setTimeout(() => go.click(), 900);
}
// cualquier forma de empezar (menú, Enter, "Borrar partida", tests con __game.go) pasa por aquí
function onStart() {
  if (onStart.done) return; onStart.done = true; leaving = true;
  SB.HOOKS.preview = null; const ui0 = $('cineUI'); if (ui0) ui0.classList.remove('pick');
  if (clockSave && SB.CLK) SB.CLK.mode = clockSave.mode;
  ui.classList.add('out'); T.classList.remove('on');
  const mode = pend ? pend.mode : 'new';
  addEventListener('sb-restored', () => {
    if (pend && pend.restore) { SB.start.opt.spawn = pend.keep.spawn; SB.start.opt.hora = pend.keep.hora; }
    setTimeout(() => descend(), 60);
    if (mode === 'online' && SB.net) setTimeout(() => SB.net.openPanel(true), 2600);
  }, { once: true });
  setTimeout(() => { if (!SB.restored) return; fade.style.opacity = 0; }, 1500);
}
go.addEventListener('click', onStart);
const startW = setInterval(() => { if (SB.started) { clearInterval(startW); onStart(); } }, 200);
function descend() {
  // vuelo desde lo alto hasta la cámara de juego (que sigue funcionando por debajo)
  const p = SB.player, from = V(p.x - 60, (SB.groundAt(p.x, p.z) || 0) + 70, p.z + 60), q0 = new THREE.Quaternion();
  const m = new THREE.Matrix4().lookAt(from, V(p.x, p.y || 0, p.z), V(0, 1, 0)); q0.setFromRotationMatrix(m);
  const prev = window.__camFix; let k = 0, last = performance.now(); fade.style.opacity = 0;
  window.__camFix = c => { if (prev) prev(c); const now = performance.now(); k = Math.min(1, k + Math.min(.25, (now - last) / 1000) / 3.2); last = now; const e = ease(k);
    const to = c.position.clone(), qt = c.quaternion.clone(); c.position.lerpVectors(from, to, e); c.quaternion.copy(q0).slerp(qt, e);
    if (k >= 1) { window.__camFix = prev || null; setTimeout(() => { ui.remove(); fade.remove(); }, 1500); ambienceOff(); } };
}
M.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.a;
  if (a === 'cont' || a === 'new' || a === 'online') begin(a);
  else if (a === 'cc') { O.classList.remove('on'); SB.start.openCC(); }
  else if (a === 'opt') O.classList.toggle('on');
  else if (a === 'code') { O.classList.remove('on'); SB.xfer && SB.xfer.open(); } });
addEventListener('keydown', e => { if (SB.started || leaving) return; if (SB.spawnSel && SB.spawnSel.isOpen) return; if (e.code === 'Enter' && !go.disabled) begin(hasSave() ? 'cont' : 'new'); });
SB.cine = { begin, jump(i, k = 0) { if (!S) return; startShot(i); st = S[si].d * k; }, get shot() { return S && S[si] && S[si].t; }, shots: () => S };
