// STYLE.BOLT: Iquique · calle.js 1.3 (beta 15.15) · POSTES, CABLES Y SITIOS ERIAZOS
// Lo que hace que una calle chilena se vea como tal: postes de hormigón con crucetas, transformadores y cables colgando,
// y sitios vacíos cerrados con pandereta, zinc o malla en vez de explanadas lisas. Todo procedural y por cuadrantes.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.street && SB.mapRoads.length) r(); else setTimeout(w, 200); }; w(); });
const { THREE } = SB, BAJA = SB.Q === 'baja';
let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
const TILE = 200, tiles = new Map();
const tile = (x, z) => { const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = i + ',' + j; let t = tiles.get(k); if (!t) tiles.set(k, t = { x: (i + .5) * TILE, z: (j + .5) * TILE, pole: [], trafo: [], cable: [], wall: [], ims: [] }); return t; };
const RT = SB.roadTopAt;
function road(x, z, m = 0) { const c = RT.g.get(Math.floor(x / 16) * 8192 + Math.floor(z / 16)); if (!c) return false; for (const q of c) { if (q[5] < 2) continue; const px = x - q[0], pz = z - q[1], t = px * q[2] + pz * q[3]; if (t > -m && t < q[4] + m && Math.abs(pz * q[2] - px * q[3]) < q[5] + m) return true; } return false; }
const poi = (x, z, d) => (SB.POIS || []).some(p => Math.hypot(p.x - x, p.z - z) < d) || Math.hypot(SB.GYM.x - x, SB.GYM.z - z) < 60 || Object.values(SB.RESV).some(p => Math.hypot(p[0] - x, p[1] - z) < 48);

// ---------- geometría con color por vértice ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const M = (x, y, z, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(1, 1, 1));
function fuse(parts) { const P = [], N = [], C = [], c = new THREE.Color(); for (const [g0, col, m] of parts) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(col); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .5 });
const HP = 9.4, cy = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// cruceta a lo ancho de la calle (eje x local), cables corren en z local
const POLE = fuse([[cy(.1, .17, HP, 8), 0x8d8a83, M(0, HP / 2, 0)], [bx(2.1, .11, .1), 0x4d463d, M(0, HP - .35, .12)], [bx(1.3, .09, .09), 0x4d463d, M(0, HP - 1.5, .12)],
  ...[-.95, -.35, .95].map(x => [cy(.035, .05, .16, 6), 0x6b3a2a, M(x, HP - .2, .12)]), [bx(.24, .34, .16), 0xb9bcbd, M(0, 2.0, .2)], [cy(.02, .02, 5, 5), 0x3a3a3a, M(.13, 4.4, .1)]]);
const TRAFO = fuse([[cy(.3, .3, .85, 12), 0x7f8886, M(0, HP - 2.7, .5)], [cy(.32, .32, .05, 12), 0x5b6260, M(0, HP - 2.25, .5)], [bx(.7, .07, .5), 0x4d463d, M(0, HP - 3.2, .35)], ...[-.12, .12].map(x => [cy(.03, .045, .2, 6), 0x6b3a2a, M(x, HP - 2.12, .5)])]);
// cables: [desvío lateral, altura, comba]
const WIRES = [[-.95, HP - .12, .55], [-.35, HP - .12, .6], [.95, HP - .12, .5], [-.5, HP - 1.42, .75], [.5, HP - 1.42, .7], [.16, 6.1, .95], [.2, 5.8, 1.15]];

