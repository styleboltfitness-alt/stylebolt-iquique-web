// hud.js 1.2.1 (juego 3.4.0-beta.14) · PANTALLA ORDENADA EN CELULAR
// 1.1: celular en HORIZONTAL como modo principal: minimapa arriba a la izquierda, objetivos compactos al lado,
//      zona del pulgar izquierdo libre (con guía del joystick), calidad como ⚙; en vertical, aviso para girar el teléfono.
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
body:not(.fpsOn) #fps{display:none!important}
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
body.hudL #zone{top:37%!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;text-align:center!important;font-size:20px!important;max-width:52vw!important;width:max-content}
body.hudL #fps,body.hudP #fps{top:54px;bottom:auto;right:auto;left:55%;transform:translateX(-50%);font-size:12px;opacity:.85;text-shadow:0 1px 3px #000}
body.hudL #clk{top:calc(${S} + 42px)!important}
body.hudL #street{left:50%!important;right:auto!important;transform:translateX(-50%)!important;bottom:calc(${BOT} + 2px)!important;top:auto!important;white-space:nowrap}
body.hudL #mini{top:${S}!important;bottom:auto!important;left:${L}!important;width:124px!important;height:124px!important;pointer-events:none}
body.hudL #qLv{top:calc(${S} + 130px)!important;bottom:auto!important;width:124px!important;font-size:12px!important}
body.hudL #vit{top:calc(${S} + 150px)!important;bottom:auto!important;width:124px!important}
body.hudL .hudObjL{left:calc(${L} + 136px)!important;right:auto!important;transform:none!important;max-width:min(300px,calc(100vw - 560px))!important;min-width:0!important;white-space:normal!important;text-align:left!important;box-sizing:border-box}
body.hudL #mis.hudObjL{padding:4px 10px!important}body.hudL #misT{font-size:15px!important}body.hudL #misS{font-size:12px!important}
body.hudL #gps.hudObjL{font-size:12px!important;padding:4px 8px!important}
body.hudL #bQ{top:${S}!important;bottom:auto!important;left:auto!important;right:calc(${R} + 350px)!important;transform:none!important;width:40px!important;height:40px!important;min-height:0!important;padding:0!important;font-size:0!important;display:flex;align-items:center;justify-content:center}
body.hudL #bQ::after{content:'⚙';font-size:20px}
@media (max-height:400px){
/* 15.6: pantalla baja (iPhone acostado dentro de una app): HORA y MAPA pasan bajo MISIONES y los avisos no se pisan */
body.hudL #touch .tb#bMap,body.hudL #touch .tb#bTime{top:calc(${S} + 48px)!important;bottom:auto!important;left:auto!important;width:42px!important;height:42px!important;font-size:12px!important}
body.hudL #touch .tb#bMap{right:calc(${R} + 306px)!important}body.hudL #touch .tb#bTime{right:calc(${R} + 254px)!important}
body.hudL .hudObjL{max-width:min(230px,calc(100vw - 590px))!important}
body.hudL #zone{left:calc(50% + 24px)!important;top:36%!important;max-width:min(240px,calc(100vw - 560px))!important}
body.hudL #ctoast{top:56%!important}body.hudL #street{left:41%!important}
body.hudL #joyGhost{bottom:calc(${BOT} + 4px);width:104px;height:104px;line-height:104px}}
#joyGhost{position:absolute;left:calc(${L} + 46px);bottom:calc(${BOT} + 26px);width:120px;height:120px;border-radius:50%;border:2px dashed rgba(255,255,255,.28);pointer-events:none;display:none;font:600 11px "Barlow Condensed",sans-serif;color:rgba(255,255,255,.5);text-align:center;line-height:120px;letter-spacing:.08em}
body.hudL #joyGhost{display:block}body.hudL.joyOn #joyGhost{display:none}
#rotHint{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(6,8,12,.72);pointer-events:auto}
#rotHint div{background:rgba(14,16,20,.96);border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:18px 20px;max-width:300px;text-align:center;color:#fff;font:500 15px system-ui,sans-serif}
#rotHint b{display:block;font:400 26px Anton,Impact,sans-serif;letter-spacing:.03em;margin:6px 0}
#rotHint .ic{font-size:44px;display:inline-block;animation:sbRot 1.8s ease-in-out infinite}
@keyframes sbRot{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
#rotHint button{margin-top:12px;background:none;border:1px solid rgba(255,255,255,.45);color:#fff;border-radius:6px;padding:8px 14px;font:600 14px system-ui,sans-serif}
body.hudL.driving #speed{right:calc(${R} + 156px)!important;left:auto!important;bottom:calc(${BOT} + 4px)!important;font-size:38px!important}
body.hudL #qTrack.hudHide,body.hudP #qTrack.hudHide{display:none!important}
`;
css.textContent += `
/* 1.2 (beta 12): en computador la ayuda ya no tapa la pantalla (H la abre en columnas), historia arriba a la izquierda,
   y a la derecha marca, dinero, hora y botones en filas propias */
#help{display:none!important}
#help.open{display:block!important;left:50%;top:50%;transform:translate(-50%,-50%);width:min(820px,92vw);max-width:none;max-height:84vh;overflow:auto;background:rgba(10,12,18,.94);border:1px solid rgba(255,255,255,.2);padding:16px 20px;z-index:20;font-size:16px;line-height:1.35}
#help .hg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 22px}#help h4{margin:0 0 4px;font:400 18px Anton,Impact,sans-serif}#help .hg p{margin:0 0 3px;display:flex;gap:8px}#help .hg b{min-width:74px;color:#fff}
#hHint{position:absolute;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);font:600 14px "Barlow Condensed",sans-serif;opacity:.85;text-shadow:0 1px 2px #000;transition:opacity 1s}
body:not(.touch) #qTrack{top:max(16px,env(safe-area-inset-top));bottom:auto}
body:not(.touch) #fps{top:max(14px,env(safe-area-inset-top));right:150px}
body:not(.touch) #money{top:max(64px,env(safe-area-inset-top));font-size:26px}
body:not(.touch) #clk{top:max(98px,env(safe-area-inset-top))}
body:not(.touch) #qBtn,body:not(.touch) #mpBtn,body:not(.touch) #bQ{top:max(130px,env(safe-area-inset-top))!important}
body:not(.touch) #bQ{right:calc(max(20px,env(safe-area-inset-right)) + 212px)}
body:not(.touch) #street{bottom:calc(max(16px,env(safe-area-inset-bottom)) + 78px)}
body:not(.touch) #vit{bottom:calc(max(16px,env(safe-area-inset-bottom)) + 202px)}
body:not(.touch) #qLv{bottom:calc(max(16px,env(safe-area-inset-bottom)) + 252px)}
body.hudL #act{left:calc(${L} + 136px)!important;transform:none!important;top:${S}!important;white-space:normal;max-width:min(330px,calc(100vw - 520px))}
body.hudL #qTrack{left:calc(${L} + 136px)!important;top:${S}!important;max-width:min(230px,calc(100vw - 600px))!important;font-size:12px!important;padding:4px 8px!important}
body.hudP #act{left:${L}!important;transform:none!important;top:calc(${S} + 110px)!important;white-space:normal;max-width:calc(100vw - 100px)}
body.hudL #bFoco{right:calc(${R} + 264px);bottom:calc(${BOT} + 70px)}body.driving #bFoco{display:none!important}
`;
document.head.appendChild(css);
{ const h = document.getElementById('help'), row = (k, t) => `<p><b>${k}</b><span>${t}</span></p>`;
  h.innerHTML = `<div class="hg"><div><h4>A pie</h4>${row('WASD', 'moverse') + row('Shift', 'correr; mantén: sprint') + row('Espacio', 'saltar') + row('C', 'agacharse; corriendo: barrida') + row('E', 'usar, subir, entrar') + row('Q', 'hablar') + row('V', 'cámara')}</div><div><h4>Combate</h4>${row('J', 'golpes en cadena') + row('K', 'patadas; mantén: descendente') + row('A/D/S+K', 'lateral y hacia atrás') + row('L', 'bloquear; a tiempo: parada') + row('R', 'esquivar') + row('Z', 'FOCO (cámara lenta)') + row('1-6, TAB', 'armas')}</div><div><h4>Al volante</h4>${row('W/S', 'acelerar y frenar') + row('Espacio', 'freno de mano: derrape') + row('V', 'capó, interior, exterior') + row('G', 'bocina')}<h4 style="margin-top:8px">Ciudad</h4>${row('O', 'misiones, carreras, garaje') + row('B', 'modo foto') + row('M', 'mapa') + row('P', 'multijugador') + row('T / N / X', 'hora, sonido, cancelar') + row('H', 'cerrar esta ayuda')}</div></div>`;
  const q = document.createElement('div'); q.id = 'hHint'; q.innerHTML = '<b>H</b> controles · <b>O</b> misiones, carreras y garaje'; if (!SB.TOUCH) { document.getElementById('hud').appendChild(q); const iv = setInterval(() => { if (SB.started) { clearInterval(iv); setTimeout(() => q.style.opacity = 0, 25000); } }, 1000); } }
const ghost = document.createElement('div'); ghost.id = 'joyGhost'; ghost.textContent = 'MOVER'; (document.getElementById('hud') || document.body).appendChild(ghost);
const rot = document.createElement('div'); rot.id = 'rotHint';
rot.innerHTML = '<div><span class="ic">📱</span><b>GIRA EL CELULAR</b>En horizontal tienes más pantalla, el joystick a la izquierda y los botones a la derecha.<br><button type="button">Seguir en vertical</button></div>';
document.body.appendChild(rot);
let rotOff = false; try { rotOff = sessionStorage.getItem('sb_rot_off') === '1'; } catch (_) {}
rot.querySelector('button').addEventListener('click', () => { rotOff = true; try { sessionStorage.setItem('sb_rot_off', '1'); } catch (_) {} rot.style.display = 'none'; });
const $ = id => document.getElementById(id);
const shown = e => e && getComputedStyle(e).display !== 'none' && e.offsetHeight > 4;
const OBJ = ['mis', 'kineHud', 'gps', 'qTrack'];
function tick() {
  const port = SB.TOUCH && innerHeight > innerWidth;
  B.classList.toggle('hudP', port); B.classList.toggle('hudL', SB.TOUCH && !port);
  B.classList.toggle('driving', !!P.car);
  B.classList.toggle('joyOn', !!(SB.joy && SB.joy.id !== null));
  rot.style.display = SB.TOUCH && port && SB.started && !rotOff && !SB.mapOpen ? 'flex' : 'none';
  // historia: solo cuando no hay otro objetivo y no vas manejando (en celular)
  const q = $('qTrack');
  if (q) { const other = ['mis', 'kineHud', 'gps'].some(id => { const e = $(id); return e && e.style.display !== 'none' && getComputedStyle(e).display !== 'none'; }); q.classList.toggle('hudHide', SB.TOUCH && (other || !!P.car)); }
  // objetivos apilados uno bajo otro, a la izquierda, bajo la barra superior
  if (SB.TOUCH) {
    let y = 0; const top0 = port ? 96 : 0;
    for (const id of OBJ) {
      const e = $(id); if (!e) continue; e.classList.toggle('hudObj', port); e.classList.toggle('hudObjL', !port && id !== 'qTrack');
      if (!port && id === 'qTrack') { e.style.removeProperty('top'); e.style.removeProperty('bottom'); continue; } // en horizontal la historia queda a la izquierda
      if (!shown(e)) continue;
      e.style.setProperty('top', `calc(max(10px,env(safe-area-inset-top)) + ${top0 + y}px)`, 'important'); e.style.setProperty('bottom', 'auto', 'important');
      y += e.offsetHeight + 6;
    }
  } else for (const id of OBJ) { const e = $(id); if (e && (e.classList.contains('hudObj') || e.classList.contains('hudObjL'))) { e.classList.remove('hudObj', 'hudObjL'); e.style.removeProperty('top'); e.style.removeProperty('bottom'); } }
}
SB.HOOKS.world.push(() => {
  const pr = $('prompt'); if (pr && P.car && pr.style.display !== 'none' && /Subir al auto/.test(pr.textContent)) pr.style.display = 'none'; // al manejar no se ofrece subir a otro auto
  const t = performance.now(); if (t - (tick.t || 0) > 200) { tick.t = t; tick(); } });
addEventListener('resize', tick); tick();
SB.hud = { tick };
