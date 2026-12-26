// STYLE.BOLT: Iquique · street.js 1.6 (beta 15.2: faroles de fierro en el paseo; beta 13: autos estacionados con sombra y más densidad en celular; beta 12: las carreras despejan los autos estacionados; beta.9: veredas con soleras y alcorques sobrios) · CALLES CON VIDA
// Mobiliario urbano en las veredas (árboles con alcorque, basureros, bolardos, bancas, paraderos con techo),
// tapas de alcantarilla y sumideros en el asfalto, y autos estacionados junto a la solera.
// Todo con InstancedMesh (pocas llamadas de dibujo) y colisiones simples para que no se atraviesen.
// v3.4.0-beta.8: también mobiliario, faroles y autos estacionados en las calles reales del centro (OpenStreetMap)
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.blocks && SB.blocks.size && SB.mapRoads.length && SB.nico) r(); else setTimeout(w, 300); }; w(); });
const { THREE } = SB;
const { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js');
const LOW = SB.Q === 'baja' || (SB.TOUCH && SB.Q === 'media');
let seed = 7331; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
const STD = (c, r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

// zona con mobiliario: centro, Cavancha, residencial cercano (para no llenar toda la ciudad)
const IN = (cx, cz) => cz > -1600 && cz < 4700 && Math.abs(cx) < (LOW ? 900 : 1500);
const FAR_POI = (x, z) => !(SB.POIS || []).some(p => Math.hypot(p.x - x, p.z - z) < 9) && Math.hypot(SB.GYM.x - x, SB.GYM.z - z) > 70;
const free = (x, z, r) => { const p = { x, z }; return !SB.collide(p, r) && FAR_POI(x, z); };

const L = { tree: [], grate: [], bin: [], bol: [], bench: [], stop: [], man: [], drain: [], car: {} };
const OFF = 41.4; // centro de la vereda (los lotes llegan a 39, la solera está en 43)
for (const b of SB.blocks.values()) {
  if (!IN(b.cx, b.cz) || !['centro', 'res', 'tower', 'zofri', 'ind'].includes(b.style)) continue;
  const y = b.top;
  for (const [ax, sgn] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) {
    // ax='x': borde oeste/este (la vereda corre en z); ax='z': borde norte/sur (corre en x)
    const step = b.style === 'centro' || b.style === 'tower' ? 11 : 15;
    for (let t = -33; t <= 33; t += step) {
      const x = ax === 'x' ? b.cx + sgn * OFF : b.cx + t, z = ax === 'x' ? b.cz + t : b.cz + sgn * OFF;
      const ry = ax === 'x' ? 0 : Math.PI / 2, k = rnd(), face = ax === 'z' ? (sgn > 0 ? Math.PI : 0) : (sgn > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (b.style !== 'ind' && k < .3) { if (free(x, z, 1.4)) { L.tree.push([x, y, z, rr(.85, 1.2), rnd() * 6.28]); L.grate.push([x, y, z, 1, ry]); SB.addColC(x, z, .5, .5); } }
      else if (k < .4) { const bx = x + (ax === 'z' ? 1.6 : 0), bz = z + (ax === 'x' ? 1.6 : 0); if (free(bx, bz, .6)) { L.bin.push([bx, y, bz, 1, ry]); SB.addColC(bx, bz, .55, .55); } }
      else if (k < .46 && b.style !== 'ind') { if (free(x, z, 1.3)) { L.bench.push([x + (ax === 'x' ? sgn * .5 : 0), y, z + (ax === 'z' ? sgn * .5 : 0), 1, face]); SB.addColC(x, z, ax === 'x' ? .7 : 1.9, ax === 'x' ? 1.9 : .7); } }
      else if (k < .5 && (b.style === 'centro' || b.style === 'res') && Math.abs(t) < 20) { const sx = x - (ax === 'x' ? sgn * .7 : 0), sz = z - (ax === 'z' ? sgn * .7 : 0); if (free(sx, sz, 2.2)) { L.stop.push([sx, y, sz, 1, face]); } }
      // bolardos en la esquina
    }
    for (const c of [-1, 1]) { const x = ax === 'x' ? b.cx + sgn * 42.4 : b.cx + c * 40.5, z = ax === 'x' ? b.cz + c * 40.5 : b.cz + sgn * 42.4; if (rnd() < .5 && free(x, z, .3)) L.bol.push([x, y, z, 1, 0]); }
    // asfalto: tapas y sumideros en la calle de este borde (solo bordes norte y este para no duplicar)
    if (sgn > 0) {
      const rx = ax === 'x' ? b.cx + 50 : b.cx + rr(-30, 30), rz = ax === 'x' ? b.cz + rr(-30, 30) : b.cz + 50;
      L.man.push([rx + (ax === 'z' ? 0 : rr(-2, 2)), SB.groundAt(rx, rz), rz + (ax === 'x' ? 0 : rr(-2, 2)), 1, 0]);
      for (const c of [-1, 1]) { const dx = ax === 'x' ? b.cx + 50 + c * 6.55 : b.cx + rr(-38, 38), dz = ax === 'x' ? b.cz + rr(-38, 38) : b.cz + 50 + c * 6.55; L.drain.push([dx, SB.groundAt(dx, dz), dz, 1, ax === 'x' ? 0 : Math.PI / 2]); }
    }
    // autos estacionados junto a la solera (carril de estacionamiento a 1,3 m del borde)
    if (b.style !== 'tower' || true) {
      const n = b.style === 'centro' ? 2 : 1;
      for (let q = 0; q < n; q++) {
        if (rnd() < .35) continue;
        const t = -28 + (56 / n) * (q + rnd() * .6), px = ax === 'x' ? b.cx + sgn * 44.3 : b.cx + t, pz = ax === 'x' ? b.cz + t : b.cz + sgn * 44.3;
        const gy = SB.groundAt(px, pz); if (Math.abs(gy - SB.groundAt(px + 3, pz + 3)) > 1.2) continue;
        const p = { x: px, z: pz }; if (SB.collide(p, 1.4) || !FAR_POI(px, pz) || L.stop.some(s => Math.hypot(s[0] - px, s[2] - pz) < 7)) continue;
        // en la vía principal no se estaciona
        if (SB.mapRoads.some(r => r.kind === 'main' && r.pts.some(pt => Math.hypot(pt[0] - px, pt[1] - pz) < 14))) continue;
        const mk = pick(['sedan', 'sedan', 'hatch', 'hatch', 'suv', 'pickup']), col = pick([0xd8d8d8, 0x1d1d1f, 0x8a8f96, 0xf2f2ee, 0x7a1515, 0x1f3b63, 0x3e4a3c, 0xb7a68b]);
        const it = [px, gy, pz, 1, (ax === 'x' ? 0 : Math.PI / 2) + (rnd() < .5 ? Math.PI : 0), col]; (L.car[mk] ||= []).push(it);
        const M = SB.CAR_MODELS[mk]; it.cols = [SB.addColC(px, pz, ax === 'x' ? M.W + .2 : M.L, ax === 'x' ? M.L : M.W + .2)];
      }
    }
  }
}

// ---------- centro histórico real (calles de OpenStreetMap): mobiliario por cada vereda ----------
const CD = window.SB_CENTRO_DATA, CEN = SB.centro && SB.centro.blocks.length ? SB.centro : null;
L.lamp = []; L.farol = [];
if (CD && CEN) {
  const offP = (P, i, o) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; return [-dz / l * o, dx / l * o, dx / l, dz / l]; };
  const nearOther = (s, x, z) => CD.streets.some(t => t !== s && t.n !== s.n && t.pts.some((p, i) => { if (i === 0) return false; const a = t.pts[i - 1]; const ex = p[0] - a[0], ez = p[1] - a[1], L2 = ex * ex + ez * ez || 1; const u = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); return Math.hypot(a[0] + ex * u - x, a[1] + ez * u - z) < t.w / 2 + 5.5; }));
  const along = (P, step, fn) => { let acc = step * rnd(); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc < l) { const t = acc / l; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l); acc += step * (.8 + .4 * rnd()); } acc -= l; } };
  for (const s of CD.streets) {
    const P = s.pts;
    if (s.k === 'car') {
      for (const sd of [-1, 1]) {
        // árboles, basureros, bancas en la vereda (a 0,9 m de la solera)
        along(P, 13, (x, z, dx, dz) => { const nx = -dz * sd, nz = dx * sd, o = s.w / 2 + .9, px = x + nx * o, pz = z + nz * o; if (SB.cenTopAt(px, pz) === null || nearOther(s, px, pz)) return;
          const y = SB.cenTopAt(px, pz), k = rnd(), ry = Math.atan2(dx, dz);
          if (k < .42) { if (free(px, pz, 1.2)) { L.tree.push([px, y, pz, rr(.8, 1.15), rnd() * 6.28]); L.grate.push([px, y, pz, 1, ry]); SB.addColC(px, pz, .5, .5); } }
          else if (k < .55) { if (free(px, pz, .6)) { L.bin.push([px, y, pz, 1, ry]); SB.addColC(px, pz, .55, .55); } }
          else if (k < .6) { if (free(px, pz, 1.2)) { L.bench.push([px, y, pz, 1, Math.atan2(-nx, -nz)]); SB.addColC(px, pz, 1, 1); } } });
        // faroles cada ~30 m, alternados
        along(P, 30, (x, z, dx, dz) => { const nx = -dz * sd, nz = dx * sd, o = s.w / 2 + .45, px = x + nx * o, pz = z + nz * o; const y = SB.cenTopAt(px, pz); if (y === null || nearOther(s, px, pz) || !free(px, pz, .5)) return; L.lamp.push([px, y, pz, 1, Math.atan2(-nx, -nz)]); SB.addColC(px, pz, .3, .3); });
      }
      // tapas y sumideros
      along(P, 38, (x, z, dx, dz) => { L.man.push([x + dx * rr(-2, 2), SB.groundAt(x, z), z, 1, 0]); for (const sd of [-1, 1]) { const px = x - dz * sd * (s.w / 2 - .25), pz = z + dx * sd * (s.w / 2 - .25); L.drain.push([px, SB.groundAt(px, pz), pz, 1, Math.atan2(dx, dz)]); } });
      // autos estacionados a la derecha de las calles de un sentido
      if (s.ow) along(P, 11, (x, z, dx, dz) => { if (rnd() < .45) return; const o = s.w / 2 - 1.1, px = x - dz * o, pz = z + dx * o; if (nearOther(s, px, pz)) return;
        const p = { x: px, z: pz }; if (SB.collide(p, 1.3) || !FAR_POI(px, pz)) return;
        const mk = pick(['sedan', 'sedan', 'hatch', 'hatch', 'suv', 'pickup']), colr = pick([0xd8d8d8, 0x1d1d1f, 0x8a8f96, 0xf2f2ee, 0x7a1515, 0x1f3b63, 0x3e4a3c, 0xb7a68b]);
        const it = [px, SB.groundAt(px, pz), pz, 1, Math.atan2(dx, dz) + (rnd() < .1 ? Math.PI : 0), colr]; (L.car[mk] ||= []).push(it);
        it.cols = [SB.addColC(px, pz, 2.2, 2.2), SB.addColC(px + dx * 1.3, pz + dz * 1.3, 1.6, 1.6), SB.addColC(px - dx * 1.3, pz - dz * 1.3, 1.6, 1.6)]; });
    } else {
      // paseos peatonales: faroles ornamentales y bancas a ambos lados
      for (const sd of [-1, 1]) along(P, s.k === 'baq' ? 24 : 20, (x, z, dx, dz) => { const nx = -dz * sd, nz = dx * sd, o = s.k === 'baq' ? 4.6 : s.w / 2 - 1, px = x + nx * o, pz = z + nz * o; if (!free(px, pz, .6)) return; const y = SB.groundAt(px, pz);
        if (!L.farol.some(q => Math.hypot(q[0] - px, q[2] - pz) < (s.k === 'baq' ? 8.5 : 11))) { L.farol.push([px, y, pz, 1, Math.atan2(-nx, -nz)]); SB.addColC(px, pz, .3, .3); } // 1.6: los faroles de fierro del paseo los dibuja plaza.js
        if (rnd() < .45) { const bx = px + dx * 3, bz = pz + dz * 3; if (free(bx, bz, 1)) { L.bench.push([bx, y, bz, 1, Math.atan2(-nx, -nz)]); SB.addColC(bx, bz, 1, 1); } } });
    }
  }
  console.info('[street] centro real', { faroles: L.lamp.length });
}
// ---------- geometrías ----------
const G = {};
G.trunk = new THREE.CylinderGeometry(.11, .17, 3.4, 7).translate(0, 1.7, 0);
function blob(r, x, y, z) { let g = new THREE.IcosahedronGeometry(r, LOW ? 1 : 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .12 * Math.sin(v.x * 3.1 + v.y * 2.3 + x) * Math.cos(v.z * 2.7 - v.y * 1.9) + .05 * Math.sin(v.x * 9 + v.z * 7); v.multiplyScalar(n); v.y *= .85; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); g.translate(x, y, z); return g.toNonIndexed(); }
G.crown = fuseRaw([blob(1.6, 0, 4.5, 0), blob(1.2, .9, 4.1, .5), blob(1.15, -.8, 4.3, -.6), blob(1.0, .1, 5.5, -.2)]);
function fuseRaw(gs) { const n = gs.reduce((t, g) => t + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return r; }
G.grate = new THREE.BoxGeometry(1.05, .03, 1.05).translate(0, .015, 0);
G.binBody = new THREE.CylinderGeometry(.3, .27, .95, 12).translate(0, .5, 0);
G.binLid = new THREE.CylinderGeometry(.33, .33, .07, 12).translate(0, 1.0, 0);
G.bol = new THREE.CylinderGeometry(.09, .11, .9, 8).translate(0, .45, 0);
G.benchSeat = new THREE.BoxGeometry(1.8, .07, .45).translate(0, .45, 0);
G.benchBack = new THREE.BoxGeometry(1.8, .4, .06).translate(0, .75, .2);
G.benchLeg = new THREE.BoxGeometry(.08, .45, .45).translate(0, .22, 0);
G.stopRoof = new THREE.BoxGeometry(3.6, .08, 1.5).translate(0, 2.55, 0);
G.stopPost = new THREE.BoxGeometry(.08, 2.55, .08).translate(0, 1.27, 0);
G.stopBack = new THREE.BoxGeometry(3.4, 1.7, .04).translate(0, 1.25, .62);
G.man = new THREE.CylinderGeometry(.42, .42, .02, 18).translate(0, .15, 0);
G.drain = new THREE.BoxGeometry(.9, .02, .4).translate(0, .15, 0);

// textura de tapa de alcantarilla (dibujada, sin archivos)
const manTex = SB.canvasTex(128, 128, (g, w) => { const c = w / 2; g.fillStyle = '#2b2b2c'; g.fillRect(0, 0, w, w); g.fillStyle = '#3d3d3f'; g.beginPath(); g.arc(c, c, 60, 0, 7); g.fill();
  g.strokeStyle = '#1c1c1d'; g.lineWidth = 3; for (let r = 14; r < 60; r += 11) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a * .52) * 58, c + Math.sin(a * .52) * 58); g.stroke(); }
  g.fillStyle = '#4a4a4c'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('AGUAS', c, c + 5); });