// ---------- postes ----------
let nP = 0;
const Z = { x0: -420, x1: 1500, z0: -900, z1: 4700 };
for (const r of SB.mapRoads) {
  if (r.kind !== 'street' && r.kind !== 'cen' && r.kind !== undefined && r.kind !== 'car') continue; if (/Baquedano|Parque|Pasaje/.test(r.name || '') || r.w < 6) continue;
  const side = (r.pts[0][0] + r.pts[0][1]) % 200 > 100 ? 1 : -1, off = r.w / 2 + 1.05; let acc = 20, prev = null;
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    while (acc < l) {
      let put = null;
      for (const s of [0, 5, -5, 9]) { const x = a[0] + dx * (acc + s) - dz * off * side, z = a[1] + dz * (acc + s) + dx * off * side; if (x < Z.x0 || x > Z.x1 || z < Z.z0 || z > Z.z1 || road(x, z, .3) || poi(x, z, 7) || SB.collide({ x, z }, .5)) continue; put = [x, z]; break; }
      acc += 34;
      if (!put) { if (prev && ++prev.miss > 1) prev = null; continue; }
      const [x, z] = put, y = SB.groundAt(x, z), ry = Math.atan2(dx, dz), t = tile(x, z), cur = { x, y, z, ry, miss: 0 };
      const P = [x, y, z, ry]; P.col = SB.addColC(x, z, .4, .4); t.pole.push(P); nP++; if (rnd() < .16) t.trafo.push([x, y, z, ry]);
      if (prev && Math.hypot(prev.x - x, prev.z - z) < 85) for (const [o, h, sag] of WIRES) { // catenaria aproximada
        const A = [prev.x + Math.cos(prev.ry) * o, prev.y + h, prev.z - Math.sin(prev.ry) * o], B = [x + Math.cos(ry) * o, y + h, z - Math.sin(ry) * o]; let p = A; const n = 7;
        for (let k = 1; k <= n; k++) { const u = k / n, q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - sag * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u]; t.cable.push(...p, ...q); p = q; } }
      if (rnd() < .5) { // acometida a la casa más cercana, cruzando hacia la vereda
        const nx = -dz * side, nz = dx * side; for (let d = 3; d < 9; d++) if (SB.collide({ x: x + nx * d, z: z + nz * d }, .2)) { const s = rr(-5, 5), B = [x + nx * d + dx * s, y + rr(3.4, 5), z + nz * d + dz * s]; let p = [x, y + 6, z]; for (let k = 1; k <= 5; k++) { const u = k / 5, q = [x + (B[0] - x) * u, y + 6 + (B[1] - y - 6) * u - 1.2 * u * (1 - u), z + (B[2] - z) * u]; t.cable.push(...p, ...q); p = q; } break; } }
      prev = cur;
    }
    acc -= l;
  }
}

