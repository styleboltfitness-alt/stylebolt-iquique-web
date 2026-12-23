// STYLE.BOLT: Iquique · noche.js 1.0 (beta 12) · LUZ DE LOS FAROLES
// Charco de luz bajo cada farol de la ciudad (una sola llamada de dibujo) y uno o dos focos reales que se posan
// en los faroles más cercanos a la persona, para que caminar y manejar de noche se vea bien sin aclarar toda la escena.
await new Promise(r => { if (window.SB && window.SB.b12) return r(); addEventListener('sb-b12', () => r(), { once: true }); });
const SB = window.SB, { THREE } = SB, LOW = SB.TOUCH || SB.Q === 'baja';
await new Promise(r => { const w = () => SB.street ? r() : setTimeout(w, 250); w(); });
const PTS = [];
const add = (x, y, z, r) => PTS.push([x, y, z, r]);
for (const l of SB.lampPts || []) { const x = l[0] + Math.sin(l[2]) * 1.5, z = l[1] + Math.cos(l[2]) * 1.5; add(x, SB.groundAt(x, z), z, 7.5); }
for (const l of SB.street.lamps || []) { const x = l[0] + Math.sin(l[4]) * .8, z = l[2] + Math.cos(l[4]) * .8; add(x, SB.groundAt(x, z), z, 5.5); }
for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = Math.sin(a) * 36, z = Math.cos(a) * 36; add(x, SB.groundAt(x, z), z, 6.5); }
const tex = SB.canvasTex(64, 64, g => { const G = g.createRadialGradient(32, 32, 1, 32, 32, 32); G.addColorStop(0, '#fff'); G.addColorStop(.35, '#8a8a8a'); G.addColorStop(.7, '#262626'); G.addColorStop(1, '#000'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); });
const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false });
const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat, PTS.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3();
PTS.forEach((p, i) => { const e = 2, gx = SB.groundAt(p[0] + e, p[2]) - SB.groundAt(p[0] - e, p[2]), gz = SB.groundAt(p[0], p[2] + e) - SB.groundAt(p[0], p[2] - e); nv.set(Math.abs(gx) < 1.5 ? -gx / (2 * e) : 0, 1, Math.abs(gz) < 1.5 ? -gz / (2 * e) : 0).normalize();
  o.position.set(p[0], p[1] + .2, p[2]); o.quaternion.setFromUnitVectors(up, nv); o.scale.setScalar(p[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
im.frustumCulled = false; im.visible = false; im.renderOrder = 2; SB.scene.add(im);
const LT = []; for (let i = 0; i < (LOW ? 1 : 2); i++) { const l = new THREE.PointLight(0xffc98a, 0, 24, 1.5); SB.scene.add(l); LT.push({ l, k: 0, p: null }); }
let T = 0;
function near(n) { const [x, z] = SB.b12.pos(); const best = []; for (const p of PTS) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d > 2500) continue; best.push([d, p]); } return best.sort((a, b) => a[0] - b[0]).slice(0, n).map(b => b[1]); }
SB.HOOKS.world.push(dt => {
  const n = Math.max(0, Math.min(1, (SB.U.night.value - .45) / .4)); im.visible = n > .02; mat.color.setRGB(.5 * n, .34 * n, .17 * n);
  T -= dt; if (T <= 0) { T = .4; const c = n > .02 ? near(LT.length) : []; for (const q of LT) q.want = null; for (const p of c) { const h = LT.find(q => q.p === p); if (h) h.want = p; } for (const p of c) if (!LT.some(q => q.want === p)) { const f = LT.find(q => !q.want); if (f) f.want = p; } }
  for (const q of LT) { if (q.want !== q.p) { q.k = Math.max(0, q.k - dt * 5); if (q.k === 0) { q.p = q.want; if (q.p) q.l.position.set(q.p[0], q.p[1] + 4.6, q.p[2]); } } else if (q.p) q.k = Math.min(1, q.k + dt * 3); q.l.intensity = 70 * q.k * n; }
});
SB.noche = { im, LT, PTS };
