// tests/giro.mjs · el juego se ve y se maneja en horizontal aunque el teléfono quede en vertical
import { start } from './lib.mjs';
const G = await start({ w: 390, h: 700, mobile: true, q: 'baja', go: false, dpr: +(process.env.DPR || 1) }), pg = G.pg, D = process.env.FOTOS; let bad = 0;
const ok = (n, c, v) => { if (!c) bad++; console.log(c ? 'OK   ' : 'FALLA', n, JSON.stringify(v ?? '')); }, foto = n => D && pg.screenshot({ path: `${D}/${n}.png` });
const real = (x, y) => [390 - y, x]; // punto del juego girado -> punto del vidrio
const centro = s => pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
const toca = async s => { const [x, y] = await centro(s); await pg.touchscreen.tap(...real(x, y)); return [x | 0, y | 0]; };
ok('el juego cree que la pantalla es horizontal', (await pg.evaluate(() => innerWidth === 700 && innerHeight === 390 && Math.abs(SB.camera.aspect - 700 / 390) < .01 && matchMedia('(orientation:landscape)').matches)), await pg.evaluate(() => [innerWidth, innerHeight, SB.camera.aspect]));
await pg.waitForTimeout(1500); await foto('portada');
await pg.evaluate(() => { window.__c = 0; document.querySelector('[data-a="opt"]').addEventListener('click', () => window.__c++); });
ok('se puede tocar el menú', (await toca('[data-a="opt"]')) && await pg.evaluate(() => window.__c === 1), await centro('[data-a="opt"]')); await foto('opciones');
await pg.evaluate(() => window.__game.go()); await pg.waitForFunction(() => SB.quests && SB.gps && SB.started, null, { timeout: 60000 }); await pg.waitForTimeout(1500);
await pg.evaluate(() => document.querySelectorAll('#sbStart,#spk,#cine').forEach(e => e.style.display = 'none')); await foto('juego');
const fuera = await pg.evaluate(() => [...document.querySelectorAll('#touch .tb')].filter(e => getComputedStyle(e).display !== 'none' && e.offsetWidth).filter(e => { const r = e.getBoundingClientRect(); return r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2; }).map(e => e.id)); ok('todos los botones dentro de la pantalla', !fuera.length, fuera);
ok('sin aviso que tape el juego', await pg.evaluate(() => getComputedStyle(document.getElementById('rotHint')).display === 'none'));
const c = await G.ctx.newCDPSession(pg), T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: real(x, y)[0], y: real(x, y)[1] }] });
await T('touchStart', 120, 260); await T('touchMove', 120, 215); const j = await pg.evaluate(() => [SB.joy.x, SB.joy.y]); await T('touchEnd'); ok('joystick: empujar hacia arriba avanza', Math.abs(j[0]) < .1 && j[1] > .5, j);
const y0 = await pg.evaluate(() => [SB.cam.yaw, SB.cam.qx || 0]); await T('touchStart', 420, 150); await T('touchMove', 480, 150); const y1 = await pg.evaluate(() => [SB.cam.yaw, SB.cam.qx || 0, SB.cam.qy || 0]); await T('touchEnd'); ok('mirar: arrastrar de lado gira la cámara', y1[1] !== y0[1] || y1[0] !== y0[0], [y0, y1]);
await pg.evaluate(() => SB.toggleMap()); await pg.waitForTimeout(700); await foto('mapa'); await pg.evaluate(() => SB.toggleMap());
await pg.setViewportSize({ width: 700, height: 390 }); await pg.waitForTimeout(600); ok('si el teléfono sí gira, vuelve solo a lo normal', await pg.evaluate(() => !SB_GIRO.on && innerWidth === 700 && innerHeight === 390 && !document.documentElement.classList.contains('girado'))); await foto('girado_de_verdad');
await pg.setViewportSize({ width: 390, height: 700 }); await pg.waitForTimeout(600); ok('y de vuelta', await pg.evaluate(() => SB_GIRO.on && innerWidth === 700 && SB.renderer.domElement.clientWidth === 700));
ok('consola sin errores', !G.errs.length, G.errs.slice(0, 5)); console.log(bad ? bad + ' fallas' : 'TODO BIEN'); await G.close(); process.exit(bad ? 1 : 0);
