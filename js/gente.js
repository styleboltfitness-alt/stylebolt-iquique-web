// STYLE.BOLT: Iquique · gente.js 1.2 (beta 15.13) · PERSONAS NUEVAS
// Cuerpos, rostros y ropa de la biblioteca libre Microsoft Rocketbox (licencia MIT) y movimientos capturados de personas reales.
// Todo entra por el mismo rig de poses del juego: pelear, manejar, sentarse o entrenar siguen igual; caminar, trotar, correr y esperar
// salen de las capturas. Si algo no carga, el juego sigue con los cuerpos anteriores.
//  · anim.json: esqueleto de hombre y de mujer, y las capturas ya traducidas al rig (cadera, tronco, brazos, manos y pies).
//  · <id>.json: una persona con tres niveles de detalle · _c color, _n relieve, _m máscara (rojo piel, verde polera).
import * as THREE from 'three';

const BASE = new URL('../models/rb/', import.meta.url).href;
const G = { ready: false, A: null, S: {}, P: {}, stats: {}, on: false };
window.SBG = G;
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), qI = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

/* ---------------- esqueletos ---------------- */
function skel(sex, d) {
  const n = d.names.length, names = d.names, par = d.par, idx = Object.fromEntries(names.map((x, i) => [x, i])), Pr = [], Qr = [];
  for (let i = 0; i < n; i++) { Pr[i] = new THREE.Vector3().fromArray(d.pos, i * 3); Qr[i] = new THREE.Quaternion().fromArray(d.q, i * 4).normalize(); }
  const depth = par.map((_, i) => { let k = 0, p = par[i]; while (p >= 0) { k++; p = par[p]; } return k; }), order = names.map((_, i) => i).sort((a, b) => depth[a] - depth[b]);
  const corr = names.map(() => null), aim = (b, c, x, y, z) => { corr[idx[b]] = new THREE.Quaternion().setFromUnitVectors(Pr[idx[c]].clone().sub(Pr[idx[b]]).normalize(), new THREE.Vector3(x, y, z).normalize()); };
  for (const [s, g] of [['l', 1], ['r', -1]]) { aim('upperarm_' + s, 'lowerarm_' + s, g * .1, -1, -.02); aim('lowerarm_' + s, 'hand_' + s, g * .05, -1, .1); aim('thigh_' + s, 'calf_' + s, g * .03, -1, 0); aim('calf_' + s, 'foot_' + s, 0, -1, -.03); corr[idx['foot_' + s]] = new THREE.Quaternion(); }
  const D = [], LR = [], restP = [];
  for (const i of order) { let c = null, k = i; while (k >= 0 && !c) { c = corr[k]; k = par[k]; } D[i] = c ? c.clone().multiply(Qr[i]) : Qr[i].clone();
    const p = par[i], pi = p < 0 ? qI : Qr[p].clone().invert(); LR[i] = pi.clone().multiply(Qr[i]); restP[i] = p < 0 ? Pr[i].clone() : Pr[i].clone().sub(Pr[p]).applyQuaternion(pi); }
  const inv = names.map((_, i) => new THREE.Matrix4().compose(Pr[i], Qr[i], new THREE.Vector3(1, 1, 1)).invert());
  // dedos: eje de cierre en el hueso (perpendicular al dedo y a la palma)
  const curl = names.map((nm, i) => { const m = /^(thumb|index|middle|ring|pinky)_0(\d)_(l|r)$/.exec(nm); if (!m) return null; const s = m[3], H = Pr[idx['hand_' + s]], a = Pr[idx['index_01_' + s]].clone().sub(H), b = Pr[idx['pinky_01_' + s]].clone().sub(H);
    const palm = a.cross(b).normalize(); if (palm.y > 0) palm.negate(); // la palma mira al suelo en la pose de reposo
    const c = names.indexOf(nm.replace(/0\d_/, '0' + Math.min(3, +m[2] + 1) + '_')), t = c !== i ? Pr[c].clone().sub(Pr[i]) : Pr[i].clone().sub(Pr[par[i]]); t.normalize();
    const ax = m[1] === 'thumb' ? t.clone().cross(palm).normalize().lerp(b.normalize(), .0).normalize() : t.clone().cross(palm).normalize(); return { ax: ax.applyQuaternion(Qr[i].clone().invert()), th: m[1] === 'thumb', seg: +m[2] }; });
  const leg = Pr[idx.thigh_l].distanceTo(Pr[idx.calf_l]) + Pr[idx.calf_l].distanceTo(Pr[idx.foot_l]);
  // para la multitud: 22 huesos (los dedos siguen a la mano y la cara a la cabeza)
  const small = names.map((nm, i) => i).filter(i => !/^f_|_0\d_[lr]$/.test(names[i]) || /^spine/.test(names[i])), si = Object.fromEntries(small.map((b, k) => [b, k]));
  const toSmall = names.map((_, i) => { let k = i; while (si[k] === undefined) k = par[k]; return si[k]; });
  return { sex, n, names, idx, par, order, orderS: order.filter(i => si[i] !== undefined), Pr, Qr, D, LR, restP, inv, curl, k: .88 / leg, ank: Pr[idx.foot_l].y, jx: Math.abs(Pr[idx.thigh_l].x), small, toSmall };
}

/* ---------------- capturas ---------------- */
let F = null, W = 57; const tmp = new Float64Array(64), out = new Float64Array(64), gaitB = new Float64Array(64);
function frame(c, u, o) { // cuadro interpolado de la captura c en la posición u (0..n)
  const n = c.n, a = ((Math.floor(u) % n) + n) % n, b = (a + 1) % n, f = u - Math.floor(u), A = (c.o + a) * W, B = (c.o + b) * W, k = 1 / 12000;
  for (let i = 0; i < 44; i += 4) { const s = F[A + i] * F[B + i] + F[A + i + 1] * F[B + i + 1] + F[A + i + 2] * F[B + i + 2] + F[A + i + 3] * F[B + i + 3] < 0 ? -f : f; for (let j = i; j < i + 4; j++) o[j] = (F[A + j] * (1 - f) + F[B + j] * s) * k; }
  for (let i = 44; i < W; i++) o[i] = (F[A + i] * (1 - f) + F[B + i] * f) * k; return o; }
function mix(a, b, t) { if (t <= 0) return a; // a <- mezcla(a,b)
  for (let i = 0; i < 44; i += 4) { const s = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3] < 0 ? -t : t; for (let j = i; j < i + 4; j++) a[j] = a[j] * (1 - t) + b[j] * s; }
  for (let i = 44; i < W; i++) a[i] += (b[i] - a[i]) * t; return a; }
