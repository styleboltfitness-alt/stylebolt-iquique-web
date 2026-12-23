// STYLE.BOLT: Iquique · barrio.js 1.0 (beta 15) · ANTEJARDINES Y REJAS
// Las casas de las zonas reales tienen su cierre hacia la vereda: reja sobre muro bajo, pandereta con portón, reja completa
// o muro pintado, con patio de baldosa y plantas. Se arma por paños de 160 m solo cerca de la cámara y se descarta lejos.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
const { THREE } = SB, LOW = SB.TOUCH || SB.Q === 'baja', T = 160, SHOW = LOW ? 130 : 230;
const PINT = [0xe3d8c2, 0xc9b391, 0xb98d6c, 0x8fa6a8, 0xd6cfc0, 0xa9b39a, 0xc49a8a, 0xdedad0, 0x9b8f80], FIER = [0x24282a, 0x2b2f31, 0x5a5f61, 0x3d2a22, 0xcfcfc9, 0x2e4438], PISO = [0xa9a196, 0x9c7f6b, 0x8f8f8a, 0xb5a78f], HOJA = [0x5b7040, 0x47602f, 0x75803f, 0x3f5a3a, 0x8a5a78, 0xa8483f];
const tiles = new Map();
let n = 0;
for (const q of SB.zonas || []) for (const f of q.fence || []) {
  const [x0, z0, x1, z1, d, k] = f, L = Math.hypot(x1 - x0, z1 - z0); if (L < 3) continue;
  const key = Math.floor((x0 + x1) / 2 / T) + ',' + Math.floor((z0 + z1) / 2 / T); let t = tiles.get(key);
  if (!t) tiles.set(key, t = { x: (Math.floor((x0 + x1) / 2 / T) + .5) * T, z: (Math.floor((z0 + z1) / 2 / T) + .5) * T, L: [], g: null }); t.L.push([x0, z0, x1, z1, d, k, L, n++]);
  SB.addSeg([x0, z0], [x1, z1]);
}
// barrotes: una sola textura con transparencia por recorte (0,96 m x 1 alto)
const bars = SB.canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 5, 4, 5, 124); g.fillRect(0, 18, 128, 6); g.fillRect(0, 112, 128, 7); for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 16 + 7.5, 0); g.lineTo(i * 16 + 12, 9); g.lineTo(i * 16 + 3, 9); g.fill(); } });
bars.wrapS = THREE.RepeatWrapping;
const MS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .5 }), MB = new THREE.MeshStandardMaterial({ vertexColors: true, map: bars, alphaTest: .35, roughness: .6, metalness: .25, side: THREE.DoubleSide });
// revoque gastado: manchas grandes, chorreo bajo la cumbrera y zócalo sucio
MS.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <project_vertex>', '#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}')
    .replace('#include <color_fragment>', '#include <color_fragment>\n{float h=vWq.x+vWq.z;diffuseColor.rgb*=.74+.2*rn(vec2(h,vWq.y)*.7)+.14*rn(vec2(h*4.,vWq.y*.6))+.08*rn(vec2(h,vWq.y)*9.);}'); };
