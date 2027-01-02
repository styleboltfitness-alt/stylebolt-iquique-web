// STYLE.BOLT: Iquique · b12.js 1.0 (beta 12) · BASE COMÚN DE ACTIVIDADES
// Lo que comparten carreras, bodyboard, foto, eventos, memorias y garaje: datos guardados, cartel superior con
// botón de salir (sirve en celular), puntos de interacción, pestañas del panel MISIONES y puntos en el minimapa.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => (SB.nico && SB.combat && SB.quests && SB.gps && SB.net && SB.city && SB.start) ? r() : setTimeout(w, 250); w(); });
const C = SB.combat, P = SB.player, $ = id => document.getElementById(id), hud = $('hud');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const css = document.createElement('style');
css.textContent = `
#act{position:absolute;left:50%;transform:translateX(-50%);top:max(14px,env(safe-area-inset-top));display:none;align-items:center;gap:12px;background:rgba(10,12,18,.8);border-left:4px solid #f2f2ee;border-radius:6px;padding:6px 8px 6px 14px;color:#fff;font:600 17px/1.2 "Barlow Condensed",sans-serif;z-index:7;white-space:nowrap}
#act b{font:400 22px Anton,Impact,sans-serif;letter-spacing:.02em}#act small{opacity:.8;font-size:14px}
#act button{all:unset;pointer-events:auto;cursor:pointer;font:700 14px "Barlow Condensed",sans-serif;border:1px solid rgba(255,255,255,.45);border-radius:5px;min-height:34px;min-width:44px;text-align:center;padding:0 6px}
#cnt{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);font:400 110px/1 Anton,Impact,sans-serif;color:#fff;text-shadow:0 4px 0 #000;opacity:0;transition:opacity .25s;pointer-events:none}
body.touch #act{font-size:14px;padding:4px 6px 4px 10px;top:max(52px,env(safe-area-inset-top))}body.touch #act b{font-size:18px}
body.acting #mis,body.acting #qTrack{display:none!important}
#qTabs{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0 8px;position:sticky;top:-14px;background:rgba(12,12,14,.98);padding:8px 0;z-index:2}
#qP #qTabs button{padding:6px 10px;font-size:14px}#qP #qTabs button.on{background:#f2f2ee;color:#111}`;
document.head.appendChild(css);
const act = document.createElement('div'); act.id = 'act'; act.innerHTML = '<span></span><button type="button">SALIR</button>'; hud.appendChild(act);
const cnt = document.createElement('div'); cnt.id = 'cnt'; hud.appendChild(cnt);
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) act.addEventListener(ev, e => e.stopPropagation());
const B = {
  cur: null, onExit: null, spots: [], dots: [], esc,
  st() { const s = C.stats(); const d = s.b12 || (s.b12 = {}); d.race ??= {}; d.post ??= {}; d.mem ??= []; d.surf ??= 0; d.ev ??= {}; d.gar ??= []; d.focus ??= 0; return d; },
  // una actividad a la vez (no se mezcla una carrera con una ola o un evento)
  begin(id, onExit) { if (B.cur || SB.quests.active && id !== 'evento') { C.toast('Termina primero lo que estás haciendo'); return false; } B.cur = id; B.onExit = onExit; document.body.classList.add('acting'); act.style.display = 'flex'; return true; },
  text(h) { const s = act.firstChild; if (s.innerHTML !== h) s.innerHTML = h; },
  end() { B.cur = null; B.onExit = null; act.style.display = 'none'; document.body.classList.remove('acting'); },
  count(t) { cnt.textContent = t; cnt.style.opacity = 1; clearTimeout(cnt._t); cnt._t = setTimeout(() => cnt.style.opacity = 0, 750); },
  reward(money, xp, label) { if (SB.quests.reward) return SB.quests.reward(money, xp, label); C.pay(money); C.addXP(xp, label); SB.save && SB.save(); },
  ev(n, v) { for (const f of SB.HOOKS.ev || []) f(n, v); },
  pos() { return P.car ? [P.car.x, P.car.z] : [P.x, P.z]; },
  online() { return !!(SB.net.room && SB.net.remote.size); },
  spot(o) { B.spots.push(o); return o; }, // {x,z,r,text,fn,car?}
  gps(x, z, n) { SB.gps.setDest(x, z, n); SB.quests.openPanel(false); },
};
act.querySelector('button').onclick = e => { e.stopPropagation(); B.onExit && B.onExit(); };
const near = () => { if (B.cur) return null; let best = null, bd = 1e9; for (const s of B.spots) { if (s.on && !s.on()) continue; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < (s.r || 3) && d < bd) { bd = d; best = s; } } return best; };
SB.HOOKS.interact.unshift(() => { const s = near(); if (!s) return false; s.fn(); return true; });
SB.HOOKS.post.push((dt, carNear) => { if (carNear) return; const s = near(); if (!s) return; const pr = $('prompt'); pr.style.display = 'block'; pr.innerHTML = (SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ') + (typeof s.text === 'function' ? s.text() : s.text); $('bCar').classList.add('hot'); });
SB.HOOKS.mini.push((g, rot, sc, S, px, pz) => { for (const d of B.dots) { let [x, y] = rot(d.x - px, d.z - pz); const dx = x - S, dy = y - S, r = Math.hypot(dx, dy), lim = S - 10; if (r > lim) { x = S + dx * lim / r; y = S + dy * lim / r; } g.fillStyle = d.c || '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, d.r || 7, 0, 7); g.fill(); g.stroke(); } });
SB.b12 = B; window.dispatchEvent(new Event('sb-b12'));
