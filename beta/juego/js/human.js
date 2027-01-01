// STYLE.BOLT: IQUIQUE — Humanos realistas · human.js 2.0 (beta 15.8: deja paso a las personas de gente.js; beta 14: peatones con rostro, ropa y contextura propias, paso continuo y sombra al pie; beta 13: polera y short con caída de tela, piel menos saturada; beta 12: peatones que trotan, saludan y usan celular; v3.4: estampado STYLE.BOLT en la tela; piel con dispersión, tela con trama/pliegues/dobladillos, zapatillas con cordones, brillo de pelo)
// Base humana libre MakeHuman (CC0) con esqueleto de 53 huesos (dedos incluidos), piel con rostro (labios, cejas, barba),
// ojos con iris, pelo, ropa generada sobre el cuerpo y logo STYLE.BOLT. Lo mueve el mismo rig de poses del juego
// (caminar, correr, combate, sentarse…), así que nada de la jugabilidad cambia: solo se reemplaza lo que se ve.
import * as THREE from 'three';
import { lodIndex } from './lod.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BASE = new URL('../models/', import.meta.url).href;
const META = {
  m: { lo: [0.6372, 0.0079], hi: [0.9975, 0.8216], eye: [0.0293, 1.6114, 0.1261], neck: 1.4743, hc: [0, 1.66, 0.0373], s: 1.04 },
  f: { lo: [0.6372, 0.0079], hi: [0.9975, 0.8216], eye: [0.0284, 1.4757, 0.1103], neck: 1.3361, hc: [0, 1.532, 0.031], s: 1.06 },
};
const H = { ready: false, models: {}, tex: {}, rigs: [], stats: { attached: 0, hi: 0, lo: 0 } };
window.SBH = H;
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QI = new THREE.Quaternion(), V = new THREE.Vector3();
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };

/* ---------------- carga ---------------- */
const loader = new GLTFLoader(), tl = new THREE.TextureLoader();
const ltex = (f, srgb) => new Promise(r => tl.load(BASE + f, t => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; r(t) }, undefined, () => r(null)));
// modelos como glTF JSON (buffer base64) -> GLB en memoria (el visor no sirve .glb)
const lglb = f => fetch(BASE + f).then(x => { if (!x.ok) throw new Error(f + ' ' + x.status); return x.json() }).then(js => {
  const u = js.buffers[0].uri, bs = atob(u.slice(u.indexOf(',') + 1)), bin = new Uint8Array((bs.length + 3) & ~3);
  for (let i = 0; i < bs.length; i++) bin[i] = bs.charCodeAt(i);
  delete js.buffers[0].uri;
  let jb = new TextEncoder().encode(JSON.stringify(js)); const jl = (jb.length + 3) & ~3, jp = new Uint8Array(jl).fill(32); jp.set(jb);
  const out = new Uint8Array(12 + 8 + jl + 8 + bin.length), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.set(jp, 20);
  dv.setUint32(20 + jl, bin.length, true); dv.setUint32(24 + jl, 0x004E4942, true); out.set(bin, 28 + jl);
  return new Promise((r, j) => loader.parse(out.buffer, BASE, r, j));
});
const imgData = t => { const c = document.createElement('canvas'); c.width = t.image.width; c.height = t.image.height; const x = c.getContext('2d'); x.drawImage(t.image, 0, 0); return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data } };

function prepModel(gltf, sex) {
  let body, eyes = [], lashes = null, teeth = null, skel = null, armNode = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (o.isSkinnedMesh) { skel = skel || o.skeleton; const n = o.name.toLowerCase();
      if (n.startsWith('body')) body = o; else if (n.startsWith('eye')) eyes.push(o); else if (n.startsWith('lash')) lashes = o; else if (n.startsWith('teeth')) teeth = o; }
  });
  const bones = skel.bones, names = bones.map(b => b.name), idx = Object.fromEntries(names.map((n, i) => [n, i]));
  armNode = bones[0].parent; // nodo "Skeleton"
  const parent = bones.map(b => idx[b.parent && b.parent.name] ?? -1);
  // orden jerárquico
  const depth = bones.map(b => { let d = 0, p = b.parent; while (p && idx[p.name] !== undefined) { d++; p = p.parent } return d });
  const order = bones.map((_, i) => i).sort((a, b) => depth[a] - depth[b]);
  const restP = bones.map(b => b.position.clone()), restQ = bones.map(b => b.quaternion.clone());
  const A = armNode.quaternion.clone(), AP = armNode.position.clone(), AS = armNode.scale.clone();
  // rotación y posición de reposo en espacio del modelo
  const Qr = [], Pr = [];
  for (const i of order) { const p = parent[i]; const pq = p < 0 ? A : Qr[p], pp = p < 0 ? AP : Pr[p];
    Qr[i] = pq.clone().multiply(restQ[i]); Pr[i] = restP[i].clone().multiply(p < 0 ? AS : new THREE.Vector3(1, 1, 1)).applyQuaternion(pq).add(pp) }
  // correcciones: brazos y piernas rectos hacia abajo como el rig del juego
  const corr = bones.map(() => null), drv = {};
  const aim = (b, child, tgt) => { const i = idx[b], c = idx[child]; const d = Pr[c].clone().sub(Pr[i]).normalize(); corr[i] = new THREE.Quaternion().setFromUnitVectors(d, tgt.clone().normalize()) };
  for (const s of ['l', 'r']) { const sg = s === 'l' ? 1 : -1;
    aim('upperarm_' + s, 'lowerarm_' + s, new THREE.Vector3(sg * .1, -1, -.02)); aim('lowerarm_' + s, 'hand_' + s, new THREE.Vector3(sg * .05, -1, .1));
    aim('thigh_' + s, 'calf_' + s, new THREE.Vector3(sg * .03, -1, 0)); aim('calf_' + s, 'foot_' + s, new THREE.Vector3(0, -1, -.03)) }
  const D = [], LR = [];
  for (const i of order) { let c = null, k = i; while (k >= 0 && !c) { c = corr[k]; k = parent[k] } D[i] = c ? c.clone().multiply(Qr[i]) : Qr[i].clone() }
  for (const i of order) { const p = parent[i]; LR[i] = (p < 0 ? A : D[p]).clone().invert().multiply(D[i]) }
  // geometrías
  const geo = body.geometry; geo.computeBoundingSphere();
  const M = { sex, gltf, body: geo, eyes: eyes.map(e => e.geometry), lashes: lashes && lashes.geometry, teeth: teeth && teeth.geometry, bindMatrix: body.bindMatrix.clone(),
    names, idx, parent, order, restP, restQ, A, AP, AS, Qr, Pr, D, LR, boneInv: skel.boneInverses.map(m => m.clone()), cloth: {}, meta: META[sex] };
  classify(M); return M;
}

/* ---------------- regiones del cuerpo (para la ropa) ---------------- */
function classify(M) {
  const g = M.body, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
  const grp = nm => /^(spine|clavicle)/.test(nm) ? 'torso' : nm === 'pelvis' || nm === 'Root' ? 'pelvis' : /^upperarm/.test(nm) ? 'uarm' : /^lowerarm/.test(nm) ? 'larm' :
    /^(hand|thumb|index|middle|ring|pinky)/.test(nm) ? 'hand' : /^thigh/.test(nm) ? 'thigh' : /^calf/.test(nm) ? 'calf' : /^(foot|ball)/.test(nm) ? 'foot' : 'head';
  const part = new Array(n), tt = new Float32Array(n);
  const seg = (a, b, p) => { const A_ = M.Pr[M.idx[a]], B_ = M.Pr[M.idx[b]]; const d = B_.clone().sub(A_), l2 = d.lengthSq(); return Math.max(-.2, Math.min(1.2, p.clone().sub(A_).dot(d) / l2)) };
  const p = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    const acc = {}; for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k); if (w > 0) { const gname = grp(M.names[SI.getComponent(v, k)]); acc[gname] = (acc[gname] || 0) + w } }
    let best = 'torso', bw = -1; for (const k in acc) if (acc[k] > bw) { bw = acc[k]; best = k }
    part[v] = best; p.fromBufferAttribute(P, v); const s = p.x >= 0 ? 'l' : 'r';
    tt[v] = best === 'uarm' ? seg('upperarm_' + s, 'lowerarm_' + s, p) : best === 'larm' ? seg('lowerarm_' + s, 'hand_' + s, p) : best === 'thigh' ? seg('thigh_' + s, 'calf_' + s, p) : best === 'calf' ? seg('calf_' + s, 'foot_' + s, p) : 0;
  }
  M.part = part; M.tt = tt;
  // el pecho/costado no debe seguir al brazo (la base viene en pose "A"; al bajar los brazos se formaban picos en el busto)
  const shY = M.Pr[M.idx['upperarm_l']].y, armB = new Set(M.names.map((n, i) => /^(upperarm|lowerarm)/.test(n) ? i : -1).filter(i => i >= 0));
  for (let v = 0; v < n; v++) { if (part[v] !== 'torso' && part[v] !== 'pelvis') continue; p.fromBufferAttribute(P, v); const k0 = Math.max(0, Math.min(1, (shY - .04 - p.y) / .08)); if (k0 <= 0) continue;
    let tot = 0; for (let k = 0; k < 4; k++) { let w = SW.getComponent(v, k); if (armB.has(SI.getComponent(v, k))) { w *= 1 - k0; SW.setComponent(v, k, w) } tot += w }
    if (tot > 0) for (let k = 0; k < 4; k++) SW.setComponent(v, k, SW.getComponent(v, k) / tot) }
  SW.needsUpdate = true;
  const by = nm => M.Pr[M.idx[nm]].y;
  M.y = { neck: by('neck_01'), sp3: by('spine_03'), sp1: by('spine_01'), sp2: by('spine_02'), pel: by('pelvis'), thigh: by('thigh_l'), sh: by('upperarm_l'), shx: M.Pr[M.idx['upperarm_l']].x };
}
// borde del cuello (curva suave; también se usa para alisar el borde)
function neckCut(M, kind, p) { const Y = M.y, ax = Math.abs(p.x), front = p.z > 0;
  if (kind === 'poleron') return Y.neck - .02 + (front ? 0 : .03) - ax * .05;
  if (kind === 'musculosa') return Y.neck - .06 - (front ? .035 * Math.cos(Math.min(1.5, ax * 18)) : 0);
  return Y.neck + (front ? -.03 + Math.min(.045, ax * .55) : .018) }
// campo escalar de cada prenda: > 0 dentro (permite cortar el borde de forma suave, sin escalones)
const AND = (...a) => Math.min(...a), OR = (...a) => Math.max(...a), IS = c => c ? 1 : -1;
function limbLen(M, a, b, x) { const s = x >= 0 ? 'l' : 'r'; return M.Pr[M.idx[a + s]].distanceTo(M.Pr[M.idx[b + s]]) }
function regionF(M, kind, v, p) {
  const pt = M.part[v], t = M.tt[v], Y = M.y, ax = Math.abs(p.x), F = M.sex === 'f', front = p.z > 0;
  const torso = IS(pt === 'torso'), pelvis = IS(pt === 'pelvis'), uarm = IS(pt === 'uarm'), larm = IS(pt === 'larm'), thigh = IS(pt === 'thigh'), calf = IS(pt === 'calf');
  const lim = (thr, a, b) => (thr - t) * limbLen(M, a, b, p.x);
  switch (kind) {
    case 'polera': return OR(AND(OR(torso, pelvis), neckCut(M, 'polera', p) - p.y, p.y - (Y.thigh + .045)), AND(uarm, lim(F ? .32 : .48, 'upperarm_', 'lowerarm_')));
    case 'poleron': return OR(AND(OR(torso, pelvis), neckCut(M, 'poleron', p) - p.y, p.y - (Y.thigh + .035)), uarm, AND(larm, lim(.93, 'lowerarm_', 'hand_')));
    case 'musculosa': return AND(OR(torso, pelvis), p.y - (Y.thigh + .045), neckCut(M, 'musculosa', p) - p.y,
      (Y.shx - .04 - Math.max(0, p.y - (Y.sh - .12)) * .25) - ax, OR(.12 - ax, (Y.sh - .11) - p.y));
    case 'top': return OR(AND(torso, p.y - (Y.sp3 - .03), (Y.sh - .075 + (front ? .025 : -.01)) - p.y),
      AND(torso, .022 - Math.abs(ax - .085), p.y - (Y.sh - .09), (Y.neck - .012) - p.y));
    case 'short': return OR(AND(OR(pelvis, torso), (Y.sp1 + .03) - p.y), AND(thigh, lim(.58, 'thigh_', 'calf_')));
    case 'calza': return OR(AND(OR(pelvis, torso), (Y.sp1 + .04) - p.y), thigh, AND(calf, lim(.93, 'calf_', 'foot_')));
    case 'buzo': return OR(AND(OR(pelvis, torso), (Y.sp1 + .04) - p.y), thigh, AND(calf, lim(.97, 'calf_', 'foot_')));
  }
  return -1;
}
function inRegion(M, kind, v, p) { return regionF(M, kind, v, p) > 0 }
const CLOTH = { polera: { off: .0075, loose: .004 }, poleron: { off: .016, loose: .012 }, musculosa: { off: .0065, loose: .002 }, top: { off: .006, loose: 0 },
  short: { off: .009, loose: .012 }, calza: { off: .005, loose: 0 }, buzo: { off: .014, loose: .02 }, shoe: { off: .011, loose: .004 } };
