// STYLE.BOLT: Iquique · memoria.js 1.0 (beta 15.9.1) · que el juego quepa en la memoria del teléfono
// 1) Suelta de la memoria las imágenes y mallas que ya están en la tarjeta gráfica (antes quedaban dos copias de toda la ciudad).
// 2) Si el teléfono cerró la página al cargar o al entrar, la próxima vez arranca en modo liviano y lo avisa.
import * as THREE from 'three';
const TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
const get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} };
export const V = window.SBV = { lv: 0, nuevo: false, soltado: 0 };

/* ---------------- modo liviano ---------------- */
// sb_vivo: "fase:intentos" mientras se carga (c) o se entra (e); se borra al estabilizarse o al salir normalmente.
if (TOUCH) {
  V.lv = Math.min(2, Math.max(0, +get('sb_liv') || 0)); const [f, n] = (get('sb_vivo') || '').split(':'); let fallas = 0;
  if (f === 'e' || (f === 'c' && +n >= 1)) { V.lv = Math.min(2, V.lv + 1); V.nuevo = true; put('sb_liv', V.lv); } else if (f === 'c') fallas = 1;
  let marca = 'c:' + fallas; const pon = () => put('sb_vivo', document.hidden ? null : marca); pon();
  document.addEventListener('visibilitychange', pon); addEventListener('pagehide', () => put('sb_vivo', null));
  V.entra = () => { marca = 'e:0'; pon(); setTimeout(() => { marca = null; pon(); }, 45000); };
} else V.entra = () => {};
V.normal = () => { V.lv = 0; put('sb_liv', null); };

/* ---------------- la tarjeta gráfica perdió la imagen: explicarlo en vez de dejar todo negro ---------------- */
V.vigila = canvas => canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); if (document.getElementById('sbCaida')) return; if (TOUCH) { V.lv = Math.min(2, V.lv + 1); put('sb_liv', V.lv); put('sb_vivo', null); }
  const d = document.createElement('div'); d.id = 'sbCaida'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#0d0f16;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;text-align:center;font:500 18px/1.35 "Barlow Condensed",system-ui,sans-serif';
  d.innerHTML = '<b style="font:400 26px Anton,Impact,sans-serif">Tu equipo se quedó sin memoria de video</b><span>Tu partida está guardada. Al volver, el juego entra en modo liviano.</span><button style="min-height:48px;padding:0 26px;border:0;border-radius:6px;background:#fff;color:#111;font:700 18px Barlow Condensed,sans-serif">Volver a entrar</button><span style="opacity:.7;font-size:15px">Si el botón no responde, cierra el juego y ábrelo de nuevo.</span>';
  d.querySelector('button').onclick = () => location.reload(); document.body.appendChild(d);
});

/* ---------------- soltar copias ---------------- */
// solo para imágenes que no se vuelven a dibujar
export const suelta = V.suelta = t => { t._fija = true; t.anisotropy = Math.max(t.anisotropy, TOUCH ? 8 : 16); /* gfx.js ya no la sube dos veces */ const antes = t.onUpdate; t.onUpdate = x => { t.onUpdate = null; if (antes) antes(x); const s = t.source, i = s.data; if (!i || !i.width) return; s.data = { width: i.width, height: i.height }; if (i.getContext) i.width = i.height = 0; }; return t; };
if (TOUCH) {
  THREE.BufferAttribute.prototype.onUploadCallback = function () { this._up = this.version; };
  // si más tarde alguien pide el tamaño de una malla ya soltada, se responde con el que se guardó
  for (const [m, k] of [['computeBoundingSphere', 'boundingSphere'], ['computeBoundingBox', 'boundingBox']]) { const f = THREE.BufferGeometry.prototype[m]; THREE.BufferGeometry.prototype[m] = function () { const p = this.attributes.position; if (p && p._lim && !p.array.length) this[k] = p._lim[k].clone(); else f.call(this); }; }
  // datos fijos y grandes: ya subidos, sin cambios desde entonces, y que solo usan mallas que nadie vuelve a leer
  // (los pedazos del terreno comparten los mismos datos: por eso se revisa dato por dato y no malla por malla)
  V.barre = scene => { const A = new Map(), G = new Set();
    scene.traverse(o => { const g = o.geometry; if (!g) return; const ok = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !g.userData.leer; G.add(g); for (const a of [...Object.values(g.attributes), g.index]) if (a) A.set(a, ok && A.get(a) !== false); });
    const L = []; for (const [a, ok] of A) { if (!ok || !a.isBufferAttribute || a.isInstancedBufferAttribute || a._up === undefined || a.version !== a._up || a.usage !== THREE.StaticDrawUsage || a.count < 3000 || !a.array.length) continue; if (!a._visto) a._visto = true; else L.push(a); }
    if (!L.length) return; for (const g of G) { const p = g.attributes.position; if (!p || !L.includes(p)) continue; if (!g.boundingSphere) g.computeBoundingSphere(); if (!p._lim) { const t = new THREE.BufferGeometry(); t.setAttribute('position', p); t.computeBoundingSphere(); t.computeBoundingBox(); p._lim = { boundingSphere: t.boundingSphere, boundingBox: t.boundingBox }; } }
    for (const a of L) { V.soltado += a.array.byteLength; a.array = new a.array.constructor(0); } };
}
