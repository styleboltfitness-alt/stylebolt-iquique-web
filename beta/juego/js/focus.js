// STYLE.BOLT: Iquique · focus.js 1.0 (beta 12) · FOCO (idea original): el "Focus" del Focus Club como mecánica
// Se llena haciendo las cosas bien: esquives, paradas perfectas, combos, barridas, derrapes, pasar rozando autos,
// entrenar y correr olas. Al activarlo (Z o botón FOCO) el mundo va más lento y golpeas más fuerte.
// En sala multijugador el tiempo no se puede frenar para los demás: ahí FOCO da fuerza y energía, sin cámara lenta.
await new Promise(r => { if (window.SB && window.SB.b12) return r(); addEventListener('sb-b12', () => r(), { once: true }); });
const SB = window.SB, B = SB.b12, P = SB.player, C = SB.combat, $ = id => document.getElementById(id);
const css = document.createElement('style');
css.textContent = `
#foc{height:9px;background:rgba(10,12,18,.75);border:1px solid rgba(255,255,255,.25);border-radius:5px;margin-top:5px;overflow:hidden}
#foc i{display:block;height:100%;width:0;background:#7fe3d0;transition:width .2s}#foc.rdy{border-color:#7fe3d0}
#focV{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .35s;box-shadow:inset 0 0 160px 40px rgba(0,0,0,.75);backdrop-filter:saturate(.55) contrast(1.06);-webkit-mask:radial-gradient(ellipse at center,transparent 38%,#000 78%);mask:radial-gradient(ellipse at center,transparent 38%,#000 78%)}
#bFoco{right:max(190px,calc(env(safe-area-inset-right) + 190px));bottom:22px;width:56px;height:56px;font-size:13px;display:none}
#bFoco.rdy{border-color:#7fe3d0;color:#7fe3d0}`;
document.head.appendChild(css);
const bar = document.createElement('div'); bar.id = 'foc'; bar.title = 'Foco (Z)'; bar.innerHTML = '<i></i>'; $('vit').appendChild(bar);
const veil = document.createElement('div'); veil.id = 'focV'; document.body.appendChild(veil);
const btn = document.createElement('div'); btn.className = 'tb'; btn.id = 'bFoco'; btn.textContent = 'FOCO'; $('touch').appendChild(btn);
btn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); toggle(); }, { passive: false }); btn.addEventListener('click', () => toggle());
const F = { m: B.st().focus || 0, on: false, near: 0, hint: false };
const GAIN = { dodge: 14, perfect: 26, slide: 4, gym: 25, bag: 6, spar: 30, street: 30, surf: 25, postal: 12, race: 25 };
function add(n) { if (F.on) return; const was = F.m; F.m = Math.min(100, F.m + n); if (was < 30 && F.m >= 30 && !F.hint) { F.hint = true; C.toast(SB.TOUCH ? 'FOCO listo: toca FOCO' : 'FOCO listo: presiona Z'); } }
SB.HOOKS.ev.push((n, v) => { if (n === 'hit') add(v >= 3 ? 6 : 2); else if (GAIN[n]) add(GAIN[n]); });
function toggle() { if (F.on) { stop(); return; } if (!SB.started || F.m < 30) { C.toast('FOCO al ' + Math.round(F.m) + '% · se llena esquivando, bloqueando y derrapando'); return; } F.on = true; veil.style.opacity = 1; SB.focusMul = 1.3; if (!B.online()) SB.timeScale = .45; }
function stop() { F.on = false; veil.style.opacity = 0; SB.focusMul = 1; SB.timeScale = 1; }
addEventListener('keydown', e => { if (e.code === 'KeyZ' && !e.repeat && SB.started && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) toggle(); });
SB.HOOKS.world.push((dt) => {
  if (!SB.started) return; const ts = SB.timeScale || 1, rdt = dt / ts, c = P.car;
  if (F.on) { F.m -= rdt * 13; P.stam = Math.min(1, P.stam + rdt * .12); if (B.online() && SB.timeScale !== 1) SB.timeScale = 1; if (F.m <= 0) { F.m = 0; stop(); } }
  else if (c) { if (c.drift > .22 && Math.abs(c.speed) > 7) { add(rdt * 15); F.dr = (F.dr || 0) + rdt; } else { if (F.dr > 1.2) { C.toast('Derrape ' + F.dr.toFixed(1).replace('.', ',') + ' s'); C.addXP(Math.round(F.dr * 4), 'Derrape'); } F.dr = 0; }
    // pasar rozando el tráfico a buena velocidad
    if (Math.abs(c.speed) > 16 && F.near <= 0) for (const T of SB.traffic) { const d = Math.hypot(T.x - c.x, T.z - c.z); if (d < 3.3 && !(T.wait > 0)) { F.near = 1.2; add(7); C.toast('¡Rozando!'); break; } } F.near -= rdt; }
  // barrida: bota al rival que tengas al frente
  if (P.slideT > 0 && !F.sw) for (const e of SB.enemies) { if (e.state === 'ko' || e.state === 'gone') continue; if (Math.hypot(e.x - P.x, e.z - P.z) < 1.35) { F.sw = true; C.hurtEnemy(e, 16 * (SB.focusMul || 1), 'k', P.x, P.z, { re: 'down', push: 1.3, ub: true, gb: false }); e.stun = 1.4; SB.combatFX.impact({ e, x: e.x, z: e.z }, { name: 'low', kind: 'k', kd: true }); C.toast('¡Barrida!'); add(12); } }
  if (!(P.slideT > 0)) F.sw = false;
  bar.firstChild.style.width = F.m + '%'; bar.classList.toggle('rdy', F.m >= 30);
  if (SB.TOUCH) { const s = F.m >= 30 || F.on; if ((btn.style.display === 'flex') !== s) btn.style.display = s ? 'flex' : 'none'; }
});
setInterval(() => { B.st().focus = Math.round(F.m); }, 3000);
SB.focus = { F, toggle, add };
