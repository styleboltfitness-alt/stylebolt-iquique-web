// STYLE.BOLT: Iquique · cuadras.js 1.0 (beta 13) · DIBUJAR SOLO LO QUE SE VE
// La ciudad se arma con mallas instanciadas enormes (todos los edificios, todas las palmeras...). El navegador las dibujaba
// completas aunque se viera una sola calle, y otra vez para las sombras. Aquí se parten en cuadrantes de 900 m con su propia
// esfera de recorte. La malla original queda como padre vacío: si otro módulo la oculta, se ocultan sus cuadrantes.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const { THREE } = SB, T = 900, ST = { partidas: 0, cuadrantes: 0 };
const m = new THREE.Matrix4();
function split(im) {
  if (!im.isInstancedMesh || im.userData.q || im.count * ((im.geometry.index || im.geometry.attributes.position).count / 3) < 15000 || im.morphTexture || im.children.length) return;
  if (im.instanceMatrix.version > 0 || (im.instanceColor && im.instanceColor.version > 0)) return; // se mueve: no se toca
  const by = new Map(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); const k = Math.floor(m.elements[12] / T) + ',' + Math.floor(m.elements[14] / T); let l = by.get(k); if (!l) by.set(k, l = []); l.push(i); }
  if (by.size < 3) return;
  const g = im.geometry, ia = Object.entries(g.attributes).filter(([, a]) => a.isInstancedBufferAttribute);
  for (const L of by.values()) {
    let gg = g; if (ia.length) { gg = new THREE.BufferGeometry(); gg.index = g.index; for (const [n, a] of Object.entries(g.attributes)) if (!a.isInstancedBufferAttribute) gg.setAttribute(n, a); for (const [n, a] of ia) { const s = a.itemSize, out = new a.array.constructor(L.length * s); L.forEach((i, j) => { for (let c = 0; c < s; c++) out[j * s + c] = a.array[i * s + c]; }); gg.setAttribute(n, new THREE.InstancedBufferAttribute(out, s)); } }
    const q = new THREE.InstancedMesh(gg, im.material, L.length); L.forEach((i, j) => { q.instanceMatrix.array.set(im.instanceMatrix.array.subarray(i * 16, i * 16 + 16), j * 16); });
    if (im.instanceColor) { const s = im.instanceColor.itemSize, out = new Float32Array(L.length * s); L.forEach((i, j) => out.set(im.instanceColor.array.subarray(i * s, i * s + s), j * s)); q.instanceColor = new THREE.InstancedBufferAttribute(out, s); }
    q.castShadow = im.castShadow; q.receiveShadow = im.receiveShadow; q.renderOrder = im.renderOrder; q.customDepthMaterial = im.customDepthMaterial; q.userData.q = 1; q.computeBoundingSphere(); im.add(q); ST.cuadrantes++;
  }
  im.userData.q = 1; im.userData.total = im.count; im.count = 0; im.frustumCulled = false; ST.partidas++;
}
const run = () => { const L = []; SB.scene.traverse(o => { if (o.isInstancedMesh && o.visible && !o.userData.q) L.push(o); }); L.forEach(split); };
// el follaje va primero (reemplaza las palmeras simples y las oculta);
// se espera a que follaje, calles y cierres terminen de armarse; una segunda vuelta recoge lo que cargó tarde
let n = 0; const t = setInterval(() => { if (!SB.started && n < 1) return; if (!SB.foliage || !SB.calle) return; run(); if (++n >= 3) clearInterval(t); }, 1500);
SB.cuadras = ST;
