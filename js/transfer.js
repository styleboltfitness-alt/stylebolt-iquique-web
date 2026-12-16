// transfer.js 1.0 (juego 3.4.0) · CÓDIGO DE PARTIDA
// Lleva el progreso de un dispositivo a otro sin cuentas ni servidor: el juego arma un código de texto
// con todo lo guardado en este navegador (partida, personaje, dinero, opciones) y en el otro dispositivo
// se pega ese código para seguir igual. Formato: "SB1." + datos comprimidos (deflate) en base64url + "." + suma de control.
// Si el navegador no puede comprimir se usa "SB0." (sin comprimir). La calidad gráfica no viaja: es de cada equipo.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const SKIP = new Set(['sb_q', 'sb_mp_last']);
const MAXLEN = 200000;
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const pipe = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(T)).arrayBuffer());
const CAN = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

function collect() {
  const d = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('sb_') && !SKIP.has(k)) d[k] = localStorage.getItem(k); }
  return d;
}
async function exportCode() {
  try { SB.save && SB.save(); } catch (_) { }
  const json = JSON.stringify({ v: 1, juego: SB.VERSION && SB.VERSION.juego, ts: Date.now(), d: collect() });
  let tag = 'SB0', body;
  if (CAN) { try { body = b64u(await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'))); tag = 'SB1'; } catch (_) { body = null; } }
  if (!body) body = b64u(new TextEncoder().encode(json));
  return tag + '.' + body + '.' + sum(body);
}
async function parseCode(code) {
  code = String(code || '').replace(/\s+/g, '');
  const m = /^(SB[01])\.([A-Za-z0-9_-]+)\.([a-z0-9]+)$/.exec(code);
  if (!m) throw new Error('Ese texto no es un código de partida de Stylebolt.');
  if (code.length > MAXLEN) throw new Error('El código es demasiado largo.');
  if (sum(m[2]) !== m[3]) throw new Error('El código está incompleto o tiene un error. Cópialo entero otra vez.');
  let u8 = unb64u(m[2]);
  if (m[1] === 'SB1') { if (!CAN) throw new Error('Este navegador es muy antiguo para leer el código. Actualízalo.'); u8 = await pipe(u8, new DecompressionStream('deflate-raw')); }
  const o = JSON.parse(new TextDecoder().decode(u8));
  if (!o || o.v !== 1 || typeof o.d !== 'object') throw new Error('Código de una versión desconocida.');
  const d = {};
  for (const [k, v] of Object.entries(o.d)) { // solo claves del juego y solo texto
    if (typeof k !== 'string' || !/^sb_[a-z0-9_]{1,40}$/.test(k) || SKIP.has(k) || typeof v !== 'string' || v.length > 100000) continue;
    d[k] = v;
  }
  if (d.sb_save_v1) { try { JSON.parse(d.sb_save_v1); } catch (_) { delete d.sb_save_v1; } }
  return { d, ts: o.ts, juego: o.juego };
}
function summary(d) {
  let s = null; try { s = JSON.parse(d.sb_save_v1 || 'null'); } catch (_) { }
  const money = s && typeof s.money === 'number' ? s.money : +d.sb_money || 0;
  const lv = s && s.stats && (s.stats.lv || s.stats.level);
  return 'Dinero $' + money.toLocaleString('es-CL') + (lv ? ' · nivel ' + lv : '') + (d.sb_look_v1 ? ' · personaje propio' : '') + (s ? '' : ' · sin partida guardada');
}
async function importCode(code) {
  const p = await parseCode(code);
  window.__sbNoSave = true; // que el guardado automático no pise lo importado al recargar
  for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('sb_') && !SKIP.has(k)) localStorage.removeItem(k); }
  for (const [k, v] of Object.entries(p.d)) localStorage.setItem(k, v);
  return p;
}

// ---------- panel ----------
const css = document.createElement('style');
css.textContent = `#xfPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;display:none;background:rgba(10,10,14,.96);border:1px solid rgba(255,255,255,.35);border-radius:10px;padding:14px 16px;color:#fff;font:500 15px "Barlow Condensed",system-ui,sans-serif;width:min(460px,94vw);max-height:92vh;overflow:auto}
#xfPanel b{font:400 22px Anton,Impact,sans-serif;letter-spacing:.04em}#xfPanel p{margin:6px 0;line-height:1.3;opacity:.9}
#xfPanel textarea{width:100%;box-sizing:border-box;height:84px;background:#15161a;color:#fff;border:1px solid #555;border-radius:6px;font:12px ui-monospace,monospace;padding:6px;resize:vertical;word-break:break-all}
#xfPanel .row{display:flex;gap:6px;margin:6px 0}#xfPanel button{flex:1;min-height:44px;background:#222;color:#fff;border:1px solid #777;border-radius:6px;font:700 15px "Barlow Condensed",system-ui;cursor:pointer}
#xfPanel #xfClose{width:100%;flex:none}#xfPanel button.pri{background:#fff;color:#111}#xfPanel button.warn{background:#7a1410;border-color:#c33}#xfMsg{min-height:20px;font-size:14px}#xfPanel hr{border:0;border-top:1px solid #333;margin:10px 0}`;
document.head.appendChild(css);
const P = document.createElement('div'); P.id = 'xfPanel';
P.innerHTML = `<b>CÓDIGO DE PARTIDA</b>
<p>Para seguir tu progreso en otro celular o PC: copia tu código aquí y pégalo allá en "Cargar un código".</p>
<div class="row"><button class="pri" id="xfMake">Crear mi código</button><button id="xfShare" style="display:none">Compartir</button></div>
<textarea id="xfOut" readonly placeholder="Tu código aparecerá aquí"></textarea>
<hr><p><b style="font-size:17px">CARGAR UN CÓDIGO</b><br>Reemplaza la partida de este dispositivo por la del código.</p>
<textarea id="xfIn" placeholder="Pega aquí el código (empieza con SB1.)"></textarea>
<div class="row"><button id="xfPaste">Pegar</button><button id="xfLoad">Cargar código</button></div>
<p id="xfMsg"></p><button id="xfClose">Cerrar</button>`;
document.body.appendChild(P);
const $ = id => document.getElementById(id), msg = (t, bad) => { $('xfMsg').textContent = t; $('xfMsg').style.color = bad ? '#ff8a80' : '#b9f6ca'; };
let pending = null;
$('xfMake').onclick = async () => {
  try {
    const c = await exportCode(); $('xfOut').value = c; $('xfOut').select();
    let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch (_) { try { ok = document.execCommand('copy'); } catch (_) { } }
    msg((ok ? 'Código copiado. ' : 'Mantén presionado el código para copiarlo. ') + c.length + ' caracteres · ' + summary(collect()));
    $('xfShare').style.display = navigator.share ? '' : 'none';
  } catch (e) { msg('No se pudo crear el código: ' + e.message, true); }
};
$('xfShare').onclick = () => { const c = $('xfOut').value; if (c && navigator.share) navigator.share({ title: 'Mi partida de Stylebolt: Iquique', text: c }).catch(() => { }); };
$('xfPaste').onclick = async () => { try { $('xfIn').value = await navigator.clipboard.readText(); } catch (_) { msg('Pega con el teclado: mantén presionado el recuadro y elige Pegar.', true); } };
$('xfIn').oninput = () => { pending = null; $('xfLoad').textContent = 'Cargar código'; $('xfLoad').classList.remove('warn'); };
$('xfLoad').onclick = async () => {
  const code = $('xfIn').value;
  if (!pending) {
    try { const p = await parseCode(code); pending = code; msg('Código válido: ' + summary(p.d) + '. Toca otra vez para reemplazar la partida de este dispositivo.'); $('xfLoad').textContent = 'Sí, reemplazar'; $('xfLoad').classList.add('warn'); }
    catch (e) { msg(e.message, true); }
    return;
  }
  try { await importCode(pending); msg('Partida cargada. Reiniciando…'); setTimeout(() => location.reload(), 600); }
  catch (e) { window.__sbNoSave = false; pending = null; msg(e.message, true); }
};
const open = () => { P.style.display = 'block'; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { } $('xfOut').value = ''; $('xfIn').value = ''; pending = null; msg(''); $('xfLoad').textContent = 'Cargar código'; $('xfLoad').classList.remove('warn'); };
const close = () => { P.style.display = 'none'; };
$('xfClose').onclick = close;
P.addEventListener('keydown', e => e.stopPropagation()); // escribir en el recuadro no mueve al personaje
// acceso en el juego: botón dentro del panel de calidad (Opciones)
const qp = document.getElementById('qPanel');
if (qp) { const b = document.createElement('button'); b.id = 'qXfer'; b.textContent = 'Código de partida (PC ↔ celular)'; b.style.cssText = 'width:100%;min-height:44px;margin-top:6px;background:#fff;color:#111;border:0;border-radius:6px;font:700 15px "Barlow Condensed",system-ui;cursor:pointer'; b.onclick = () => { qp.style.display = 'none'; open(); }; qp.insertBefore(b, document.getElementById('qClose')); }
SB.xfer = { open, close, exportCode, parseCode, importCode };
