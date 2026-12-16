// hud.js 1.0 (juego 3.4.0) · PANTALLA ORDENADA EN CELULAR
// En celular vertical cada elemento tiene su zona fija y nada se encima:
//  arriba   : MISIONES · MULTI · dinero | calidad · reloj · calle | HORA y MAPA en columna a la derecha
//  objetivo : un solo bloque a la izquierda (entrega + GPS, o encargo del Kine, o historia; la historia se
//             oculta si hay otro objetivo o si vas manejando)
//  centro   : título de zona (aparece y se va) y aviso de interacción
//  abajo    : barras y minimapa a la izquierda, botones a la derecha, velocidad al centro
// Al manejar se ocultan los botones de caminar (agachar, arma, hablar) y el aviso "Subir al auto".
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const P = SB.player, B = document.body;
const S = 'max(10px,env(safe-area-inset-top))', L = 'max(10px,env(safe-area-inset-left))', R = 'max(10px,env(safe-area-inset-right))', BOT = 'max(14px,env(safe-area-inset-bottom))';
const css = document.createElement('style');
css.textContent = `
body.hudP #zone{top:34%!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;text-align:center!important;font-size:28px!important;max-width:86vw!important;width:max-content}
body.hudP #money{top:calc(${S} + 2px)!important;right:${R}!important;font-size:24px!important}
body.hudP #fps{display:none!important}
body.hudP #bQ{top:calc(${S} + 42px)!important;bottom:auto!important;left:${L}!important;right:auto!important;transform:none!important;min-height:26px!important;padding:3px 8px!important;font-size:12px!important}
body.hudP #clk{top:calc(${S} + 40px)!important;right:${R}!important;font-size:14px!important}
body.hudP #street{top:calc(${S} + 70px)!important;bottom:auto!important;right:${R}!important;left:auto!important;font-size:14px!important;text-align:right;max-width:48vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.hudP #bTime{top:calc(${S} + 86px)!important;bottom:auto!important;right:${R}!important;left:auto!important;width:50px!important;height:50px!important;font-size:12px!important}
body.hudP #bMap{top:calc(${S} + 142px)!important;bottom:auto!important;right:${R}!important;left:auto!important;width:50px!important;height:50px!important;font-size:12px!important}
body.hudP .hudObj{left:${L}!important;right:auto!important;transform:none!important;max-width:calc(100vw - 92px)!important;white-space:normal!important;text-align:left!important;box-sizing:border-box}
body.hudP #mis{padding:6px 10px!important}body.hudP #misT{font-size:18px!important}body.hudP #misS{font-size:13px!important}
body.hudP #prompt{bottom:auto!important;top:50%!important;max-width:min(300px,76vw);white-space:normal!important;text-align:center;font-size:16px!important;padding:6px 12px!important}
body.hudP #bKick{bottom:calc(${BOT} + 160px)!important;right:calc(${R} + 88px)!important;left:auto!important}
body.hudP.driving #speed{left:calc(${L} + 156px)!important;right:auto!important;bottom:calc(${BOT} + 6px)!important;font-size:38px!important}
body.driving #bCrouch,body.driving #bWeap,body.driving #bTalk,body.driving #bBlock,body.driving #bDodge,body.driving #bPunch,body.driving #bKick{display:none!important}
body.hudL #zone{top:52%!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;text-align:center!important;font-size:28px!important;max-width:52vw!important;width:max-content}
body.hudL #fps{display:none!important}
body.hudL #clk{top:calc(${S} + 42px)!important}
body.hudL #street{left:calc(${L} + 206px)!important;bottom:calc(${BOT} + 2px)!important}
body.hudL.driving #speed{right:calc(${R} + 156px)!important;left:auto!important;bottom:calc(${BOT} + 4px)!important;font-size:38px!important}
body.hudL #qTrack.hudHide,body.hudP #qTrack.hudHide{display:none!important}
`;
document.head.appendChild(css);
const $ = id => document.getElementById(id);
const shown = e => e && getComputedStyle(e).display !== 'none' && e.offsetHeight > 4;
const OBJ = ['mis', 'kineHud', 'gps', 'qTrack'];
function tick() {
  const port = SB.TOUCH && innerHeight > innerWidth;
  B.classList.toggle('hudP', port); B.classList.toggle('hudL', SB.TOUCH && !port);
  B.classList.toggle('driving', !!P.car);
  // historia: solo cuando no hay otro objetivo y no vas manejando (en celular)
  const q = $('qTrack');
  if (q) { const other = ['mis', 'kineHud', 'gps'].some(id => { const e = $(id); return e && e.style.display !== 'none' && getComputedStyle(e).display !== 'none'; }); q.classList.toggle('hudHide', SB.TOUCH && (other || !!P.car)); }
  // objetivos apilados uno bajo otro, a la izquierda, bajo la barra superior
  if (SB.TOUCH) {
    let y = 0; const top0 = port ? 96 : 52;
    for (const id of OBJ) {
      const e = $(id); if (!e) continue; e.classList.toggle('hudObj', port);
      if (!port && id === 'qTrack') continue; // en horizontal la historia queda a la izquierda
      if (!shown(e)) continue;
      e.style.setProperty('top', `calc(max(10px,env(safe-area-inset-top)) + ${top0 + y}px)`, 'important'); e.style.setProperty('bottom', 'auto', 'important');
      y += e.offsetHeight + 6;
    }
  } else for (const id of OBJ) { const e = $(id); if (e && e.classList.contains('hudObj')) { e.classList.remove('hudObj'); e.style.removeProperty('top'); e.style.removeProperty('bottom'); } }
}
SB.HOOKS.world.push(() => {
  const pr = $('prompt'); if (pr && P.car && pr.style.display !== 'none' && /Subir al auto/.test(pr.textContent)) pr.style.display = 'none'; // al manejar no se ofrece subir a otro auto
  const t = performance.now(); if (t - (tick.t || 0) > 200) { tick.t = t; tick(); } });
addEventListener('resize', tick); tick();
SB.hud = { tick };