const setQ = (q, o, i) => q.set(o[i], o[i + 1], o[i + 2], o[i + 3]).normalize();
const premul = (q, ax, a) => { if (a) q.premultiply(q3.setFromAxisAngle(ax, a)); };
// pose completa del rig desde un cuadro. zs: escala del paso
function apply(R, o, sk, zs, K) {
  const E = K || {}; setQ(R.hips.quaternion, o, 0); premul(R.hips.quaternion, AZ, E.lean || 0); setQ(R.spine.quaternion, o, 4); setQ(R.head.quaternion, o, 8);
  if (E.sx || E.sy) { R.spine.quaternion.premultiply(q3.setFromAxisAngle(AX, E.sx || 0)); premul(R.spine.quaternion, AY, E.sy || 0); }
  for (const [A, i] of [[R.aL, 12], [R.aR, 28]]) { setQ(A.cl || (A.cl = new THREE.Quaternion()), o, i); setQ(A.sh.quaternion, o, i + 4); setQ(A.el.quaternion, o, i + 8); setQ(A.hn || (A.hn = new THREE.Quaternion()), o, i + 12); }
  R.hips.position.set(o[44], o[45] + (E.dy || 0), o[46]);
  // si un pie apoyado queda más lejos que la pierna, baja la cadera
  const Hj = v0, jx = sk.jx * sk.k, qh = R.hips.quaternion; let hy = R.hips.position.y;
  for (let i = 0; i < 2; i++) { const f = 47 + i * 5, y = o[f + 1]; if (y > .12) continue; Hj.set((i ? 1 : -1) * jx, -.05, 0).applyQuaternion(qh); const dx = o[f] - R.hips.position.x - Hj.x, dz = o[f + 2] * zs - R.hips.position.z - Hj.z; hy = Math.min(hy, y - Hj.y + Math.sqrt(Math.max(.02, .772 - dx * dx - dz * dz))); }
  R.hips.position.y = hy; const qi = q2.copy(qh).invert(), a0 = E.air || 0;
  for (let i = 0; i < 2; i++) { const f = 47 + i * 5, L = i ? R.lR : R.lL; Hj.set((i ? 1 : -1) * jx, -.05, 0).applyQuaternion(qh).add(R.hips.position);
    const dx = o[f] - Hj.x, dy = Hj.y - o[f + 1], dz = o[f + 2] * zs - Hj.z, h = Math.hypot(dx, dy) * Math.sign(dy || 1), d = clamp(Math.hypot(h, dz), .2, .8785), yaw = clamp(o[f + 4], -.35, .35);
    const a = Math.acos(clamp((.2025 + d * d - .1849) / (.9 * d), -1, 1)); let kn = Math.PI - Math.acos(clamp((.2025 + .1849 - d * d) / .387, -1, 1)), th = Math.atan2(dz, h), up = a, pt = o[f + 3];
    if (a0 > .001) { const fw = E.sn >= 0 === (i === 0); th = lerp(th + a, fw ? 1 : -.12, a0) - a * (1 - a0); up = a * (1 - a0); kn = lerp(kn, fw ? 1.25 : .85, a0); }
    // muslo: abrir, balancear, girar la punta y doblar
    L.th.quaternion.copy(qi).multiply(q0.setFromAxisAngle(AZ, Math.atan2(dx, Math.max(.05, dy)))).multiply(q1.setFromAxisAngle(AX, -th)).multiply(q3.setFromAxisAngle(AY, yaw)).multiply(q1.setFromAxisAngle(AX, -up));
    L.kn.rotation.set(kn, 0, 0);
    // pie: queda como en la captura respecto del suelo
    if (a0 > .5) L.ft.rotation.set(.35, 0, 0); else { q0.copy(qh).multiply(L.th.quaternion).multiply(L.kn.quaternion).invert(); q0.multiply(q1.setFromAxisAngle(AY, yaw)).multiply(q3.setFromAxisAngle(AX, pt)); L.ft.quaternion.copy(q0); if (a0 > 0) L.ft.quaternion.slerp(q3.setFromAxisAngle(AX, .35), a0 * 2); } }
}
const GAITS = ['_w', '_wf', '_r', '_rf'];
function gait(sx, v, u, o) { // mezcla de caminar, caminar rápido, trotar y correr según la velocidad; devuelve el largo de paso de esa mezcla
  const C = GAITS.map(g => G.A.clips[sx + g]); let i = 0; while (i < 2 && v > C[i + 1].v) i++; const a = C[i], b = C[i + 1], t = clamp((v - a.v) / (b.v - a.v), 0, 1);
  frame(a, u * a.n, o); if (t > 0) mix(o, frame(b, u * b.n, tmp), t); return lerp(a.sl, b.sl, t); }
G.anim = function (R, dt, st) {
  if (!G.on || R.clasico) return false; const sx = R.look && R.look.sex === 'f' ? 'f' : 'm', sk = G.S[sx];
  const sp = st.speed, ac = R.psp === undefined ? 0 : clamp((sp - R.psp) / Math.max(dt, .008), -14, 12); R.psp = sp; R.acc = lerp(R.acc || 0, ac, Math.min(1, dt * 7));
  const k = Math.min(1, dt * 12), P = R.pose || (R.pose = {}), sm = (n, v, q = k) => P[n] = P[n] === undefined ? v : lerp(P[n], v, q);
  const v = sm('v', sp, Math.min(1, dt * 18)), piv = sm('piv', sp < .4 && !st.air ? clamp(Math.abs(st.turn) * 1.3, 0, .6) : 0), cr = sm('cr', +st.crouch || 0), air = sm('air', st.air ? 1 : 0, Math.min(1, dt * 16)), fl = sm('fl', st.flinch || 0), tn = sm('tn', st.turn || 0), t = st.t;
  const go = sst(.02, .6, v), mv = Math.max(go, piv), land = R.land || 0, sl = SB.stepLenAt(v) * (1 - .25 * cr); R.ph += sp * dt * Math.PI / sl + piv * dt * 8;
  // espera: cada persona parte en otro momento de su captura
  if (R.iu === undefined) R.iu = (window.SB_RIGS ? window.SB_RIGS.indexOf(R) * 37 : 0) % 100;
  const cI = G.A.clips[sx + (R.talkT > 0 ? '_t' : '_i')]; let zs = 1;
  if (mv < .999) frame(cI, t * cI.fps + R.iu, out);
  if (mv > .001) { const u = R.ph / (2 * Math.PI) - .25, s0 = gait(sx, v, u, gaitB); zs = piv > go ? 0 : sl / s0; for (const f of [49, 54]) gaitB[f] *= zs; if (mv >= .999) out.set(gaitB); else mix(out, gaitB, sst(0, 1, mv)); }
  if (cr > .01) { out[49] -= .13 * cr; out[54] += .13 * cr; }
  const run = sst(2, 3.1, v), lean = -tn * (.05 + .1 * clamp((v - 2) / 5, 0, 1)) * clamp(v / 2, 0, 1);
  const oe = R.oe || (R.oe = {}); oe.dy = -cr * .38 - land * .16; oe.lean = lean; oe.sx = cr * .32 + land * .22 + clamp(R.acc * (R.acc > 0 ? .03 : .022), -.2, .24) * (1 - air); oe.sy = tn * .12 * mv; oe.air = air; oe.sn = Math.sin(R.ph); oe.mv = mv; oe.cr = cr; oe.dt = dt;
  (R.of || (R.of = new Float64Array(64))).set(out); // js/pelea.js parte de esta pose
  apply(R, out, sk, 1, oe);
  if (window.SBP && cr < .3) SBP.salto(R, dt, !!st.air, v);
  premul(R.head.quaternion, AX, -(cr * .3 + land * .15)); premul(R.head.quaternion, AY, (1 - mv) * tn * .32 + tn * .25 * mv);
  R.grip = run * .5 * mv + .16;
  if (cr > .01 || fl > .01 || (air > .01 && !(window.SBP && SBP.ready))) for (const [A, sg] of [[R.aL, -1], [R.aR, 1]]) { A.sh.rotation.x += -(window.SBP && SBP.ready ? 0 : air) * .55 - cr * .3 - fl * 2.2; A.sh.rotation.z += sg * ((window.SBP && SBP.ready ? 0 : air) * .45 + cr * .06); A.el.rotation.x -= cr * .4 * (1 - run * .6) + (window.SBP && SBP.ready ? 0 : air) * .4 + fl * 1.45; }
  for (const A of [R.aL, R.aR]) { const m = A.m || (A.m = [0, 0, 0]); m[0] = A.sh.rotation.x; m[1] = A.sh.rotation.z; m[2] = A.el.rotation.x; }
  R.land = Math.max(0, land - dt * 4); return true;
};

