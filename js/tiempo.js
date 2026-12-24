// STYLE.BOLT: Iquique · tiempo.js 0.1 (prueba) · IQUIQUE EN EL TIEMPO
// Un tramo del Paseo Baquedano (z 110 a 250) que se puede ver hoy y hacia 1910, en el mismo lugar y a la misma escala.
// La calle de 1910 vive en su propia capa de three.js: al cambiar de época la cámara mira otra capa. No modifica ni oculta
// a mano nada de la ciudad de hoy, así que no depende de cómo estén armadas las fachadas actuales.
// DOCUMENTADO: casonas de pino oregón con corredores, terrazas sombreadas y línea de tranvía al centro (postal de Carlos
//   Brandt, 1910, Biblioteca Nacional Digital, ficha 611515); tranvías a caballo; Torre del Reloj (1878).
// REAL: lugar y planta de cada casa (© OpenStreetMap contributors, ODbL); son las plantas de hoy.
// ESTIMADO: colores, altura, detalle de cada fachada, suelo, faroles, ropa y personas.
await new Promise(r => { if (window.SB && window.SB.b12 && window.SB.street) return r(); const w = setInterval(() => { if (window.SB && window.SB.b12 && window.SB.street) { clearInterval(w); r(); } }, 200); });
const SB = window.SB, { THREE, scene, camera, player: P } = SB, CD = window.SB_CENTRO_DATA;
const L = 1, Z0 = 110, Z1 = 250, FICHA = 'https://www.bibliotecanacionaldigital.gob.cl/bnd/629/w3-article-611515.html';
const h1 = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const AXIS = [[60, 37.3], [96, 37.1], [168, 37.7], [248, 38.3], [362, 35.2], [420, 34.3]];
const axis = z => { for (let i = 1; i < AXIS.length; i++) if (z < AXIS[i][0] || i === AXIS.length - 1) { const [a, x] = AXIS[i - 1], [b, y] = AXIS[i]; return x + (y - x) * (z - a) / (b - a); } };
const G = (x, z) => SB.groundAt(x, z);

// ---------- piezas unidas en pocas mallas con color por vértice ----------
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  add(g, m, col) { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); const p = q.attributes.position.array, n = q.attributes.normal.array, k = new THREE.Color(col);
    for (let i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(k.r, k.g, k.b); this.u.push((Math.abs(n[i]) > .7 ? p[i + 2] : p[i]) / 2, p[i + 1] / 1.6); } q.dispose(); }
  mesh(mat, sh = true) { const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = sh; return m; }
}
const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(.5, .5, 1, 10), SPH = new THREE.SphereGeometry(.5, 12, 9), CONE = new THREE.ConeGeometry(.5, 1, 10);