function garment(M, kind) {
  const key = kind; if (M.cloth[key]) return M.cloth[key];
  const g = M.body, P = g.attributes.position, N = g.attributes.normal, I = g.index.array, n = P.count, p = new THREE.Vector3();
  const fld = new Float32Array(n), inn = new Uint8Array(n); for (let v = 0; v < n; v++) { p.fromBufferAttribute(P, v); fld[v] = regionF(M, kind, v, p); inn[v] = fld[v] > 0 ? 1 : 0 }
  // vecinos en la malla del cuerpo (para cortar el borde sobre la línea exacta)
  if (!M.adj) { M.adj = Array.from({ length: n }, () => []); for (let f = 0; f < I.length; f += 3) for (let k = 0; k < 3; k++) { const a = I[f + k], b = I[f + (k + 1) % 3]; M.adj[a].push(b); M.adj[b].push(a) } }
  const faces = []; for (let f = 0; f < I.length; f += 3) if (inn[I[f]] && inn[I[f + 1]] && inn[I[f + 2]]) faces.push(f);
  const map = new Int32Array(n).fill(-1), used = []; for (const f of faces) for (let k = 0; k < 3; k++) { const v = I[f + k]; if (map[v] < 0) { map[v] = used.length; used.push(v) } }
  const G = new THREE.BufferGeometry(), c = CLOTH[kind], pos = new Float32Array(used.length * 3), col = kind === 'shoe' ? new Float32Array(used.length * 3) : null;
  // eje de cada extremidad para "soltar" la tela
  const axisPt = (v, q) => { const pt = M.part[v]; if (!/arm|thigh|calf/.test(pt)) return null; const s = q.x >= 0 ? 'l' : 'r';
    const [a, b] = pt === 'uarm' ? ['upperarm_', 'lowerarm_'] : pt === 'larm' ? ['lowerarm_', 'hand_'] : pt === 'thigh' ? ['thigh_', 'calf_'] : ['calf_', 'foot_'];
    const A_ = M.Pr[M.idx[a + s]], B_ = M.Pr[M.idx[b + s]]; const d = B_.clone().sub(A_); const t = Math.max(0, Math.min(1, q.clone().sub(A_).dot(d) / d.lengthSq())); return A_.clone().addScaledVector(d, t) };
  const nn = new THREE.Vector3();
  const bottom = kind === 'short' || kind === 'calza' || kind === 'buzo';
  used.forEach((v, j) => { p.fromBufferAttribute(P, v); nn.fromBufferAttribute(N, v); let off = c.off; const waist = bottom && (M.part[v] === 'torso' || M.part[v] === 'pelvis') && p.y > M.y.thigh - .03;
    if (waist) off = .0042;
    if (kind === 'shoe') { off += p.y < .03 ? .006 : 0; }
    p.addScaledVector(nn, off);
    if (c.loose && !waist) { const ap = axisPt(v, p); if (ap) { const r = p.clone().sub(ap); r.y = 0; const L = r.length(); const inner = r.x * Math.sign(p.x || 1) < 0 ? Math.max(.15, 1 - Math.abs(r.x / (L || 1)) * 1.2) : 1; if (L > 1e-4) p.addScaledVector(r, c.loose * inner / L) } else if (M.part[v] === 'torso' || M.part[v] === 'pelvis') { const r = V.set(p.x, 0, p.z - .0); const L = r.length(); if (L > 1e-4 && p.z < .2) p.addScaledVector(r, c.loose * .5 / L) } }
    if (kind === 'shoe') { if (p.y < .022) p.y = Math.max(0, p.y - .008); col[j * 3] = col[j * 3 + 1] = col[j * 3 + 2] = p.y < .028 ? 0 : p.y < .034 ? .5 : 1 }
    pos.set([p.x, p.y, p.z], j * 3) });
  // aristas de borde
  const ecount = new Map(), ek = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a;
  for (const f of faces) for (let k = 0; k < 3; k++) { const a = map[I[f + k]], b = map[I[f + (k + 1) % 3]], key = ek(a, b); ecount.set(key, (ecount.get(key) || 0) + 1) }
  const border = new Uint8Array(used.length); for (const [key, c] of ecount) if (c === 1) { border[Math.floor(key / 1e6)] = 1; border[key % 1e6] = 1 }
  const q = new THREE.Vector3(), r0 = new THREE.Vector3();
  used.forEach((v, j) => { if (!border[j]) return; let best = 1, bu = -1; for (const u of M.adj[v]) { if (fld[u] > 0) continue; const tt = fld[v] / (fld[v] - fld[u]); if (tt < best) { best = tt; bu = u } }
    if (bu < 0) return; p.fromBufferAttribute(P, v); q.fromBufferAttribute(P, bu); r0.set(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]).sub(p); // desplazamiento ya aplicado (inflado)
    p.lerp(q, Math.min(.95, best)).add(r0); pos[j * 3] = p.x; pos[j * 3 + 1] = p.y; pos[j * 3 + 2] = p.z });
  if (kind !== 'shoe') { // tela: suavizar detalles anatómicos (la tela no marca todo) y mantener la distancia al cuerpo
    // soldar vértices duplicados por costuras UV (si no, quedan "picos" en los polos del UV)
    const canon = new Int32Array(used.length), keyMap = new Map(); used.forEach((v, j) => { p.fromBufferAttribute(P, v); const key = Math.round(p.x * 1e4) + ',' + Math.round(p.y * 1e4) + ',' + Math.round(p.z * 1e4); if (!keyMap.has(key)) keyMap.set(key, j); canon[j] = keyMap.get(key) });
    const bord = new Uint8Array(used.length); used.forEach((v, j) => { if (border[j]) bord[canon[j]] = 1 });
    const nbs = used.map(() => new Set()); for (const f of faces) for (let k = 0; k < 3; k++) { const a = canon[map[I[f + k]]], b = canon[map[I[f + (k + 1) % 3]]]; if (a !== b) { nbs[a].add(b); nbs[b].add(a) } }
    const nb = nbs.map(x => [...x]);
    const it = /polera|poleron|musculosa|top/.test(kind) ? 6 : 3;
    { // suavizado espacial (independiente de la densidad de la malla): borra pezones/ombligo marcados en la tela
      const R0 = /polera|poleron|musculosa|top/.test(kind) ? (M.sex === 'f' ? .065 : .035) : .018, cell = R0, hash = new Map(), hk = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell);
      used.forEach((v, j) => { if (canon[j] !== j) return; const k = hk(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(j) });
      for (let pass = 0; pass < 3; pass++) { const np = pos.slice();
        used.forEach((v, j) => { if (canon[j] !== j || bord[j]) return; const x0 = pos[j * 3], y0 = pos[j * 3 + 1], z0 = pos[j * 3 + 2]; const cx = Math.floor(x0 / cell), cy = Math.floor(y0 / cell), cz = Math.floor(z0 / cell);
          let sx = 0, sy = 0, sz = 0, sw = 0; nn.fromBufferAttribute(N, v);
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c3 = -1; c3 <= 1; c3++) { const L = hash.get((cx + a) + ',' + (cy + b) + ',' + (cz + c3)); if (!L) continue;
            for (const q of L) { const dx = pos[q * 3] - x0, dy = pos[q * 3 + 1] - y0, dz = pos[q * 3 + 2] - z0, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R0 * R0) continue;
              const nq = (dx * nn.x + dy * nn.y + dz * nn.z); if (Math.abs(nq) > R0 * .8 && d2 > (R0 * .5) ** 2) continue; // no mezclar con el otro lado (brazo/torso)
              const w = Math.exp(-d2 / (R0 * R0 * .35)); sx += pos[q * 3] * w; sy += pos[q * 3 + 1] * w; sz += pos[q * 3 + 2] * w; sw += w } }
          if (sw > 0) { np[j * 3] = sx / sw; np[j * 3 + 1] = sy / sw; np[j * 3 + 2] = sz / sw } });
        let mv = 0, cnt = 0; for (let q = 0; q < np.length; q++) { const d = Math.abs(np[q] - pos[q]); if (d > 1e-5) cnt++; mv = Math.max(mv, d) } G.userData.smooth = (G.userData.smooth || '') + ` p${pass}:${cnt}/${mv.toFixed(4)}`;
        pos.set(np); used.forEach((v, j) => { const c0 = canon[j]; if (c0 !== j) { pos[j * 3] = pos[c0 * 3]; pos[j * 3 + 1] = pos[c0 * 3 + 1]; pos[j * 3 + 2] = pos[c0 * 3 + 2] } }) } }
    for (let r = 0; r < it; r++) { const np = pos.slice(); used.forEach((v, j) => { if (canon[j] !== j || bord[j] || !nb[j].length) return; let x = 0, y = 0, z = 0; for (const q of nb[j]) { x += pos[q * 3]; y += pos[q * 3 + 1]; z += pos[q * 3 + 2] } const k = nb[j].length; np[j * 3] = pos[j * 3] * .5 + x / k * .5; np[j * 3 + 1] = pos[j * 3 + 1] * .5 + y / k * .5; np[j * 3 + 2] = pos[j * 3 + 2] * .5 + z / k * .5 }); pos.set(np);
      used.forEach((v, j) => { const c0 = canon[j]; if (c0 !== j) { pos[j * 3] = pos[c0 * 3]; pos[j * 3 + 1] = pos[c0 * 3 + 1]; pos[j * 3 + 2] = pos[c0 * 3 + 2] } }) }
    G.userData.canon = canon;
    const bp = new THREE.Vector3(); used.forEach((v, j) => { bp.fromBufferAttribute(P, v); nn.fromBufferAttribute(N, v); const d = (pos[j * 3] - bp.x) * nn.x + (pos[j * 3 + 1] - bp.y) * nn.y + (pos[j * 3 + 2] - bp.z) * nn.z, need = c.off * .3 - d;
      if (need > 0 && fld[v] < .012) { pos[j * 3] += nn.x * need; pos[j * 3 + 1] += nn.y * need; pos[j * 3 + 2] += nn.z * need } }) }
  if (kind === 'polera' || kind === 'musculosa' || kind === 'short') { // caída de la tela (beta 13): el género cuelga del pecho y se abre en el borde, no va pegado al cuerpo
    const top_ = kind !== 'short', y1 = top_ ? M.y.sp3 : M.y.thigh + .01, y0 = top_ ? M.y.thigh + .045 : M.y.thigh - .24, D = top_ ? (M.sex === 'f' ? .012 : .022) : .024, ss = t => t * t * (3 - 2 * t);
    used.forEach((v, j) => { const x = pos[j * 3], y = pos[j * 3 + 1], z = pos[j * 3 + 2], pt = M.part[v]; let ax = 0, az = 0, k = 0;
      if (top_ && (pt === 'torso' || pt === 'pelvis')) { k = D * ss(Math.max(0, Math.min(1, (y1 - y) / (y1 - y0)))); az = .005; }
      else if (top_ && pt === 'uarm') { p.set(x, y, z); const a = axisPt(v, p); if (a) { const f = Math.min(1, M.tt[v] / .48), dx = x - a.x, dy = y - a.y, dz = z - a.z, L = Math.hypot(dx, dy, dz) || 1, e = .014 * f * f; pos[j * 3] += dx / L * e; pos[j * 3 + 1] += dy / L * e; pos[j * 3 + 2] += dz / L * e; } return; }
      else if (!top_ && pt === 'thigh') { p.set(x, y, z); const a = axisPt(v, p); if (a) { ax = a.x; az = a.z; k = D * ss(Math.max(0, Math.min(1, (y1 - y) / (y1 - y0)))); if ((x - ax) * Math.sign(x || 1) < 0) k *= .35; } }
      if (!k) return; const dx = x - ax, dz = z - az, L = Math.hypot(dx, dz) || 1, an = Math.atan2(dz, dx); k *= 1 + .22 * Math.sin(an * 5 + y * 9) + .12 * Math.sin(an * 11 - y * 17); pos[j * 3] += dx / L * k; pos[j * 3 + 2] += dz / L * k; }); }
  if (kind === 'shoe') { // suavizado laplaciano: tapa la forma de los dedos
    const nb = used.map(() => []); for (const f of faces) for (let k = 0; k < 3; k++) { const a = map[I[f + k]], b = map[I[f + (k + 1) % 3]]; nb[a].push(b); nb[b].push(a) }
    for (let it = 0; it < 10; it++) { const np = pos.slice(); used.forEach((v, j) => { if (border[j]) return; let x = 0, y = 0, z = 0; for (const q of nb[j]) { x += pos[q * 3]; y += pos[q * 3 + 1]; z += pos[q * 3 + 2] } const n = nb[j].length; np[j * 3] = pos[j * 3] * .4 + x / n * .6; np[j * 3 + 1] = Math.max(pos[j * 3 + 1] < .004 ? 0 : -1, pos[j * 3 + 1] * .4 + y / n * .6); np[j * 3 + 2] = pos[j * 3 + 2] * .4 + z / n * .6 }); pos.set(np) }
    // volumen: inflar un poco después de suavizar
    used.forEach((v, j) => { nn.fromBufferAttribute(N, v); if (pos[j * 3 + 1] > .015) { pos[j * 3] += nn.x * .004; pos[j * 3 + 2] += nn.z * .004 } col[j * 3] = col[j * 3 + 1] = col[j * 3 + 2] = pos[j * 3 + 1] < .022 ? 0 : pos[j * 3 + 1] < .03 ? .5 : 1 }) }
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (const a of ['uv', 'skinIndex', 'skinWeight']) { const s = g.attributes[a], arr = new s.array.constructor(used.length * s.itemSize); used.forEach((v, j) => { for (let k = 0; k < s.itemSize; k++) arr[j * s.itemSize + k] = s.array[v * s.itemSize + k] }); G.setAttribute(a, new THREE.BufferAttribute(arr, s.itemSize, s.normalized)) }
  if (kind !== 'shoe') { // pesos suavizados: la tela se deforma como un todo (sin picos al bajar los brazos)
    const SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, R0 = /polera|poleron|musculosa|top/.test(kind) ? .045 : .03, cell = R0, hash = new Map(), bpos = new Float32Array(used.length * 3), q3 = new THREE.Vector3();
    used.forEach((v, j) => { q3.fromBufferAttribute(P, v); bpos.set([q3.x, q3.y, q3.z], j * 3); const k = Math.floor(q3.x / cell) + ',' + Math.floor(q3.y / cell) + ',' + Math.floor(q3.z / cell); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(j) });
    const nsi = new Uint16Array(used.length * 4), nsw = new Float32Array(used.length * 4);
    for (let j = 0; j < used.length; j++) { const x0 = bpos[j * 3], y0 = bpos[j * 3 + 1], z0 = bpos[j * 3 + 2], cx = Math.floor(x0 / cell), cy = Math.floor(y0 / cell), cz = Math.floor(z0 / cell), acc = new Map(), pt0 = M.part[used[j]];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c3 = -1; c3 <= 1; c3++) { const L = hash.get((cx + a) + ',' + (cy + b) + ',' + (cz + c3)); if (!L) continue;
        for (const q of L) { if (Math.sign(bpos[q * 3] || 1) !== Math.sign(x0 || 1) && Math.abs(x0) > .03) continue; const pq = M.part[used[q]]; if ((pq === 'uarm' || pq === 'larm') !== (pt0 === 'uarm' || pt0 === 'larm')) continue;
          const dx = bpos[q * 3] - x0, dy = bpos[q * 3 + 1] - y0, dz = bpos[q * 3 + 2] - z0, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R0 * R0) continue; const w = Math.exp(-d2 / (R0 * R0 * .3));
          for (let k = 0; k < 4; k++) { const ww = SW.getComponent(q, k); if (ww > 0) { const bi = SI.getComponent(q, k); acc.set(bi, (acc.get(bi) || 0) + ww * w) } } } }
      const top4 = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top4.reduce((t, e) => t + e[1], 0) || 1;
      top4.forEach((e, k) => { nsi[j * 4 + k] = e[0]; nsw[j * 4 + k] = e[1] / tot }) }
    G.setAttribute('skinIndex', new THREE.BufferAttribute(nsi, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(nsw, 4)) }
  if (col) G.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // 1.9 · borde verdadero de la prenda: las costuras de la textura (vértices repetidos) no cuentan como borde
  const edge = new Uint8Array(used.length); if (G.userData.canon) { const cn = G.userData.canon, ec = new Map(), eb = new Uint8Array(used.length); for (const f of faces) for (let k = 0; k < 3; k++) { const a = cn[map[I[f + k]]], b = cn[map[I[f + (k + 1) % 3]]]; if (a !== b) { const e = ek(a, b); ec.set(e, (ec.get(e) || 0) + 1) } }
    for (const [e, c1] of ec) if (c1 === 1) { eb[Math.floor(e / 1e6)] = 1; eb[e % 1e6] = 1 } for (let j = 0; j < edge.length; j++) edge[j] = eb[cn[j]] }
  if (kind !== 'shoe') { // hem: 1 en el borde de la prenda -> 0 a 4 cm (dobladillo y costura)
    const D = new Float32Array(used.length).fill(1e9), nbE = used.map(() => []); for (const f of faces) for (let k2 = 0; k2 < 3; k2++) { const a = map[I[f + k2]], b2 = map[I[f + (k2 + 1) % 3]]; nbE[a].push(b2); nbE[b2].push(a) }
    let Qd = []; for (let j = 0; j < used.length; j++) if (edge[j]) { D[j] = 0; Qd.push(j) }
    for (let it2 = 0; it2 < 60 && Qd.length; it2++) { const nq = []; for (const j of Qd) for (const q2 of nbE[j]) { const d = D[j] + Math.hypot(pos[j * 3] - pos[q2 * 3], pos[j * 3 + 1] - pos[q2 * 3 + 1], pos[j * 3 + 2] - pos[q2 * 3 + 2]); if (d < D[q2] && d < .05) { D[q2] = d; nq.push(q2) } } Qd = nq }
    const hm = new Float32Array(used.length); for (let j = 0; j < used.length; j++) hm[j] = D[j] > .04 ? 0 : 1 - D[j] / .04 * .44 - (D[j] > .018 ? .3 : 0);
    if (G.userData.canon) { const cn = G.userData.canon; for (let j = 0; j < cn.length; j++) hm[j] = Math.max(hm[j], hm[cn[j]]) }
    G.setAttribute('hem', new THREE.BufferAttribute(hm, 1)) }
  const ix = []; for (const f of faces) ix.push(map[I[f]], map[I[f + 1]], map[I[f + 2]]); G.setIndex(ix); G.computeVertexNormals(); G.computeBoundingSphere();
  if (G.userData.canon) { const cn = G.userData.canon, NA = G.attributes.normal.array, acc = new Float32Array(NA.length); for (let j = 0; j < cn.length; j++) { const c0 = cn[j]; acc[c0 * 3] += NA[j * 3]; acc[c0 * 3 + 1] += NA[j * 3 + 1]; acc[c0 * 3 + 2] += NA[j * 3 + 2] }
    for (let j = 0; j < cn.length; j++) { const c0 = cn[j], l = Math.hypot(acc[c0 * 3], acc[c0 * 3 + 1], acc[c0 * 3 + 2]) || 1; NA[j * 3] = acc[c0 * 3] / l; NA[j * 3 + 1] = acc[c0 * 3 + 1] / l; NA[j * 3 + 2] = acc[c0 * 3 + 2] / l } }
  if (kind !== 'shoe') { // normales suavizadas en el espacio (evita "puntos" de brillo donde convergen muchos triángulos)
    const NA = G.attributes.normal.array, PA = G.attributes.position.array, R0 = .028, hash = new Map(), hk = (x, y, z) => Math.floor(x / R0) + ',' + Math.floor(y / R0) + ',' + Math.floor(z / R0);
    for (let j = 0; j < PA.length / 3; j++) { const k = hk(PA[j * 3], PA[j * 3 + 1], PA[j * 3 + 2]); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(j) }
    const out = new Float32Array(NA.length);
    for (let j = 0; j < PA.length / 3; j++) { const x0 = PA[j * 3], y0 = PA[j * 3 + 1], z0 = PA[j * 3 + 2], cx = Math.floor(x0 / R0), cy = Math.floor(y0 / R0), cz = Math.floor(z0 / R0); let sx = 0, sy = 0, sz = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c3 = -1; c3 <= 1; c3++) { const L = hash.get((cx + a) + ',' + (cy + b) + ',' + (cz + c3)); if (!L) continue;
        for (const q of L) { const dx = PA[q * 3] - x0, dy = PA[q * 3 + 1] - y0, dz = PA[q * 3 + 2] - z0, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R0 * R0) continue; const dot = NA[q * 3] * NA[j * 3] + NA[q * 3 + 1] * NA[j * 3 + 1] + NA[q * 3 + 2] * NA[j * 3 + 2]; if (dot < .2) continue;
          const w = Math.exp(-d2 / (R0 * R0 * .3)); sx += NA[q * 3] * w; sy += NA[q * 3 + 1] * w; sz += NA[q * 3 + 2] * w } }
      const l = Math.hypot(sx, sy, sz) || 1; out[j * 3] = sx / l; out[j * 3 + 1] = sy / l; out[j * 3 + 2] = sz / l }
    NA.set(out) }
  if (kind === 'polera' || kind === 'poleron') collar(M, G, edge);
  // máscara para ocultar el cuerpo: región encogida un anillo (evita ver a través en los bordes)
  const hid = new Uint8Array(n); for (let v = 0; v < n; v++) { const cu = /polera|poleron/.test(kind) && P.getY(v) > M.y.sh - .05 && Math.abs(P.getX(v)) < M.y.shx * .8; hid[v] = fld[v] > (cu ? .034 : .007) ? 1 : 0 }
  return (M.cloth[key] = { geo: G, inn: kind === 'shoe' ? inn : hid, full: inn });
}
// 1.9 · cuello de la polera: una cinta de tela con grosor que sigue el borde ya suavizado (el corte de la malla queda tapado)
function collar(M, G, border) {
  const A = G.attributes, P = A.position, N = A.normal, ymin = M.y.sh - .06, ring = [], near = [], NT = 72, v = new THREE.Vector3();
  let cz = 0; for (let j = 0; j < border.length; j++) if (border[j] && P.getY(j) > ymin && Math.abs(P.getX(j)) < M.y.shx * .8) { ring.push(j); cz += P.getZ(j) } if (ring.length < 8) return; cz /= ring.length;
  const an = j => Math.atan2(P.getX(j), P.getZ(j) - cz), df = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d };
  for (let j = 0; j < P.count; j++) if (!border[j] && A.hem.getX(j) > .3 && A.hem.getX(j) < .62 && P.getY(j) > ymin && Math.abs(P.getX(j)) < M.y.shx * .8) near.push(j);
  const avg = (L, a, sg, at) => { let x = 0, y = 0, z = 0, w = 0; for (const j of L) { const d = df(an(j), a), k = Math.exp(-d * d / (2 * sg * sg)); x += at.getX(j) * k; y += at.getY(j) * k; z += at.getZ(j) * k; w += k } return w > 1e-6 ? new THREE.Vector3(x / w, y / w, z / w) : null };
  const pr = [[.021, .0006], [.017, .0032], [.008, .0042], [-.001, .0036], [-.0035, .0012], [-.002, -.0018], [.012, -.0022]], K = pr.length, pos = [], si = [], sw = [], uv = [], hem = [], ix = [];
  for (let t = 0; t < NT; t++) { const a = t / NT * Math.PI * 2, c = avg(ring, a, .3, P), q = avg(near, a, .4, P) || c.clone().add(v.set(Math.sin(a) * .01, -.02, Math.cos(a) * .01)), n = (avg(ring, a, .45, N) || v.set(Math.sin(a), .5, Math.cos(a))).clone().normalize();
    const d = q.clone().sub(c); d.addScaledVector(n, -d.dot(n)); d.normalize();
    const acc = new Map(); let best = ring[0], bd = 9; for (const j of ring) { const dd = Math.abs(df(an(j), a)); if (dd < bd) { bd = dd; best = j } const k = Math.exp(-dd * dd / .05); if (k < .01) continue; for (let b = 0; b < 4; b++) { const w = A.skinWeight.getComponent(j, b); if (w > 0) { const i = A.skinIndex.getComponent(j, b); acc.set(i, (acc.get(i) || 0) + w * k) } } }
    const top = [...acc.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((x, e) => x + e[1], 0) || 1;
    for (let k = 0; k < K; k++) { v.copy(c).addScaledVector(d, pr[k][0]).addScaledVector(n, pr[k][1]); pos.push(v.x, v.y, v.z); uv.push(A.uv.getX(best), A.uv.getY(best)); hem.push(.82); for (let b = 0; b < 4; b++) { si.push(top[b] ? top[b][0] : 0); sw.push(top[b] ? top[b][1] / tot : 0) }
      if (k < K - 1) { const o = P.count, u = (t + 1) % NT, a0 = o + t * K + k, a1 = a0 + 1, b0 = o + u * K + k, b1 = b0 + 1; ix.push(a0, b0, a1, a1, b0, b1) } } }
  // el corte irregular de la malla se lleva a la misma curva, debajo de la cinta, y sin costura dentada
  for (const j of ring) { const a = an(j), t = ((Math.round(a / (2 * Math.PI) * NT) % NT) + NT) % NT, i = (t * K + 6) * 3, i1 = (t * K + 5) * 3; P.setXYZ(j, pos[i] * .7 + pos[i1] * .3, pos[i + 1] * .7 + pos[i1 + 1] * .3, pos[i + 2] * .7 + pos[i1 + 2] * .3) }
  for (let j = 0; j < P.count; j++) if (P.getY(j) > ymin && Math.abs(P.getX(j)) < M.y.shx * .8 && A.hem.getX(j) > .3) A.hem.setX(j, .3);
  const g = new THREE.BufferGeometry(), o = P.count; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix.map(i => i - o)); g.computeVertexNormals();
  const cat = (n, arr, C, size) => { const old = A[n].array, a = new C(old.length + arr.length); a.set(old); a.set(arr, old.length); G.setAttribute(n, new THREE.BufferAttribute(a, size)) };
  const I = Array.from(G.index.array).concat(ix); const nn = g.attributes.normal.array;
  cat('position', pos, Float32Array, 3); cat('normal', nn, Float32Array, 3); cat('uv', uv, Float32Array, 2); cat('skinIndex', si, Uint16Array, 4); cat('skinWeight', sw, Float32Array, 4); cat('hem', hem, Float32Array, 1); G.setIndex(I); G.computeBoundingSphere();
}
function shoeHide(M) { if (M.cloth.shoeHide) return M.cloth.shoeHide; const n = M.body.attributes.position.count, h = new Uint8Array(n);
  for (let v = 0; v < n; v++) h[v] = M.part[v] === 'foot' || (M.part[v] === 'calf' && M.tt[v] > .97) ? 1 : 0; return (M.cloth.shoeHide = h) }