/* ---------------- huesos desde el rig ---------------- */
const mq = {}; for (const k of ['h', 's', 'hd', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR', 'cL', 'cR', 'hL', 'hR', 's1', 's2', 'nk']) mq[k] = new THREE.Quaternion();
const SRC = { pelvis: 'h', spine_01: 's1', spine_02: 's2', spine_03: 's', clavicle_l: 'cL', clavicle_r: 'cR', neck_01: 'nk', head: 'hd', upperarm_l: 'shL', lowerarm_l: 'elL', hand_l: 'hL', upperarm_r: 'shR', lowerarm_r: 'elR', hand_r: 'hR', thigh_l: 'thL', calf_l: 'knL', foot_l: 'ftL', thigh_r: 'thR', calf_r: 'knR', foot_r: 'ftR' };
const br = () => ({ sh: new THREE.Quaternion(), el: new THREE.Quaternion(), cl: new THREE.Quaternion(), hn: new THREE.Quaternion() }), AL = br(), AR = br(), eu = new THREE.Euler();
const cur = []; for (let i = 0; i < 90; i++) cur[i] = new THREE.Quaternion();
G.drive = function (R, bones, S, simple) {
  const m = mq; m.h.copy(R.hips.quaternion); m.s.copy(m.h).multiply(R.spine.quaternion); m.hd.copy(m.s).multiply(R.head.quaternion);
  m.s1.copy(m.h).multiply(q0.copy(qI).slerp(R.spine.quaternion, .35)); m.s2.copy(m.h).multiply(q0.copy(qI).slerp(R.spine.quaternion, .7)); m.nk.copy(m.s).multiply(q0.copy(qI).slerp(R.head.quaternion, .4));
  // aL (x<0) es el lado derecho del cuerpo; aR el izquierdo.
  // Si otra pose del juego movió el brazo después de la captura (guardia, pesas, manubrio), se limpia el giro que dejó la captura.
  for (let i = 0; i < 2; i++) { const A = i ? R.aR : R.aL, z = i ? AR : AL, sg = i ? 1 : -1, e = A.sh.rotation, l = A.el.rotation, w = A.m ? clamp((Math.abs(e.x - A.m[0]) + Math.abs(e.z - A.m[1]) + Math.abs(l.x - A.m[2])) * 2.5, 0, 1) : 0;
    z.sh.copy(A.sh.quaternion); z.el.copy(A.el.quaternion); if (A.cl) z.cl.copy(A.cl); else z.cl.copy(qI); if (A.hn) z.hn.copy(A.hn); else z.hn.copy(qI);
    if (w > 0) { z.sh.slerp(q0.setFromEuler(eu.set(e.x, -sg * (.1 + .45 * sst(.4, .9, -e.x) * sst(.9, 1.8, -l.x)), e.z)), w); z.el.slerp(q0.setFromEuler(eu.set(l.x, 0, 0)), w); z.cl.slerp(qI, w); z.hn.slerp(qI, w); } }
  m.shR.copy(m.s).multiply(AL.sh); m.elR.copy(m.shR).multiply(AL.el); m.shL.copy(m.s).multiply(AR.sh); m.elL.copy(m.shL).multiply(AR.el);
  m.cR.copy(m.s).multiply(AL.cl); m.cL.copy(m.s).multiply(AR.cl); m.hR.copy(m.elR).multiply(AL.hn); m.hL.copy(m.elL).multiply(AR.hn);
  m.thR.copy(m.h).multiply(R.lL.th.quaternion); m.knR.copy(m.thR).multiply(R.lL.kn.quaternion); m.ftR.copy(m.knR).multiply(R.lL.ft.quaternion); m.thL.copy(m.h).multiply(R.lR.th.quaternion); m.knL.copy(m.thL).multiply(R.lR.kn.quaternion); m.ftL.copy(m.knL).multiply(R.lR.ft.quaternion);
  const fist = Math.max(R.fist || 0, R.grip || 0);
  for (const i of simple ? S.orderS : S.order) { const p = S.par[i], b = bones[i], s = SRC[S.names[i]];
    if (s) { cur[i].copy(m[s]).multiply(S.D[i]); b.quaternion.copy(q0.copy(p < 0 ? qI : cur[p]).invert()).multiply(cur[i]); }
    else { b.quaternion.copy(S.LR[i]); const c = S.curl[i]; if (c) b.quaternion.multiply(q1.setFromAxisAngle(c.ax, c.th ? (.1 + fist * .45) * (c.seg === 1 ? .3 : 1) : (c.seg === 1 ? .12 : .16) + fist * (c.seg === 1 ? 1.2 : 1.3))); cur[i].copy(p < 0 ? qI : cur[p]).multiply(b.quaternion); } }
  const H = R.hips.position, k = S.k, y = v0.set(0, -.05, 0).applyQuaternion(m.h); bones[S.idx.pelvis].position.set((H.x + y.x) / k, S.ank + (H.y + y.y - .07) / k, (H.z + y.z) / k);
};

/* ---------------- personas ---------------- */
const TL = new THREE.TextureLoader(), LOW = () => SB.TOUCH || SB.Q === 'baja';
const suelta = t => window.SBV ? SBV.suelta(t) : t; // 15.9.1: no guardar una segunda copia de la imagen
function tex(f, srgb, sc) { return new Promise((r, j) => TL.load(BASE + f, t => { t.flipY = false; if (sc < 1) { const c = document.createElement('canvas'), w = c.width = Math.round(t.image.width * sc), h = c.height = Math.round(t.image.height * sc), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t.image, 0, 0, w, h); const o = new THREE.CanvasTexture(c); o.flipY = false; o.needsUpdate = true; t.dispose(); t = o; }
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; r(suelta(t)); }, undefined, () => j(new Error(f)))); }
const wait = {}; // en el celular se cargan de a una, para no descomprimir veinte imágenes a la vez
let cola = Promise.resolve(); const turnos = f => { if (!SB.TOUCH) return f(); const p = cola.then(f); cola = p.catch(() => {}); return p; };
G.persona = id => wait[id] || (wait[id] = turnos(async () => {
  const big = id[0] === 'p', ch = LOW() ? 's/' : ''; // s/: las mismas imágenes a la mitad de tamaño, para el celular (el protagonista trae el doble de resolución)
  const [d, c, n, m] = await Promise.all([fetch(BASE + id + '.json').then(r => { if (!r.ok) throw new Error(id); return r.json(); }), tex(ch + id + '_c.webp', true, 1), tex(ch + id + '_n.webp', false, 1), tex(id + '_m.webp', false, LOW() && !big ? .5 : 1)]);
  const pu = new Uint16Array(b64(d.p).buffer), pos = new Float32Array(d.nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = d.lo[i % 3] + (d.hi[i % 3] - d.lo[i % 3]) * pu[i] / 65535;
  const S = G.S[d.sex], A = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(new Int8Array(b64(d.n).buffer), 3, true), uv: new THREE.BufferAttribute(new Uint16Array(b64(d.uv).buffer), 2, true), skinIndex: new THREE.BufferAttribute(b64(d.j), 4), skinWeight: new THREE.BufferAttribute(b64(d.w), 4, true) };
  // triángulos por nivel y por parte: 0 cuerpo, 1 cabeza, 2 pelo suelto (o cuello en el protagonista)
  const I = new Uint16Array(b64(d.i).buffer), part = []; let o = 0; for (const l of d.l) { part.push(l.map(k => { const s = I.subarray(o, o + k); o += k; return s; })); }
  const P = { mi: {}, id, sex: d.sex, S, A, part, seg: d.seg.length, map: c, nor: n, mask: m, tono: d.tono, lum: d.lum, geo: {} };
  P.g = (which = 'todo', far = 0) => { const k = which + far; if (P.geo[k]) return P.geo[k]; const L = part[far], neck = id === 'pH' ? 2 : id === 'pM' ? 3 : -1, pick = which === 'todo' ? L.filter((_, i) => i !== (id === 'pM' ? 3 : -1)) : which === 'cuerpo' ? [L[0]] : which === 'cuello' ? [L[neck]] : L.filter((_, i) => i > 0 && i !== neck);
    const nI = pick.reduce((a, b) => a + b.length, 0), ix = new Uint16Array(nI); let q = 0; for (const s of pick) { ix.set(s, q); q += s.length; } const g = new THREE.BufferGeometry(); for (const a in A) g.setAttribute(a, A[a]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.4); return (P.geo[k] = g); };
  G.P[id] = P; return P;
}));

/* ---------------- material: una sola imagen por persona, con la piel y la tela separadas por la máscara ---------------- */
const lin = a => new THREE.Color().setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace);
function material(P, u, inst, BT) {
  const m = new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.nor, roughness: 1, metalness: 0, envMapIntensity: .55, side: THREE.DoubleSide, alphaTest: .42 }), fem = P.sex === 'f' ? 1 : 0;
  const U = { gM: { value: P.mask }, gSkin: { value: u.skin || new THREE.Color(1, 1, 1) }, gArm: { value: u.arm || new THREE.Color(1, 1, 1) }, gTop: { value: u.top || new THREE.Vector4(1, 1, 1, 0) }, gBot: { value: u.bot || new THREE.Vector4(1, 1, 1, 0) }, gL: { value: new THREE.Vector2(...P.lum) } };
  m.userData.U = U; if (inst) U.gB = { value: BT.tex }, U.gBN = { value: G.S[P.sex].small.length };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    if (inst) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform sampler2D gB;uniform float gBN;attribute vec4 bI,bW;attribute float iF;attribute vec4 iT,iL;attribute float iS;varying vec4 vT,vL;varying float vS;