// ---------- cierres de sitios eriazos del centro real y tierra adentro ----------
let nW = 0; const dirt = { P: [], n: 0 };
const CEN = SB.centro && SB.centro.blocks.length ? SB.centro : null;
const TIPOS = [{ h: 2.1, c: [0xb8b0a2, 0xa8a093] }, { h: 2.2, c: [0x8d9499, 0x8a6a55] }, { h: 2.3, c: [0xd9cdb6, 0xc7a98a, 0x9fb0b4, 0xb7c0a8] }]; // pandereta, zinc, muro pintado
// 1.1: sin cierres delante de plazas, canchas ni hitos (catedral, estación, cementerio, estadio)
const pip = (x, z, p) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
const ABI = [...((window.SB_CENTRO_DATA || {}).green || []).filter(g => g.t === 'grass').map(g => [g.p, 3]), ...(SB.zonas || []).flatMap(q => [...Object.values(q.lm || {}).map(p => [p, 16]), ...(q.libre || []).map(p => [p, 4])])].map(([p, m]) => [p, m, Math.min(...p.map(v => v[0])) - m, Math.max(...p.map(v => v[0])) + m, Math.min(...p.map(v => v[1])) - m, Math.max(...p.map(v => v[1])) + m]);
const abierto = (x, z) => ABI.some(([p, m, a, b, c, d]) => { if (x < a || x > b || z < c || z > d) return false; if (pip(x, z, p)) return true; for (let i = 0; i < 8; i++) if (pip(x + Math.cos(i * .785) * m, z + Math.sin(i * .785) * m, p)) return true; return false; });
// 1.2: el frente del Paseo Baquedano y de la plaza lo cierran baquedano.js y plaza.js
const EJE = (window.SB_BAQ || {}).eje || [], enBaq = (x, z) => { if (z > -90 && z < 130 && x > -50 && x < 60) return true; if (!EJE.length || z < 50 || z > 925) return false; for (let i = 1; i < EJE.length; i++) if (z <= EJE[i][1] || i === EJE.length - 1) { const a = EJE[i - 1], b = EJE[i], u = (z - a[1]) / (b[1] - a[1] || 1); return Math.abs(x - a[0] - (b[0] - a[0]) * u) < 24; } return false; };
if (CEN) for (const b of CEN.blocks) {
  if (b.flat || (b.t && b.t !== 'b' && b.t !== 'block' && /plaza|park|beach|green/.test(b.t))) continue; const p = b.p, n = p.length; let A = 0; for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; A += p[i][0] * q[1] - q[0] * p[i][1]; } const sg = A > 0 ? 1 : -1;
  // contorno hacia adentro (ancho de vereda) sobre los vértices de esquina
  const ins = 3.3; let run = 0, tipo = pick(TIPOS), col = pick(tipo.c);
  for (let i = 0; i < n; i++) {
    const a = p[i], c = p[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 1.5) continue; const dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, nx = -dz * sg, nz = dx * sg, k = Math.max(1, Math.round(l / 4)), w = l / k;
    for (let s = 0; s < k; s++) {
      const u = (s + .5) * w, x = a[0] + dx * u + nx * ins, z = a[1] + dz * u + nz * ins; let ok = !enBaq(x, z) && !road(x, z, 1.2) && !abierto(x, z) && !poi(x, z, 16) && Math.hypot(x, z) > 62 && Math.hypot(x - 32.6, z - 132) > 26;
      for (const d of [0, 1.6, 3.4]) if (ok && SB.collide({ x: x + nx * d, z: z + nz * d }, 1.3)) ok = false;
      if (!ok || (++run % 9) === 5) { if (!ok) { run = 0; if (rnd() < .5) { tipo = pick(TIPOS); col = pick(tipo.c); } } continue; }
      const y = SB.terrainH(x, z) + .3; const P = [x, y, z, Math.atan2(dx, dz), w + .05, tipo.h, col, TIPOS.indexOf(tipo)]; P.col = SB.addColC(x, z, Math.abs(dx) * w + .25, Math.abs(dz) * w + .25); tile(x, z).wall.push(P); nW++;
    }
  }
  // tierra: polígono encogido, solo donde queda dentro de la manzana
  const q = p.map((v, i) => { const a = p[(i - 1 + n) % n], c = p[(i + 1) % n]; let x1 = v[0] - a[0], z1 = v[1] - a[1], x2 = c[0] - v[0], z2 = c[1] - v[1]; const l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1; let mx = -(z1 / l1 + z2 / l2) * sg, mz = (x1 / l1 + x2 / l2) * sg; const l = Math.hypot(mx, mz) || 1, co = Math.max(.5, l / 2); return [v[0] + mx / l * ins / co, v[1] + mz / l * ins / co]; });
  let A2 = 0; for (let i = 0; i < n; i++) { const v = q[(i + 1) % n]; A2 += q[i][0] * v[1] - v[0] * q[i][1]; } if (A2 * sg < 300) continue;
  try { for (const t of THREE.ShapeUtils.triangulateShape(q.map(v => new THREE.Vector2(v[0], v[1])), [])) { const T = [q[t[0]], q[t[1]], q[t[2]]]; if ((T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]) > 0) T.reverse(); for (const v of T) dirt.P.push(v[0], SB.terrainH(v[0], v[1]) + .325, v[1]); } } catch (e) { /* manzana con forma rara: queda pavimentada */ }
}

