// STYLE.BOLT: Iquique · patios.js 1.0 (beta 15.15) · EL INTERIOR DE LAS MANZANAS
// Las manzanas reales (OpenStreetMap) traen los edificios, pero no lo que hay en los patios: quedaban explanadas de tierra.
// Aquí se reparten cosas corrientes de patio: panderetas divisorias, mediaguas, tendederos, árboles, matas y materiales.
// Es relleno genérico inventado; no representa el patio real de ninguna dirección.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => SB.calle && SB.foliage && SB.centro ? r() : setTimeout(w, 300); w(); });
const { THREE } = SB, BAJA = SB.Q === 'baja', TOUCH = SB.TOUCH, t0 = performance.now();
let seed = 60411; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
const M = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
// el canal k marca el dibujo del sombreador: 0 liso, 1 zinc acanalado, 2 tabla, 3 bloque
function fuse(L) { const P = [], N = [], C = [], U = [], c = new THREE.Color(); for (const [g0, col, m, k = 0] of L) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); const q = g.attributes.position.array.slice(); if (m) g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(col); const nn = g0.index ? g0.toNonIndexed().attributes.normal.array : g0.attributes.normal.array; for (let i = 0; i < q.length; i += 3) { C.push(c.r, c.g, c.b); U.push(Math.abs(nn[i]) > .5 ? q[i + 2] : q[i], Math.abs(nn[i + 1]) > .5 ? q[i + 2] : q[i + 1], k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(U, 3)); return g; }
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, envMapIntensity: .5, side: THREE.DoubleSide });
MAT.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;varying vec3 vK,vWq;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvWq=w.xyz;vK=aK;}');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK,vWq;float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}')
    .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb*=vColor.rgb; // el color viaja como raíz cuadrada, en 8 bits
{float h=vWq.x+vWq.z,d=.78+.2*rn(vec2(h,vWq.y)*.7)+.14*rn(vec2(h*4.,vWq.y*.6));
if(vK.z>2.5){vec2 b=vec2(vK.x/.4,vK.y/.2);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float w=max(fwidth(b.x),fwidth(b.y));d*=1.-.28*(1.-smoothstep(.25,.8,w))*(1.-smoothstep(.03,.1,min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y))));}
else if(vK.z>1.5){float y=vK.y/.17,f=fract(y);d*=(.85+.3*rh(vec2(floor(y),floor(h*.2))))*(1.-.4*(1.-smoothstep(.0,.1,f))*(1.-smoothstep(.3,.8,fwidth(y))));}
else if(vK.z>.5){float x=vK.x/.13,a=1.-smoothstep(.2,.6,fwidth(x));d*=1.-.3*a*(.5-.5*cos(x*6.2832));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.11,.055),.6*smoothstep(.5,.8,rn(vec2(h*.9,vWq.y*.5))));}
diffuseColor.rgb*=d;}`); };
const ZN = 0x9aa0a0, MD = 0x7d6248, BL = 0xaaa296;
// mediagua: muros de tabla o bloque, techo de zinc a un agua, puerta y ventana
const media = (w, d, h, col, k) => fuse([[bx(w, h, d), col, M(0, h / 2, 0), k], [bx(w + .5, .06, d + .6), ZN, M(0, h + .17, 0, 0, .09), 1], [bx(w, .36, .1), col, M(0, h + .08, -d / 2 + .05), k], [bx(.82, 1.9, .06), 0x4c3a2b, M(-w * .22, .95, d / 2 + .03), 2], [bx(.9, .7, .05), 0xd8d2c4, M(w * .22, 1.35, d / 2 + .025)], [bx(.78, .58, .06), 0x27323a, M(w * .22, 1.35, d / 2 + .028)]]);
const ropa = () => { const L = [[cy(.035, .04, 2.1, 6), 0x6f6b64, M(-2.3, 1.05, 0)], [cy(.035, .04, 2.1, 6), 0x6f6b64, M(2.3, 1.05, 0)], [bx(4.6, .012, .012), 0xd8d4c8, M(0, 1.98, 0)]]; let x = -2; while (x < 1.8) { const w = rr(.35, .8), h = rr(.45, .95); L.push([bx(w, h, .015), pick([0xe8e4da, 0x6f8fa8, 0xa8584c, 0xd8c48a, 0x3e4a5a, 0x8aa58c, 0xdedede]), M(x + w / 2, 1.97 - h / 2, 0, 0, rr(-.06, .06))]); x += w + rr(.08, .3); } return fuse(L); };
const trastos = [fuse([[bx(1.2, .14, 1), MD, M(0, .07, 0), 2], [bx(1.2, .14, 1), MD, M(.05, .22, .03, .1), 2], [bx(1.2, .14, 1), MD, M(0, .37, 0, -.06), 2], ...[0, 1, 2].map(i => [new THREE.TorusGeometry(.26, .09, 7, 14), 0x1c1c1d, M(1.3, .1 + i * .18, .1, 0, Math.PI / 2)]), [cy(.29, .29, .88, 14), 0x2f5d7c, M(-1.15, .44, .2)]]),
  fuse([[new THREE.ConeGeometry(1.5, .8, 12), 0xc2ab82, M(0, .36, 0)], ...[0, 1, 2, 3, 4, 5].map(i => [bx(.4, .2, .2), BL, M(1.9 + (i % 2) * .42, .1 + (i >> 1) * .2, 0, 0)]), [bx(3, .05, .2), MD, M(0, .1, 1.7, .15), 2], [bx(3, .05, .2), MD, M(.2, .15, 1.8, .05), 2]]),
  fuse([[cy(.62, .62, 1.3, 16), 0x26282a, M(0, 1.35, 0)], [cy(.66, .66, .06, 16), 0x26282a, M(0, 2.02, 0)], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [bx(.08, .7, .08), 0x6f6b64, M(a * .45, .35, b * .45)]), [bx(1.1, .06, 1.1), MD, M(0, .68, 0), 2]])];
const MED = [media(4.2, 3, 2.25, 0x9c7a55, 2), media(3.4, 2.8, 2.2, 0x8fa39a, 2), media(4.6, 3.4, 2.4, BL, 3), media(3.8, 2.6, 2.2, ZN, 1)], ROPA = [ropa(), ropa(), ropa()], MURO = [fuse([[bx(6, 2, .15), BL, M(0, 1, 0), 3], [bx(.24, 2.1, .24), 0x9a9386, M(-3, 1.05, 0)]]), fuse([[bx(6, 1.9, .05), ZN, M(0, .95, 0), 1], ...[-3, 0, 3].map(x => [bx(.09, 2, .09), MD, M(x, 1, 0), 2])])];
const TIP = { med: MED, ropa: ROPA, tra: trastos, muro: MURO }, R = { med: 3.3, ropa: 2.6, tra: 2.2, muro: 3.2 }, CAJA = { med: [[4.4, 3.2], [3.6, 3], [4.8, 3.6], [4, 2.8]], ropa: null, tra: [[3.4, 1.4], [3.6, 2.6], [1.3, 1.3]], muro: [[6, .2], [6, .2]] };

// 1.0: cada manzana se arma cuando uno se acerca, de a pocos milisegundos por cuadro, en una sola malla (más sus árboles y matas).
// Al alejarse se sueltan los datos de video; los choques quedan, porque la distribución depende solo del número de manzana.
const ST = { manzanas: 0, puestos: 0, arboles: 0, armadas: 0, ms: 0 }, libre = (x, z, r) => !SB.collide({ x, z }, r);
const pip = (x, z, p) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
function poner(B, x, z, a) { // un punto del patio: elige qué va según el espacio libre. Mediaguas y trastos, solo junto a una casa
  const q = rnd(), junto = !libre(x, z, 6.5); let k = junto ? (q < .16 ? 'med' : q < .32 ? 'ropa' : q < .5 ? 'tra' : q < .68 ? 'muro' : q < .84 ? 'arb' : q < .95 ? 'mat' : null) : (q < .05 ? 'tra' : q < .24 ? 'muro' : q < .42 ? 'arb' : q < .6 ? 'mat' : null); if (!k) return;
  const r = R[k] || (k === 'arb' ? 2.2 : 1); if (!libre(x, z, r)) { if (libre(x, z, 1.1)) k = 'mat'; else return; }
  const y = SB.terrainH(x, z) + .3; if (k === 'arb') { B.arb.push([x, y, z, rr(0, 6.28), rr(.62, .95)]); SB.addColC(x, z, .5, .5); ST.arboles++; return; } if (k === 'mat') { B.mat.push([x, y, z, rr(0, 6.28), rr(.45, .95)]); return; }
  const v = Math.floor(rnd() * TIP[k].length), ry = a + Math.floor(rnd() * 4) % (k === 'muro' ? 2 : 4) * Math.PI / 2; B.L.push([TIP[k][v], M(x, y, z, ry)]); ST.puestos++;
  const c = CAJA[k] && CAJA[k][v]; if (c) { const s = Math.abs(Math.sin(ry)), u = Math.abs(Math.cos(ry)); SB.addColC(x, z, c[0] * u + c[1] * s, c[0] * s + c[1] * u); }
}
const BL_ = []; SB.centro.blocks.forEach((b, n) => {
  if (b.flat || (b.t && b.t !== 'b' && b.t !== 'block' && /plaza|park|beach|green/.test(b.t))) return; const p = b.p; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } if (x1 - x0 < 24 || z1 - z0 < 24 || x1 - x0 > 320 || z1 - z0 > 320) return;
  BL_.push({ n, p, x0, x1, z0, z1, L: null }); });
// los choques de los edificios son sus muros: hay que mirar también la planta, o algo queda adentro y asoma por el techo
const PL = SB.centro.bld.map(b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of b.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } return { p: b.p, x0, x1, z0, z1 }; });
function* armar(B) { // reparte los puntos en una grilla alineada con el lado más largo de la manzana
  const { p, x0, x1, z0, z1 } = B; B.L = []; B.arb = []; B.mat = []; let sd = (B.n * 7919 + 13) % 2147483646 + 1; for (let i = 0; i < 4; i++) sd = sd * 16807 % 2147483647;
  const E = PL.filter(q => q.x1 > x0 && q.x0 < x1 && q.z1 > z0 && q.z0 < z1), dentro = (x, z) => E.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && pip(x, z, q.p)); let lm = 0, an = 0; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > lm) { lm = l; an = Math.atan2(c[0] - a[0], c[1] - a[1]); } }
  const S = 6.6, ca = Math.cos(an), sa = Math.sin(an), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, e = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2 / S), recto = Math.round(an / (Math.PI / 2)) * Math.PI / 2;
  for (let i = -e; i <= e; i++) for (let j = -e; j <= e; j++) { const s0 = seed; seed = sd; const u = i * S + rr(-1, 1), v = j * S + rr(-1, 1), x = cx + u * ca + v * sa, z = cz - u * sa + v * ca; let ok = pip(x, z, p); for (let k = 0; ok && k < 8; k++) ok = pip(x + Math.cos(k * .785) * 7, z + Math.sin(k * .785) * 7, p);
    // en manzanas muy giradas las cosas se alinean al norte: así la caja de choque calza con lo que se ve
    if (ok && Math.hypot(x - SB.player.x, z - SB.player.z) > 4 && SB.calle.libre(x, z, 4) && !dentro(x, z) && libre(x, z, .9)) poner(B, x, z, recto); sd = seed; seed = s0; yield; }
  ST.manzanas += B.L.length + B.arb.length > 0 ? 1 : 0;
}
const o = new THREE.Object3D(), F = SB.foliage, col = new THREE.Color(), nv = new THREE.Vector3();
const inst = (g, m, L, tinte) => { const im = new THREE.InstancedMesh(g, m, L.length); L.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.set(0, a[3], 0); o.scale.setScalar(a[4] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (tinte) { const h = Math.abs(Math.sin(a[0] * 12.9 + a[2] * 78.2)); im.setColorAt(i, col.setHSL(.2 + h * .08, .12 + h * .18, .66 + .2 * (h * 7 % 1))); } }); im.computeBoundingSphere(); im.castShadow = !BAJA && !TOUCH; im.receiveShadow = true; im.userData.q = 1; im.matrixAutoUpdate = false; return im; };
function junta(L) { let n = 0; for (const [g] of L) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), K = new Float32Array(n * 3); let k = 0;
  for (const [g, m] of L) { const A = g.attributes, c = A.position.count; for (let i = 0; i < c; i++) { nv.fromBufferAttribute(A.position, i).applyMatrix4(m).toArray(P, (k + i) * 3); nv.fromBufferAttribute(A.normal, i).transformDirection(m); N[(k + i) * 4] = nv.x * 127; N[(k + i) * 4 + 1] = nv.y * 127; N[(k + i) * 4 + 2] = nv.z * 127; for (let j = 0; j < 3; j++) C[(k + i) * 4 + j] = Math.sqrt(A.color.array[i * 3 + j]) * 255; C[(k + i) * 4 + 3] = 255; } K.set(A.aK.array, k * 3); k += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(K, 3)); g.computeBoundingSphere(); return g; }
function mostrar(B) { const G = B.G = new THREE.Group(); G.name = 'patio'; if (B.L.length) { const m = new THREE.Mesh(junta(B.L), MAT); m.castShadow = !BAJA && !TOUCH; m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); B.m = m; }
  const gt = F.treeTrunk, gc = F.treeCrown, gs = F.shrub; if (B.arb.length && gc) G.add(inst(gt.geometry, gt.material, B.arb), inst(gc.geometry, gc.material, B.arb, true)); if (B.mat.length && gs) G.add(inst(gs.geometry, gs.material, B.mat, true)); SB.scene.add(G); ST.armadas++; }
function soltar(B) { SB.scene.remove(B.G); if (B.m) B.m.geometry.dispose(); for (const c of B.G.children) if (c.isInstancedMesh) c.dispose(); B.G = B.m = null; ST.armadas--; }
const SHOW = BAJA ? 70 : TOUCH ? 110 : 220; let cur = null, tick = 0;
function paso(ms) { const t0 = performance.now(); if (cur) { do { if (cur.g.next().done) { mostrar(cur.B); cur = null; break; } } while (performance.now() - t0 < ms); ST.ms += performance.now() - t0; return; }
  const p = SB.camera.position; let near = null, nd = SHOW; for (const B of BL_) { const d = Math.hypot(Math.max(B.x0 - p.x, 0, p.x - B.x1), Math.max(B.z0 - p.z, 0, p.z - B.z1)); if (B.G && d > SHOW + 60) soltar(B); else if (!B.G && d < nd) { nd = d; near = B; } }
  if (near) { if (near.L) mostrar(near); else cur = { B: near, g: armar(near) }; } }
SB.HOOKS.world.push(() => { if (window.__archFast) { for (let i = 0; i < 400; i++) { paso(50); if (!cur && i % 2) { const a = ST.armadas; paso(50); if (!cur && ST.armadas === a) break; } } return; } if (cur || (tick++ & 7) === 0) paso(TOUCH ? 2 : 4); });
SB.patios = Object.assign(ST, { bloques: BL_ }); console.info('[patios]', BL_.length, 'manzanas');
