// wheel.js 1.0 (juego 3.4.0) · RUEDA DE ARMAS Y DESENFUNDAR
// PC: mantén TAB (o la rueda del mouse para pasar de una en una), apunta con el mouse y suelta para elegir.
// Celular: toque corto en ARMA = siguiente arma; mantén ARMA y desliza el dedo hacia el arma = rueda.
// Al cambiar de arma, el brazo derecho va a la espalda, toma el arma y vuelve (0,45 s); el arma aparece
// cuando la mano llega atrás. Durante el desenfunde no se puede golpear con el arma (sí bloquear y esquivar).
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => SB.combat && SB.combat.held ? r() : setTimeout(w, 200); w(); });
const C = SB.combat, P = SB.player, { WEAP, ORDER } = C;
const now = () => performance.now() / 1000;
const DRAW = .45;
const css = document.createElement('style');
css.textContent = `#wWheel{position:fixed;left:50%;top:50%;width:min(340px,80vw);height:min(340px,80vw);transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;z-index:35;transition:opacity .12s,transform .12s}
#wWheel.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#wWheel .ring{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,rgba(10,10,14,.2) 30%,rgba(10,10,14,.78) 31%,rgba(10,10,14,.78) 70%,rgba(10,10,14,0) 71%)}
#wWheel .s{position:absolute;width:23%;height:23%;margin:-11.5% 0 0 -11.5%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:700 24px system-ui;border:2px solid rgba(255,255,255,.2);background:rgba(30,30,36,.9);transition:transform .08s}
#wWheel .s small{font:600 12px "Barlow Condensed",system-ui;margin-top:2px;opacity:.85}#wWheel .s i{font:700 11px system-ui;font-style:normal;color:#9fe39f}
#wWheel .s.off{opacity:.3}#wWheel .s.cur{border-color:#9fe39f}#wWheel .s.hov{transform:scale(1.18);border-color:#fff;background:#fff;color:#111}#wWheel .s.hov i{color:#0a6b2a}
#wWheel .c{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:40%;text-align:center;color:#fff;font:600 15px "Barlow Condensed",system-ui;text-shadow:0 1px 3px #000}
#wWheel .c b{display:block;font:400 20px Anton,Impact,sans-serif;letter-spacing:.03em}`;
document.head.appendChild(css);
const W = document.createElement('div'); W.id = 'wWheel'; W.innerHTML = '<div class="ring"></div><div class="c"><b></b><span></span></div>'; document.body.appendChild(W);
const slots = ORDER.map((id, i) => {
  const a = -Math.PI / 2 + i * 2 * Math.PI / ORDER.length, e = document.createElement('div'); e.className = 's'; e.dataset.w = id;
  e.style.left = (50 + Math.cos(a) * 36) + '%'; e.style.top = (50 + Math.sin(a) * 36) + '%'; W.appendChild(e); return { id, a, e };
});
let open = false, hov = null, acc = { x: 0, y: 0 }, prevSel = null;
function draw() {
  const S = C.stats();
  for (const s of slots) {
    const w = WEAP[s.id], own = !!S.inv[s.id], am = w.ammo ? S.ammo[w.ammo] : null;
    s.e.innerHTML = `${w.icon}<small>${w.n.split(' ')[0]}</small>${am !== null && own ? `<i>${am}</i>` : ''}`;
    s.e.classList.toggle('off', !own); s.e.classList.toggle('cur', S.sel === s.id); s.e.classList.toggle('hov', hov === s.id);
  }
  const h = WEAP[hov || S.sel]; W.querySelector('.c b').textContent = h.n; W.querySelector('.c span').textContent = S.inv[hov || S.sel] ? h.cat : h.how;
}
function show() { if (open || !SB.started || P.car) return; open = true; hov = null; acc = { x: 0, y: 0 }; draw(); W.classList.add('on'); }
function pickAngle(dx, dy) { if (Math.hypot(dx, dy) < 14) return; let a = Math.atan2(dy, dx), best = null, bd = 9; for (const s of slots) { let d = Math.abs(((a - s.a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (d < bd) { bd = d; best = s.id; } } if (best !== hov) { hov = best; draw(); } }
function hide(apply = true) { if (!open) return; open = false; W.classList.remove('on'); if (apply && hov) choose(hov); hov = null; }
function choose(id) { const S = C.stats(); if (id === S.sel) return; C.select(id); }
// desenfunde: se dispara en cada cambio real del arma seleccionada (teclas 1-6, rueda, tienda, ARMA)
let drawT = -9, lastSel = null;
SB.HOOKS.post.push(() => {
  const S = C.stats(), t = now();
  if (lastSel === null) lastSel = S.sel;
  if (S.sel !== lastSel) { prevSel = lastSel; lastSel = S.sel; drawT = t; }
  const k = (t - drawT) / DRAW, held = C.held;
  if (k >= 0 && k < 1 && SB.nico && !P.car) {
    const w = Math.sin(k * Math.PI), R = SB.nico.aR;
    if (R && R.sh) { R.sh.rotation.x += (-2.5 - R.sh.rotation.x) * w; R.sh.rotation.z += (-.35 - R.sh.rotation.z) * w; }
    if (R && R.el) R.el.rotation.x += (-1.7 - R.el.rotation.x) * w;
    if (held.m) held.m.visible = k >= .5;
    C.PA.drawing = k < .5;
  } else { if (held.m) held.m.visible = true; C.PA.drawing = false; }
  if (open && (P.car || !SB.started)) hide(false);
});
// ---------- PC ----------
addEventListener('keydown', e => { if (e.code !== 'Tab' || !SB.started) return; e.preventDefault(); if (!e.repeat) show(); });
addEventListener('keyup', e => { if (e.code === 'Tab') { e.preventDefault(); hide(true); } });
addEventListener('mousemove', e => {
  if (!open) return;
  if (document.pointerLockElement) { e.stopPropagation(); acc.x = Math.max(-120, Math.min(120, acc.x + e.movementX)); acc.y = Math.max(-120, Math.min(120, acc.y + e.movementY)); pickAngle(acc.x, acc.y); }
  else { const r = W.getBoundingClientRect(); pickAngle(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }
}, true);
addEventListener('mousedown', e => { if (open) { e.stopPropagation(); hide(true); } }, true);
for (const s of slots) s.e.addEventListener('mouseenter', () => { if (open) { hov = s.id; draw(); } });
// (con el mouse capturado, el movimiento no gira la cámara mientras la rueda está abierta)
// ---------- táctil ----------
const bW = document.getElementById('bWeap');
if (bW) {
  let tid = null, t0 = 0, timer = 0, ox = 0, oy = 0;
  bW.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); const T = e.changedTouches[0]; tid = T.identifier; t0 = e.timeStamp;
    clearTimeout(timer); timer = setTimeout(() => { if (tid !== null) { show(); const r = W.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; } }, 280);
  }, { passive: false });
  addEventListener('touchmove', e => { if (!open || tid === null) return; for (const T of e.changedTouches) if (T.identifier === tid) { pickAngle(T.clientX - ox, T.clientY - oy); const el = document.elementFromPoint(T.clientX, T.clientY); const s = el && el.closest && el.closest('#wWheel .s'); if (s && s.dataset.w !== hov) { hov = s.dataset.w; draw(); } } }, { passive: true });
  const end = e => { let mine = false; for (const T of e.changedTouches) if (T.identifier === tid) mine = true; if (!mine) return; clearTimeout(timer); tid = null; const tap = e.timeStamp - t0 < 300; if (open && !(tap && !hov)) hide(true); else { hide(false); if (tap) C.cycle(1); } };
  addEventListener('touchend', end); addEventListener('touchcancel', e => { clearTimeout(timer); tid = null; hide(false); });
}
SB.wheel = { show, hide, get open() { return open; }, set hov(v) { hov = v; draw(); }, get drawing() { return C.PA.drawing; } };