const c = new THREE.Color();
function build(t) {
  const S = { P: [], N: [], C: [] }, B = { P: [], N: [], C: [], U: [] };
  for (const [x0, z0, x1, z1, D, kind, L, id] of t.L) {
    let s = id * 7919 + 13; const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; R(); R(); const pk = a => a[R() * a.length | 0];
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux, ya = SB.terrainH(x0, z0) + .3, yb = SB.terrainH(x1, z1) + .3;
    const at = (a, d, h) => [x0 + ux * a + nx * d, ya + (yb - ya) * a / L + h, z0 + uz * a + nz * d];
    const quad = (o, p, N, col, uv) => { c.set(col); for (const i of [0, 1, 2, 0, 2, 3]) { o.P.push(...p[i]); o.N.push(...N); o.C.push(c.r, c.g, c.b); if (uv) o.U.push(...uv[i]); } };
    // prisma a..b a lo largo del frente, d0..d1 hacia adentro, h0..h1 de alto (sigue la pendiente)
    const pr = (a, b, d0, d1, h0, h1, col) => { const v = (i, j, k) => at(i ? b : a, j ? d1 : d0, k ? h1 : h0);
      quad(S, [v(1, 0, 0), v(0, 0, 0), v(0, 0, 1), v(1, 0, 1)], [-nx, 0, -nz], col); quad(S, [v(0, 1, 0), v(1, 1, 0), v(1, 1, 1), v(0, 1, 1)], [nx, 0, nz], col); quad(S, [v(0, 0, 1), v(0, 1, 1), v(1, 1, 1), v(1, 0, 1)], [0, 1, 0], col);
      quad(S, [v(0, 0, 0), v(0, 1, 0), v(0, 1, 1), v(0, 0, 1)], [-ux, 0, -uz], col); quad(S, [v(1, 1, 0), v(1, 0, 0), v(1, 0, 1), v(1, 1, 1)], [ux, 0, uz], col); };
    const bar = (a, b, h0, h1, col, d = .06) => { const u = (b - a) / .96; quad(B, [at(a, d, h0), at(b, d, h0), at(b, d, h1), at(a, d, h1)], [-nx, 0, -nz], col, [[0, 0], [u, 0], [u, 1], [0, 1]]); };
    const wall = pk(PINT), fe = pk(FIER), piso = pk(PISO);
    // patio
    quad(S, [at(0, 0, .025), at(0, D, .025), at(L, D, .025), at(L, 0, .025)], [0, 1, 0], piso);
    // portón de auto y puerta de entrada
    const flip = R() < .5, gw = L > 7.4 ? 2.9 : 0, dw = 1, M = p => flip ? L - p : p, g0 = gw ? .45 : 0, d0 = g0 + gw + .35; const seg = (a, b, f) => { const p = M(a), q = M(b); f(Math.min(p, q), Math.max(p, q)); };
    const H = kind === 1 ? 1.95 : kind === 2 ? 2.05 : kind === 3 ? 1.35 : 1.9, solid = kind === 1 || R() < .3;
    for (const p of [...(gw ? [g0 - .18, g0 + gw + .17] : [.17]), d0 + dw + .17, L - .17]) if (p < L) seg(p - .15, p + .15, (a, b) => { pr(a, b, -.02, .26, 0, H + .1, wall); pr(a - .03, b + .03, -.05, .29, H + .1, H + .17, 0x9b958a); });
    if (gw) seg(g0, g0 + gw, (a, b) => { if (solid) { pr(a, b, .08, .13, .06, H - .08, fe); for (let i = 1; i < 6; i++) pr(a + (b - a) * i / 6 - .02, a + (b - a) * i / 6 + .02, .05, .08, .1, H - .12, 0x8a8d8c); } else bar(a, b, .06, H, fe, .1); });
    seg(d0, d0 + dw, (a, b) => { if (kind === 1) pr(a, b, .08, .13, .05, H - .1, fe); else bar(a, b, .05, H, fe, .1); });
    const r0 = d0 + dw + .32, r1 = L - .32;
    if (r1 > r0) seg(r0, r1, (a, b) => {
      if (kind === 0) { pr(a, b, 0, .15, 0, .62, wall); pr(a, b, -.03, .18, .62, .68, 0x9b958a); bar(a, b, .66, H, fe, .08); }
      else if (kind === 1) { pr(a, b, .02, .14, 0, H, wall); for (let p = a + 1.5; p < b - .3; p += 1.5) pr(p - .06, p + .06, -.02, .02, 0, H, 0x9f988c); }
      else if (kind === 2) { pr(a, b, .02, .12, 0, .18, 0x8f8a80); bar(a, b, .16, H, fe, .07); }
      else { pr(a, b, 0, .15, 0, H - .12, wall); pr(a, b, -.03, .18, H - .12, H - .04, 0x9b958a); }
      // jardinera o maceteros detrás del cierre
      if (R() < .55) { const m = Math.max(1, (b - a) / 1.1 | 0); for (let i = 0; i < m; i++) { if (R() < .3) continue; const x = a + (i + .5) * (b - a) / m, w = .2 + R() * .3, h = .45 + R() * (kind === 1 ? 2 : 1.1), col = pk(HOJA); if (R() < .5) pr(x - .17, x + .17, .35, .69, .02, .36, 0x9a5b3e); for (let q = 0; q < (LOW ? 2 : 4); q++) { const e = (R() - .5) * .25, y = .3 + h * q / 4; c.set(col).multiplyScalar(.75 + R() * .5); pr(x - w * (.6 + R() * .5) + e, x + w * (.6 + R() * .5) + e, .5 - w * (.5 + R() * .5), .5 + w * (.5 + R() * .4), y, y + h * .34, c.getHex()); } } }
    });
    // medidor de luz en el pilar
    seg(d0 + dw + .05, d0 + dw + .29, (a, b) => pr(a, b, -.1, -.02, 1.1, 1.45, 0xb9bcba));
  }
  const mk = (o, m, sh) => { if (!o.P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.C, 3)); if (o.U) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.U, 2)); const q = new THREE.Mesh(g, m); q.castShadow = sh; q.receiveShadow = true; SB.scene.add(q); return q; };
  t.g = [mk(S, MS, SB.Q !== 'baja'), mk(B, MB, false)].filter(Boolean);
}
const near = [...tiles.values()]; let last = -1;
function cull() { const p = SB.camera.position; let made = 0;
  for (const t of near) { const d = Math.max(Math.abs(p.x - t.x), Math.abs(p.z - t.z)) - T / 2;
    if (d < SHOW) { if (!t.g) { if (made++ > (last < 0 ? 99 : 0)) continue; build(t); } for (const m of t.g) m.visible = p.y < 260; }
    else if (t.g) { if (d > SHOW + 260) { for (const m of t.g) { m.removeFromParent(); m.geometry.dispose(); } t.g = null; } else for (const m of t.g) m.visible = false; } }
  last = 1; }
let acc = 0; SB.HOOKS.world.push(dt => { acc += dt; if (acc > .2) { acc = 0; cull(); } });
SB.barrio = { rejas: n, tiles, cull };