// ---------- mallas ----------
const o = new THREE.Object3D(), c = new THREE.Color();
const inst = (geo, mat, L, scale) => { const im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.set(0, a[3], 0); if (scale) { o.scale.set(1, a[5], a[4]); im.setColorAt(i, c.set(a[6])); } else o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); a.im = im; a.i = i; }); im.computeBoundingSphere(); im.castShadow = !BAJA; im.receiveShadow = true; im.matrixAutoUpdate = false; return im; };
const WALLG = new THREE.BoxGeometry(.14, 1, 1).translate(0, .5, 0);
// muro: el dibujo (placas, zinc acanalado o estuco) sale de la posición, sin texturas extra
const wallMat = kind => { const m = new THREE.MeshStandardMaterial({ roughness: kind === 1 ? .55 : .95, metalness: kind === 1 ? .35 : 0, envMapIntensity: .5 }); m.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vW=(instanceMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL,vW;float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{float u=vL.z*4.,y=vL.y*2.2;vec2 wp=vec2(vW.x+vW.z,vW.y);float d=.8+.4*n1(wp*.7)+.12*(n1(wp*9.)-.5);
${kind === 0 ? 'float fy=fract(y/.5),fu=fract(u/2.);d*=1.-.35*(1.-smoothstep(0.,.05,fy))-.25*(1.-smoothstep(0.,.03,abs(fu-.5)));' : kind === 1 ? 'd*=.78+.3*abs(sin(u*20.));d*=1.-.45*smoothstep(.55,.8,n1(wp*vec2(1.6,.5)));' : 'd*=1.-.4*smoothstep(.5,.85,n1(vec2(wp.x*4.,wp.y*.3)))*smoothstep(1.,2.2,y);'}
d*=mix(.62,1.,smoothstep(0.,.7,y+.3*n1(wp*2.)));diffuseColor.rgb*=d;}`); }; m.customProgramCacheKey = () => 'muro' + kind; return m; };
const WM = BAJA ? [0, 1, 2].map(() => new THREE.MeshLambertMaterial()) : [0, 1, 2].map(wallMat);
const CABM = new THREE.LineBasicMaterial({ color: 0x15161a, transparent: true, opacity: .8 });
for (const t of tiles.values()) {
  const add = m => { m.visible = false; SB.scene.add(m); t.ims.push(m); };
  if (t.pole.length) add(inst(POLE, MAT, t.pole)); if (t.trafo.length) add(inst(TRAFO, MAT, t.trafo));
  if (t.cable.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.cable, 3)); const l = new THREE.LineSegments(g, CABM); l.userData.cable = true; add(l); t.cable = null; }
  for (const k of [0, 1, 2]) { const L = t.wall.filter(w => w[7] === k); if (L.length) add(inst(WALLG, WM[k], L, true)); }
}
if (dirt.P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(dirt.P, 3)); g.computeVertexNormals(); const n = dirt.P.length / 3, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = .42; C[i * 3 + 1] = .355; C[i * 3 + 2] = .27; } g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const mat = window.SB_MAT.terrain; const me = new THREE.Mesh(g, mat); me.receiveShadow = true; SB.scene.add(me); dirt.n = n / 3; }
const SHOW = BAJA ? 180 : 330;
function cull() { const p = SB.camera.position; for (const t of tiles.values()) { const d = Math.max(Math.abs(p.x - t.x), Math.abs(p.z - t.z)) - TILE / 2, v = d < SHOW, vc = d < SHOW * .6; if (t.v === v && t.vc === vc) continue; t.v = v; t.vc = vc; for (const m of t.ims) m.visible = m.userData.cable ? vc : v; } }
cull(); setInterval(cull, 400);
// carreras: se retiran por un rato los postes y cierres que quedan justo en el trazado (las curvas cortan la esquina)
let gone = []; const Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
function restore() { for (const p of gone) { p.im.setMatrixAt(p.i, p.m0); p.im.instanceMatrix.needsUpdate = true; if (p.col) p.col.off = false; } gone = []; }
function clearPath(pts, r = 5.5) { restore(); for (const t of tiles.values()) { if (!pts.some(p => Math.abs(p[0] - t.x) < TILE / 2 + r && Math.abs(p[1] - t.z) < TILE / 2 + r)) continue; for (const p of [...t.pole, ...t.trafo, ...t.wall]) if (pts.some(q => (q[0] - p[0]) ** 2 + (q[1] - p[2]) ** 2 < r * r)) { p.m0 = new THREE.Matrix4(); p.im.getMatrixAt(p.i, p.m0); p.im.setMatrixAt(p.i, Z0); p.im.instanceMatrix.needsUpdate = true; if (p.col) p.col.off = true; gone.push(p); } } return gone.length; }
SB.calle = { libre: (x, z, m = 1.2) => !enBaq(x, z) && !road(x, z, m) && !abierto(x, z) && !poi(x, z, 16) && Math.hypot(x, z) > 62 && Math.hypot(x - 32.6, z - 132) > 26, clearPath, restore, road, postes: nP, muros: nW, tierra: dirt.n, tiles }; console.info('[calle] postes', nP, 'muros', nW);