function shoeGeo(M) {
  if (M.cloth.shoe2) return M.cloth.shoe2;
  const pos = [], col = [], si = [], sw = [], ix = [], lc = [], NT = 30, K = 24;
  for (const s of ['l', 'r']) {
    const A_ = M.Pr[M.idx['foot_' + s]], B_ = M.Pr[M.idx['ball_' + s]], fb = M.idx['foot_' + s], bb = M.idx['ball_' + s];
    const dir = new THREE.Vector3(B_.x - A_.x, 0, B_.z - A_.z).normalize(), lat = new THREE.Vector3(dir.z, 0, -dir.x);
    const heel = new THREE.Vector3(A_.x, 0, A_.z).addScaledVector(dir, -.072), toe = new THREE.Vector3(B_.x, 0, B_.z).addScaledVector(dir, .07), L = heel.distanceTo(toe);
    const kB = heel.distanceTo(new THREE.Vector3(B_.x, 0, B_.z)) / L, base = pos.length / 3, sc = M.sex === 'f' ? .92 : 1;
    for (let i = 0; i <= NT; i++) { const t = i / NT;
      let w = (.037 + .016 * Math.sin(Math.min(1, t / .78) * Math.PI * .5)) * sc, h = (t < .4 ? .125 - t * .1 : .085 - (t - .4) * .075) * sc;
      const tip = t > .82 ? Math.sqrt(Math.max(0, 1 - ((t - .82) / .18) ** 2)) : 1, hl = t < .1 ? Math.sqrt(Math.max(0, 1 - ((.1 - t) / .1) ** 2)) : 1; const k = Math.max(.04, Math.min(tip, hl));
      w *= k; const hh = Math.max(.02, h * (t > .82 ? .55 + .45 * k : 1));
      const c = heel.clone().lerp(toe, t);
      for (let j = 0; j < K; j++) { const a = j / K * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); const ex = Math.sign(ca) * Math.abs(ca) ** .7, ey = Math.sign(sa) * Math.abs(sa) ** .55;
        const spring = t > .8 ? (t - .8) * .09 : 0; // puntera levantada (como una zapatilla real)
        const top = ey > .55 && Math.abs(ex) < .62 && t > .4 && t < .76, ln = top && i % 2 === 0 ? 1 : top && Math.abs(ex) < .14 ? .55 : 0;
        const y = Math.max(0, hh * .5 + ey * hh * .5) + spring * (1 - Math.max(0, ey) * .5) + (ln > .9 ? .0025 : 0), x = ex * w * (y - spring < .026 ? 1.06 : 1); const P = c.clone().addScaledVector(lat, x); pos.push(P.x, y, P.z); lc.push(ln);
        const yb = y - spring, cc = yb < .026 ? 0 : yb < .032 ? .5 : 1; col.push(cc, cc, cc);
        const wb = Math.min(1, Math.max(0, (t - kB + .08) / .16)); si.push(fb, bb, 0, 0); sw.push(1 - wb, wb, 0, 0) } }
    for (let i = 0; i < NT; i++) for (let j = 0; j < K; j++) { const a = base + i * K + j, b = base + i * K + (j + 1) % K, c = a + K, d = b + K; ix.push(a, b, c, b, d, c) }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setAttribute('lace', new THREE.Float32BufferAttribute(lc, 1));
  G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); G.setIndex(ix); G.computeVertexNormals();
  return (M.cloth.shoe2 = G) }
