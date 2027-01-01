// STYLE.BOLT: Iquique · v3.0 (beta 15.4) · VEGETACIÓN REALISTA
// Reemplaza las palmeras, árboles y arbustos de bloques por follaje con hojas dibujadas (texturas con transparencia):
// palmeras con tronco anillado y hojas que se curvan, árboles con copa de cientos de hojas y arbustos tupidos.
// Reutiliza las mismas posiciones (matrices de instancia) de la vegetación vieja, que queda oculta; nada se borra.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (window.SB_FOL && SB_FOL.palm && SB_FOL.tree && SB_FOL.shrub && SB.street) r(); else setTimeout(w, 200); }; w(); });
const { THREE } = SB, LOW = SB.Q === 'baja', TOUCH = SB.TOUCH;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + rnd() * (b - a);
const H = { stats: {} };

/* ======================= TEXTURAS (dibujadas en canvas) ======================= */
function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
// racimo de hojas (árboles y arbustos)
function leafTex(kind) {
  return tex(512, 512, (g, w) => {
    g.clearRect(0, 0, w, w);
    // base tupida y oscura (hojas del fondo) para que la mata no se vea transparente
    for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), r = rr(0, w * .22), x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, R = rr(w * .1, w * .17);
      g.fillStyle = hsl(rr(85, 110), rr(28, 40), rr(13, 20)); g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
    const n = kind === 'shrub' ? 420 : 300;
    for (let i = 0; i < n; i++) {
      const a = rr(0, Math.PI * 2), r = Math.sqrt(rnd()) * w * .44, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r * .92;
      const L = kind === 'shrub' ? rr(20, 34) : rr(18, 34), W2 = L * rr(.34, .48), ang = rr(0, Math.PI * 2);
      const l = rr(20, 40) + (1 - r / (w * .44)) * 6, h = rr(78, 112);
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = hsl(h, rr(30, 52), l); g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -W2, L / 2, 0); g.quadraticCurveTo(0, W2, -L / 2, 0); g.fill();
      g.strokeStyle = hsl(h, 30, l + 12, .55); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke();
      g.fillStyle = hsl(h, 40, l + 14, .25); g.beginPath(); g.ellipse(-L * .1, -W2 * .3, L * .25, W2 * .25, 0, 0, 7); g.fill();
      g.restore();
    }
    if (kind === 'shrub') for (let i = 0; i < 46; i++) { // flores de buganvilia, típicas de Iquique
      const a = rr(0, 6.28), r = Math.sqrt(rnd()) * w * .4, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r;
      g.fillStyle = hsl(rr(320, 345), 70, rr(48, 62)); for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + rr(-5, 5), y + rr(-5, 5), rr(4, 7), rr(3, 5), rr(0, 3), 0, 7); g.fill(); }
    }
    // ramitas
    g.strokeStyle = 'rgba(70,50,35,.7)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + rr(-170, 170), w / 2 + rr(-170, 170)); g.stroke(); }
  });
}
// hoja de palmera (a lo largo de v)
const frondT = tex(256, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let y = 40; y < h - 10; y += 7) {
    const t = y / h, len = (w * .5 - 8) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), .7);
    for (const s of [-1, 1]) {
      const l = rr(22, 36), hue = rr(70, 95) + (t > .85 ? -25 : 0);
      g.strokeStyle = hsl(hue, rr(32, 48), l); g.lineWidth = rr(4, 6.5); g.lineCap = 'round';
      const droop = rr(.25, .5);
      g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * len * .5, y + len * droop * .3, w / 2 + s * len, y + len * droop); g.stroke();
      if (rnd() < .12) { g.strokeStyle = hsl(40, 45, 45, .9); g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 + s * len * .7, y + len * droop * .6); g.lineTo(w / 2 + s * len, y + len * droop); g.stroke(); } // puntas secas
    }
  }
  g.strokeStyle = hsl(55, 35, 38); g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); // nervio central
});
// corteza anillada de palmera
const barkT = tex(256, 512, (g, w, h) => {
  g.fillStyle = '#8d7d68'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rr(60, 120) | 0},${rr(50, 95) | 0},${rr(35, 70) | 0},.25)`; g.fillRect(0, y, w, 2); }
  for (let y = 0; y < h; y += rr(14, 22)) { g.fillStyle = 'rgba(58,46,35,.55)'; g.fillRect(0, y, w, rr(2, 4)); g.fillStyle = 'rgba(190,174,150,.4)'; g.fillRect(0, y + 4, w, 2); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(30,25,20,${rr(.1, .35)})`; g.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(4, 12)); }
});
barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping;
const leafTTree = leafTex('tree'), leafTShrub = leafTex('shrub');

