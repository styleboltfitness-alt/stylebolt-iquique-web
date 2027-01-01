// STYLE.BOLT: Iquique · pelea.js 1.0 (beta 15.13) · PELEA CON MOVIMIENTOS CAPTURADOS
// Guardia, golpes, patadas, esquiva, caída y levantada salen de personas reales: CMU Graphics Lab Motion Capture Database
// (mocap.cs.cmu.edu, uso libre también comercial). tools/pelea_bvh.py los traduce al rig del juego.
// combat.js manda (qué golpe, cuándo llega, cuánto duele); aquí solo se decide cómo se mueve el cuerpo.
// Si el archivo no carga, o la persona usa el cuerpo clásico, siguen las poses dibujadas a mano de combat.js.
import * as THREE from 'three';
const W = 67, P = { ready: false, C: null }; window.SBP = P; let F = null;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), qi = Q(), H = V(), A = V(), n = V(), p = V(), tx = V(), ty = V(), tz = V(), m4 = new THREE.Matrix4(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const QS = [...Array(11).keys()].map(i => i * 4).concat(53, 63), tmp = new Float64Array(W), X = new Float64Array(W), B = new Float64Array(W);
const arms = [12, 16, 20, 24, 28, 32, 36, 40], torso = [0, 4, 8];

// cuadro u (con decimales) de una captura
function frame(c, u, o, loop) { const N = c.n, a = loop ? ((Math.floor(u) % N) + N) % N : clamp(Math.floor(u), 0, N - 1), b = loop ? (a + 1) % N : Math.min(N - 1, a + 1), f = loop ? u - Math.floor(u) : clamp(u - a, 0, 1), i0 = (c.o + a) * W, i1 = (c.o + b) * W; for (let i = 0; i < W; i++) o[i] = F[i0 + i] / 12000; for (let i = 0; i < W; i++) tmp[i] = F[i1 + i] / 12000; return mix(o, tmp, f); }
function mq(a, b, i, t) { const s = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3] < 0 ? -1 : 1; let l = 0; for (let j = i; j < i + 4; j++) { a[j] += (b[j] * s - a[j]) * t; l += a[j] * a[j]; } l = Math.sqrt(l) || 1; for (let j = i; j < i + 4; j++) a[j] /= l; }
function mix(a, b, t, qs = QS, pos = true) { if (t <= 0) return a; for (const i of qs) mq(a, b, i, t); if (pos) for (let i = 44; i < W; i++) if (!(i >= 53 && i < 57) && i < 63) a[i] += (b[i] - a[i]) * t; return a; }
const rotQ = (o, i, ax, a) => { q0.set(o[i], o[i + 1], o[i + 2], o[i + 3]).premultiply(q1.setFromAxisAngle(ax, a)); o[i] = q0.x; o[i + 1] = q0.y; o[i + 2] = q0.z; o[i + 3] = q0.w; };
// la pose de marcha o espera (formato de gente.js) pasada a este formato
function base(R, o) { const s = R.of, E = R.oe; for (let i = 0; i < 47; i++) o[i] = s[i]; o[45] += E.dy; rotQ(o, 0, AZ, E.lean); rotQ(o, 4, AX, E.sx); rotQ(o, 4, AY, E.sy);
  for (let k = 0; k < 2; k++) { const a = 47 + k * 5, b = 47 + k * 10, y = clamp(s[a + 4], -.35, .35); o[b] = s[a]; o[b + 1] = s[a + 1]; o[b + 2] = s[a + 2]; o[b + 3] = Math.sin(y); o[b + 4] = 0; o[b + 5] = Math.cos(y); q0.setFromAxisAngle(AY, y).multiply(q1.setFromAxisAngle(AX, s[a + 3])); o[b + 6] = q0.x; o[b + 7] = q0.y; o[b + 8] = q0.z; o[b + 9] = q0.w; } return o; }