function bodyGeo(M, kinds) {
  const key = 'body:' + kinds.join(','); if (M.cloth[key]) return M.cloth[key];
  const I = M.body.index.array, hide = kinds.map(k => k === 'shoe' ? shoeHide(M) : garment(M, k).inn), out = [];
  for (let f = 0; f < I.length; f += 3) { let h = false; for (const m of hide) if (m[I[f]] && m[I[f + 1]] && m[I[f + 2]]) { h = true; break } if (!h) out.push(I[f], I[f + 1], I[f + 2]) }
  const G = new THREE.BufferGeometry(); for (const a in M.body.attributes) G.setAttribute(a, M.body.attributes[a]); G.setIndex(out); G.boundingSphere = M.body.boundingSphere;
  return (M.cloth[key] = G);
}
// calcomanía con el logo, proyectada sobre la prenda (sigue los pliegues y el esqueleto)
function decal(M, kind, front, w) {
  const key = 'decal:' + kind + front + w; if (M.cloth[key]) return M.cloth[key];
  const gg = garment(M, kind).geo, P = gg.attributes.position, I = gg.index.array, Y = M.y;
  const ar = SB.LOGO_IMG ? SB.LOGO_IMG.height / SB.LOGO_IMG.width : .6;
  if (kind === 'top') w = Math.min(w, .15);
  const cy = kind === 'top' ? (Y.sp3 - .03 + Y.sh - .085) / 2 : front ? Y.sp3 + (Y.sh - Y.sp3) * .55 : Y.sp3 + (Y.sh - Y.sp3) * .42, h = w * ar, cx = 0;
  const p = new THREE.Vector3(), faces = [];
  const inside = v => { p.fromBufferAttribute(P, v); return Math.abs(p.x - (front ? -cx : 0)) < w * .6 && Math.abs(p.y - cy) < h * .6 && (front ? p.z > .02 : p.z < -.02) };
  for (let f = 0; f < I.length; f += 3) if (inside(I[f]) && inside(I[f + 1]) && inside(I[f + 2])) faces.push(f);
  const map = new Map(), pos = [], uv = [], si = [], sw = [], ix = [], N = gg.attributes.normal;
  for (const f of faces) for (let k = 0; k < 3; k++) { const v = I[f + k]; if (!map.has(v)) { map.set(v, pos.length / 3); p.fromBufferAttribute(P, v); const n = new THREE.Vector3().fromBufferAttribute(N, v); p.addScaledVector(n, .0015);
    pos.push(p.x, p.y, p.z); const u = (p.x - (front ? -cx : 0)) / w * (front ? 1 : -1) + .5, vv = (p.y - cy) / h + .5; uv.push(u, vv);
    for (let c = 0; c < 4; c++) { si.push(gg.attributes.skinIndex.getComponent(v, c)); sw.push(gg.attributes.skinWeight.getComponent(v, c)) } } ix.push(map.get(v)) }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); G.setIndex(ix); G.computeVertexNormals();
  return (M.cloth[key] = G);
}
// casco de pelo: caras del cuero cabelludo infladas (con la textura de hebras)
function hairShell(M, style) {
  const thick = style === 'rulos' ? .026 : style === 'degradado' ? .0045 : style === 'corto' ? .011 : .009, ch = style === 'degradado' ? 2 : 1;
  const key = 'hair:' + style; if (M.cloth[key]) return M.cloth[key];
  const T = H.tex['hairD_' + M.sex], g = M.body, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, I = g.index.array, mt = M.meta, n = P.count;
  const cov = new Float32Array(n);
  for (let v = 0; v < n; v++) { const u = UV.getX(v), w = UV.getY(v); const s = (u - mt.lo[0]) / (mt.hi[0] - mt.lo[0]), t = (w - (1 - mt.hi[1])) / (mt.hi[1] - mt.lo[1]);
    if (s < 0 || s > 1 || t < 0 || t > 1 || u < .6) continue; const x = Math.min(T.w - 1, s * T.w | 0), y = Math.min(T.h - 1, t * T.h | 0); cov[v] = T.d[(y * T.w + x) * 4 + ch] / 255 }
  const faces = []; for (let f = 0; f < I.length; f += 3) { const m = Math.max(cov[I[f]], cov[I[f + 1]], cov[I[f + 2]]), av = (cov[I[f]] + cov[I[f + 1]] + cov[I[f + 2]]) / 3; if (m > .08 && av > .16) faces.push(f) }
  const map = new Map(), pos = [], uv = [], si = [], sw = [], ix = [], p = new THREE.Vector3(), nn = new THREE.Vector3(), hc = new THREE.Vector3(...mt.hc);
  for (const f of faces) for (let k = 0; k < 3; k++) { const v = I[f + k]; if (!map.has(v)) { map.set(v, pos.length / 3); p.fromBufferAttribute(P, v); nn.fromBufferAttribute(N, v);
    let th = thick * Math.min(1, .35 + cov[v] * 1.2); if (style === 'rulos') th *= .7 + .55 * (.5 + .5 * Math.sin(p.x * 160 + Math.sin(p.y * 140) * 2) * Math.sin(p.z * 150 + p.y * 90));
    if (style !== 'rulos') th *= ss(.25, .95, cov[v]);
    p.addScaledVector(nn, th + .0012); pos.push(p.x, p.y, p.z); uv.push(UV.getX(v), UV.getY(v));
    for (let c = 0; c < 4; c++) { si.push(g.attributes.skinIndex.getComponent(v, c)); sw.push(g.attributes.skinWeight.getComponent(v, c)) } } ix.push(map.get(v)) }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); G.setIndex(ix); G.computeVertexNormals();
  return (M.cloth[key] = G);
}
// mechones extra (cola, moño, pelo largo): tiras/volúmenes rígidos a la cabeza
function hairExtra(M, style) {
  const key = 'hx:' + style; if (M.cloth[key] !== undefined) return M.cloth[key];
  const hc = M.meta.hc, hb = M.idx.head, nb = M.idx.neck_01, s3 = M.idx.spine_03, parts = [];
  const push = (g, wfn) => { const P = g.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let v = 0; v < n; v++) { const y = P.getY(v); const w = wfn ? wfn(y) : 1; si[v * 4] = hb; si[v * 4 + 1] = nb; sw[v * 4] = w; sw[v * 4 + 1] = 1 - w }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); parts.push(g) };
  if (style === 'moño') { const g = new THREE.SphereGeometry(.05, 20, 14); g.scale(1.05, .85, .95); g.translate(0, hc[1] + .085, hc[2] - .07); push(g);
    const r = new THREE.TorusGeometry(.03, .007, 6, 16); r.rotateX(1.1); r.translate(0, hc[1] + .06, hc[2] - .055); push(r) }
  if (style === 'cola') { const pts = [new THREE.Vector3(0, hc[1] + .02, hc[2] - .105), new THREE.Vector3(0, hc[1] - .03, hc[2] - .145), new THREE.Vector3(0, hc[1] - .14, hc[2] - .15), new THREE.Vector3(0, hc[1] - .25, hc[2] - .12)];
    const cur = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cur, 18, .03, 12, false); const P = g.attributes.position;
    for (let v = 0; v < P.count; v++) { const y = P.getY(v), k = ss(hc[1] - .3, hc[1] + .02, y); const cx = 0, cz = cur.getPoint(1 - k).z; P.setX(v, P.getX(v) * (.35 + .75 * k)); P.setZ(v, cz + (P.getZ(v) - cz) * (.4 + .7 * k)) }
    g.computeVertexNormals(); push(g, y => ss(hc[1] - .2, hc[1] - .05, y));
    const r = new THREE.TorusGeometry(.024, .008, 6, 14); r.rotateX(1.2); r.translate(0, hc[1] + .005, hc[2] - .118); push(r) }
  if (style === 'largo') { const g = new THREE.CylinderGeometry(.1, .125, .4, 30, 12, true, Math.PI * .5 + .5, Math.PI - 1.0); g.translate(0, hc[1] - .13, hc[2] - .01); g.userData.curtain = true; const P = g.attributes.position;
    for (let v = 0; v < P.count; v++) { const y = P.getY(v), x = P.getX(v), z = P.getZ(v); const wav = .006 * Math.sin(y * 60 + x * 40); const t = Math.max(0, (y - (hc[1] - .02)) / .09); // arriba se cierra siguiendo el cráneo; abajo cae en puntas
      if (t > 0) { const a = Math.min(1, t) * Math.PI / 2, r = Math.cos(a), cz = hc[2] - .01; P.setXYZ(v, x * r, hc[1] - .02 + Math.sin(a) * .112, cz + (z - cz) * r); } else { const k = ss(hc[1] - .33, hc[1] - .1, y); P.setX(v, x * (.8 + .2 * k) * (1 + wav * 3)); P.setZ(v, z + .012 * Math.sin(y * 26) * (1 - k)); } }
    g.computeVertexNormals(); push(g, y => ss(hc[1] - .28, hc[1] - .02, y)) }
  return (M.cloth[key] = parts.length ? parts : null);
}