mat4 gBone(float b){int n=int(iF*gBN*3.+b*3.+.5),w=textureSize(gB,0).x;vec4 a=texelFetch(gB,ivec2(n%w,n/w),0),c=texelFetch(gB,ivec2((n+1)%w,(n+1)/w),0),d=texelFetch(gB,ivec2((n+2)%w,(n+2)/w),0);return transpose(mat4(a,c,d,vec4(0.,0.,0.,1.)));}`)
      .replace('#include <beginnormal_vertex>', `mat4 gm=gBone(bI.x)*bW.x+gBone(bI.y)*bW.y+gBone(bI.z)*bW.z+gBone(bI.w)*bW.w;vec3 objectNormal=mat3(gm)*normal;vT=iT;vL=iL;vS=iS;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=(gm*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D gM;uniform vec3 gSkin,gArm;uniform vec4 gTop,gBot;uniform vec2 gL;${inst ? 'varying vec4 vT,vL;varying float vS;' : ''}
float gSk,gHd;vec3 gDye(vec3 c,vec4 t,float l){float y=dot(c,vec3(.3,.59,.11));return mix(c,t.rgb*clamp(y/max(l,.012),.12,2.6),t.a);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{vec4 k=texture2D(gM,vMapUv);vec2 b=vec2(vMapUv.x*1.5,vMapUv.y);gHd=step(1.,b.x);gSk=k.r*(1.-step(1.,b.x)*step(.5,b.y));
 float sd=1.-step(.31,b.x)*step(b.x,.69),lg=sd*${fem ? 'step(.55,b.y)' : 'step(b.y,.46)'},tp=(1.-lg)*${fem ? 'max(step(.31,b.x)*step(b.x,.69)*step(b.y,.8),step(.28,b.y)*step(b.y,.55))' : 'step(b.y,.86)'};
 ${P.id === 'mB' ? 'lg=0.;tp=1.;' : ''}vec3 c=diffuseColor.rgb;float cl=(1.-gSk)*(1.-gHd);
 ${inst ? 'c=mix(c,gDye(c,vT,gL.x),cl*tp);c=mix(c,gDye(c,vL,gL.y),cl*lg);c*=mix(1.,vS,gSk);' : `{vec4 T=gTop;T.a*=${/^p/.test(P.id) ? 'k.g' : 'cl*tp'};float ink=smoothstep(.22,.5,dot(c,vec3(.333)));vec3 dy=gDye(c,vec4(T.rgb,1.),gL.x);vec3 li=dot(T.rgb,vec3(.333))>.4?vec3(.012):vec3(.72);c=mix(c,${/^p/.test(P.id) ? 'mix(dy,li,ink)' : 'dy'},T.a);}c=mix(c,gDye(c,gBot,gL.y),cl*lg);`}
 c*=mix(vec3(1.),gSkin*mix(gArm,vec3(1.),gHd),gSk);float gy=dot(c,vec3(.3,.59,.11));c=mix(c,mix(vec3(gy),c,.8)*1.14,gSk);diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(mix(.86,.62,gHd),.52,gSk);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{vec3 ld=directionalLights[0].direction;float nl=dot(normal,ld),wr=clamp((nl+.45)/1.45,0.,1.);reflectedLight.directDiffuse+=gSk*max(0.,wr-max(nl,0.))*directionalLights[0].color*diffuseColor.rgb*vec3(.75,.27,.16)*.28;}
#endif`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
if(!(gl_FragColor.r>=0.&&gl_FragColor.g>=0.&&gl_FragColor.b>=0.&&gl_FragColor.r<400.))gl_FragColor=vec4(diffuseColor.rgb*.5,1.);`); };
  m.customProgramCacheKey = () => 'sbg1' + (inst ? 'i' : /^p/.test(P.id) ? 'p' : 'r') + fem + (P.id === 'mB' ? 'b' : ''); return m;
}

/* ---------------- quién es quién ---------------- */
const MEN = ['h11', 'h01', 'h06', 'hT', 'h12', 'h14', 'h04', 'h20'], WOM = ['m17', 'm08', 'm12', 'm01', 'mD', 'm13', 'm03']; // los primeros son los mismos de la calle: en el celular no se carga nadie más
G.CARAS = { m: ['pH', 'h11', 'h01', 'h06', 'h12', 'h04', 'h14', 'h20'], f: ['pM', 'm17', 'm03', 'm01', 'm13', 'mD', 'm12'] };
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0; return h; };
let turno = 0;
G.elige = R => { // qué persona corresponde a cada rig; null = se queda con el cuerpo anterior
  const L = R.look; if (!G.on || !L || L.clasico || (L.barefoot && !L.gi) || L.top === 'nada' || R.opt?.clasico) return null; const f = L.sex === 'f';
  if (L.gi) return L.gi === 'profe' ? { cuerpo: 'pH', cara: G.CARAS.m[1] } : { cuerpo: f ? 'mD' : 'hD', ropa: 1 }; // en el dojo se entrena con ropa deportiva
  if (L.persona) return { cuerpo: L.persona, ropa: 1 };
  if (!R.opt?.noLogo && L.topHex === undefined) return { cuerpo: f ? 'pM' : 'pH', cara: G.CARAS[f ? 'f' : 'm'][(L.cara | 0) % (f ? 7 : 8)] };
  if (L.name === 'El Kine') return { cuerpo: 'kI' }; if (/^Don /.test(L.name || '')) return { cuerpo: 'h05' };
  if (L.gloveHex !== undefined || !R.opt?.noLogo) return { cuerpo: f ? 'mD' : L.beard && turno++ % 3 === 0 ? 'h20' : 'hD', ropa: 1 };
  const A = (f ? WOM : MEN).slice(0, window.SBV?.lv ? 2 : SB.TOUCH ? 4 : 8); return { cuerpo: A[L.name ? hash(L.name) % A.length : turno++ % A.length], ropa: L.name ? 0 : 1 };
};
const need = c => [...new Set([c.cuerpo, c.cara].filter(Boolean))];
G.listo = c => need(c).every(i => G.P[i]);
G.pide = c => Promise.all(need(c).map(G.persona));
G.build = function (R, c) {
  const L = R.look, B = G.P[c.cuerpo], S = B.S, C = c.cara && c.cara !== c.cuerpo ? G.P[c.cara] : null, g = new THREE.Group(); g.name = 'human';
  const bones = S.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(S.restP[i]); b.quaternion.copy(S.LR[i]); return b; }); bones.forEach((b, i) => S.par[i] < 0 ? g.add(b) : bones[S.par[i]].add(b));
  const sk = new THREE.Skeleton(bones, S.inv.map(m => m.clone())), sh = !R.opt?.noShadow, ms = [], id = new THREE.Matrix4();
  const mk = (P, w, u, own) => { const m = new THREE.SkinnedMesh(P.g(w, 0), material(P, u)); m.bind(sk, id); m.castShadow = sh; m.receiveShadow = true; m.frustumCulled = false; m.userData.lod = [0, 1, 2].map(k => P.g(w, k)); g.add(m); ms.push(m); return m; };
  // la piel del cuerpo toma el tono de la cara, y ambas el tono elegido en el creador
  const face = lin((C || B).tono[1]), arm = lin(B.tono[0]), ar = new THREE.Color(face.r / arm.r, face.g / arm.g, face.b / arm.b), one = new THREE.Color(1, 1, 1); let skin = one;
  if (c.cara) { const T = new THREE.Color(SB.PAL.skin[L.skin | 0]), base = new THREE.Color(SB.PAL.skin[2]), d = L.skin === 2 && !(L.cara | 0) ? 0 : 1; if (d) { const fl = face.r * .3 + face.g * .59 + face.b * .11, tl = T.r * .3 + T.g * .59 + T.b * .11; const q = clamp(tl / fl, .3, 1.9); skin = new THREE.Color(q * lerp(1, T.r / tl / (face.r / fl), .5), q * lerp(1, T.g / tl / (face.g / fl), .5), q * lerp(1, T.b / tl / (face.b / fl), .5)); } }
  const dye = (h, a = .92) => { const q = new THREE.Color(h); return new THREE.Vector4(q.r, q.g, q.b, a); }, u = { skin, arm: ar };
  if (c.cara) { if (L.topC) u.top = dye(SB.PAL.topC[L.topC]); if (L.botC) u.bot = dye(SB.PAL.botC[L.botC], .8); }
  else { if (c.ropa && L.topHex !== undefined) u.top = dye(L.topHex, .85); if (c.ropa && L.botHex !== undefined) u.bot = dye(L.botHex, .8); }
  mk(B, C ? 'cuerpo' : 'todo', u); if (C) { const uc = { skin }; mk(C, 'cabeza', uc); const nk = new THREE.SkinnedMesh(B.g('cuello', 0), material(C, uc)); nk.bind(sk, id); nk.castShadow = false; nk.receiveShadow = true; nk.frustumCulled = false; nk.userData.lod = [0, 1, 2].map(k => B.g('cuello', k)); g.add(nk); ms.push(nk); }
  g.userData = { bones, skel: sk, S, ms, lod: 0, gente: c, M: { idx: S.idx, names: S.names, D: S.D, meta: { s: 1 } } };
  // anclas de las manos, orientadas como el rig
  const anc = b => { const o = new THREE.Object3D(), i = S.idx[b]; o.quaternion.copy(S.D[i]).invert(); o.position.set(0, -.085, .015).applyQuaternion(o.quaternion); bones[i].add(o); return o; }; R.handR = anc('hand_l'); R.handL = anc('hand_r');
  if (L.gloveHex !== undefined) for (const an of [R.handR, R.handL]) { const q = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshStandardMaterial({ color: L.gloveHex, roughness: .45 })); q.scale.set(1, 1.15, 1.1); q.castShadow = true; an.add(q); }
  const bi = b => bones[S.idx[b]]; g.userData.ojos = ['f_LEyeBlinkTop', 'f_REyeBlinkTop'].map(n => S.idx[n]).filter(i => i !== undefined).map(i => ({ b: bones[i], p: S.restP[i].clone(), d: v0.set(0, -.0085, .002).applyQuaternion(S.Qr[S.par[i]].clone().invert()).clone() })); g.userData.boca = S.idx.f_MJaw !== undefined && { b: bi('f_MJaw'), q: S.LR[S.idx.f_MJaw], ax: new THREE.Vector3(1, 0, 0).applyQuaternion(S.Qr[S.idx.f_MJaw].clone().invert()) };
  g.userData.par = Math.random() * 5; return g;
};
G.sync = function (R, d2) { // detalle según distancia, parpadeo y huesos
  const u = R.h.g.userData, k = SB.TOUCH ? 1 : 1.6, l = d2 < 64 * k * k ? 0 : d2 < 400 * k * k ? 1 : 2; if (l !== u.lod) { u.lod = l; for (const m of u.ms) m.geometry = m.userData.lod[l]; }
  G.drive(R, u.bones, u.S, l === 2);
  if (l === 0) { const t = performance.now() / 1000 + u.par, c = t % 4.3, w = c < .16 ? Math.sin(c / .16 * Math.PI) : 0; for (const e of u.ojos) e.b.position.copy(e.p).addScaledVector(e.d, w);
    if (u.boca) { const h = R.talkT > 0 ? .05 + .09 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 0; u.boca.b.quaternion.copy(u.boca.q); if (h) u.boca.b.quaternion.multiply(q1.setFromAxisAngle(u.boca.ax, h)); } }
};

/* ---------------- multitud: cada persona se dibuja una vez por modelo; el movimiento sale de una textura con los huesos ---------------- */
const mkRig = () => { const N = () => new THREE.Object3D(), arm = () => ({ sh: N(), el: N() }), leg = () => ({ th: N(), kn: N(), ft: N() }); return { hips: N(), spine: N(), head: N(), aL: arm(), aR: arm(), lL: leg(), lR: leg(), ph: 0, pose: {}, land: 0 }; };
function telar(S, n) { // textura con n cuadros de huesos y la función que escribe cada uno
  const nb = S.small.length, w = 1024, h = Math.ceil(n * nb * 3 / w), D = new Float32Array(w * h * 4), root = new THREE.Object3D(), bones = S.names.map(() => new THREE.Object3D()), M = new THREE.Matrix4(); bones.forEach((b, i) => { b.position.copy(S.restP[i]); b.quaternion.copy(S.LR[i]); (S.par[i] < 0 ? root : bones[S.par[i]]).add(b); });
  const put = (R, f) => { G.drive(R, bones, S, true); root.updateMatrixWorld(true); S.small.forEach((b, k) => { const e = M.multiplyMatrices(bones[b].matrixWorld, S.inv[b]).elements, o = (f * nb + k) * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) D[o + r * 4 + c] = e[c * 4 + r]; }); };
  const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return { put, tex: t }; }
function bakePoses(sx, poses) { const S = G.S[sx], T = telar(S, poses.length), R = mkRig(); R.look = { sex: sx }; R.iu = 0; poses.forEach((f, i) => { for (const A of [R.aL, R.aR]) { A.cl = A.hn = A.m = undefined; } R.grip = .16; f(R); T.put(R, i); }); return { tex: T.tex }; }
function bakeBones(sx) {
  const S = G.S[sx], C = G.A.clips, R = mkRig(), list = { w: '_w', wf: '_wf', r: '_r', i: '_i', t: '_t', p: '_p', h: '_h', c: '_c' }, at = {}; let n = 0; for (const k in list) { at[k] = [n, C[sx + list[k]].n]; n += C[sx + list[k]].n; } at.pw = [n, 32]; n += 32;
  const T = telar(S, n), put = f => { R.grip = .16; T.put(R, f); };
  for (const k in list) { const c = C[sx + list[k]]; for (let i = 0; i < c.n; i++) { apply(R, frame(c, i, out), S, 1); put(at[k][0] + i); } }
  const cp = C[sx + '_p'], cw = C[sx + '_w']; for (let i = 0; i < 32; i++) { frame(cw, i, out); frame(cp, i / 32 * 20 + 5, tmp); for (let j = 4; j < 44; j++) out[j] = tmp[j]; apply(R, out, S, 1); put(at.pw[0] + i); }
  return { tex: T.tex, at };
}
const HC = [0x23262c, 0xe6e2d8, 0x5d2a2a, 0x2c4660, 0x55614a, 0x8d8f92, 0xb79b6c, 0x7c4b3a, 0x3f3a4a, 0x9fb3c4], BC = [0x1d2026, 0x33445c, 0x54503f, 0x6d6a66, 0x8b7a5c, 0x26303a];
G.CR = null;
const malla = (P, l, n, bt, sh) => { const src = P.g('todo', l), g = new THREE.BufferGeometry(), S = P.S; for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index);
    const bi = P.bI || (P.bI = new THREE.BufferAttribute(Uint8Array.from(src.attributes.skinIndex.array, j => S.toSmall[j]), 4)); g.setAttribute('bI', bi); g.setAttribute('bW', src.attributes.skinWeight);
    const im = new THREE.InstancedMesh(g, P.mi[bt] || (P.mi[bt] = material(P, { arm: (() => { const f = lin(P.tono[1]), a = lin(P.tono[0]); return new THREE.Color(f.r / a.r, f.g / a.g, f.b / a.b); })() }, true, G.BT[bt])), n); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = !!sh; im.receiveShadow = true; im.userData.q = 1;
    for (const [a, s] of [['iF', 1], ['iT', 4], ['iL', 4], ['iS', 1]]) { const x = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, x); } SB.scene.add(im); return im; };
G.multitud = async function () { // devuelve true cuando la multitud nueva quedó lista
  const peds = SB.peds, pim = SB.pedIM, ids = SB.Q === 'baja' ? ['h11', 'm17', 'h06', 'm08', 'hT', 'm12'] : window.SBV?.lv ? ['h11', 'm17', 'h01', 'm08'] : SB.TOUCH ? ['h11', 'm17', 'h01', 'm08', 'h06', 'm12', 'hT', 'm01'] : ['h11', 'm17', 'h01', 'm08', 'h06', 'm12', 'hT', 'm01', 'h12', 'mD', 'h04', 'm13', 'h14', 'm03'];
  const Ps = await Promise.all(ids.map(G.persona)), n = ids.length, cap = new Array(n).fill(0), rnd = Math.random; G.BT = G.BT || { m: bakeBones('m'), f: bakeBones('f') };
  peds.forEach((P, i) => { P._cv = i % n; cap[P._cv]++; P._sz = (Ps[P._cv].sex === 'f' ? .95 : .955) + (rnd() + rnd() - 1) * .05; P._if = Math.floor(rnd() * 500);
    const c = new THREE.Color(HC[Math.floor(rnd() * HC.length)]), b = new THREE.Color(BC[Math.floor(rnd() * BC.length)]); P._gt = [c.r, c.g, c.b, rnd() < .38 ? 0 : .88]; P._gb = [b.r, b.g, b.b, rnd() < .5 ? 0 : .8]; P._gs = .78 + rnd() * .26; });
  G.CR = Ps.map((P, i) => ({ P, L: [malla(P, 0, 6, P.sex), malla(P, 1, Math.min(14, cap[i]), P.sex), malla(P, 2, cap[i], P.sex)] })); for (const k of ['t', 'h', 'l', 'r', 'a', 'b']) pim[k].visible = false; return true;
};
// otras multitudes con poses propias (la playa): poses = lista de funciones que acomodan el rig
G.tropa = async function (clave, ids, caps, poses, sh) {
  const Ps = await Promise.all(ids.map(G.persona)); for (const x of ['m', 'f']) if (!G.BT[clave + x]) G.BT[clave + x] = bakePoses(x, poses);
  return Ps.map((P, i) => [malla(P, 0, 8, clave + P.sex, sh), malla(P, 1, Math.max(1, Math.min(24, caps[i])), clave + P.sex, sh), malla(P, 2, Math.max(1, caps[i]), clave + P.sex, false)]); };
G.pon = function (im, M, f, t, b, s) { if (im.count >= im.instanceMatrix.count) return false; const j = im.count++, A = im.geometry.attributes; im.setMatrixAt(j, M); A.iF.setX(j, f); A.iT.setXYZW(j, t[0], t[1], t[2], t[3]); A.iL.setXYZW(j, b[0], b[1], b[2], b[3]); A.iS.setX(j, s); return true; };
G.fin = function (im) { im.visible = im.count > 0; if (im.count) { im.instanceMatrix.needsUpdate = true; for (const a of ['iF', 'iT', 'iL', 'iS']) im.geometry.attributes[a].needsUpdate = true; } };
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _fr = new THREE.Frustum(), _sp = new THREE.Sphere(new THREE.Vector3(), 1.3);
G.actualiza = function (shadeAt, lit) {
  const peds = SB.peds, C = SB.camera, cam = C.position, D = SB.detail || 1, T = SB.TOUCH, e = SB.pedIM.t.instanceMatrix.array, d0 = ((T ? 5 : 8) * D) ** 2, d1 = ((T ? 18 : 30) * D) ** 2, d3 = ((T ? 140 : 230) * D) ** 2, tau = Math.PI * 2, t = performance.now() / 1000; let vis = 0;
  C.updateMatrixWorld(); _fr.setFromProjectionMatrix(_m.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); for (const c of G.CR) for (const m of c.L) m.count = 0;
  for (const P of peds) { const o = P.i * 16, x = e[o + 12], y = e[o + 13], z = e[o + 14]; if (y < -100) continue; const dx = x - cam.x, dz = z - cam.z, d2 = dx * dx + dz * dz; if (d2 > d3) continue;
    const mov = P._lph !== P.ph; P._lph = P.ph; _sp.center.set(x, y + .9, z); if (!_fr.intersectsSphere(_sp)) continue;
    const c = G.CR[P._cv], at = G.BT[c.P.sex].at, u = (((P.ph / tau - .25) % 1) + 1) % 1; let f;
    if (mov) { const a = P.pose === 'run' ? at.r : P.pose === 'phonew' ? at.pw : P._if & 1 ? at.wf : at.w; f = a[0] + Math.floor(u * a[1]) % a[1]; }
    else { const a = P.talk > 0 ? at.t : P.pose === 'phone' ? P._if & 2 ? at.c : at.p : P.pose === 'wave' ? at.h : at.i; f = a[0] + (Math.floor(t * 10) + P._if) % a[1]; }
    let l = d2 < d0 ? 0 : d2 < d1 ? 1 : 2; while (l < 2 && c.L[l].count >= c.L[l].instanceMatrix.count) l++; const im = c.L[l]; if (im.count >= im.instanceMatrix.count) continue; const j = im.count++, gy = y - Math.abs(Math.cos(P.ph)) * .04; vis++;
    _p.set(x, gy, z); _q.setFromAxisAngle(AY, Math.atan2(e[o + 8], e[o])); _s.setScalar(P._sz); im.setMatrixAt(j, _m.compose(_p, _q, _s)); const A = im.geometry.attributes; A.iF.setX(j, f); A.iT.setXYZW(j, ...P._gt); A.iL.setXYZW(j, ...P._gb); A.iS.setX(j, P._gs);
    if (lit && d2 < 3600) shadeAt(x, gy, z, 1.7 * P._sz); }
  for (const c of G.CR) for (const m of c.L) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; for (const a of ['iF', 'iT', 'iL', 'iS']) m.geometry.attributes[a].needsUpdate = true; } } G.stats.vis = vis;
};

/* ---------------- gimnasio de Playa Brava: la gente que entrena (antes eran figuras de bloques) ---------------- */
const piernas = (R, a, b, sep = 0) => { for (const [L, s] of [[R.lL, -1], [R.lR, 1]]) { L.th.rotation.set(-a, 0, s * sep); L.kn.rotation.set(a + b, 0, 0); L.ft.rotation.set(-b, 0, 0); } R.hips.position.set(0, .12 + .45 * Math.cos(a) + .43 * Math.cos(b), -(.45 * Math.sin(a) - .43 * Math.sin(b))); };
const brazo = (A, x, y, z, e) => { A.sh.rotation.set(x, y, z); A.el.rotation.set(e, 0, 0); };
const EJ = {
  squat(R, p) { const k = (1 - Math.cos(p * 2.2)) / 2; piernas(R, 1.62 * k, .72 * k, .13 + .1 * k); R.hips.rotation.set(.35 * k, 0, 0); for (const L of [R.lL, R.lR]) L.th.rotation.x -= .35 * k; R.spine.rotation.set(.2 * k, 0, 0); R.head.rotation.set(-.4 * k, 0, 0); brazo(R.aL, -.1 - 1.7 * k, 0, -.06, -.25); brazo(R.aR, -.1 - 1.7 * k, 0, .06, -.25); },
  jacks(R, p) { const k = (1 - Math.cos(p * 5)) / 2, j = Math.abs(Math.sin(p * 5)); piernas(R, .16 * (1 - j), .14 * (1 - j), .05 + .33 * k); R.hips.position.y += .1 * j - .05 * k; R.hips.rotation.set(0, 0, 0); R.spine.rotation.set(.04, 0, 0); R.head.rotation.set(0, 0, 0); brazo(R.aL, -.12, 0, -.1 - 2.6 * k, -.25); brazo(R.aR, -.12, 0, .1 + 2.6 * k, -.25); },
  pushup(R, p) { const k = (1 - Math.cos(p * 2.4)) / 2, h = .24 + .35 * k, th = Math.asin((h - .06) / 1.42), al = Math.acos(clamp(h / .62, -1, 1)); piernas(R, 0, 0, .05); R.hips.position.set(0, .1 + .92 * Math.sin(th), .92 * Math.cos(th) - .7); R.hips.rotation.set(Math.PI / 2 - th, 0, 0); for (const L of [R.lL, R.lR]) L.ft.rotation.x = -.35; R.spine.rotation.set(0, 0, 0); R.head.rotation.set(-.35, 0, 0); for (const [A, s] of [[R.aL, -1], [R.aR, 1]]) brazo(A, -(Math.PI / 2 - th) + al, 0, s * (.12 + .3 * (1 - k)), -2 * al); },
  lunge(R, p) { const k = (1 - Math.cos(p * 2)) / 2; piernas(R, 1.35 * k, .1 * k); R.lR.th.rotation.set(.42 * k, 0, .03); R.lR.kn.rotation.set(1.5 * k, 0, 0); R.lR.ft.rotation.set(-.5 * k, 0, 0); R.hips.position.z = -.2 * k; R.hips.rotation.set(0, 0, 0); R.spine.rotation.set(.06, 0, 0); R.head.rotation.set(0, 0, 0); brazo(R.aL, .25, .5, -.55, -1.5); brazo(R.aR, .25, -.5, .55, -1.5); },
  pullup(R, p) { const k = (1 - Math.cos(p * 2)) / 2, h = .62 - .4 * k, al = Math.acos(h / .62); piernas(R, .15, .75 * (.5 + k * .3)); R.hips.position.set(0, 1, 0); R.hips.rotation.set(-.08, 0, 0); R.spine.rotation.set(-.1 * k, 0, 0); R.head.rotation.set(-.25, 0, 0); for (const [A, s] of [[R.aL, -1], [R.aR, 1]]) brazo(A, -Math.PI + al, 0, s * .12, -2 * al); return h; } };
let gym = null;
G.gym = function (lista, t) {
  if (!G.on) return false; const P = SB.player, near = Math.abs(P.x - SB.GYM.x) < 260 && Math.abs(P.z - SB.GYM.z) < 260;
  if (!gym) { if (!near) return true; const T = [0x1a1c20, 0x2f4a63, 0x7a2f2c, 0xd6d3ca, 0x3f5a48]; gym = lista.map((a, i) => { a.root.visible = false; const f = i % 2 === 1, co = a.type === 'coach', marca = co || i % 3 === 0; // instructor y parte del grupo con la polera del club
      const look = marca ? { sex: co ? 'm' : f ? 'f' : 'm', cara: co ? 1 : f ? 1 : 3, botC: co ? 0 : 1 } : { sex: f ? 'f' : 'm', persona: f ? 'mD' : 'hD', topHex: T[i % 5], botHex: 0x1d2026 }; const R = SB.buildGoku(look, { noShadow: SB.TOUCH && !co, noLogo: !marca }); R.root.position.set(a.x, a.y, a.z); R.root.rotation.y = a.face; return R; }); }
  lista.forEach((a, i) => { a.root.visible = false; const R = gym[i]; R.root.visible = near; if (!near) return; const p = t + a.ph; if (a.type === 'coach') { R.talkT = 1; G.anim(R, .016, { speed: 0, crouch: 0, air: false, turn: 0, t, flinch: 0 }); return; }
    R.grip = a.type === 'pullup' ? 1 : a.type === 'pushup' ? 0 : .25; const h = EJ[a.type](R, p); if (h) R.root.position.y = SB.GYM.y + 2.72 - h - 1.53; }); return true; };

/* ---------------- arranque ---------------- */
G.carga = (async () => {
  try {
    if (/[?&]gente=0/.test(location.search)) throw new Error('apagada'); await new Promise(r => { const w = () => window.SB && SB.PAL && SB.camera ? r() : setTimeout(w, 80); w(); });
    const a = await fetch(BASE + 'anim.json').then(r => { if (!r.ok) throw new Error('anim ' + r.status); return r.json(); }); F = new Int16Array(b64(a.d).buffer); W = a.w; G.A = a; G.S.m = skel('m', a.sk.m); G.S.f = skel('f', a.sk.f);
    const L = SB.getLook(), c = { cuerpo: L.sex === 'f' ? 'pM' : 'pH', cara: G.CARAS[L.sex === 'f' ? 'f' : 'm'][(L.cara | 0) % (L.sex === 'f' ? 7 : 8)] }; if (!L.clasico) await G.pide(c); G.on = G.ready = true; console.log('[gente] lista'); return true;
  } catch (e) { G.falla = String(e.message || e); console.warn('[gente] se mantienen los cuerpos anteriores:', G.falla); return false; }
})();
