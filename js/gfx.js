// STYLE.BOLT: Iquique · gfx.js 1.1 (beta 12) · nitidez de texturas
// Filtrado anisotrópico en todas las texturas (suelo, calles, fachadas y letreros se ven nítidos en ángulo),
// también para lo que se crea después (jugadores remotos, misiones), sin costo notable.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.nico) r(); else setTimeout(w, 300); }; w(); });
const r = SB.renderer;
const MAX = r ? r.capabilities.getMaxAnisotropy() : 8, A = Math.min(MAX, SB.TOUCH ? 8 : 16);
const seen = new WeakSet(), KEYS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap'];
let n = 0;
function pass() {
  SB.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { if (seen.has(m)) continue; seen.add(m);
    for (const k of KEYS) { const t = m[k]; if (t && t.isTexture && !t._fija && t.anisotropy < A) { t.anisotropy = A; t.needsUpdate = true; n++; } } } });
}
pass(); setInterval(pass, 15000);
SB.gfx = { get count() { return n; }, A };
