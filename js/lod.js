// STYLE.BOLT: Iquique · lod.js 1.1 (beta 15.12) · MENOS TRIÁNGULOS DONDE NO SE NOTAN
// Tres ahorros que no cambian lo que se ve de cerca y alivian sobre todo al celular:
//  1. Autos estacionados y tráfico: de lejos usan una versión simple de la misma carrocería.
//  2. Autos estacionados: dos dibujos por modelo en vez de uno por cuadrante, y solo los que están en cuadro.
//  3. Terreno y mallas fusionadas gigantes: se parten en paños de 1,2 km que se descartan si no están a la vista.
// lodIndex() también lo usa human.js para los peatones lejanos.
import * as THREE from 'three';
// Agrupa vértices por celda y devuelve un índice reducido sobre los MISMOS atributos: no duplica memoria.
// key: atributo cuyo valor no se puede mezclar (color, parte del cuerpo), para no manchar vidrios ni ropa.
export function lodIndex(g, cell, key) {
  const p = g.attributes.position, k = key && g.attributes[key], I = g.index ? g.index.array : null, n = I ? I.length : p.count, rep = new Map(), map = new Uint32Array(p.count), seen = new Set(), out = [];
  for (let i = 0; i < p.count; i++) { let s = Math.round(p.getX(i) / cell) + ',' + Math.round(p.getY(i) / cell) + ',' + Math.round(p.getZ(i) / cell); if (k) for (let c = 0; c < k.itemSize; c++) s += ',' + Math.round(k.array[i * k.itemSize + c] * 50);
    const r = rep.get(s); if (r === undefined) { rep.set(s, i); map[i] = i; } else map[i] = r; }
  for (let i = 0; i < n; i += 3) { const a = map[I ? I[i] : i], b = map[I ? I[i + 1] : i + 1], c = map[I ? I[i + 2] : i + 2]; if (a === b || b === c || a === c) continue; const h = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(h)) continue; seen.add(h); out.push(a, b, c); }
  return new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(out) : new Uint32Array(out), 1);
}
export function lodGeo(g, cell, key) { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(lodIndex(g, cell, key)); o.boundingSphere = g.boundingSphere; return o; }

