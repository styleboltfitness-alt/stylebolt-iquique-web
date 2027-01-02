// tests/lib.mjs · arnés de pruebas del juego (Playwright). Uso: THREE_DIR=/ruta/node_modules/three node tests/<prueba>.mjs
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW || 'playwright');
const ROOT = process.env.ROOT || path.resolve(new URL('..', import.meta.url).pathname), THREE_DIR = process.env.THREE_DIR || '/tmp/t/node_modules/three';
const MIME = { html: 'text/html', js: 'text/javascript', json: 'application/json', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };
export async function start({ w = 960, h = 540, mobile = false, q = 'baja', dpr = 1, ls = {}, go = true, auto = false, port = 0, init = null } = {}) {
  const srv = http.createServer((rq, rs) => { const f = path.join(ROOT, decodeURIComponent(rq.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { rs.writeHead(404); rs.end(); return; } rs.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }); rs.end(d); }); });
  await new Promise(r => srv.listen(port, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: mobile, isMobile: mobile });
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\//, r => { const p = r.request().url().replace(/.*three@[\d.]+\//, ''); r.fulfill({ path: path.join(THREE_DIR, p), contentType: 'text/javascript' }); });
  await ctx.route(/fonts\.g|emqx|hivemq/, r => r.abort());
  await ctx.addInitScript(({ q, ls, auto }) => { Object.defineProperty(window, 'SB_MQTT', { get: () => undefined, set() {} }); /* en pruebas la sala es local, sin servidor */ try { if (!localStorage.getItem('sb_q')) { localStorage.setItem('sb_q', q); localStorage.setItem('sb_q34', '1'); } for (const k in ls) if (!localStorage.getItem(k)) localStorage.setItem(k, ls[k]); sessionStorage.setItem('sb_rot_off', '1'); } catch (_) {} window.__noAuto = !auto; window.__noPick = true; }, { q, ls, auto });
  if (init) await ctx.addInitScript(init);
  const errs = []; const open = async () => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('PAGE ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|WebSocket|net::/.test(m.text())) errs.push('CON ' + m.text().slice(0, 300)); if (m.type() === 'warning' && /shader|centro:/i.test(m.text())) errs.push('WARN ' + m.text().slice(0, 300)); });
    await pg.goto(url + (process.env.QS || '')); await pg.waitForFunction(() => window.SB && !document.getElementById('go').disabled, null, { timeout: 180000 });
    if (go) { await pg.evaluate(() => window.__game.go()); await pg.waitForFunction(() => window.SB.quests && window.SB.gps, null, { timeout: 120000 }); await pg.waitForTimeout(1500); await pg.evaluate(() => { document.querySelectorAll('#sbStart,#spk,#cine').forEach(e => e.style.display = 'none'); }); }
    return pg; };
  const pg = await open();
  return { pg, open, errs, ctx, url, close: async () => { await br.close(); srv.close(); } };
}
// avanza el juego a paso fijo sin depender de los FPS del equipo de pruebas
export const step = (pg, secs, keys = {}) => pg.evaluate(({ secs, keys }) => { const S = window.SB; for (const k in keys) S.keys[k] = keys[k]; const n = Math.round(secs * 60); for (let i = 0; i < n; i++) S.step(1 / 60); for (const k in keys) S.keys[k] = false; }, { secs, keys });