// tinglado: tablas horizontales de pino oregón pintadas
function tablas() { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { const y = i * 32, d = g.createLinearGradient(0, y, 0, y + 32); d.addColorStop(0, 'rgba(60,45,30,.42)'); d.addColorStop(.12, 'rgba(60,45,30,.08)'); d.addColorStop(1, 'rgba(60,45,30,0)'); g.fillStyle = d; g.fillRect(0, y, 256, 32); g.fillStyle = 'rgba(70,50,35,.3)'; g.fillRect(Math.floor(h1(i, 3) * 250), y, 1.5, 32); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,70,45,${h1(i, 9) * .07})`; g.fillRect(h1(i, 1) * 256, h1(i, 2) * 256, 10 + h1(i, 4) * 60, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

let grp = null, tram = null, gente = [], built = false;
function build() {
  built = true; grp = new THREE.Group(); grp.name = 'epoca1910'; grp.matrixAutoUpdate = false;
  const muro = new Bag(), pin = new Bag(), base = new Bag();
  const COL = [0xe9dcc0, 0xd9c79c, 0xc9d3cc, 0xdcc3ae, 0xb9c6cf, 0xe6e0d2, 0xcfd2b4, 0xd8b99a], MAR = 0xf4efe3, OSC = 0x56616a, PTA = [0x5a3a26, 0x3d4a3c, 0x6b2f25, 0x46382c];
  // --- casas: planta real por lote; frente al paseo con corredor
  const A = [], fondo = [];
  for (const b of CD.bld) { const xs = b.p.map(q => q[0]), zs = b.p.map(q => q[1]), o = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), f: b.f, s: b.s };
    if (o.z1 < 40 || o.z0 > 420 || o.x1 < -90 || o.x0 > 190) continue; const O = o.x1 > 26.5 && o.x1 < 32, E = o.x0 > 43 && o.x0 < 48.5;
    if ((O || E) && b.s !== 'res' && o.z1 - o.z0 > 4 && o.z0 > 58) { o.d = O ? 1 : -1; A.push(o); } else if (o.x1 < 27 || o.x0 > 48) fondo.push(o); }
  A.sort((a, b) => a.z0 - b.z0);
  for (const s of [1, -1]) { let end = -1e9; for (const h of A.filter(q => q.d === s)) { h.z0 = Math.max(h.z0, end + .12); end = Math.max(end, h.z1); } }
  for (const h of A) if (h.z1 - h.z0 > 3) casa(h);
  function casa(h) {
    const s = h.d, W = h.z1 - h.z0, zc = (h.z0 + h.z1) / 2, xf = s > 0 ? h.x1 : h.x0, dep = Math.min(14, h.x1 - h.x0), k = h1(Math.round(zc), s), y0 = G(xf + s * 1.5, zc) + .32, F = Math.max(1, Math.min(2, h.f)), H = 4.1, C = COL[Math.floor(h1(Math.round(zc), s + 5) * COL.length)], tipo = k < .55 ? 0 : k < .82 ? 1 : 2, cor = 2, far = zc < 80 || zc > 300;
    const X = d => xf - s * d; // d = metros hacia adentro desde el frente
    base.add(BOX, M(X(dep / 2), y0 - .4, zc, dep, .8, W - .06), 0x9a8d78);
    for (let f = 0; f < F; f++) {
      const y = y0 + f * H, rec = tipo === 1 && f === 1 ? .1 : cor;
      muro.add(BOX, M(X(rec + (dep - rec) / 2), y + H / 2, zc, dep - rec, H, W - .1), C);
      const n = Math.max(2, Math.round(W / 2.7)), pd = f === 0 ? Math.floor(n / 2) : -1;
      for (let i = 0; i < n; i++) { const z = h.z0 + (i + .5) * W / n, door = i === pd, wh = door ? 3 : 2.5, wy = door ? y + 1.5 : y + (f && tipo !== 1 ? 1.45 : 1.75);
        pin.add(BOX, M(X(rec - .04), wy, z, .1, wh + .3, 1.42), MAR); pin.add(BOX, M(X(rec - .08), wy, z, .1, wh, 1.1), door ? PTA[Math.floor(k * 97) % 4] : OSC); pin.add(BOX, M(X(rec - .1), wy + wh / 2 + .24, z, .24, .16, 1.7), MAR);
        if (!door) { pin.add(BOX, M(X(rec - .13), wy, z, .06, wh, .06), MAR); for (const q of [-.25, .25]) pin.add(BOX, M(X(rec - .13), wy + q * wh, z, .06, .05, 1.1), MAR); } else for (const q of [-.27, .27]) for (const v of [-.7, .55]) pin.add(BOX, M(X(rec - .14), wy + v, z + q, .05, 1, .38), 0x7a5a40); }
      if (rec === cor) { // corredor: piso de tablas, pilares y baranda
        pin.add(BOX, M(X(cor / 2 - .05), y - .06, zc, cor + .1, .16, W), f ? MAR : 0x8a6f50); const m = Math.max(2, Math.round(W / 2.9));
        for (let i = 0; i <= m; i++) { const z = h.z0 + .2 + (W - .4) * i / m; pin.add(CYL, M(X(.14), y + H / 2, z, .2, H - .3, .2), MAR); pin.add(BOX, M(X(.14), y + .22, z, .34, .4, .34), MAR); pin.add(BOX, M(X(.14), y + H - .32, z, .36, .16, .36), MAR); }
        if (!far || f) { const z0 = h.z0 + .3, z1 = h.z1 - .3; for (const [a, b] of f ? [[z0, z1]] : [[z0, h.z0 + (Math.floor(n / 2)) * W / n], [h.z0 + (Math.floor(n / 2) + 1) * W / n, z1]]) { const l = b - a; if (l < .5) continue; pin.add(BOX, M(X(.14), y + .98, (a + b) / 2, .13, .08, l), MAR); pin.add(BOX, M(X(.14), y + .2, (a + b) / 2, .1, .07, l), MAR); const c = Math.floor(l / (far ? .5 : .24)); for (let i = 0; i <= c; i++) pin.add(BOX, M(X(.14), y + .58, a + l * i / c, .055, .72, .055), MAR); } }
        for (const z of [h.z0 + .06, h.z1 - .06]) muro.add(BOX, M(X(cor / 2 + .15), y + H / 2, z, cor - .3, H, .1), C);
      }
      pin.add(BOX, M(X(cor / 2 - .1), y + H - .12, zc, cor + .35, .24, W + .04), MAR);
    }
    const yt = y0 + F * H; pin.add(BOX, M(X(.02), yt + .12, zc, .5, .22, W + .06), MAR); base.add(BOX, M(X(dep / 2), yt + .05, zc, dep, .12, W - .1), 0x8f7f66);
    if (tipo === 2) { pin.add(CYL.clone().scale(1, 1, 1), M(X(.1), yt + .2, zc, Math.min(4.6, W * .6), .3, Math.min(4.6, W * .6) * .55, 0, 0, Math.PI / 2), MAR); }
    // azotea: antepecho y terraza sombreada (documentadas en la postal de 1910; cuáles casas la tenían es estimado)
    if (h1(Math.round(zc), 21) < .7 && !far) { const n = Math.max(2, Math.round(W / 2.6)), d1 = Math.min(6, dep - 1); for (const d of [.5, d1]) for (let i = 0; i <= n; i++) pin.add(BOX, M(X(d), yt + 1.35, h.z0 + .4 + (W - .8) * i / n, .12, 2.5, .12), MAR); for (const d of [.5, d1]) pin.add(BOX, M(X(d), yt + 2.6, zc, .14, .16, W - .5), MAR); const c = Math.floor((d1 - .2) / .3); for (let i = 0; i <= c; i++) pin.add(BOX, M(X(.4 + i * .3), yt + 2.74, zc, .17, .06, W - .3), 0xb39a74); pin.add(BOX, M(X(.5), yt + 1, zc, .08, .08, W - .8), MAR); for (let i = 0; i <= W / .3; i++) pin.add(BOX, M(X(.5), yt + .6, h.z0 + .4 + (W - .8) * i / Math.floor(W / .3 + 1), .045, .8, .045), MAR); }
    else pin.add(BOX, M(X(.1), yt + .5, zc, .16, .8, W), MAR);
  }
  // cierros de madera entre casas, menos donde cruza una calle
  for (const s of [1, -1]) { const q = A.filter(h => h.d === s); for (let i = 1; i < q.length; i++) { const a = q[i - 1].z1, b = q[i].z0, m = (a + b) / 2, x = s > 0 ? 29 : 46; if (b - a < .4 || b - a > 26) continue; const cruza = [66, s > 0 ? 94 : 99, s > 0 ? 163 : 171, 248, 362]; const pie = cruza.some(z => Math.abs(z - m) < (b - a) / 2 + 2); if (pie && b - a > 5) continue; muro.add(BOX, M(x, G(x, m) + 1.3, m, .12, 2.6, b - a), 0xb7a27c); } }
  // casas de segunda línea: volúmenes bajos, solo como fondo
  for (const o of fondo) { const x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2, f = o.f > 1 ? 2 : 1; if (Math.abs(x - 37) > 125) continue; const H = 3.8 * f + .5; muro.add(BOX, M(x, G(x, z) + H / 2 - .4, z, o.x1 - o.x0, H + .8, o.z1 - o.z0), COL[Math.floor(h1(x, z) * COL.length)]); base.add(BOX, M(x, G(x, z) + H + .02, z, o.x1 - o.x0, .06, o.z1 - o.z0), 0x8f7f66); }
  // Torre del Reloj al fondo norte (1878, documentada; forma simplificada)
  { const x = 9, z = 17, y = G(x, z), B = 0xf3efe6; pin.add(BOX, M(x, y + 1, z, 7.4, 2, 7.4), 0xd8d0bf); for (const a of [-1, 1]) for (const b of [-1, 1]) pin.add(BOX, M(x + a * 2.5, y + 5, z + b * 2.5, 1.3, 7, 1.3), B); pin.add(BOX, M(x, y + 9, z, 7, 1.2, 7), B); pin.add(BOX, M(x, y + 12.5, z, 4.6, 6, 4.6), B); pin.add(BOX, M(x, y + 15.8, z, 5.6, .6, 5.6), B); pin.add(BOX, M(x, y + 18.4, z, 3.2, 4.8, 3.2), B); for (const [dx, dz, r] of [[0, 1.65, 0], [1.65, 0, 1.5708]]) for (const s of [-1, 1]) pin.add(CYL, M(x + dx * s, y + 18.8, z + dz * s, 2, .12, 2, 1.5708, 0, r), 0x2b2a28); pin.add(CONE, M(x, y + 22.6, z, 3.6, 3.6, 3.6), 0x5b5348); }
  // rieles, durmientes y faroles
  const PASO = 3; for (let z = 58; z < 400; z += PASO) { const xa = axis(z), xb = axis(z + PASO), ya = G(xa, z), yb = G(xb, z + PASO), l = Math.hypot(PASO, xb - xa, yb - ya), rx = -Math.asin((yb - ya) / l), ry = Math.atan2(xb - xa, PASO); for (const s of [-.55, .55]) pin.add(BOX, M((xa + xb) / 2 + s, (ya + yb) / 2 + .09, z + PASO / 2, .06, .1, l + .05, rx, ry), 0x6b6660); if (z > 90 && z < 275) for (let i = 0; i < 4; i++) { const t = (i + .5) / 4; pin.add(BOX, M(xa + (xb - xa) * t, ya + (yb - ya) * t + .03, z + PASO * t, 1.6, .05, .19), 0x8f7d62); } }
  const luz = [], bul = topes();
  // lo que hoy ocupa lugar en el paseo (postes, bancas, el carro del Kine) sigue siendo sólido: aquí se ve como farol o carga
  for (const t of bul) { if (Math.max(t.w, t.l) < .95) continue; const y = G(t.x, t.z); for (let i = 0, a = Math.max(1, Math.round(t.w / .7)); i < a; i++) for (let j = 0, b = Math.max(1, Math.round(t.l / .7)); j < b; j++) { const H = h1(i + t.x, j + t.z) < .4 ? 1.25 : .68, x = t.x + (i - (a - 1) / 2) * .7, z = t.z + (j - (b - 1) / 2) * .7; pin.add(BOX, M(x, y + H / 2, z, .64, H, .64), 0x8d7c66); pin.add(BOX, M(x, y + H * .5, z, .67, .07, .67), 0x5f5244); pin.add(BOX, M(x, y + H - .04, z, .67, .07, .67), 0x5f5244); } }
  const pos = bul.filter(t => Math.max(t.w, t.l) < .95).map(t => [t.x, t.z]); for (let z = 78, i = 0; z < 380; z += 24, i++) if (z < Z0 || z > Z1) pos.push([axis(z) + (i % 2 ? 6.6 : -6.4), z]);
  for (const [x, z] of pos) { const y = G(x, z); pin.add(CYL, M(x, y + 1.75, z, .12, 3.5, .12), 0x23302a); pin.add(CYL, M(x, y + .3, z, .3, .6, .3), 0x23302a); pin.add(BOX, M(x, y + 3.45, z, .8, .05, .05), 0x23302a); pin.add(CONE, M(x, y + 4.25, z, .5, .3, .5), 0x23302a); luz.push([x, y + 3.85, z]); }
  // suelo de tierra y veredas de tabla, calcados del nivel de hoy para que nadie flote
  const sue = suelo();
  const mW = new THREE.MeshLambertMaterial({ vertexColors: true, map: tablas() }), mP = new THREE.MeshLambertMaterial({ vertexColors: true });
  grp.add(muro.mesh(mW), pin.mesh(mP), base.mesh(mP), sue, cerros());
  const lg = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .11, .46, 6), new THREE.MeshBasicMaterial({ color: 0xffe3a8 }), luz.length); luz.forEach((p, i) => lg.setMatrixAt(i, M(...p))); lg.computeBoundingSphere(); grp.add(lg);
  tram = tranvia(); grp.add(tram.g); for (let i = 0; i < 14; i++) { const p = persona(i); gente.push(p); grp.add(p.g); }
  scene.add(grp); grp.traverse(o => o.layers.set(L));
}
// busca obstáculos invisibles del paseo actual y los agrupa
function topes() { const S = .3, hit = new Map(), out = []; for (let i = 0, z = Z0 - 1; z <= Z1 + 1; z += S, i++) for (let j = -24; j <= 24; j++) { const p = { x: axis(z) + j * S, z, y: G(axis(z), z) }, x = p.x; SB.collide(p, .05); if (Math.hypot(p.x - x, p.z - z) > .001) hit.set(i + ',' + j, [x, z]); }
  while (hit.size) { const st = [hit.keys().next().value], c = []; while (st.length) { const k = st.pop(), v = hit.get(k); if (!v) continue; hit.delete(k); c.push(v); const [i, j] = k.split(',').map(Number); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) st.push((i + a) + ',' + (j + b)); } const X = c.map(q => q[0]), Z = c.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0 + S * .5, l: z1 - z0 + S * .5 }); } return out; }
function suelo() { const xs = [], zs = []; for (let x = -100; x < 20; x += 12) xs.push(x); for (let x = 20; x <= 56; x += 1) xs.push(x); for (let x = 66; x <= 200; x += 12) xs.push(x); for (let z = 30; z <= 430; z += 2) zs.push(z); const p = [], u = [], c = [], id = [], K = new THREE.Color();
  for (const z of zs) for (const x of xs) { const d = Math.abs(x - axis(z)), ver = d > 6.9 && d < 9.6; p.push(x, G(x, z) + (d < 9.6 ? .035 : 0), z); u.push(x / 5, z / 5); K.set(ver ? 0xd8c8ac : 0xf0e2c8); const v = .9 + h1(Math.round(x), z) * .12 - (Math.abs(d - 3) < .8 ? .1 : 0); c.push(K.r * v, K.g * v * 1.1, K.b * v * 1.38); }
  const n = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; id.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals();
  const T = new THREE.TextureLoader(), s = SB.TOUCH ? '_s' : '', tx = (f, srgb) => { const t = T.load('tex/' + f + s + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: tx('arena_c', true) })); m.receiveShadow = true; return m; }
// terreno lejano y cerros del oriente, con las alturas reales que ya usa el juego
function cerros() { const g = new THREE.PlaneGeometry(4600, 4600, 92, 92); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 1500, z = p.getZ(i) + 300, near = x > -110 && x < 215 && z > 10 && z < 450; p.setXYZ(i, x, SB.terrainH(x, z) - (near ? 14 : .5), z); } g.computeVertexNormals(); g.computeBoundingSphere(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xa39c90 })); }
// tranvía a caballo («carro de sangre»); forma y colores estimados
function tranvia() { const b = new Bag(), V = 0x5a2f22, C = 0xe5d6ae, N = 0x2c2a27; b.add(BOX, M(0, .62, 0, 1.9, .18, 5), N); for (const s of [-1, 1]) { b.add(BOX, M(s * .93, 1.05, 0, .07, .75, 4), V); b.add(BOX, M(s * .97, 1.1, 0, .03, .3, 3.6), C); for (let i = 0; i <= 5; i++) b.add(BOX, M(s * .93, 1.95, -2 + i * .8, .07, 1.2, .08), C); for (const z of [-1.2, 1.2]) b.add(CYL, M(s * .55, .36, z, .72, .1, .72, 0, 0, Math.PI / 2), N); } b.add(BOX, M(0, 2.62, 0, 2.2, .12, 5.4), C); b.add(BOX, M(0, 2.78, 0, 1.3, .22, 4.4), V); for (let i = 0; i < 4; i++) { b.add(BOX, M(0, 1.02, -1.5 + i, 1.6, .07, .42), 0x8a7660); b.add(BOX, M(0, 1.3, -1.7 + i, 1.6, .5, .05), 0x8a7660); }
  const c = 0x4d4038; b.add(SPH, M(0, 1.25, 4.4, .62, .72, 1.75), c); b.add(CYL, M(0, 1.72, 5.35, .32, .95, .36, .75), c); b.add(SPH, M(0, 2.12, 5.85, .27, .32, .7, .55), c); b.add(BOX, M(0, 1.85, 5.2, .07, .7, .2, .75), 0x2a1c14); b.add(CYL, M(0, 1.05, 3.5, .1, .8, .1, .25), 0x2a1c14); for (const s of [-1, 1]) b.add(BOX, M(s * .42, .95, 3.7, .05, .06, 2.6), 0x4b3522);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), g = new THREE.Group(); g.add(b.mesh(mat)); const legs = []; for (const [x, z] of [[-.18, 3.85], [.18, 3.85], [-.18, 5], [.18, 5]]) { const q = new Bag(); q.add(CYL, M(0, -.5, 0, .13, 1, .13), c); const m = q.mesh(mat); m.position.set(x, 1.05, z); g.add(m); legs.push(m); } return { g, legs, z: 130, d: 1, w: 0 }; }
function persona(i) { const lady = i % 2 === 1, b = new Bag(), T = [0x3a3632, 0x5a4a3a, 0x4a5058, 0x6b5c4a][i % 4], V = [0xd8cdb8, 0x7d8f9a, 0xa8887a, 0x8c8a6a][(i >> 1) % 4], S = [0xc89a78, 0xa87450, 0xd8ae8c][i % 3], g = new THREE.Group(), mat = persona.m ||= new THREE.MeshLambertMaterial({ vertexColors: true });
  if (lady) { b.add(new THREE.LatheGeometry([[.4, 0], [.36, .2], [.25, .6], [.17, .98], [.15, 1.08], [.2, 1.3], [.19, 1.42], [.06, 1.5]].map(q => new THREE.Vector2(...q)), 14), M(0, .03, 0), V); b.add(CYL, M(0, 1.74, 0, .6, .035, .6), 0xe8dfc8); b.add(CYL, M(0, 1.8, 0, .28, .13, .28), 0xe8dfc8); }
  else { b.add(new THREE.LatheGeometry([[.21, .78], [.19, 1.05], [.23, 1.35], [.2, 1.46], [.06, 1.52]].map(q => new THREE.Vector2(...q)), 14), M(0, 0, 0, 1, 1, .75), T); b.add(CYL, M(0, 1.77, 0, .38, .03, .38), 0xd9c79a); b.add(CYL, M(0, 1.83, 0, .23, .12, .23), 0xd9c79a); b.add(BOX, M(0, 1.35, .15, .12, .22, .04), 0xf0eadc); }
  b.add(SPH, M(0, 1.63, 0, .19, .25, .21), S); b.add(CYL, M(0, 1.5, 0, .1, .12, .1), S); g.add(b.mesh(mat)); const parts = [];
  for (const s of [-1, 1]) { const a = new Bag(); a.add(CYL, M(0, -.29, 0, .09, .58, .09), lady ? V : T); a.add(SPH, M(0, -.6, 0, .09, .11, .09), S); const m = a.mesh(mat); m.position.set(s * .25, 1.38, 0); m.rotation.z = s * .1; g.add(m); parts.push([m, s]); if (!lady) { const l = new Bag(); l.add(CYL, M(0, -.4, 0, .15, .8, .15), T); l.add(BOX, M(0, -.8, .05, .11, .08, .27), 0x1f1b18); const q = l.mesh(mat); q.position.set(s * .1, .84, 0); g.add(q); parts.push([q, -s]); } }
  const lado = i % 4 < 2 ? 1 : -1, k = h1(i, 77); return { g, parts, z: 112 + k * 136, d: h1(i, 5) > .5 ? 1 : -1, off: lado * (3.4 + h1(i, 6) * 4), v: .8 + h1(i, 8) * .45, quieto: i % 5 === 0, t: k * 9 }; }

// ---------- cambio de época ----------
const css = document.createElement('style'); css.textContent = `#tpo{position:fixed;left:50%;top:max(70px,13%);transform:translateX(-50%);display:none;pointer-events:auto;font:600 17px "Barlow Condensed",sans-serif;background:rgba(20,18,15,.78);border-radius:24px;padding:4px;gap:2px;z-index:26}#tpo button{all:unset;box-sizing:border-box;min-width:72px;min-height:44px;line-height:44px;text-align:center;padding:0 16px;border-radius:20px;color:#efe7d6;cursor:pointer}#tpo button.on{background:#efe3c6;color:#2a2119}#tpo button:focus-visible{outline:2px solid #fff}
#tpoI{position:fixed;right:max(12px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);width:min(320px,42vw);max-height:62vh;overflow:auto;display:none;pointer-events:auto;background:rgba(241,234,217,.96);color:#2a2119;border-radius:4px;padding:14px 16px;font:500 16px/1.35 "Barlow Condensed",sans-serif;z-index:27}#tpoI b{font-weight:700}#tpoI h3{margin:0 0 6px;font:400 21px Anton,Impact,sans-serif}#tpoI p{margin:0 0 8px}#tpoI a{color:#7a3b1e;font-weight:700}#tpoF{position:fixed;inset:0;background:#d9c39a;opacity:0;pointer-events:none;transition:opacity .28s;z-index:25}#tpoV{position:absolute;inset:0;pointer-events:none;display:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(70,45,20,.34));z-index:1}`; document.head.appendChild(css);
const hud = document.getElementById('hud'), el = (id, h = '', en = document.body) => { const e = document.createElement('div'); e.id = id; e.innerHTML = h; en.appendChild(e); return e; }; // los botones van sobre la zona táctil, que tapa el HUD
const vig = el('tpoV', '', hud), fl = el('tpoF'), bar = el('tpo', '<button data-e="0" class="on">HOY</button><button data-e="1">1910</button><button data-e="i" aria-label="Qué es real y qué es estimado">¿Qué es real?</button>');
const info = el('tpoI', `<h3>Baquedano, hacia 1910</h3><p><b>Documentado:</b> casonas de pino oregón con corredores y terrazas sombreadas, y la línea del tranvía al centro. Así las describe la ficha de una postal de Carlos Brandt fechada en 1910. Los tranvías eran tirados por caballos.</p><p><b>Real, pero de hoy:</b> el lugar y la planta de cada casa.</p><p><b>Estimado:</b> colores, altura, detalle de cada fachada, suelo, faroles, ropa y personas.</p><p><a href="${FICHA}" target="_blank" rel="noopener">Ver la postal en la Biblioteca Nacional</a></p>`);
addEventListener('keydown', e => { if (e.code === 'KeyU' && near && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName)) cambiar(!on); });
let tDir = 0, on = false, busy = false, near = false, avisoT = 0, tr0 = false, dj0 = false;
const stop = e => e.stopPropagation(); for (const e of [bar, info]) for (const k of ['pointerdown', 'touchstart', 'mousedown', 'wheel']) e.addEventListener(k, stop, { passive: true });
bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e === 'i') { info.style.display = info.style.display === 'block' ? 'none' : 'block'; return; } cambiar(b.dataset.e === '1'); });
info.addEventListener('click', e => { if (e.target.tagName !== 'A') info.style.display = 'none'; });
// lo que se ve en ambas épocas: luces, cielo, mar y el protagonista
function comunes() { for (const o of scene.children) if (o.isLight || (o.isMesh && o.material && o.material.isShaderMaterial)) o.layers.enable(L); const R = SB.nico; R.root.traverse(o => o.layers.enable(L)); if (R.h && R.h.g) R.h.g.traverse(o => o.layers.enable(L)); }
async function cambiar(a, ya) { if (busy || a === on) return; if (a && P.car) return; busy = true; if (!ya) { fl.style.opacity = 1; await new Promise(r => setTimeout(r, 300)); }
  try { if (a && !built) build(); on = a; if (a) { tr0 = SB.noTraffic; SB.noTraffic = true; dj0 = SB.dojoBusy; SB.dojoBusy = true; comunes(); camera.layers.set(L); } else { SB.noTraffic = tr0; SB.dojoBusy = dj0; camera.layers.set(0); info.style.display = 'none'; } vig.style.display = a ? 'block' : 'none'; bar.querySelectorAll('[data-e="0"],[data-e="1"]').forEach(b => b.classList.toggle('on', (b.dataset.e === '1') === a)); if (a) SB.showZone('Baquedano, 1910', 'Reconstrucción: toca «¿Qué es real?»'); } finally { fl.style.opacity = 0; busy = false; } }