// gira el cuerpo entero alrededor de donde está parado (patadas con giro)
function gira(o, a) { if (!a) return; const c = Math.cos(a), s = Math.sin(a), r = i => { const x = o[i], z = o[i + 2]; o[i] = x * c + z * s; o[i + 2] = z * c - x * s; }; for (const i of [44, 47, 50, 57, 60]) r(i); for (const i of [0, 53, 63]) rotQ(o, i, AY, a); }
// los pies mandan: la pierna se dobla lo justo para llegar
function aplica(R, o) { const sq = (q, i) => q.set(o[i], o[i + 1], o[i + 2], o[i + 3]).normalize(); sq(R.hips.quaternion, 0); sq(R.spine.quaternion, 4); sq(R.head.quaternion, 8);
  for (const [M, i] of [[R.aL, 12], [R.aR, 28]]) { sq(M.cl || (M.cl = Q()), i); sq(M.sh.quaternion, i + 4); sq(M.el.quaternion, i + 8); sq(M.hn || (M.hn = Q()), i + 12); M.m = [M.sh.rotation.x, M.sh.rotation.z, M.el.rotation.x]; }
  const sk = SBG.S[R.look && R.look.sex === 'f' ? 'f' : 'm'], jx = sk.jx * sk.k, qh = R.hips.quaternion; let hy = o[45];
  for (let i = 0; i < 2; i++) { const f = 47 + i * 10; if (o[f + 1] > .12) continue; H.set((i ? 1 : -1) * jx, -.05, 0).applyQuaternion(qh); const dx = o[f] - o[44] - H.x, dz = o[f + 2] - o[46] - H.z; hy = Math.min(hy, o[f + 1] - H.y + Math.sqrt(Math.max(.02, .772 - dx * dx - dz * dz))); }
  R.hips.position.set(o[44], hy, o[46]); qi.copy(qh).invert();
  for (let i = 0; i < 2; i++) { const f = 47 + i * 10, L = i ? R.lR : R.lL; H.set((i ? 1 : -1) * jx, -.05, 0).applyQuaternion(qh).add(R.hips.position); n.set(o[f], o[f + 1], o[f + 2]).sub(H); const d = clamp(n.length(), .2, .8785); n.normalize(); p.set(o[f + 3], o[f + 4], o[f + 5]).addScaledVector(n, -n.x * o[f + 3] - n.y * o[f + 4] - n.z * o[f + 5]).normalize();
    const c = clamp((.2025 + d * d - .1849) / (.9 * d), -1, 1), s = Math.sqrt(1 - c * c), kn = Math.PI - Math.acos(clamp((.2025 + .1849 - d * d) / .387, -1, 1));
    ty.copy(n).multiplyScalar(-c).addScaledVector(p, -s); tz.copy(p).multiplyScalar(c).addScaledVector(n, -s); tx.crossVectors(ty, tz); q2.setFromRotationMatrix(m4.makeBasis(tx, ty, tz)); L.th.quaternion.copy(qi).multiply(q2); L.kn.rotation.set(kn, 0, 0); q3.copy(q2).multiply(L.kn.quaternion).invert(); q0.set(o[f + 6], o[f + 7], o[f + 8], o[f + 9]).normalize(); L.ft.quaternion.copy(q3.multiply(q0)); } }

/* pasos de pelea: en guardia se avanza, retrocede y rodea al rival sin cruzar los pies, y cada pie queda quieto mientras apoya */
function paso(R) { const S = R.paso || (R.paso = { x: 0, z: 0, vx: 0, vz: 0, f: 0 }), x = R.root.position.x, z = R.root.position.z, dt = clamp(R.oe.dt, .004, .1), dx = x - S.x, dz = z - S.z; S.x = x; S.z = z; S.dt = dt;
  if (Math.hypot(dx, dz) > 1.2) return Math.hypot(S.vx, S.vz); const y = R.root.rotation.y, c = Math.cos(y), s = Math.sin(y), a = Math.min(1, dt * 12); S.vx += ((dx * c - dz * s) / dt - S.vx) * a; S.vz += ((dz * c + dx * s) / dt - S.vz) * a; return Math.hypot(S.vx, S.vz); }
function pies(R, v) { const S = R.paso, L = clamp(.3 + v * .16, .3, .75), w = sst(.15, .6, v); S.f = (S.f + v * S.dt / (2 * L)) % 1; if (w <= 0) return; const ux = S.vx / (v || 1), uz = S.vz / (v || 1);
  for (let i = 0; i < 2; i++) { const f = 47 + i * 10, h = (S.f + i * .5) % 1, ap = h < .5, r = ap ? .5 - h * 2 : -.5 + sst(0, 1, h * 2 - 1); B[f] += ux * r * L * w; B[f + 2] += uz * r * L * w; if (!ap) { const e = Math.sin((h * 2 - 1) * Math.PI); B[f + 1] += e * (.05 + .03 * v) * w; rotQ(B, f + 6, AX, .25 * e * w); } }
  B[45] += Math.cos(S.f * 4 * Math.PI) * .012 * w; B[44] *= 1 - .5 * w; }

