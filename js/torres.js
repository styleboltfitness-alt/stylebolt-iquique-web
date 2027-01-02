// STYLE.BOLT: Iquique · torres.js 1.0 (beta 15.15) · TORRES CON CUERPO
// Las torres altas eran cajas con la misma grilla de ventanas. Aquí se les agrega volumen sobre las plantas que ya existían:
// balcones corridos con baranda de vidrio, franjas ciegas de color, aletas, sala de máquinas retirada, pérgola y antena.
// La composición de cada torre es inventada (no es un levantamiento); planta, altura y choques no cambian.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => SB.street && SB.centro ? r() : setTimeout(w, 300); w(); });
const { THREE } = SB, BAJA = SB.Q === 'baja';
const hq = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, pick = (L, h) => L[Math.floor(h * L.length)];
const box = new THREE.BoxGeometry(1, 1, 1), S = [], G = []; // cajas macizas y barandas: [x, y, z, ancho, alto, fondo, giro, color]
const PARED = [0xe9e5dc, 0xd9d2c4, 0xc9c4ba, 0xf0eee8, 0xb9b3a8], ACENTO = [0x8a4b34, 0x3c5a68, 0x6d5a48, 0xa8703f, 0x4b5358, 0x7f8f86, 0x59443a], VID = [0x6f93a0, 0x86a7a2, 0x5d7f95, 0x9db4b8];
function torre(id, p, g0, yT, fh, off) { // p: planta (vértices en orden), con la cara de afuera a la derecha de cada lado
  const H = yT - g0, n = p.length, lados = []; let cx = 0, cz = 0; for (const q of p) { cx += q[0] / n; cz += q[1] / n; }
  for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 5) continue; lados.push({ a, dx: dx / L, dz: dz / L, L, nx: dz / L, nz: -dx / L, ry: Math.atan2(dz / L, -dx / L) }); }
  if (!lados.length) return; const est = Math.floor(hq(id, 1) * 4), pa = pick(PARED, hq(id, 2)), ac = pick(ACENTO, hq(id, 3)), vi = pick(VID, hq(id, 4)), pisos = Math.floor((H - 1.2 - off) / fh);
  const en = (l, u, out) => [l.a[0] + l.dx * u + l.nx * out, l.a[1] + l.dz * u + l.nz * out];
  const mar = [...lados].sort((a, b) => a.nx - b.nx)[0], op = lados.find(l => l.nx * mar.nx + l.nz * mar.nz < -.9); // la cara que mira al mar (poniente) y la opuesta
  const balcon = (l, u, w, m0, paso = 1) => { for (let m = m0; m < pisos; m += paso) { const y = g0 + off + m * fh + .06, [x, z] = en(l, u, .78), [x2, z2] = en(l, u, 1.52); S.push([x, y, z, w, .17, 1.56, l.ry, pa]); G.push([x2, y + .6, z2, w - .06, .95, .05, l.ry, vi]); S.push([x2, y + 1.1, z2, w, .05, .07, l.ry, 0x55595c]); } };
  const alto = H - off - 1, ym = g0 + off + alto / 2;
  if (est === 0 || est === 2) for (const l of [mar, op]) if (l && l.L > 8) { const w = l.L * (est === 0 ? .94 : .44); balcon(l, est === 0 ? l.L / 2 : l.L * .27, w, 2); if (est === 2) balcon(l, l.L * .73, w, 2); }
  if (est === 1) for (const l of lados) if (l.L > 9) { const k = Math.max(2, Math.round(l.L / 6.8)); for (let i = 0; i <= k; i++) { const [x, z] = en(l, Math.min(l.L - .3, Math.max(.3, l.L * i / k)), .32); S.push([x, ym, z, .5, alto, .7, l.ry, i % 2 ? pa : ac]); } }
  if (est === 3) { const l = mar; if (l.L > 8) { balcon(l, l.L * .2, l.L * .34, 2); balcon(l, l.L * .8, l.L * .34, 2); } }
  // franja ciega (núcleo de escaleras) que corta la grilla en los costados
  for (const l of lados) if (l !== mar && l !== op && l.L > 11 && est !== 1) { const w = 3.3, [x, z] = en(l, l.L / 2, .12); S.push([x, ym + .4, z, w, alto + 1.4, .5, l.ry, ac]); for (let m = 3; m < pisos; m += 1) { const [xx, zz] = en(l, l.L / 2, .38); S.push([xx, g0 + off + m * fh + fh * .55, zz, .7, 1.2, .04, l.ry, 0x2a353c]); } }
  // remate: pretil, piso retirado, sala de máquinas y pérgola o antena
  for (const l of lados) { const [x, z] = en(l, l.L / 2, .04); S.push([x, yT + .5, z, l.L + .3, 1.05, .3, l.ry, pa]); }
  const ry = mar.ry, lar = mar.L, fon = (lados.find(l => l !== mar && l !== op) || mar).L, R = (a, b, y, w, h, d, c) => { const C = Math.cos(ry), s = Math.sin(ry); S.push([cx + a * C + b * s, y, cz - a * s + b * C, w, h, d, ry, c]); };
  if (n <= 6 && lar > 9 && fon > 9) { const w = lar * .58, d = fon * .5; R(0, 0, yT + 1.55, w, 3.1, d, pa); R(0, 0, yT + 1.7, w + .04, 1.5, d + .04, 0x34424a); R(0, 0, yT + 3.2, w + 1, .22, d + 1, pa); R(w * .2, 0, yT + 4.5, 4.2, 2.5, 4, ac);
    if (est % 2) for (let i = -3; i <= 3; i++) R(i * lar * .12, fon * .36, yT + 2.5, .16, .16, fon * .24, 0xd8d3c8); else R(w * .2, 0, yT + 8.2, .09, 5.4, .09, 0x8c9093); }
}
SB.bld.forEach((b, i) => { const H = b[9] - b[8], r = Math.abs(b[7] || 0); if (!b[10] || H < 30 || r > .02) return; const x0 = b[0] - b[3] / 2, x1 = b[0] + b[3] / 2, z0 = b[2] - b[5] / 2, z1 = b[2] + b[5] / 2; torre(i + 5000, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], b[8], b[9], 3.3, 0); });
SB.centro.bld.forEach((b, i) => { if (b.s !== 'mod' || b.yT - b.g0 < 26 || b.p.length > 14) return; torre(i, b.p, b.g0, b.yT, 3.15, b.com ? 1.2 : 0); });
const o = new THREE.Object3D(), c = new THREE.Color();
const mk = (L, mat, T = 500) => { const by = new Map(); for (const a of L) { const k = Math.floor(a[0] / T) + ',' + Math.floor(a[2] / T); (by.get(k) || by.set(k, []).get(k)).push(a); } for (const q of by.values()) { const im = new THREE.InstancedMesh(box, mat, q.length); q.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.set(0, a[6], 0); o.scale.set(a[3], a[4], a[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(a[7])); }); im.computeBoundingSphere(); im.castShadow = !BAJA && !SB.TOUCH && mat === MS; im.receiveShadow = true; im.matrixAutoUpdate = false; im.userData.q = 1; SB.scene.add(im); } };
const MS = BAJA ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: .86, envMapIntensity: .55 }), MG = BAJA ? new THREE.MeshLambertMaterial() : new THREE.MeshStandardMaterial({ roughness: .12, metalness: .25, envMapIntensity: 1 });
mk(S, MS); mk(G, MG); SB.torres = { cajas: S.length, barandas: G.length }; console.info('[torres]', SB.torres);