/* ---------------- materiales ---------------- */
// v3.4: ruido 3D y relieve por derivadas (sin texturas extra) para piel, tela y calzado
const GLN = `
float sbh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float sbn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(sbh3(i),sbh3(i+vec3(1,0,0)),f.x),mix(sbh3(i+vec3(0,1,0)),sbh3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(sbh3(i+vec3(0,0,1)),sbh3(i+vec3(1,0,1)),f.x),mix(sbh3(i+vec3(0,1,1)),sbh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 sbBump(vec3 n,float h,float k,vec3 vp){vec3 sp=-vp;vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);
 vec2 dh=vec2(dFdx(h),dFdy(h))*k;vec3 g=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*n-g);}
`;
const VOBJ = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP=position;'); };
// luz que "atraviesa" la piel (dispersión subsuperficial aproximada): borde de sombra suave y rojizo
const SSS = `
#if NUM_DIR_LIGHTS > 0
{vec3 ld=directionalLights[0].direction;float nl=dot(normal,ld);float wr=clamp((nl+.5)/1.5,0.,1.);float sc=max(0.,wr-max(nl,0.));
 reflectedLight.directDiffuse+=sc*directionalLights[0].color*diffuseColor.rgb*vec3(.8,.3,.18)*.3;}
#endif
reflectedLight.indirectDiffuse*=vec3(1.02,.96,.93);`;
const PAL = () => SB.PAL;
function skinMat(M, L, lod) {
  const sk = new THREE.Color(L.skinHex ?? PAL().skin[L.skin]), hr = new THREE.Color(L.hairHex ?? PAL().hairC[L.hairC]), F = M.sex === 'f';
  const hi = lod !== 'lo';
  const m = hi ? new THREE.MeshPhysicalMaterial({ color: sk, roughness: .5, metalness: 0, envMapIntensity: .45, normalMap: poreTex(), normalScale: new THREE.Vector2(.28, .28),
      sheen: .12, sheenRoughness: .45, sheenColor: sk.clone().lerp(new THREE.Color(1, .62, .52), .4), specularIntensity: .55 })
    : new THREE.MeshStandardMaterial({ color: sk, roughness: .52, metalness: 0, envMapIntensity: .5, normalMap: poreTex(), normalScale: new THREE.Vector2(.3, .3) });
  const E = M.meta.eye;
  const u = { headT: { value: H.tex['head_' + M.sex] }, hairT: { value: H.tex['hair_' + M.sex] }, crop: { value: new THREE.Vector4(M.meta.lo[0], M.meta.lo[1], M.meta.hi[0], M.meta.hi[1]) },
    lipC: { value: F ? sk.clone().lerp(new THREE.Color(0x9c4a55), .42) : sk.clone().multiply(new THREE.Color(.86, .66, .64)) }, browC: { value: hr.clone().lerp(sk, .12) },
    beardA: { value: F ? 0 : L.beard ? .95 : .28 }, eyeP: { value: new THREE.Vector3(0, E[1], E[2]) }, stubA: { value: L.hair === 'rapado' ? .8 : L.hair === 'degradado' ? .95 : .4 }, stubFull: { value: L.hair === 'rapado' ? 1 : 0 }, bajo: { value: L.hair === 'rapado' ? 0 : L.hair === 'degradado' ? 2 : 1 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); VOBJ(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D headT,hairT;uniform vec4 crop;uniform vec3 lipC,browC,eyeP;uniform float beardA,stubA,stubFull,bajo;varying vec3 vObjP;`+GLN)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + SSS)
      .replace('#include <map_fragment>', `#include <map_fragment>
{vec2 cu=vec2((vUv.x-crop.x)/(crop.z-crop.x),(vUv.y-(1.-crop.w))/(crop.w-crop.y));
 if(vUv.x>.6&&cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){vec3 hd=texture2D(headT,cu).rgb;vec3 hh=texture2D(hairT,cu).rgb;
  float fade=hh.g*(1.-hh.b);float stub=mix(fade,hh.g,stubFull)*stubA*(.55+.45*hh.r);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.98,.82,.8),hd.r*.25);
  diffuseColor.rgb=mix(diffuseColor.rgb,lipC,smoothstep(.15,.7,hd.r));
  // 15.7: cejas y barba con pelos, no pintadas: el ruido fino corta la mancha y el borde es más corto
  float pw=1.-smoothstep(.0004,.0016,fwidth(vObjP.y)+fwidth(vObjP.x));float pl=mix(.5,sbn3(vObjP*vec3(1500.,700.,900.)+vec3(vObjP.y*900.,0.,0.)),pw),pb=mix(.5,sbn3(vObjP*1500.),pw);
  diffuseColor.rgb=mix(diffuseColor.rgb,browC,smoothstep(.12,.75,hd.g)*(.38+.75*pl)*.95);
  diffuseColor.rgb=mix(diffuseColor.rgb,browC*1.15,smoothstep(.2,.95,hd.b)*beardA*(.42+.7*pb)*.78);
  if(bajo>.5)diffuseColor.rgb=mix(diffuseColor.rgb,browC*.9,smoothstep(.08,.42,bajo>1.5?hh.b:hh.g)*.92);
  // 15.4: degradado de verdad: casi negro donde empieza el pelo largo y piel a la altura de la oreja
  float hy=smoothstep(eyeP.y-.055,eyeP.y+.05,vObjP.y);float st2=mix(stub*mix(.3,1.36,hy),stub,stubFull);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),clamp(st2,0.,1.)*.6);
  diffuseColor.rgb=mix(diffuseColor.rgb,browC*1.1,clamp(st2,0.,.95));}}
{vec3 q=vObjP;float n1=sbn3(q*26.),n2=sbn3(q*90.+7.);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.76);diffuseColor.rgb*=.95+.07*n1+.035*n2;
 vec3 ax=vec3(abs(q.x),q.y,q.z);float rd=smoothstep(.034,.0,length(ax-vec3(.04,eyeP.y-.036,eyeP.z-.012)))*.8
  +smoothstep(.022,.0,length(q-vec3(0.,eyeP.y-.038,eyeP.z+.028)))*.7+smoothstep(.03,.0,length((ax-vec3(.074,eyeP.y-.005,eyeP.z-.11))*vec3(.6,1.,1.)))*.7;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,.86,.84),clamp(rd,0.,1.)*.55);
 diffuseColor.rgb*=1.-.1*smoothstep(.02,.0,length((ax-vec3(.032,eyeP.y+.002,eyeP.z-.012))*vec3(.8,1.6,1.)));}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{vec2 cu=vec2((vUv.x-crop.x)/(crop.z-crop.x),(vUv.y-(1.-crop.w))/(crop.w-crop.y)); if(vUv.x>.6&&cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){float l=texture2D(headT,cu).r;roughnessFactor=mix(roughnessFactor,.42,smoothstep(.2,.7,l));}}
{float tz=smoothstep(.045,.0,abs(vObjP.x))*smoothstep(eyeP.y-.07,eyeP.y-.02,vObjP.y)*step(eyeP.z-.03,vObjP.z);roughnessFactor=mix(roughnessFactor,.36,tz*.7);}`);
  };
  m.defines = { USE_UV: '' }; m.customProgramCacheKey = () => 'sbskin4' + (hi ? 'h' : 'l'); return m;
}
function hairMat(M, L) {
  const ch = L.hair === 'degradado' ? 1 : 0, hr = new THREE.Color(L.hairHex ?? PAL().hairC[L.hairC]);
  const m = new THREE.MeshStandardMaterial({ color: hr, roughness: .78, metalness: 0, envMapIntensity: .3 });
  const u = { hairT: { value: H.tex['hair_' + M.sex] }, crop: { value: new THREE.Vector4(M.meta.lo[0], M.meta.lo[1], M.meta.hi[0], M.meta.hi[1]) }, ch: { value: ch }, curly: { value: L.hair === 'rulos' ? 1 : 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D hairT;uniform vec4 crop;uniform float ch,curly;float hh1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{vec3 T=cross(normal,vec3(1.,0.,0.));T/=max(length(T),1e-4);vec3 Ld=directionalLights[0].direction;vec3 Hh=normalize(Ld+normalize(vViewPosition));float th=dot(T,Hh);
 float s1=pow(sqrt(max(0.,1.-th*th)),110.),s2=pow(sqrt(max(0.,1.-(th-.18)*(th-.18))),26.);float nl=clamp(dot(normal,Ld)*.6+.4,0.,1.)*smoothstep(.25,.6,abs(dot(normal,normalize(vViewPosition))));
 reflectedLight.directSpecular+=directionalLights[0].color*(s1*.035*(1.-curly*.6)*(vec3(.4)+diffuseColor.rgb*3.)+s2*.12*diffuseColor.rgb)*nl;}
#endif`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{vec2 cu=vec2((vUv.x-crop.x)/(crop.z-crop.x),(vUv.y-(1.-crop.w))/(crop.w-crop.y));vec3 h=texture2D(hairT,cu).rgb;float a=mix(h.g,h.b,ch);
 vec2 hq=vUv*1500.,hi=floor(hq),hf=fract(hq);hf=hf*hf*(3.-2.*hf);
 float n=mix(mix(hh1(hi),hh1(hi+vec2(1.,0.)),hf.x),mix(hh1(hi+vec2(0.,1.)),hh1(hi+vec2(1.,1.)),hf.x),hf.y);diffuseColor.a=smoothstep(.3,.62,a+(n-.5)*.3);if(diffuseColor.a<.3)discard;
 float cn=0.;if(curly>.5){vec2 q=vUv*2200.;vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  float a1=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b1=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c1=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d1=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
  cn=mix(mix(a1,b1,f.x),mix(c1,d1,f.x),f.y);}
 float sh=mix(h.r,smoothstep(.2,.8,cn),curly*.75);diffuseColor.rgb*=mix(.5,1.25,sh);}`);
  };
  m.defines = { USE_UV: '' }; m.customProgramCacheKey = () => 'sbhair3'; m.alphaToCoverage = true; return m;
}
const strandT = {};
function strandsTex(rot) { if (strandT[rot]) return strandT[rot]; const W = 256, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
  // largo de cada mechón (puntas desparejas) en el canal alfa
  const im = x.createImageData(W, Hh), len = new Float32Array(W); let a = Math.random();
  for (let i = 0; i < W; i++) { a += (Math.random() - .5) * .25; a = Math.max(0, Math.min(1, a)); len[i] = .78 + .2 * a + .04 * Math.sin(i * .7) }
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, v = j / Hh, base = 120 + 60 * Math.sin(i * 1.7 + Math.sin(j * .02) * 2) * Math.sin(i * .31) + 40 * (Math.random() - .5);
    im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.max(40, Math.min(230, base)); im.data[k + 3] = rot ? 255 : v < len[i] - .06 ? 255 : v < len[i] ? 255 * (len[i] - v) / .06 : 0 }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; if (rot) { t.center.set(.5, .5); t.rotation = Math.PI / 2; t.repeat.set(1, 3) } else t.repeat.set(3, 1); return (strandT[rot] = t) }
let poreN = null;
function poreTex() { if (poreN) return poreN; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S); const h = new Float32Array(S * S);
  for (let k = 0; k < 2600; k++) { const cx = Math.random() * S, cy = Math.random() * S, r = .8 + Math.random() * 1.6; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const X = (Math.floor(cx) + i + S) % S, Y = (Math.floor(cy) + j + S) % S; const d = Math.hypot(X - cx, Y - cy); if (d < r) h[Y * S + X] -= (1 - d / r) * .6 } }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const g = (a, b) => h[((b + S) % S) * S + (a + S) % S]; const dx = g(i + 1, j) - g(i - 1, j), dy = g(i, j + 1) - g(i, j - 1), k = (j * S + i) * 4; im.data[k] = 128 - dx * 60; im.data[k + 1] = 128 - dy * 60; im.data[k + 2] = 255; im.data[k + 3] = 255 }
  x.putImageData(im, 0, 0); poreN = new THREE.CanvasTexture(c); poreN.wrapS = poreN.wrapT = THREE.RepeatWrapping; poreN.repeat.set(14, 14); return poreN }
let knitN = null;
function knitTex() { if (knitN) return knitN; const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S);
  const hgt = (i, j) => .5 + .25 * Math.sin(i / S * Math.PI * 2 * 16) * Math.sin(j / S * Math.PI * 2 * 32) + .1 * Math.sin((i + j) / S * Math.PI * 2 * 8);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = hgt(i + 1, j) - hgt(i - 1, j), dy = hgt(i, j + 1) - hgt(i, j - 1); const k = (j * S + i) * 4; im.data[k] = 128 - dx * 90; im.data[k + 1] = 128 - dy * 90; im.data[k + 2] = 255; im.data[k + 3] = 255 }
  x.putImageData(im, 0, 0); knitN = new THREE.CanvasTexture(c); knitN.wrapS = knitN.wrapT = THREE.RepeatWrapping; knitN.repeat.set(40, 40); return knitN }
// ---- estampado oficial STYLE.BOLT (v3.4 beta.7): se imprime EN la tela (mismo material, pliegues y luz), no es una calcomanía encima
const printT = {};
function printTex(light) { // light: polera clara -> tinta negra
  if (printT[light]) return printT[light]; const W = 1024, Hh = 1024, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
  const ink = light ? '#111111' : '#f4f4f1', img = SB.LOGO_IMG; x.clearRect(0, 0, W, Hh);
  const logo = (cx, cy, w) => { if (!img) return; const h = w * img.height / img.width;
    if (light) x.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    else { // en polera oscura: el hexágono negro se funde con la tela; se imprime solo el blanco (borde y letras)
      const o = document.createElement('canvas'); o.width = img.width; o.height = img.height; const g = o.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, o.width, o.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) { const l = (a[i] + a[i + 1] + a[i + 2]) / 765; a[i + 3] = a[i + 3] * Math.max(0, Math.min(1, (l - .35) / .3)); a[i] = a[i + 1] = a[i + 2] = 244 } g.putImageData(d, 0, 0); x.drawImage(o, cx - w / 2, cy - h / 2, w, h) } };
  const font = (wt, px) => `${wt} ${px}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;
  // FRENTE (mitad inferior del lienzo, v 0..0.5): logo al pecho + línea fina
  logo(512, 250, 760);
  x.fillStyle = ink; x.font = font(600, 38); x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = .9; x.fillText('F I T N E S S', 512, 455); x.globalAlpha = 1;
  // ESPALDA (mitad superior, v 0.5..1): diseño propio de la marca
  x.save(); x.translate(0, 512);
  x.fillStyle = ink; x.font = font(700, 54); x.fillText('S T Y L E . B O L T', 512, 46);
  x.fillRect(222, 86, 580, 4);
  logo(512, 225, 640);
  x.fillRect(222, 372, 580, 4);
  x.font = font(800, 72); x.fillText('FOCUS CLUB', 512, 425);
  x.font = font(600, 34); x.globalAlpha = .85; x.fillText('IQUIQUE  ·  CHILE', 512, 480); x.globalAlpha = 1;
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (printT[light] = t) }
function printRect(M, kind) { const Y = M.y; // rectángulos en el espacio del cuerpo en reposo (x,y) de frente y espalda
  const fy = kind === 'top' ? (Y.sp3 - .03 + Y.sh - .085) / 2 : Y.sp3 + (Y.sh - Y.sp3) * .5, by = Y.sp3 + (Y.sh - Y.sp3) * .3, fw = kind === 'top' ? .15 : .22, bw = kind === 'top' ? .17 : .37;
  return { f: new THREE.Vector4(0, fy, fw, fw * .5), b: new THREE.Vector4(0, by, bw, bw * .5) } }