/* qué captura usa cada golpe: gy = vuelta completa antes de llegar, up = salto, i y s = hasta y desde cuándo se mezcla con la guardia, p = cuánto mueven los pies */
const USA = { jab: { c: 'jab', p: .6 }, cross: { c: 'cross', i: .22, p: .6 }, hook: { c: 'hook', i: .3, p: .5 }, upper: { c: 'upper', i: .34, p: .5 }, front: { c: 'front' }, round: { c: 'round' }, side: { c: 'side' }, low: { c: 'low' }, knee: { c: 'knee', up: .42 }, axe: { c: 'axe' }, spin: { c: 'round', gy: -1, up: .1 }, back: { c: 'side', gy: 1 }, dodge: { c: 'esquiva', h: .42, i: .3, s: .55 } };
P.on = R => P.ready && !!R.of && !R.clasico && !!(window.SBG && SBG.on) && !!R.h && !!R.h.g && !!R.h.g.userData.gente;
P.tiene = nm => !!USA[nm];
// guardia g (0..1), golpe a {name,u}, reacción re con fuerza k y lado sd. hit = momento en que llega el golpe (0..1)
P.pose = function (R, g, a, block, hit, re, k, sd) {
  const u = a && USA[a.name], E = R.oe, v = paso(R); if (g < .01 && !u && !(k > 0)) return; base(R, X); const q = (1 - sst(2.7, 3.7, v)) * (1 - E.air) * (1 - E.cr);
  if (g > .01) { const c = P.C.guardia; frame(c, performance.now() / 1000 * c.fps * .8 + (R.iu || 0) * 3, B, true); // respira y cambia el peso
    mix(X, B, g, arms, false); mix(X, B, g * (.35 + .65 * q), torso, false); if (q > .01) { pies(R, v); mix(X, B, g * q, [53, 63], true); } }
  if (u) { const c = P.C[u.c], t = a.u, h = u.h || hit || .45, f = t < h ? c.h * (.25 * t / h + .75 * Math.pow(t / h, 1.35)) : c.h + (c.n - 1 - c.h) * (t - h) / (1 - h); frame(c, f, B, false);
    if (u.gy) gira(B, u.gy * 2 * Math.PI * (sst(0, h * .92, t) - 1)); if (u.up) { const j = u.up * Math.sin(Math.PI * clamp((t - .08) / .8, 0, 1)); B[45] += j; B[48] += j; B[58] += j; }
    if (u.p) { for (let i = 47; i < W; i++) if (!(i >= 53 && i < 57) && i < 63) B[i] += (X[i] - B[i]) * (1 - u.p); for (const i of [53, 63]) mq(B, X, i, 1 - u.p); }
    if (a.side) { B[44] += a.side * .05; rotQ(B, 4, AZ, -a.side * .25 * Math.sin(Math.PI * t)); } mix(X, B, sst(0, u.i || .16, t) * (1 - sst(u.s || .74, 1, t))); }
  if (k > 0) { const s = sd || 1; // el golpe recibido mueve el tronco y la cabeza; los pies se quedan donde pisan
    if (re === 'head') { rotQ(X, 8, AX, -.55 * k); rotQ(X, 8, AY, .5 * k * s); rotQ(X, 4, AX, -.3 * k); rotQ(X, 4, AY, .35 * k * s); X[46] -= .07 * k; }
    else if (re === 'body') { rotQ(X, 0, AX, .16 * k); rotQ(X, 4, AX, .55 * k); rotQ(X, 8, AX, .25 * k); X[45] -= .09 * k; X[46] -= .12 * k; }
    else if (re === 'leg') { rotQ(X, 0, AZ, .2 * k * s); rotQ(X, 4, AZ, -.22 * k * s); rotQ(X, 4, AX, .2 * k); X[45] -= .17 * k; X[44] += .06 * k * s; }
    else if (re === 'down') { rotQ(X, 4, AX, .6 * k); rotQ(X, 8, AX, .3 * k); X[45] -= .4 * k; }
    else { rotQ(X, 4, AX, -.14 * k); X[46] -= .06 * k; } }
  aplica(R, X);
};
// salto: impulso, recogida y caída según la velocidad vertical; al tocar suelo termina de amortiguar. Lo llama js/gente.js
P.salto = function (R, dt, air, v) { if (!P.ready || !R.root || !R.of) return; const S = R.salto || (R.salto = { y: 0, vy: 0, t: 0, w: 0, on: 0, k: 0 }), y = R.root.position.y, vy = clamp((y - S.y) / Math.max(dt, .004), -30, 12); S.y = y; if (!air && S.w <= 0 && !S.on) { S.t = 0; return; } S.vy += (vy - S.vy) * Math.min(1, dt * 20);
  if (air) { if (!S.on) { S.on = 1; S.t = 0; S.k = v > 1.2 ? 1 : 0; } S.w = Math.min(1, S.w + dt * 9); } else if (S.on) { S.on = 0; S.t = 0; S.w = 1; } else { S.t += dt; S.w = 1 - (S.k ? sst(0, .2, S.t) : sst(.12, .5, S.t)); }
  const c = P.C[S.k ? 'saltoc' : 'salto'], u = air ? c.h + (c.f - c.h) * clamp((6.2 - S.vy) / 12.4, 0, .97) : c.f + S.t * c.fps * .9; base(R, X); frame(c, Math.min(u, c.n - 1), B, false); mix(X, B, S.w * (S.k ? .85 : 1)); aplica(R, X); };
// caída de espaldas y levantada. t = segundos desde el K.O.; r = segundos que faltan para ponerse de pie (o null)
P.caida = function (R, t, r) { base(R, X); const c = P.C.cae, l = P.C.para, D = l.n / l.fps / 1.25; frame(c, t * c.fps, B, false); mix(X, B, sst(0, .12, t));
  if (r !== null && r < D + .35) { const u = D - r; frame(l, Math.max(0, u) * l.fps * 1.25, B, false); mix(X, B, sst(-.35, .15, u)); } aplica(R, X); };
P.levanta = () => P.C.para.n / P.C.para.fps / 1.25 + .35;

fetch(new URL('../models/rb/pelea.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { const s = atob(d.d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); F = new Int16Array(u.buffer); P.C = d.clips; P.ready = true; }).catch(e => console.warn('pelea: siguen las poses anteriores', e));