let directo = !!window.SB_TIEMPO_DIRECTO; // solo en la copia de prueba: la partida parte en el tramo
SB.HOOKS.world.push((dt, t, px, pz) => {
  if (!SB.started) return; if (directo && (tDir += dt) > 1.2) { directo = false; if (!P.car) SB.respawn(36.5, 200, Math.PI); return; } const d = Math.abs(px - axis(Math.max(60, Math.min(400, pz)))), n = !P.car && d < 11 && pz > Z0 - 4 && pz < Z1 + 4; if (n !== near) { near = n; bar.style.display = n ? 'flex' : 'none'; if (!n) info.style.display = 'none'; }
  if (!on) return; if (P.car || pz < Z0 - 12 || pz > Z1 + 12 || d > 20) { cambiar(false, true); return; }
  // el tramo termina aquí por ahora: se frena en el borde en vez de salir a una ciudad que no existe
  const z = Math.max(Z0, Math.min(Z1, P.z)), x = Math.max(axis(P.z) - 7.6, Math.min(axis(P.z) + 7.4, P.x)); if (z !== P.z && t > avisoT) { avisoT = t + 8; SB.showZone('Hasta aquí llega 1910', 'Por ahora es un solo tramo'); } P.z = z; P.x = x;
  comT -= dt; if (comT < 0) { comT = 1; comunes(); }
  const T = tram; if (T.w > 0) T.w -= dt; else { T.z += T.d * 2.3 * dt; if (T.z > 330 || T.z < 82) { T.d *= -1; T.w = 3; T.z = Math.max(82, Math.min(330, T.z)); } } const tx = axis(T.z), ad = Math.hypot(P.x - tx, P.z - (T.z + T.d * 3)); if (ad < 4.6 && T.w < .3) T.w = .4; T.g.position.set(tx, G(tx, T.z) + .1, T.z); T.g.rotation.y = T.d > 0 ? 0 : Math.PI; T.legs.forEach((l, i) => l.rotation.x = T.w > 0 ? 0 : Math.sin(t * 6 + (i === 0 || i === 3 ? 0 : Math.PI)) * .42);
  for (const q of gente) { const X = axis(q.z) + q.off; if (!q.quieto) { q.z += q.d * q.v * dt; if (q.z > 262 || q.z < 98) q.d *= -1; } const near = Math.hypot(P.x - X, P.z - q.z) < 2.2, w = q.quieto || near ? 0 : 1; q.g.position.set(X, G(X, q.z) + .04, q.z); q.g.rotation.y = q.quieto || near ? Math.atan2(P.x - X, P.z - q.z) : q.d > 0 ? 0 : Math.PI; if (near && !q.quieto) q.z -= q.d * q.v * dt; const s = Math.sin((t + q.t) * q.v * 5.4) * .5 * w; for (const [m, k] of q.parts) m.rotation.x = s * k; }
});
let comT = 0;
SB.HOOKS.interact.unshift(() => on); // en 1910 no se abren tiendas ni conversaciones de hoy; tampoco se pelea (dojoBusy)
SB.tiempo = { v: '0.1', cambiar, get on() { return on; }, topes, get grp() { return grp; }, axis, Z0, Z1 };
dispatchEvent(new Event('sb-tiempo'));