const clothM = new Map();
function clothMat(color, rough, opt = {}) { const k = color + ':' + rough + ':' + (opt.vc ? 1 : 0) + (opt.sheen ? 1 : 0) + (opt.lo ? 'l' : 'h') + (opt.kind || '') + (opt.print ? ':pr' + opt.print.key : ''); if (clothM.has(k)) return clothM.get(k);
  const c0 = new THREE.Color(color), lum = c0.r * .3 + c0.g * .59 + c0.b * .11, knit = opt.kind === 'calza' ? 0 : 1;
  const base = { color, roughness: rough, metalness: 0, vertexColors: !!opt.vc, envMapIntensity: .35, side: opt.vc ? THREE.FrontSide : THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 };
  const m = opt.lo ? new THREE.MeshStandardMaterial(base) : new THREE.MeshPhysicalMaterial(Object.assign(base, { sheen: opt.vc ? .25 : opt.kind === 'calza' ? .45 : .9, sheenRoughness: opt.kind === 'calza' ? .35 : .75,
    sheenColor: c0.clone().lerp(new THREE.Color(1, 1, 1), lum < .1 ? .22 : .35), specularIntensity: opt.kind === 'calza' ? .6 : .25 }));
  const pu = opt.print ? { prT: { value: opt.print.tex }, prF: { value: opt.print.f }, prB: { value: opt.print.b } } : null;
  m.onBeforeCompile = s => { VOBJ(s); if (pu) Object.assign(s.uniforms, pu);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hem;attribute float lace;varying float vHem;varying float vLace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHem=hem;vLace=lace;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP;varying float vHem;varying float vLace;' + (pu ? 'uniform sampler2D prT;uniform vec4 prF,prB;float sbInk=0.;' : '') + GLN)
      .replace('#include <color_fragment>', `#include <color_fragment>
${opt.vc ? `diffuseColor.rgb=mix(vec3(.92,.92,.9),diffuseColor.rgb/max(vColor.rgb,vec3(.001)),step(.25,vColor.r))*mix(.85,1.,step(.75,vColor.r));
 diffuseColor.rgb=mix(diffuseColor.rgb,${lum < .45 ? 'vec3(.86,.86,.84)' : 'vec3(.12,.12,.13)'},smoothstep(.3,.7,vLace));
 diffuseColor.rgb*=.93+.1*sbn3(vObjP*260.);` :
 `{vec3 q=vObjP;float fib=sbn3(q*vec3(420.,900.,420.)),hea=sbn3(q*55.);float fw=1.-smoothstep(.0003,.001,fwidth(q.y)+fwidth(q.x));diffuseColor.rgb*=.9+.12*mix(.5,fib,fw)*${knit}.+.06*hea;
  float hb=smoothstep(.62,.68,vHem);diffuseColor.rgb*=1.-hb*.12;
  float st=smoothstep(.012,.0,abs(vHem-.56))*step(.45,fract((q.x+q.y*.7+q.z)*230.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${lum < .1 ? '2.4+vec3(.05)' : '.62'},st*.75);}`}
${pu ? `{vec3 q=vObjP;vec4 R=q.z>0.?prF:prB;vec2 u=vec2((q.x-R.x)/R.z*(q.z>0.?1.:-1.)+.5,(q.y-R.y)/R.w+.5);
 if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&abs(q.z)>.015){vec4 pc=texture2D(prT,vec2(u.x,u.y*.5+(q.z>0.?.5:0.)));
  float a=pc.a*smoothstep(.0,.02,abs(q.z)-.015)*(.9+.1*sbn3(q*600.));sbInk=a;
  diffuseColor.rgb=mix(diffuseColor.rgb,pc.rgb*(.92+.08*sbn3(q*vec3(900.,1800.,900.))),a*.94);}}` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
${pu ? 'roughnessFactor=mix(roughnessFactor,.62,sbInk);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${opt.vc ? `{float h=sbn3(vObjP*vec3(300.,120.,300.))*.6+smoothstep(.3,.7,vLace)*.8;normal=sbBump(normal,h,.0011,vViewPosition);}` :
 `{vec3 q=vObjP;float w1=sbn3(q*vec3(7.,22.,7.)),w2=sbn3(q*vec3(16.,48.,16.)+3.);
  float fold=w1*.65+w2*.35+.25*sin(q.y*140.+w1*7.)*smoothstep(.35,.8,w2);
  float knitH=${knit}.*.05*sin(q.x*2600.+q.z*2600.)*sin(q.y*3400.);
  float hemH=smoothstep(.6,.66,vHem)*.5;
  float kw=max(fwidth(q.y),fwidth(q.x)+fwidth(q.z));normal=sbBump(normal,fold*.9+knitH*(1.-smoothstep(.0001,.0004,kw))+hemH,${opt.kind === 'calza' ? '.001' : '.0017'},vViewPosition);}`}`);
  };
  m.customProgramCacheKey = () => 'sbcloth2' + k;
  clothM.set(k, m); return m }
let eyeT = {};
function eyeMat(col) { if (eyeT[col]) return eyeT[col]; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, '#f4f0ea'); g.addColorStop(.75, '#ece4dc'); g.addColorStop(1, '#d8b8b0'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const ic = new THREE.Color(col), ir = 62; const g2 = x.createRadialGradient(128, 128, 10, 128, 128, ir); g2.addColorStop(0, '#' + ic.clone().multiplyScalar(.6).getHexString()); g2.addColorStop(.55, '#' + ic.clone().multiplyScalar(1.25).getHexString()); g2.addColorStop(.92, '#' + ic.clone().multiplyScalar(.75).getHexString()); g2.addColorStop(1, '#2a1e18');
  x.fillStyle = g2; x.beginPath(); x.arc(128, 128, ir, 0, 7); x.fill();
  for (let i = 0; i < 90; i++) { const a = Math.random() * 7; x.strokeStyle = `rgba(${Math.random() < .5 ? '255,240,210' : '20,12,8'},.25)`; x.lineWidth = 1; x.beginPath(); x.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); x.lineTo(128 + Math.cos(a) * ir * .95, 128 + Math.sin(a) * ir * .95); x.stroke() }
  x.fillStyle = '#060504'; x.beginPath(); x.arc(128, 128, 25, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  return (eyeT[col] = new THREE.MeshStandardMaterial({ map: t, roughness: .06, metalness: 0, envMapIntensity: 1.2 })) }
const lashM = new THREE.MeshStandardMaterial({ color: 0x2a1e17, roughness: .9, side: THREE.DoubleSide, transparent: true, opacity: .45, depthWrite: false });
const teethM = new THREE.MeshStandardMaterial({ color: 0xe6dfcf, roughness: .35 });

/* ---------------- instancias ---------------- */
function buildHuman(R, lod) {
  const L = R.look || SB.lookFix(), sex = L.sex === 'f' ? 'f' : 'm', M = H.models[sex + (lod === 'lo' ? '_lo' : '')]; if (!M) return null;
  const grp = new THREE.Group(); grp.name = 'human'; const s = M.meta.s / (R.root.scale.x || 1); grp.scale.setScalar(s);
  const arm = new THREE.Object3D(); arm.position.copy(M.AP); arm.quaternion.copy(M.A); arm.scale.copy(M.AS); grp.add(arm);
  const bones = M.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(M.restP[i]); b.quaternion.copy(M.restQ[i]); return b });
  bones.forEach((b, i) => (M.parent[i] < 0 ? arm : bones[M.parent[i]]).add(b));
  const skel = new THREE.Skeleton(bones, M.boneInv);
  const nu = L.top === 'nada', top = L.top, bot = L.bottom, kinds = nu ? [bot] : L.barefoot ? [top, bot] : [top, bot, 'shoe'];
  const shadow = !R.opt?.noShadow;
  const mk = (geo, mat, sh = shadow) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(skel, M.bindMatrix); m.castShadow = sh; m.receiveShadow = true; m.frustumCulled = false; grp.add(m); return m };
  mk(bodyGeo(M, kinds), skinMat(M, L, lod));
  const C = PAL(), TP = L.topHex ?? C.topC[L.topC], BT = L.botHex ?? C.botC[L.botC], SH = L.shoeHex ?? C.shoeC[L.shoeC];
  const lo = lod === 'lo';
  const brand = !R.opt?.noLogo && SB.LOGO_IMG; let print = null;
  if (brand) { const c0 = new THREE.Color(TP), light = c0.r * .3 + c0.g * .59 + c0.b * .11 > .45, r = printRect(M, top); print = { tex: printTex(light), f: r.f, b: r.b, key: M.sex + top + (light ? 'L' : 'D') } }
  if (!nu) mk(garment(M, top).geo, clothMat(TP, top === 'poleron' ? .92 : .84, { lo, kind: top, print }));
  mk(garment(M, bot).geo, clothMat(BT, bot === 'calza' ? .5 : .88, { lo, kind: bot }));
  if (!L.barefoot) mk(shoeGeo(M), clothMat(SH, .55, { vc: true, lo }));
  if (false && !R.opt?.noLogo && SB.LOGO) { const dark = TP !== 0xf2f2ee; const lm = new THREE.MeshStandardMaterial({ map: SB.LOGO, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, color: 0xffffff });
    const ar = SB.LOGO_IMG ? SB.LOGO_IMG.height / SB.LOGO_IMG.width : .6;
    if (top !== 'top') mk(decal(M, top, true, .2), lm, false);
    mk(decal(M, top === 'top' ? 'top' : top, false, .26), lm, false) }
  M.eyes.forEach(g => mk(g, eyeMat(L.hairC >= 3 ? 0x4a6a48 : 0x4a2e1c), false));
  if (M.lashes) mk(M.lashes, lashM, false); if (M.teeth) mk(M.teeth, teethM, false);
  if (L.hair !== 'rapado') { const hs = hairShell(M, L.hair); mk(hs, hairMat(M, L)) }
  const hx = hairExtra(M, L.hair); if (hx) { const hc = L.hairHex ?? PAL().hairC[L.hairC];
    const hmC = new THREE.MeshStandardMaterial({ color: hc, roughness: .7, map: strandsTex(0), alphaTest: .45, envMapIntensity: .35, side: THREE.DoubleSide });
    const hmT = new THREE.MeshStandardMaterial({ color: hc, roughness: .7, map: strandsTex(1), envMapIntensity: .35 });
    hx.forEach(g => mk(g, g.userData.curtain ? hmC : hmT)) }
  grp.userData = { bones, skel, M, lod };
  return grp;
}
function attach(R) {
  if (!R.root) return; const N = window.SBG, c = N && N.on ? N.elige(R) : null; // 1.7 (beta 15.8): personas nuevas; las anteriores quedan de respaldo
  if (c) { if (!N.listo(c)) { if (!R.esp) { R.esp = 1; N.pide(c).then(() => { R.esp = 0; }, e => { R.esp = 0; if (R.opt) R.opt.clasico = true; console.warn('[gente]', e.message); }); } return; }
    R.h = { g: N.build(R, c), lod: 'n', old: [] }; R.root.add(R.h.g); R.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { let k = o; while (k && k !== R.h.g) k = k.parent; if (!k) { o.visible = false; R.h.old.push(o); } } }); H.stats.attached++; H.stats.n = (H.stats.n || 0) + 1; return; }
  R.h = R.h || {};
  const lod = window.__forceLod || R.opt?.lod || (R === SB.nico || R.opt?.hi ? 'hi' : (SB.TOUCH || SB.Q === 'baja') ? 'lo' : 'hi');
  const g = buildHuman(R, lod); if (!g) return; R.root.add(g); R.h.g = g; R.h.lod = lod;
  // ocultar las mallas antiguas (las armas u objetos que se agreguen después siguen visibles)
  R.h.old = []; R.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { o.visible = false; R.h.old.push(o) } });
  H.stats.attached++; H.stats[lod]++;
  // ancla en la mano (para armas)
  const M = g.userData.M, hr = g.userData.bones[M.idx.hand_l], hl = g.userData.bones[M.idx.hand_r];
  R.handR = new THREE.Object3D(); hr.add(R.handR); R.handL = new THREE.Object3D(); hl.add(R.handL);
  for (const [hb, an, sg] of [[hr, R.handR, 1], [hl, R.handL, -1]]) { const i = M.names.indexOf(hb.name); const dq = M.D[i].clone().invert(); an.quaternion.copy(dq); an.position.set(0, .08, 0); an.scale.setScalar(1 / M.meta.s);
    if (R.look?.gloveHex !== undefined) { const gm = new THREE.Mesh(new THREE.SphereGeometry(.058, 16, 12), new THREE.MeshStandardMaterial({ color: R.look.gloveHex, roughness: .45 })); gm.scale.set(1, 1.15, 1.05); gm.castShadow = true; an.add(gm) } }
}
/* ---------------- conducir huesos desde el rig de poses ---------------- */
const mq = {};
for (const k of ['h', 's', 'hd', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR', 'rs', 'rh']) mq[k] = new THREE.Quaternion();
const Mcur = []; const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qinv = new THREE.Quaternion();
const curlQ = {}; const fingerRe = /^(thumb|index|middle|ring|pinky)_0(\d)_(l|r)$/;
function drive(R) {
  const g = R.h.g, { bones, M } = g.userData, I = M.idx;
  // rotaciones del rig en el espacio del root
  mq.h.copy(R.hips.quaternion); mq.rs.copy(R.spine.quaternion); mq.s.copy(mq.h).multiply(mq.rs); mq.rh.copy(R.head.quaternion); mq.hd.copy(mq.s).multiply(mq.rh);
  // aL (x<0) = lado derecho anatómico (_r); aR (x>0) = _l
  mq.shR.copy(mq.s).multiply(R.aL.sh.quaternion); mq.elR.copy(mq.shR).multiply(R.aL.el.quaternion);
  mq.shL.copy(mq.s).multiply(R.aR.sh.quaternion); mq.elL.copy(mq.shL).multiply(R.aR.el.quaternion);
  mq.thR.copy(mq.h).multiply(R.lL.th.quaternion); mq.knR.copy(mq.thR).multiply(R.lL.kn.quaternion); mq.ftR.copy(mq.knR).multiply(R.lL.ft.quaternion);
  mq.thL.copy(mq.h).multiply(R.lR.th.quaternion); mq.knL.copy(mq.thL).multiply(R.lR.kn.quaternion); mq.ftL.copy(mq.knL).multiply(R.lR.ft.quaternion);
  const fist = Math.max(R.fist || 0, R.grip || 0);
  for (const i of M.order) {
    const n = M.names[i], p = M.parent[i], b = bones[i]; let src = null;
    switch (n) {
      case 'pelvis': src = mq.h; break;
      case 'spine_01': src = qa.copy(mq.h).multiply(qb.copy(QI).slerp(mq.rs, .35)); break;
      case 'spine_02': src = qa.copy(mq.h).multiply(qb.copy(QI).slerp(mq.rs, .7)); break;
      case 'spine_03': case 'clavicle_l': case 'clavicle_r': src = mq.s; break;
      case 'neck_01': src = qa.copy(mq.s).multiply(qb.copy(QI).slerp(mq.rh, .4)); break;
      case 'head': src = mq.hd; break;
      case 'upperarm_l': src = mq.shL; break; case 'lowerarm_l': src = mq.elL; break; case 'upperarm_r': src = mq.shR; break; case 'lowerarm_r': src = mq.elR; break;
      case 'thigh_l': src = mq.thL; break; case 'calf_l': src = mq.knL; break; case 'foot_l': src = mq.ftL; break;
      case 'thigh_r': src = mq.thR; break; case 'calf_r': src = mq.knR; break; case 'foot_r': src = mq.ftR; break;
    }
    const pm = p < 0 ? M.A : Mcur[p];
    if (!Mcur[i]) Mcur[i] = new THREE.Quaternion();
    if (src) { Mcur[i].copy(src).multiply(M.D[i]); b.quaternion.copy(qinv.copy(pm).invert()).multiply(Mcur[i]) }
    else { b.quaternion.copy(M.LR[i]); const fm = fingerRe.exec(n); if (fm) { const th = fm[1] === 'thumb', seg = +fm[2]; const a = th ? (.15 + fist * .5) * (seg === 1 ? .4 : 1) : (seg === 1 ? .25 : .3) + fist * (seg === 1 ? 1.25 : 1.35); qa.setFromAxisAngle(V.set(1, 0, 0), a); b.quaternion.multiply(qa) } Mcur[i].copy(pm).multiply(b.quaternion) }
  }
  // cadera: altura/desplazamiento del rig del juego
  const pb = bones[I.pelvis], s = g.scale.x || 1; V.copy(R.hips.position).sub(qa.set(0, 0, 0, 1) && V.set(0, 0, 0));
  const dx = R.hips.position.x / s, dy = (R.hips.position.y - 1) / s, dz = R.hips.position.z / s;
  const rootI = M.parent[I.pelvis]; const rb = rootI >= 0 ? Mcur[rootI] : M.A; V.set(dx, dy, dz).applyQuaternion(qinv.copy(rb).invert());
  pb.position.copy(M.restP[I.pelvis]).add(V);
}
H.sync = function () {
  if (!H.ready || window.__noHuman) return; const cam = SB.camera, list = window.SB_RIGS || [];
  const N = window.SBG, esp = N && !N.on && !N.falla;
  if (!CROWD.ready && !CROWD.failed && !CROWD.wait && !esp && SB.peds && SB.peds.length && SB.pedIM) {
    const old = () => { try { buildCrowd() } catch (e) { CROWD.failed = true; console.warn('[human] multitud', e) } };
    if (N && N.on) { CROWD.wait = true; N.multitud().then(() => { buildShade(SB.peds.length + 40); CROWD.nueva = CROWD.ready = true; CROWD.wait = false; console.log('[gente] multitud lista', SB.peds.length); }, e => { console.warn('[gente] multitud', e); CROWD.wait = false; old(); }); } else old(); }
  if (CROWD.ready) updateCrowd();
  if (esp) return;
  for (let k = list.length - 1; k >= 0; k--) { const R = list[k];
    if (!R.root.parent) { R.lost = (R.lost || 0) + 1; if (R.lost > 600) { list.splice(k, 1); if (R.h?.g) R.h.g.userData.skel.dispose() } continue } R.lost = 0;
    if (!R.h) attach(R);
    if (!R.h?.g) continue;
    // visible y cerca de la cámara
    let vis = R.root.visible; for (let o = R.root.parent; vis && o; o = o.parent) vis = o.visible;
    if (!vis) continue; R.root.getWorldPosition(V); const d2 = V.distanceToSquared(cam.position), far = SB.TOUCH ? 90 : 160;
    R.h.g.visible = d2 < far * far; if (!R.h.g.visible) continue;
    if (R.h.g.userData.gente) N.sync(R, d2); else drive(R);
  }
};
H._dbg = { garment, regionF };
H.rebuild = R => { if (R.h?.g) { if (R.h.old) for (const m of R.h.old) m.visible = true; R.h.g.parent.remove(R.h.g); R.h.g.userData.skel.dispose() } R.h = null };


/* ---------------- multitud: peatones con cuerpo humano real (poses horneadas e instanciadas) ---------------- */
function fakeRig() { const G = () => new THREE.Group(); const root = G(), hips = G(); hips.position.y = 1; root.add(hips); const spine = G(); spine.position.y = .06; hips.add(spine); const head = G(); head.position.y = .68; spine.add(head);
  const arm = sg => { const sh = G(); sh.position.set(sg * .265, .47, 0); spine.add(sh); const el = G(); el.position.y = -.31; sh.add(el); return { sh, el } };
  const leg = sg => { const th = G(); th.position.set(sg * .1, -.05, 0); hips.add(th); const kn = G(); kn.position.y = -.45; th.add(kn); const ft = G(); ft.position.y = -.43; kn.add(ft); return { th, kn, ft } };
  return { root, hips, spine, head, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), ph: 0, pose: {}, land: 0 } }
const CROWD_V = [
  { sex: 'm', skin: 2, hair: 'degradado', hairC: 0, beard: 1, top: 'polera', topC: 0, bottom: 'buzo', botC: 0, shoeC: 0 },
  { sex: 'f', skin: 1, hair: 'cola', hairC: 1, beard: 0, top: 'polera', topC: 0, bottom: 'calza', botC: 0, shoeC: 1 },
  { sex: 'm', skin: 1, hair: 'corto', hairC: 1, beard: 0, top: 'polera', topC: 0, bottom: 'short', botC: 0, shoeC: 0 },
  { sex: 'f', skin: 3, hair: 'largo', hairC: 0, beard: 0, top: 'polera', topC: 0, bottom: 'buzo', botC: 0, shoeC: 0 },
  { sex: 'm', skin: 3, hair: 'rulos', hairC: 0, beard: 1, top: 'poleron', topC: 0, bottom: 'buzo', botC: 0, shoeC: 0 }];
// Una pose horneada. rest: posición en reposo (para pintar cara, costuras y contextura sin texturas) · slot: piel, polera, pantalón, zapatilla, suela, pelo
function bakeFrame(R, g) {
  g.updateMatrixWorld(true); const s = g.scale.x, pos = [], nor = [], slot = [], idx = [], rest = []; const v = new THREE.Vector3();
  g.children.forEach(m => { if (!m.isSkinnedMesh || !m.userData.slot && m.userData.slot !== 0) return; const G = m.geometry, P = G.attributes.position, base = pos.length / 3, sl = m.userData.slot, col = G.attributes.color;
    const IX = sl === 0 && R.crowdBodyIx ? R.crowdBodyIx : G.index ? G.index.array : null;
    const tmp = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); rest.push(v.x, v.y, v.z); m.applyBoneTransform(i, v); tmp[i * 3] = v.x * s; tmp[i * 3 + 1] = v.y * s; tmp[i * 3 + 2] = v.z * s;
      slot.push(sl === 3 && col && col.getX(i) < .25 ? 4 : sl) }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tmp, 3)); if (IX) tg.setIndex(Array.from(IX)); tg.computeVertexNormals();
    // 1.6: los vértices repetidos por la textura comparten normal (sin raya en la espalda) y la ropa va 7 mm por fuera de la piel
    const nn = tg.attributes.normal.array, W = new Map(); for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 2500) + ',' + Math.round(P.getY(i) * 2500) + ',' + Math.round(P.getZ(i) * 2500), w = W.get(k); if (w) { w[0] += nn[i * 3]; w[1] += nn[i * 3 + 1]; w[2] += nn[i * 3 + 2]; w[3].push(i); } else W.set(k, [nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2], [i]]); }
    const of = sl === 1 ? .009 : sl === 2 ? .006 : 0; for (const [a, b, c, L] of W.values()) { const l = Math.hypot(a, b, c) || 1; for (const i of L) { nn[i * 3] = a / l; nn[i * 3 + 1] = b / l; nn[i * 3 + 2] = c / l; if (of) { tmp[i * 3] += a / l * of; tmp[i * 3 + 1] += b / l * of; tmp[i * 3 + 2] += c / l * of; } } }
    pos.push(...tmp); nor.push(...nn); const ix = IX || [...Array(P.count).keys()]; for (const k of ix) idx.push(k + base) });
  return { pos: new THREE.Float32BufferAttribute(pos, 3), nor: new THREE.Float32BufferAttribute(nor, 3), slot, idx, rest } }