/* ======================= MATERIALES ======================= */
function foliageMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .82, metalness: 0, envMapIntensity: .5 });
  // luz que atraviesa las hojas (un poco de transmisión) para que no se vean planas por detrás
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.18 * (1.0 - max(dot(normal, vec3(0.,0.,1.)), 0.));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'sbfol';
  return m;
}
const leafMatTree = foliageMat(leafTTree), leafMatShrub = foliageMat(leafTShrub), frondMat = foliageMat(frondT);
const barkMat = new THREE.MeshStandardMaterial({ map: barkT, roughness: .95 }), woodMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: .95 });

/* ======================= GEOMETRÍAS ======================= */
// copa: tarjetas de hojas en un elipsoide con normales esféricas (se ilumina como un volumen)
function crownGeo(n, rx, ry, rz, cy, size) {
  const P = [], N = [], U = [], I = []; const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < n; k++) {
    let x, y, z; do { x = rr(-1, 1); y = rr(-1, 1); z = rr(-1, 1); } while (x * x + y * y + z * z > 1);
    const sh = .55 + .45 * Math.cbrt(x * x + y * y + z * z); x *= rx * sh; y *= ry * sh; z *= rz * sh;
    const s = size * rr(.75, 1.2); e.set(rr(-1.2, 1.2), rr(0, 6.28), rr(-1.2, 1.2)); q.setFromEuler(e);
    const nrm = new THREE.Vector3(x / rx, y / ry + .25, z / rz).normalize(); const b = P.length / 3;
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * s / 2, c * s / 2, 0).applyQuaternion(q); P.push(x + v.x, cy + y + v.y, z + v.z); N.push(nrm.x, nrm.y, nrm.z); U.push((a + 1) / 2, (c + 1) / 2); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
// 15.4: copa por masas (cada rama lleva su propio bulto de hojas) en vez de una sola bola; mismas tarjetas, misma cantidad
function treeCrownGeo(n, R, cy, size, nb) {
  const parts = [], N = []; const bl = [[0, .55, 0, .62]]; for (let k = 0; k < nb; k++) { const a = k / nb * 6.28 + rr(-.35, .35), d = rr(.5, .72); bl.push([Math.cos(a) * d, rr(-.32, .3), Math.sin(a) * d, rr(.42, .58)]); }
  for (const [x, y, z, r] of bl) { const g = crownGeo(Math.max(4, Math.round(n / bl.length)), r * R, r * R * .72, r * R, 0, size * (.6 + r * .5)); g.translate(x * R, cy + y * R * .75, z * R); parts.push(g);
    // la normal mezcla el bulto con la copa entera: luz arriba, sombra propia entre masas
    const p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(q, i); w.set(p.getX(i), (p.getY(i) - cy) * 1.2, p.getZ(i)).normalize(); v.lerp(w, .4).normalize(); q.setXYZ(i, v.x, v.y, v.z); } }
  const P = [], M = [], U = [], I = []; for (const g of parts) { const b = P.length / 3; P.push(...g.attributes.position.array); M.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
// tronco con ramas que entran en la copa
function branchTrunkGeo(h, r0, r1) {
  const P = [], N = [], U = [], I = []; const seg = (a, b, ra, rb, m = 6) => { const d = new THREE.Vector3().subVectors(b, a).normalize(), s = new THREE.Vector3(d.y, -d.x, .01).normalize(), t = new THREE.Vector3().crossVectors(d, s), o = P.length / 3;
    for (const [c, r, v] of [[a, ra, 0], [b, rb, 1]]) for (let j = 0; j <= m; j++) { const an = j / m * 6.2832, n = s.clone().multiplyScalar(Math.cos(an)).addScaledVector(t, Math.sin(an)); P.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); N.push(n.x, n.y, n.z); U.push(j / m, v); }
    for (let j = 0; j < m; j++) { const k = o + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } };
  const f = new THREE.Vector3(.06, h * .62, .03); seg(new THREE.Vector3(0, 0, 0), f, r0, r0 * .7, 8); seg(f, new THREE.Vector3(.02, h * 1.12, -.05), r0 * .66, r1 * .6);
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + .5; seg(f, new THREE.Vector3(Math.cos(a) * 1.15, h * 1.12 + (k % 2) * .3, Math.sin(a) * 1.15), r0 * .42, r1 * .35, 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const trunkGeo = (h, r0, r1) => new THREE.CylinderGeometry(r1, r0, h, 8).translate(0, h / 2, 0);
// palmera: tronco curvo (como la vieja: sube 7,6 m y se corre 0,9 m) + hojas en arco
const PALM_H = 7.6, PALM_X = .9;
function palmTrunkGeo() {
  const segs = 10, rad = 10, P = [], N = [], U = [], I = [];
  for (let k = 0; k <= segs; k++) { const t = k / segs, x = Math.pow(t, 1.8) * PALM_X, y = t * PALM_H, r = .3 - t * .13 + (k === 0 ? .06 : 0);
    for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2; P.push(x + Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a)); U.push(j / rad, t * 5); } }
  for (let k = 0; k < segs; k++) for (let j = 0; j < rad; j++) { const a = k * (rad + 1) + j, b = a + rad + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function palmCrownGeo() {
  const P = [], N = [], U = [], I = []; const nf = LOW ? 10 : 20, segs = LOW ? 5 : 8;
  for (let f = 0; f < nf; f++) {
    const yaw = f / nf * Math.PI * 2 + rr(-.15, .15), up = f % 3 === 0 ? rr(.6, 1.1) : rr(-.1, .5), L = rr(3.1, 4.0), W = rr(1.0, 1.25);
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    let px = PALM_X, py = PALM_H + .05, pz = 0, pitch = up; const b0 = P.length / 3;
    for (let k = 0; k <= segs; k++) { const t = k / segs, w = W * (.25 + .75 * Math.sin(Math.PI * Math.min(1, t * 1.05 + .05))) / 2, fold = .35;
      const c = new THREE.Vector3(px, py, pz);
      // sección en V (la hoja se dobla en el nervio)
      const n = new THREE.Vector3(-dir.x * Math.sin(pitch), Math.cos(pitch), -dir.z * Math.sin(pitch));
      for (const s of [-1, 0, 1]) { const q = c.clone().addScaledVector(side, s * w).addScaledVector(n, Math.abs(s) * w * fold); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); U.push(s * .5 + .5, t); }
      const st = L / segs; px += dir.x * Math.cos(pitch) * st; py += Math.sin(pitch) * st; pz += dir.z * Math.cos(pitch) * st; pitch -= (.22 + t * .25) * (LOW ? 1.6 : 1);
    }
    for (let k = 0; k < segs; k++) for (let s = 0; s < 2; s++) { const a = b0 + k * 3 + s, b = a + 3; I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  // falda de hojas secas bajo la copa
  for (let f = 0; f < 7; f++) { const yaw = f / 7 * 6.28, d = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), sd = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); const b0 = P.length / 3;
    for (let k = 0; k <= 2; k++) { const t = k / 2, c = new THREE.Vector3(PALM_X + d.x * (.25 + t * .3), PALM_H - .1 - t * 1.2, d.z * (.25 + t * .3)); for (const s of [-1, 0, 1]) { const q = c.clone().addScaledVector(sd, s * .3); P.push(q.x, q.y, q.z); N.push(d.x, .3, d.z); U.push(s * .5 + .5, .9 + t * .1); } }
    for (let k = 0; k < 2; k++) for (let s = 0; s < 2; s++) { const a = b0 + k * 3 + s, b = a + 3; I.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

/* ======================= REEMPLAZO ======================= */
const mtx = new THREE.Matrix4(), col = new THREE.Color();
function cloneIM(src, geo, mat, { colors = null, shadow = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, src.count);
  for (let i = 0; i < src.count; i++) { src.getMatrixAt(i, mtx); im.setMatrixAt(i, mtx); if (colors) im.setColorAt(i, colors(i)); }
  im.castShadow = shadow && src.castShadow !== false; im.receiveShadow = true; im.frustumCulled = src.frustumCulled; im.visible = true; im.computeBoundingSphere(); src.parent.add(im); return im;
}
const greenTint = i => col.setHSL(rr(.2, .3), rr(.15, .35), rr(.62, .82));
function replacePalms() { const src = SB_FOL.palm; src.visible = false;
  H.palmTrunk = cloneIM(src, palmTrunkGeo(), barkMat); H.palmCrown = cloneIM(src, palmCrownGeo(), frondMat, { colors: i => col.setHSL(rr(.17, .24), rr(.2, .4), rr(.7, .9)) }); H.stats.palmeras = src.count; }
function replaceTrees() { const src = SB_FOL.tree; src.visible = false;
  H.treeTrunk = cloneIM(src, branchTrunkGeo(3.4, .26, .16), woodMat); H.treeCrown = cloneIM(src, treeCrownGeo(LOW ? 36 : TOUCH ? 66 : 126, 2.55, 4.5, TOUCH ? 1.75 : 1.5, 5), leafMatTree, { colors: greenTint }); H.stats.arboles = src.count; }
function replaceShrubs() { const src = SB_FOL.shrub; src.visible = false;
  // los arbustos viejos eran icosaedros de radio 1 centrados en el suelo
  H.shrub = cloneIM(src, crownGeo(LOW ? 22 : 40, 1.0, .75, 1.0, .3, 1.15), leafMatShrub, { colors: i => col.setHSL(rr(.22, .32), rr(.1, .3), rr(.7, .9)) }); H.stats.arbustos = src.count; }
function replaceStreetTrees() {
  const geo = SB.street.treeGeo; if (!geo) return; const trunkOnly = new THREE.BufferGeometry(); let n = 0;
  const crown = treeCrownGeo(LOW ? 32 : TOUCH ? 56 : 105, 2.25, 4.6, TOUCH ? 1.65 : 1.45, 5);
  // tronco + rejilla: tomamos la geometría vieja sin la copa (la copa eran los vértices blancos)
  const C = geo.attributes.color, keep = []; for (let i = 0; i < geo.attributes.position.count; i += 3) { if (!(C.getX(i) > .9 && C.getY(i) > .9 && C.getZ(i) > .9)) keep.push(i); }
  if (!geo.index) { for (const a of ['position', 'normal', 'color']) { const src = geo.attributes[a], arr = new Float32Array(keep.length * 9); keep.forEach((i, k) => { for (let j = 0; j < 9; j++) arr[k * 9 + j] = src.array[i * 3 + j]; }); trunkOnly.setAttribute(a, new THREE.BufferAttribute(arr, 3)); } }
  for (const t of SB.street.tiles.values()) for (const im of [...t.ims]) if (im.geometry === geo) {
    if (trunkOnly.attributes.position) im.geometry = trunkOnly;
    const c = cloneIM(im, crown, leafMatTree, { shadow: !TOUCH, colors: i => { im.getColorAt(i, col); const h = {}; col.getHSL(h); return col.setHSL(h.h, h.s * .5, Math.min(.95, .62 + h.l)); } });
    c.visible = im.visible; t.ims.push(c); n += im.count; }
  H.stats.arbolesCalle = n;
}
try { replacePalms(); } catch (e) { console.warn('foliage palm', e); }
try { replaceTrees(); } catch (e) { console.warn('foliage tree', e); }
try { replaceShrubs(); } catch (e) { console.warn('foliage shrub', e); }
try { replaceStreetTrees(); } catch (e) { console.warn('foliage street', e); }
// viento suave: balanceo de hojas por shader no compensa en celular; movemos levemente la textura de palmeras con el tiempo
SB.foliage = H;
