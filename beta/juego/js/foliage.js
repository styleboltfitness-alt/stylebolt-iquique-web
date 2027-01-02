// STYLE.BOLT: Iquique · v4.0 (beta 15.14) · VEGETACIÓN REALISTA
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
// racimo de hojas (árboles y arbustos). 15.14: tres capas de hojas sobre ramitas, sin discos opacos detrás; el fondo lleva verde
// casi transparente para que el borde de la hoja no se ennegrezca de lejos
const TX = LOW ? 256 : TOUCH ? 512 : 1024;
function hoja(g, x, y, L, W2, an, h, s, l) {
  g.save(); g.translate(x, y); g.rotate(an);
  const q = g.createLinearGradient(0, -W2, 0, W2); q.addColorStop(0, hsl(h, s, l + 5)); q.addColorStop(.48, hsl(h, s, l)); q.addColorStop(.52, hsl(h, s, l - 4)); q.addColorStop(1, hsl(h, s, l - 2));
  g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, -W2, L * .7, -W2 * .8, L, 0); g.bezierCurveTo(L * .7, W2 * .8, L * .25, W2, 0, 0); g.fill(); g.restore();
}
function leafTex(kind) {
  return tex(TX, TX, (g, w) => {
    g.fillStyle = 'rgba(66,84,40,.012)'; g.fillRect(0, 0, w, w); const sh = kind === 'shrub', c = w / 2;
    const capas = sh ? [[190, 15, 24], [220, 22, 30], [150, 29, 38]] : [[170, 14, 22], [200, 20, 29], [130, 27, 37]];
    for (const [n, l0, l1] of capas) {
      const ram = 11; for (let k = 0; k < ram; k++) { const a0 = k / ram * 6.283 + rr(-.3, .3), R = w * rr(.3, .43), cu = rr(-.5, .5);
        const pt = t => { const a = a0 + cu * t, d = R * t; return [c + Math.cos(a) * d, c + Math.sin(a) * d, a]; };
        g.strokeStyle = 'rgba(74,58,40,.9)'; g.lineWidth = w * .004; g.beginPath(); g.moveTo(c, c); for (let t = .2; t <= 1; t += .2) { const q = pt(t); g.lineTo(q[0], q[1]); } g.stroke();
        const m = Math.round(n / ram); for (let j = 0; j < m; j++) { const t = Math.pow((j + rnd()) / m, .6), q = pt(t), L = w * (sh ? rr(.045, .07) : rr(.055, .085)), lado = j % 2 ? 1 : -1;
          hoja(g, q[0] + rr(-.012, .012) * w, q[1] + rr(-.012, .012) * w, L, L * rr(.2, .28), q[2] + lado * rr(.35, 1.15), rr(76, 100), rr(28, 44), rr(l0, l1)); } } }
    if (sh) for (let i = 0; i < 42; i++) { // flores de buganvilia, típicas de Iquique
      const a = rr(0, 6.28), r = Math.sqrt(rnd()) * w * .38, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, e = w / 512;
      g.fillStyle = hsl(rr(322, 342), 58, rr(42, 56)); for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + rr(-5, 5) * e, y + rr(-5, 5) * e, rr(4, 7) * e, rr(3, 5) * e, rr(0, 3), 0, 7); g.fill(); }
    }
  });
}
// ramas colgantes de pimiento (Schinus), común en las calles del norte: hebras con hojuelas finas que caen desde arriba
const colgT = () => tex(TX / 2, TX, (g, w, h) => {
  g.fillStyle = 'rgba(80,98,48,.012)'; g.fillRect(0, 0, w, h);
  for (const [n, l0] of [[9, 20], [9, 27], [7, 34]]) for (let k = 0; k < n; k++) {
    let x = w * (.14 + .72 * (k + rnd()) / n), y = h * rr(0, .12); const fin = h * rr(.55, .97), dx = rr(-.06, .06); g.strokeStyle = 'rgba(96,84,52,.9)'; g.lineWidth = w * .006;
    while (y < fin) { const ny = y + h * .0125, nx = x + dx * h * .0125 + rr(-.4, .4); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny;
      const L = w * rr(.06, .1) * (1 - .45 * y / fin); for (const s of [-1, 1]) hoja(g, x, y, L, L * .13, Math.PI / 2 - s * rr(.65, 1.1), rr(72, 92), rr(26, 40), l0 + rr(-3, 6)); }
    if (rnd() < .3) for (let j = 0; j < 9; j++) { g.fillStyle = hsl(rr(2, 12), 48, rr(34, 46)); g.beginPath(); g.arc(x + rr(-.03, .03) * w, y - rr(0, .07) * h, w * .009, 0, 7); g.fill(); }
  }
});
// hoja de palmera (a lo largo de v)
const frondT = tex(LOW ? 128 : 256, LOW ? 512 : 1024, (g, w, h) => {
  g.fillStyle = 'rgba(70,86,40,.012)'; g.fillRect(0, 0, w, h); const e = h / 1024;
  for (const capa of [0, 1]) for (let y = 30 * e; y < h - 6 * e; y += (capa ? 15 : 13) * e) {
    const t = y / h, len = (w * .5 - 4 * e) * Math.pow(Math.sin(Math.PI * Math.min(1, t * .96 + .06)), .6);
    for (const s of [-1, 1]) {
      const l = capa ? rr(26, 38) : rr(15, 22), q = y + rr(-3, 3) * e, L = len * rr(.84, 1), dr = rr(.3, .55), W = rr(3.2, 4.8) * e, seca = rnd() < .07;
      g.fillStyle = seca ? hsl(40, 34, l + 10) : hsl(rr(72, 94), rr(28, 42), l);
      g.beginPath(); g.moveTo(w / 2, q - W); g.quadraticCurveTo(w / 2 + s * L * .55, q + L * dr * .25 - W, w / 2 + s * L, q + L * dr); g.quadraticCurveTo(w / 2 + s * L * .5, q + L * dr * .32 + W, w / 2, q + W); g.fill();
    }
  }
  const q = g.createLinearGradient(w / 2 - 5 * e, 0, w / 2 + 5 * e, 0); q.addColorStop(0, '#5f5c34'); q.addColorStop(.5, '#a19a62'); q.addColorStop(1, '#55522e'); g.fillStyle = q; g.beginPath(); g.moveTo(w / 2 - 6 * e, 0); g.lineTo(w / 2 + 6 * e, 0); g.lineTo(w / 2 + 2 * e, h); g.lineTo(w / 2 - 2 * e, h); g.fill();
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
function foliageMat(map, comp = .3) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .78, metalness: 0, envMapIntensity: .5 });
  // 15.14: 1) la hoja vista por atrás conserva la normal de la copa (antes se daba vuelta y salían manchones claros y oscuros, como camuflaje);
  // 2) de lejos la transparencia se compensa para que la copa no se ralee; 3) el sol atraviesa la hoja
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 tx=vec2(textureSize(map,0)),a=dFdx(vMapUv)*tx,b=dFdy(vMapUv)*tx;diffuseColor.a*=1.+max(0.,.5*log2(max(dot(a,a),dot(b,b))))*' + comp.toFixed(2) + ';}')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
    .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
      {vec3 Ls=directionalLights[0].direction;outgoingLight+=diffuseColor.rgb*vec3(1.05,1.1,.55)*directionalLights[0].color*(.035*max(0.,.4-dot(normal,Ls))+.05*pow(max(0.,dot(normalize(-vViewPosition),Ls)),4.));}
      #endif
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'sbfol2' + comp;
  return m;
}
const leafMatTree = foliageMat(leafTTree), leafMatShrub = foliageMat(leafTShrub), frondMat = foliageMat(frondT, .1); leafMatTree.vertexColors = true; let colgMat = null;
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
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(sombra(P, cy, R), 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
// oscuridad del interior y de la base de la copa, guardada por vértice
function sombra(P, cy, R) { const K = []; for (let i = 0; i < P.length; i += 3) { const y = (P[i + 1] - cy) / R, d = Math.hypot(P[i] / R, y * 1.25, P[i + 2] / R), k = Math.min(1, .34 + .5 * d * d + .22 * Math.max(-.6, y)); K.push(k, k, k); } return K; }
// pimiento: copa ancha con cortinas de ramas que cuelgan
function colgGeo(n, R, cy) {
  const P = [], N = [], U = [], I = [], v = new THREE.Vector3();
  for (let k = 0; k < n; k++) { const a = k * 2.39996, d = Math.sqrt((k + .5) / n), r = d * R * .92, yt = cy + R * .62 * Math.sqrt(1 - d * d * .9) + rr(-.25, .2), L = rr(1.5, 2.1) * (.75 + .5 * d), W = rr(.95, 1.35), ya = a + Math.PI / 2 + rr(-.7, .7), b = P.length / 3, cx = Math.cos(a) * r, cz = Math.sin(a) * r, ab = .22 + .4 * d;
    for (let j = 0; j <= 2; j++) { const t = j / 2, o = ab * Math.sin(t * 1.9), y = yt + .18 * Math.sin(t * 3.1) - L * t; for (const s of [-1, 1]) { const x = cx + Math.cos(a) * o + Math.cos(ya) * s * W / 2, z = cz + Math.sin(a) * o - Math.sin(ya) * s * W / 2 * -1; P.push(x, y, z); v.set(x / R, (y - cy) / R + .35, z / R).normalize(); N.push(v.x, v.y, v.z); U.push((s + 1) / 2, 1 - t); } }
    for (let j = 0; j < 2; j++) { const q = b + j * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(sombra(P, cy, R), 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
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
  const P = [], N = [], U = [], I = []; const nf = LOW ? 12 : TOUCH ? 24 : 30, segs = LOW ? 5 : 8;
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
  const colg = colgGeo(LOW ? 26 : TOUCH ? 46 : 84, 2.7, 4.5); colgMat = foliageMat(colgT()); colgMat.vertexColors = true; let nt = 0;
  for (const t of SB.street.tiles.values()) for (const im of [...t.ims]) if (im.geometry === geo) {
    if (trunkOnly.attributes.position) im.geometry = trunkOnly;
    const pim = nt++ % 3 === 1, c = cloneIM(im, pim ? colg : crown, pim ? colgMat : leafMatTree, { shadow: !TOUCH, colors: i => { im.getColorAt(i, col); const h = {}; col.getHSL(h); return col.setHSL(h.h, h.s * .5, Math.min(.95, .62 + h.l)); } });
    c.visible = im.visible; t.ims.push(c); n += im.count; }
  H.stats.arbolesCalle = n;
}
try { replacePalms(); } catch (e) { console.warn('foliage palm', e); }
try { replaceTrees(); } catch (e) { console.warn('foliage tree', e); }
try { replaceShrubs(); } catch (e) { console.warn('foliage shrub', e); }
try { replaceStreetTrees(); } catch (e) { console.warn('foliage street', e); }
// viento suave: balanceo de hojas por shader no compensa en celular; movemos levemente la textura de palmeras con el tiempo
SB.foliage = H;