const drainTex = SB.canvasTex(64, 32, (g) => { g.fillStyle = '#1e1e1f'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#4a4a4b'; for (let x = 3; x < 64; x += 6) g.fillRect(x, 3, 3, 26); });
const stopTex = SB.canvasTex(256, 128, (g) => { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = 'bold 34px "Barlow Condensed",sans-serif'; g.fillText('PARADERO', 16, 50); g.font = '22px "Barlow Condensed",sans-serif'; g.fillStyle = '#ccc'; g.fillText('Micros · Colectivos', 16, 88); });

// geometrías con color por vértice, fusionadas por tipo (un material para casi todo)
const VCM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .1 });
function paint(g, c) { g = g.index ? g.toNonIndexed() : g.clone(); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
function fuse(parts) { const gs = parts.map(([g, c, m]) => { const q = paint(g, c); if (m) q.applyMatrix4(m); return q; });
  const n = gs.reduce((t, g) => t + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); return r; }
const T = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
G.lampPole = new THREE.CylinderGeometry(.07, .11, 4.6, 8).translate(0, 2.3, 0);
G.lampArm = new THREE.BoxGeometry(.07, .07, .9).translate(0, 4.55, .42);
G.lampHead = new THREE.CylinderGeometry(.16, .26, .3, 10).translate(0, 4.45, .86);
G.lampBase = new THREE.CylinderGeometry(.18, .22, .5, 8).translate(0, .25, 0);
const TYPES = {
  lamp: { geo: fuse([[G.lampPole, 0x1d2022], [G.lampArm, 0x1d2022], [G.lampHead, 0x22262a], [G.lampBase, 0x1d2022]]), list: L.lamp },
  tree: { geo: fuse([[G.trunk, 0x5a4632], [G.crown, 0xffffff], [G.grate, 0x4b453d]]), list: L.tree, sc: true, tint: true },
  bin: { geo: fuse([[G.binBody, 0x1f4a33], [G.binLid, 0x222428]]), list: L.bin },
  bol: { geo: fuse([[G.bol, 0x2c2f33]]), list: L.bol },
  bench: { geo: fuse([[G.benchSeat, 0x8a5a35], [G.benchBack, 0x8a5a35], [G.benchLeg, 0x50555b, T(-.75, 0, 0)], [G.benchLeg, 0x50555b, T(.75, 0, 0)]]), list: L.bench },
  stop: { geo: fuse([[G.stopRoof, 0x50555b], [G.stopBack, 0x6f8792], [G.stopPost, 0x50555b, T(-1.7, 0, .62)], [G.stopPost, 0x50555b, T(1.7, 0, .62)], [new THREE.BoxGeometry(1.2, .6, .03).translate(-1.1, 2.1, .6), 0x0d0d0f]]), list: L.stop },
  man: { geo: G.man, mat: new THREE.MeshStandardMaterial({ map: manTex, roughness: .45, metalness: .6 }), list: L.man, noShadow: true },
  drain: { geo: G.drain, mat: new THREE.MeshStandardMaterial({ map: drainTex, roughness: .5, metalness: .5 }), list: L.drain, noShadow: true },
};
// autos: geometría en blanco y el color por instancia
for (const [mk, list] of Object.entries(L.car)) TYPES['car_' + mk] = { geo: SB.carGeo(mk, 0xffffff, 0x111111, { wheels: true }).body, mat: SB.CARM, list, carCol: true };

// ---------- en cuadrantes de 300 m que se muestran solo cerca de la cámara ----------
const TILE = 300, tiles = new Map(), o = new THREE.Object3D(), col = new THREE.Color();
for (const [name, ty] of Object.entries(TYPES)) {
  const by = new Map(); for (const q of ty.list) { const k = Math.floor(q[0] / TILE) + ',' + Math.floor(q[2] / TILE); (by.get(k) || by.set(k, []).get(k)).push(q); }
  for (const [k, list] of by) {
    const im = new THREE.InstancedMesh(ty.geo, ty.mat || VCM, list.length);
    list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[4] || 0, 0); o.scale.setScalar(ty.sc ? q[3] : 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      if (ty.tint) im.setColorAt(i, col.setHSL(.24 + rnd() * .08, .38 + rnd() * .12, .26 + rnd() * .1)); else if (ty.carCol) im.setColorAt(i, col.set(q[5])); });
    if (ty.carCol) list.forEach((q, i) => { q.im = im; q.i = i; });
    im.castShadow = !ty.noShadow && SB.Q !== 'baja'; im.receiveShadow = true; im.visible = false; im.computeBoundingSphere();
    im.userData.car = !!ty.carCol; SB.scene.add(im); if (!tiles.has(k)) { const [a, b] = k.split(',').map(Number); tiles.set(k, { x: (a + .5) * TILE, z: (b + .5) * TILE, ims: [] }); } tiles.get(k).ims.push(im);
  }
}
const SHOW = LOW ? 320 : 520;
function cull() { const c = SB.camera.position; for (const t of tiles.values()) { const d = Math.max(Math.abs(c.x - t.x), Math.abs(c.z - t.z)) - TILE / 2; const v = d < SHOW, vc = d < SHOW * .55; if (t.v !== v || t.vc !== vc) { t.v = v; t.vc = vc; for (const m of t.ims) m.visible = m.userData.car ? vc : v; } } }
cull(); setInterval(cull, 400);
const parked = Object.values(L.car).reduce((t, l) => t + l.length, 0);
// las carreras cierran la calle: retira por un rato los autos estacionados junto al trazado
let gone = [];
const m0 = new THREE.Matrix4().makeScale(0, 0, 0);
function restore() { for (const q of gone) { q.im.setMatrixAt(q.i, q.m0); q.im.instanceMatrix.needsUpdate = true; for (const c of q.cols || []) c.off = false; } gone = []; }
function clearPath(pts, r = 7) {
  restore(); const near = new Set(); for (const p of pts) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) near.add((Math.floor(p[0] / 12) + i) + ',' + (Math.floor(p[1] / 12) + j));
  for (const l of Object.values(L.car)) for (const q of l) { if (!q.im || !near.has(Math.floor(q[0] / 12) + ',' + Math.floor(q[2] / 12)) || !pts.some(p => (p[0] - q[0]) ** 2 + (p[1] - q[2]) ** 2 < r * r)) continue; q.m0 = new THREE.Matrix4(); q.im.getMatrixAt(q.i, q.m0); q.im.setMatrixAt(q.i, m0); q.im.instanceMatrix.needsUpdate = true; for (const c of q.cols || []) c.off = true; gone.push(q); }
  return gone.length;
}
SB.street = { lamps: L.lamp.concat(L.farol), faroles: L.farol, clearPath, restore, tiles, treeGeo: TYPES.tree.geo, counts: { arboles: L.tree.length, basureros: L.bin.length, bancas: L.bench.length, paraderos: L.stop.length, tapas: L.man.length, sumideros: L.drain.length, bolardos: L.bol.length, autos: parked } };