const L = { autos: 0, panos: 0, sync() {} };
window.SBL = L;
const start = SB => {
  const LOW = SB.TOUCH || SB.Q === 'baja', fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(new THREE.Vector3(), 3.2), cache = new Map();
  const far = g => { if (!cache.has(g)) { const l = g.userData.far ? g.userData.far() : lodGeo(g, .17, 'color'); if (g.userData.leer) l.userData.leer = 1; /* 15.12: comparten datos; si no, memoria.js los soltaba y el auto fallaba al subir */ cache.set(g, l); } return cache.get(g); };
  /* --- estacionados: los cuadrantes de street.js quedan como datos y se dibujan desde aquí --- */
  const G = [];
  const takeParked = () => {
    const by = new Map();
    for (const t of SB.street.tiles.values()) { const cars = t.ims.filter(m => m.userData.car); if (!cars.length) continue; t.ims = t.ims.filter(m => !m.userData.car); for (const m of cars) { m.visible = false; m.removeFromParent(); (by.get(m.geometry) || by.set(m.geometry, []).get(m.geometry)).push({ m, x: t.x, z: t.z }); } }
    for (const [g, list] of by) { const mk = (geo, n, sh) => { const im = new THREE.InstancedMesh(geo, SB.CARM, n); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.count = 0; im.frustumCulled = false; im.castShadow = sh; im.receiveShadow = true; im.userData.q = 1; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage); SB.scene.add(im); return im; };
      G.push({ list, hi: mk(g, 48, SB.Q !== 'baja'), lo: mk(far(g), 320, false) }); L.autos += list.reduce((a, q) => a + q.m.count, 0); }
  };
  const put = (im, src, i) => { if (im.count >= im.instanceMatrix.count) return; const j = im.count++, a = src.instanceMatrix.array, b = im.instanceMatrix.array, c = src.instanceColor.array, d = im.instanceColor.array; for (let k = 0; k < 16; k++) b[j * 16 + k] = a[i * 16 + k]; for (let k = 0; k < 3; k++) d[j * 3 + k] = c[i * 3 + k]; };
  /* --- mallas gigantes en paños --- */
  function panes(m, T = 1200) {
    const g = m.geometry, p = g.attributes.position, I = g.index ? g.index.array : null, n = I ? I.length : p.count; if (!p || g.groups.length || m.userData.pano) return; const by = new Map(), v = i => I ? I[i] : i;
    for (let i = 0; i < n; i += 3) { const a = v(i), k = Math.floor(p.getX(a) / T) * 4096 + Math.floor(p.getZ(a) / T); let l = by.get(k); if (!l) by.set(k, l = []); l.push(a, v(i + 1), v(i + 2)); }
    if (by.size < 4) return; const c = new THREE.Vector3(), bb = new THREE.Box3();
    for (const l of by.values()) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(l) : new Uint32Array(l), 1)); bb.makeEmpty(); for (const i of l) bb.expandByPoint(c.fromBufferAttribute(p, i)); q.boundingBox = bb.clone(); q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const o = new THREE.Mesh(q, m.material); o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.renderOrder = m.renderOrder; o.userData.pano = 1; m.add(o); L.panos++; }
    m.userData.pano = 1; g.setDrawRange(0, 0);
  }
  const LOTS = [];
  let F = 0;
  L.sync = () => {
    const c = SB.camera, k = L.k ?? 1, near = (LOW ? 34 : 60) * k, fz = (LOW ? 230 : 380) * k, n2 = near * near, f2 = fz * fz; c.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const cx = c.position.x, cz = c.position.z;
    for (const g of G) { g.hi.count = g.lo.count = 0;
      for (const q of g.list) { if (Math.abs(q.x - cx) > fz + 150 || Math.abs(q.z - cz) > fz + 150) continue; const a = q.m.instanceMatrix.array;
        for (let i = 0; i < q.m.count; i++) { const o = i * 16; if (a[o + 5] === 0) continue; const x = a[o + 12], z = a[o + 14], d = (x - cx) ** 2 + (z - cz) ** 2; if (d > f2) continue; if (d > 900) { sp.center.set(x, a[o + 13] + 1, z); if (!fr.intersectsSphere(sp)) continue; } put(d < n2 ? g.hi : g.lo, q.m, i); } }
      for (const im of [g.hi, g.lo]) { im.visible = im.count > 0; if (im.count) { im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; } } }
    if (++F % 12 === 0) for (const T of SB.traffic) { if (T.bus || !T.m.visible) continue; const d = (T.x - cx) ** 2 + (T.z - cz) ** 2, w = d > n2 ? far(T.vv.body) : T.vv.body; if (T.m.geometry !== w) T.m.geometry = w; }
    // autos que se pueden manejar y estacionamientos completos (mall, terminal): igual criterio
    if (F % 12 === 6) {
      for (const q of SB.cars) { const b = q.bodyMesh; if (!b) continue; const h = b.userData.hi || (b.userData.hi = b.geometry), d = (q.x - cx) ** 2 + (q.z - cz) ** 2, w = q !== SB.player.car && d > n2 ? far(h) : h; if (b.geometry !== w) b.geometry = w; }
      for (const im of LOTS) { const h = im.userData.hi, s = im.boundingSphere, d = Math.hypot(s.center.x - cx, s.center.z - cz) - s.radius; im.visible = d < 650; const w = d > near ? far(h) : h; if (im.geometry !== w) im.geometry = w; }
    }
  };
  const w = () => { if (!SB.street || !SB.foliage || !SB.started) return setTimeout(w, 400); takeParked(); SB.scene.traverse(o => { if (o.isInstancedMesh && o.material === SB.CARM && !o.userData.q) { o.userData.hi = o.geometry; o.userData.q = 1; o.computeBoundingSphere(); LOTS.push(o); } }); const big = []; SB.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.pano && !Array.isArray(o.material) && o.geometry?.attributes.position && (o.geometry.index || o.geometry.attributes.position).count > 45000) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 1500) big.push(o); } }); big.forEach(o => panes(o)); L.ok = true; };
  w();
};
if (window.SB) start(window.SB); else addEventListener('sb-ready', () => start(window.SB), { once: true });