let crowdMat = {};
function crowdMaterial(M) { const key = M.sex; if (crowdMat[key]) return crowdMat[key]; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0, envMapIntensity: .4 }), E = M.meta.eye, Y = M.y;
  m.onBeforeCompile = sh => { sh.uniforms.uE = { value: new THREE.Vector4(E[0], E[1], E[2], M.meta.neck) }; sh.uniforms.uY = { value: new THREE.Vector2(Y.sp3 ?? 1.1, Y.sh ?? 1.4) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute float slot;attribute vec3 posN,rest,cSkin,cTop,cBot,cHair;attribute vec4 cVar;varying vec3 vCC,vR;varying vec2 vSl;varying vec4 vVar;uniform vec4 uE;uniform vec2 uY;`).replace('#include <begin_vertex>', `
// cVar: x mezcla entre poses · y contextura (-1 delgada, 1 maciza) · z diseño de ropa · w variación de cara y zapatilla
vec3 transformed=mix(position,posN,cVar.x);
{float tr=smoothstep(uY.x-.32,uY.x-.12,rest.y)*(1.-smoothstep(uY.y-.02,uY.y+.05,rest.y))*step(abs(rest.x),.24);
 float leg=1.-smoothstep(uY.x-.32,uY.x-.2,rest.y);float b=cVar.y;
 transformed+=normal*(b*.022*tr+b*.013*leg+max(b,0.)*.035*tr*smoothstep(-.02,.1,rest.z)*(1.-smoothstep(uY.x-.05,uY.x+.16,rest.y)));
 float hd=smoothstep(uE.w,uE.w+.06,rest.y);float f=cVar.w*2.-1.;transformed+=normal*hd*(f*.004+b*.004)*(1.-smoothstep(uE.y-.02,uE.y+.03,rest.y));}
vSl=vec2(slot,0.);vR=rest;vVar=cVar;
vCC=slot<.5?cSkin:slot<1.5?cTop:slot<2.5?cBot:slot<3.5?(cVar.w<.35?vec3(.045):cVar.w<.7?vec3(.62,.61,.58):cVar.w<.85?vec3(.05,.07,.13):vec3(.13,.015,.02)):slot<4.5?vec3(.7):cHair;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCC,vR;varying vec2 vSl;varying vec4 vVar;uniform vec4 uE;uniform vec2 uY;' + GLN).replace('#include <color_fragment>', `#include <color_fragment>
{vec3 c=vCC,q=vR;float s=vSl.x;
 if(s<.5){ // piel: rubor, ojos, cejas y labios según la posición en reposo
  vec2 e=vec2(abs(q.x)-uE.x,q.y-uE.y);float fr=smoothstep(uE.z-.075,uE.z-.03,q.z);
  c*=.93+.1*sbn3(q*38.);c=mix(c,c*vec3(1.1,.86,.82),fr*.55*(smoothstep(.034,.008,length((vec2(abs(q.x)-.042,q.y-uE.y+.045))*vec2(1.,1.2)))));
  float hol=smoothstep(.03,.006,length(e*vec2(.8,1.5)));c*=1.-.28*hol*fr;
  float ey=smoothstep(1.12,.92,length(e/vec2(.0145,.0062)));vec3 ec=mix(vec3(.62,.6,.57),vec3(.05,.03,.02),smoothstep(.0068,.0052,length(e)));c=mix(c,ec,ey*fr);
  float ld=smoothstep(.0035,.001,abs(e.y-.0066+e.x*e.x*18.))*smoothstep(.019,.014,abs(e.x));c*=1.-.6*ld*fr;
  float br=smoothstep(.0052,.0022,abs(e.y-.0215+e.x*e.x*16.))*smoothstep(.024,.015,abs(e.x));c=mix(c,cHairDark(c),br*.8*fr);
  vec2 l=vec2(q.x,q.y-uE.y+.0735);float lp=smoothstep(1.15,.7,length(l/vec2(.024,.0085)));c=mix(c,c*vec3(.86,.56,.54),lp*fr);c*=1.-.5*smoothstep(.0016,.0004,abs(l.y))*smoothstep(.024,.018,abs(l.x))*fr;
  c*=1.-.3*smoothstep(uE.w+.05,uE.w-.03,q.y)*smoothstep(uY.y-.05,uY.y+.02,q.y)*step(abs(q.x),.09);
 }else if(s<1.5){ // ropa de arriba: lisa, listada, bicolor, camisa a cuadros o con estampado
  float z=vVar.z*6.,h=q.y;vec3 k=mix(vec3(.85,.84,.8),vec3(.06,.07,.09),step(.35,dot(c,vec3(.33))));
  if(z<1.)c=mix(c,k,step(.5,fract(h*13.))*.85);
  else if(z<2.)c=mix(c,k,smoothstep(.168,.172,abs(q.x))*step(uY.y-.2,q.y));
  else if(z<3.){vec2 g=abs(fract(vec2(q.x*11.,h*11.))-.5);c*=.72+.5*step(.28,g.x)*.5+.5*step(.28,g.y)*.5;c=mix(c,k,.5*step(.46,max(g.x,g.y)));if(q.z>0.&&abs(q.x)<.009)c*=.6;}
  else if(z<4.){vec2 g=vec2(q.x/.085,(h-uY.x-.12)/.06);if(q.z>0.&&max(abs(g.x),abs(g.y))<1.){vec2 r=vec2(g.x*1.42,g.y);float ds=vVar.w<.4?smoothstep(.12,.06,abs(length(r)-.72))+step(abs(r.x),.5)*step(abs(r.y),.12):vVar.w<.7?step(.5,fract(r.y*2.+.25))*step(abs(r.x),1.1-.3*abs(r.y)):step(abs(r.y),.2)*step(abs(r.x),1.25);c=mix(c,k*.92,min(ds,1.)*.85);}}
  c*=.88+.14*sbn3(q*vec3(12.,15.,12.))+.08*sbn3(q*110.);c*=.8+.2*smoothstep(.0,.16,abs(q.x)-.06+step(.02,q.z)*.2)*1.+.12*smoothstep(uY.x-.1,uY.y,q.y);
 }else if(s<2.5){c*=.86+.16*sbn3(q*vec3(16.,14.,16.))+.09*sbn3(q*150.);c*=1.-.22*smoothstep(.02,.0,abs(abs(q.x)-.1)-.0)*step(.8,vVar.w);}
 else if(s>4.5)c*=.6+.6*sbn3(q*vec3(160.,26.,160.));
 diffuseColor.rgb*=c;}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float s=vSl.x;vec3 q=vR;if(s>.5&&s<2.5){float w=sbn3(q*vec3(11.,13.,11.)),f=w*.7+.3*sbn3(q*vec3(24.,34.,24.)+3.);/* pliegues que cuelgan en la polera y se juntan en la cintura, la rodilla y el tobillo */float g=s<1.5?sbn3(vec3(q.x*26.+q.y*7.,q.y*5.,q.z*22.)):sbn3(vec3(q.x*15.+q.y*9.,q.y*21.,q.z*15.))*(.55*smoothstep(.2,.0,abs(q.y-.12))+.4*smoothstep(.12,.0,abs(q.y-.5))+.15);normal=sbBump(normal,f+g*1.1,.011,vViewPosition);}if(!(dot(normal,normal)>.2))normal=vec3(0.,0.,1.);}`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
if(!(gl_FragColor.r>=0.&&gl_FragColor.g>=0.&&gl_FragColor.b>=0.&&gl_FragColor.r<200.))gl_FragColor=vec4(diffuseColor.rgb*.5,1.);`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'vec3 cHairDark(vec3 c){return c*.22;}\nvoid main() {') };
  m.customProgramCacheKey = () => 'sbcrowd5' + key; return (crowdMat[key] = m) }
// marca cada malla con su color y deja solo la piel que la ropa no tapa (peatones y gente de la playa)
function marcar(R, g, M) {
    g.children.forEach(m => { if (!m.isSkinnedMesh) return; const mat = m.material;
      m.userData.slot = mat.customProgramCacheKey && mat.customProgramCacheKey().startsWith('sbskin') ? 0 : mat.customProgramCacheKey && mat.customProgramCacheKey().startsWith('sbhair') ? 5 : mat.vertexColors ? 3 : R.look.top !== 'nada' && m.geometry === garment(M, R.look.top).geo ? 1 : m.geometry === garment(M, R.look.bottom).geo ? 2 : m.geometry.attributes.uv && m.geometry.userData.curtain ? 5 : (mat.map && mat.map === strandsTex(1)) || (mat.map && mat.map === strandsTex(0)) ? 5 : undefined });
    { const I = M.body.index.array, cov = [R.look.top === 'nada' ? 0 : garment(M, R.look.top).full, garment(M, R.look.bottom).full, R.look.barefoot ? 0 : shoeHide(M)].filter(Boolean), out = [];
      for (let f = 0; f < I.length; f += 3) { let h = false; for (const m of cov) if (m[I[f]] && m[I[f + 1]] && m[I[f + 2]]) { h = true; break } if (!h) out.push(I[f], I[f + 1], I[f + 2]) } R.crowdBodyIx = out }
}
const CROWD = { ready: false };
H.playa = { fakeRig, buildHuman, bakeFrame, marcar, drive, lodIndex, crowdMaterial };
H.crowd = CROWD;
function buildCrowd() {
  const peds = SB.peds, pim = SB.pedIM; if (!peds || !peds.length || !pim) return; const t0 = performance.now();
  const K = 8, KR = 6, KP = 6, nv = SB.Q === 'baja' ? 3 : CROWD_V.length, HC = [0x0c0907, 0x17100b, 0x2a1a10, 0x3a2416, 0x15110e, 0x6e6a66], SK = [0xcfa07c, 0xc2916c, 0xb98562, 0xa87452, 0x8e5c40, 0x774a34];
  const cap = new Array(nv).fill(0), rnd = Math.random;
  peds.forEach((P, i) => { P._cv = i % nv; cap[P._cv]++;
    P._cs = new THREE.Color(SK[Math.floor(rnd() * SK.length)]); P._ch = new THREE.Color(HC[Math.floor(rnd() * HC.length)]);
    // colores de calle: algo gastados, nunca saturados al máximo
    const wash = c => { const h = {}; c.getHSL(h); return c.setHSL(h.h, h.s * .62, Math.min(.62, h.l * .86 + .02)); };
    P._ct = new THREE.Color(); pim.t.getColorAt(P.i, P._ct); wash(P._ct); { const q = P._ct.getHSL({}); if (q.h < .12 && q.s > .2 && q.l > .22) P._ct.setHSL(q.h, q.s, q.l * .4) } // nada de poleras color piel
    P._cb = new THREE.Color(); pim.l.getColorAt(P.i, P._cb); wash(P._cb);
    P._sz = (CROWD_V[P._cv].sex === 'f' ? .955 : 1) + (rnd() + rnd() - 1) * .055; P._bu = Math.max(-1, Math.min(1.25, (rnd() + rnd() - .85) * 1.3)); P._st = rnd(); P._fv = rnd(); });
  CROWD.vars = []; CROWD.K = K; CROWD.KR = KR; CROWD.KP = KP;
  for (let vi = 0; vi < nv; vi++) {
    const R = fakeRig(); R.look = SB.lookFix(CROWD_V[vi]); R.opt = { noLogo: true, lod: 'lo' }; const g = buildHuman(R, 'lo'); R.h = { g }; const M = g.userData.M;
    // marcar cada malla con su "slot" de color
    marcar(R, g, M);
    // 1.5 (beta 14): 0..K-1 caminar · K de pie · K+1 celular · K+2 saludar · K+3.. celular caminando (KP) · luego trotar (KR).
    // Cada pose lleva también la siguiente: el sombreador mezcla las dos y el paso se ve continuo.
    const NF = K + 3 + KP + KR, B = []; let stat = null;
    for (let f = 0; f < NF; f++) {
      const jog = f >= K + 3 + KP, pw = f >= K + 3 && !jog, walk = f < K || jog || pw, sp = jog ? 3.4 : pw ? 1 : 1.4, ph = (jog ? (f - K - 3 - KP) / KR : pw ? (f - K - 3) / KP : f / K) * Math.PI * 2;
      // animGoku avanza la fase antes de posar: se descuenta para que cada cuadro quede en su fase exacta
      const sl = SB.stepLenAt(sp); R.ph = ph - (walk ? sp * Math.PI / sl : 0); R.pose = {}; R.psp = undefined; R.acc = 0;
      SB.animGoku(R, 1, { speed: walk ? sp : 0, crouch: 0, air: false, turn: 0, t: 1, flinch: 0 }); if (walk) R.ph = ph;
      if (f === K + 1 || pw) { R.aR.sh.rotation.set(-.55, 0, -.12); R.aR.el.rotation.x = -1.75; R.head.rotation.x = .42; if (!pw) { R.aL.sh.rotation.set(-.4, 0, .1); R.aL.el.rotation.x = -1.5; } }
      if (f === K + 2) { R.aR.sh.rotation.set(-.2, 0, 2.5); R.aR.el.rotation.x = -.5; }
      drive(R); const b = bakeFrame(R, g); if (!stat) { stat = { slot: new THREE.Float32BufferAttribute(b.slot, 1), rest: new THREE.Float32BufferAttribute(b.rest, 3), idx: new THREE.Uint16BufferAttribute(b.idx, 1) };
        const q = new THREE.BufferGeometry(); q.setAttribute('position', stat.rest); q.setAttribute('slot', stat.slot); q.setIndex(stat.idx); stat.far = lodIndex(q, .034, 'slot'); }
      B.push(b) }
    const next = f => f < K ? (f + 1) % K : f < K + 3 ? f : f < K + 3 + KP ? K + 3 + (f - K - 2) % KP : K + 3 + KP + (f - K - 2 - KP) % KR;
    const mk = (f, far, n) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', B[f].pos); geo.setAttribute('normal', B[f].nor); geo.setAttribute('posN', B[next(f)].pos); geo.setAttribute('slot', stat.slot); geo.setAttribute('rest', stat.rest); geo.setIndex(far ? stat.far : stat.idx);
      const im = new THREE.InstancedMesh(geo, crowdMaterial(M), n); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.userData.q = 1;
      for (const [a, s] of [['cSkin', 3], ['cTop', 3], ['cBot', 3], ['cHair', 3], ['cVar', 4]]) { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(a, at) }
      SB.scene.add(im); return im };
    const n = Math.max(1, cap[vi]); CROWD.vars.push(B.map((_, f) => [mk(f, false, Math.min(n, 12)), mk(f, true, n)]));
    g.userData.skel.dispose() }
  for (const k of ['t', 'h', 'l', 'r', 'a', 'b']) pim[k].visible = false;
  buildShade(peds.length + 40); CROWD.ready = true; console.log('[human] multitud lista', peds.length, Math.round(performance.now() - t0) + ' ms');
}
/* sombra suave al pie: sirve en todas las calidades y pega a la gente al suelo aunque el sol no la dibuje */
let shade = null, shN = 0; const _sd = new THREE.Vector3(), _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _ss = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function buildShade(n) { const t = SB.canvasTex(64, 256, g => { g.clearRect(0, 0, 64, 256); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(32, 60, 17, 46, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 26, 9, 13, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 140, 14, 70, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.8)'; g.beginPath(); g.ellipse(32, 218, 20, 12, 0, 0, 7); g.fill(); });
  const G = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -.35);
  shade = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: .7 }), n); shade.frustumCulled = false; shade.renderOrder = 1; shade.count = 0; shade.userData.q = 1; SB.scene.add(shade); }
function shadeAt(x, y, z, h) { if (shN >= shade.instanceMatrix.count) return; const el = Math.max(.3, _sd.y), L = Math.min(3.2, h / Math.tan(Math.asin(Math.min(.98, el)))) + .5; _sq.setFromAxisAngle(_up, Math.atan2(_sd.x, _sd.z)); _sm.compose(_p.set(x, y + .035, z), _sq, _ss.set(.62, 1, L)); shade.setMatrixAt(shN++, _sm); }
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _fr = new THREE.Frustum(), _sp = new THREE.Sphere(new THREE.Vector3(), 1.3);
function sombras(lit, cam) {
  // rivales, alumnos y personajes sin sombra propia
  if (lit) for (const R of window.SB_RIGS || []) if (R.opt?.noShadow && R.h?.g?.visible && R.root.visible && R.root.parent) { R.root.getWorldPosition(V); const vx = V.x, vz = V.z; if ((vx - cam.x) ** 2 + (vz - cam.z) ** 2 < 2500) shadeAt(vx, V.y, vz, 1.75) }
  shade.count = shN; shade.visible = shN > 0; shade.instanceMatrix.needsUpdate = true; shade.material.opacity = .62 * Math.min(1, _sd.y * 3);
}
function updateCrowd() {
  if (CROWD.nueva) { shN = 0; const sun = SB.sunDir; if (sun) _sd.copy(sun); else _sd.set(.3, .8, .3); const lit = SB.U.night.value < .6; SBG.actualiza(shadeAt, lit); sombras(lit, SB.camera.position); return }
  const peds = SB.peds, pim = SB.pedIM, C = SB.camera, cam = C.position, D = SB.detail || 1, far2 = ((SB.TOUCH ? 140 : 230) * D) ** 2, mid2 = ((SB.TOUCH ? 15 : 28) * D) ** 2, K = CROWD.K, KP = CROWD.KP, KR = CROWD.KR;
  C.updateMatrixWorld(); _fr.setFromProjectionMatrix(_m.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
  for (const fr of CROWD.vars) for (const q of fr) q[0].count = q[1].count = 0; shN = 0;
  const sun = SB.sunDir; if (sun) _sd.copy(sun); else _sd.set(.3, .8, .3); const lit = SB.U.night.value < .6;
  const e = pim.t.instanceMatrix.array, tau = Math.PI * 2;
  for (const P of peds) {
    const o = P.i * 16, x = e[o + 12], y = e[o + 13], z = e[o + 14]; if (y < -100) continue; const dx = x - cam.x, dz = z - cam.z, d2 = dx * dx + dz * dz; if (d2 > far2) continue;
    const moving = P._lph !== P.ph; P._lph = P.ph; _sp.center.set(x, y + .9, z); if (!_fr.intersectsSphere(_sp)) continue;
    const h = Math.atan2(e[o + 8], e[o + 0]), u = (((P.ph % tau) + tau) % tau) / tau; let f, w = 0;
    if (!moving) f = P.pose === 'phone' ? K + 1 : P.pose === 'wave' ? K + 2 : K; else { const run = P.pose === 'run', pw = P.pose === 'phonew', N = run ? KR : pw ? KP : K, a = u * N, i = Math.floor(a) % N; w = a - Math.floor(a); f = (run ? K + 3 + KP : pw ? K + 3 : 0) + i; }
    let im = CROWD.vars[P._cv][f][d2 < mid2 ? 0 : 1]; if (im.count >= im.instanceMatrix.count) im = CROWD.vars[P._cv][f][1]; const j = im.count++, gy = y - Math.abs(Math.cos(P.ph)) * .04; _p.set(x, gy, z); _q.setFromAxisAngle(_up, h); _s.setScalar(P._sz); _m.compose(_p, _q, _s); im.setMatrixAt(j, _m);
    const G = im.geometry.attributes; G.cSkin.setXYZ(j, P._cs.r, P._cs.g, P._cs.b); G.cTop.setXYZ(j, P._ct.r, P._ct.g, P._ct.b); G.cBot.setXYZ(j, P._cb.r, P._cb.g, P._cb.b); G.cHair.setXYZ(j, P._ch.r, P._ch.g, P._ch.b); G.cVar.setXYZW(j, w, P._bu, P._st, P._fv);
    if (lit && d2 < 3600) shadeAt(x, gy, z, 1.7 * P._sz) }
  sombras(lit, cam);
  for (const fr of CROWD.vars) for (const q of fr) for (const im of q) { im.visible = im.count > 0; if (im.count) { im.instanceMatrix.needsUpdate = true; const G = im.geometry.attributes; for (const a of ['cSkin', 'cTop', 'cBot', 'cHair', 'cVar']) G[a].needsUpdate = true } }
}

/* ---------------- arranque ---------------- */
(async () => {
  try {
    const [m, f, mh, fh, mhd, fhd] = await Promise.all([lglb('male.json'), lglb('female.json'), ltex('hair_male.webp'), ltex('hair_female.webp'), ltex('head_male.webp'), ltex('head_female.webp')]);
    H.tex = { hair_m: mh, hair_f: fh, head_m: mhd, head_f: fhd, hairD_m: imgData(mh), hairD_f: imgData(fh) };
    H.models.m = prepModel(m, 'm'); H.models.f = prepModel(f, 'f');
    const [ml, fl] = await Promise.all([lglb('male_lo.json'), lglb('female_lo.json')]);
    H.models.m_lo = prepModel(ml, 'm'); H.models.f_lo = prepModel(fl, 'f');
    await new Promise(r => { const w = () => (window.SB && SB.PAL && SB.camera) ? r() : setTimeout(w, 100); w() });
    H.ready = true; console.log('[human] listo');
  } catch (e) { console.warn('[human] no se pudo cargar, se mantienen los personajes simples', e) }
})();
