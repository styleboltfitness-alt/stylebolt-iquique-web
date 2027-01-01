// STYLEBOLT: IQUIQUE — GPS v1.5
// Grafo de calles a partir de SB.mapRoads, ruta A*, indicaciones, ruta en minimapa/mapa/piso, nombre de calle actual.
const boot = () => {
  const SB = window.SB, THREE = SB.THREE, $ = SB.$;
  const css = document.createElement('style');
  css.textContent = `
#gps{position:absolute;left:50%;top:max(70px,env(safe-area-inset-top));transform:translateX(-50%);display:none;align-items:center;gap:12px;background:rgba(12,12,18,.86);border-left:5px solid #b66cff;border-radius:8px;padding:8px 16px 8px 12px;color:#fff;font:500 16px/1.2 "Barlow Condensed",sans-serif;white-space:nowrap;box-shadow:0 4px 18px rgba(0,0,0,.4)}
#gps .ic{font:700 34px/1 sans-serif;width:40px;text-align:center;color:#d6a8ff}
#gps .d{font:400 26px/1 Anton,Impact,sans-serif}
#gps .s{opacity:.85;font-size:15px}
#street{position:absolute;left:calc(max(16px,env(safe-area-inset-left)) + 206px);bottom:calc(max(16px,env(safe-area-inset-bottom)) + 6px);font:italic 700 20px/1 "Barlow Condensed",sans-serif;color:#fff;text-shadow:0 2px 0 #000,0 0 10px rgba(0,0,0,.7)}
body.touch #street{left:calc(max(16px,env(safe-area-inset-left)) + 156px);font-size:16px;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 2px)}
body.touch #gps{top:max(96px,env(safe-area-inset-top));font-size:13px;padding:5px 10px 5px 8px;max-width:56vw}body.touch #gps .s{white-space:normal;max-height:2.5em;overflow:hidden}body.touch #gpsInfo{left:auto;right:12px;transform:none;font-size:15px}body.touch #gps .d{font-size:21px}body.touch #gps .ic{font-size:28px;width:32px}
body.gpson #garrow{display:none!important}
#gpsL{position:absolute;left:16px;bottom:16px;width:min(300px,44vw);max-height:62vh;overflow:auto;background:rgba(12,12,18,.9);border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:10px;color:#fff;font:500 15px "Barlow Condensed",sans-serif}
#gpsL h3{margin:0 0 6px;font:400 20px Anton,Impact,sans-serif;letter-spacing:.02em}
#gpsL .hint{opacity:.75;font-size:13px;margin-bottom:6px}
#gpsL button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:rgba(255,255,255,.06);border:0;color:#fff;font:600 16px "Barlow Condensed",sans-serif;padding:7px 8px;margin:3px 0;border-radius:6px;cursor:pointer;min-height:36px}
#gpsL button:hover{background:rgba(182,108,255,.35)}
#gpsL button i{display:inline-block;width:22px;height:22px;border-radius:50%;color:#111;font:700 13px/22px sans-serif;text-align:center;font-style:normal;flex:none}
#gpsL .clr{background:#b66cff;color:#111;justify-content:center}
#gpsInfo{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(12,12,18,.9);border-left:5px solid #b66cff;border-radius:8px;padding:8px 14px;color:#fff;font:600 17px "Barlow Condensed",sans-serif;display:none;white-space:nowrap}
`;
  document.head.appendChild(css);
  const hud = $('hud');
  const panel = document.createElement('div'); panel.id = 'gps'; panel.innerHTML = '<div class="ic">↑</div><div><div class="d"></div><div class="s"></div></div>'; hud.appendChild(panel);
  const streetEl = document.createElement('div'); streetEl.id = 'street'; hud.appendChild(streetEl);
  const big = $('big');
  const list = document.createElement('div'); list.id = 'gpsL'; big.appendChild(list);
  const info = document.createElement('div'); info.id = 'gpsInfo'; big.appendChild(info);

  /* ---------- grafo ---------- */
  const N = [];            // nodos {x,z,e:[edgeIdx]}
  const E = [];            // aristas {a,b,len,name,kind,pts}
  const NC = 6, nh = new Map();
  const nk = (i, j) => i + ',' + j;
  function nodeAt(x, z) {
    const ci = Math.floor(x / NC), cj = Math.floor(z / NC);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const L = nh.get(nk(i, j)); if (L) for (const id of L) if (Math.hypot(N[id].x - x, N[id].z - z) < 5) return id;
    }
    const id = N.length; N.push({ x, z, e: [] });
    const k = nk(ci, cj); (nh.get(k) || nh.set(k, []).get(k)).push(id); return id;
  }
  const edgeHash = new Map(), EC = 60; let built = false;
  const S = [], SC = 80, sh = new Map();
  function buildGraph() {
    if (built || !SB.mapRoads.length) return; built = true;
  // segmentos
  for (const r of SB.mapRoads) for (let i = 0; i < r.pts.length - 1; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1]; if (Math.hypot(bx - ax, bz - az) < .01) continue;
    S.push({ ax, az, bx, bz, r, ts: [0, 1] });
  }
  S.forEach((s, id) => {
    const x0 = Math.floor((Math.min(s.ax, s.bx) - 14) / SC), x1 = Math.floor((Math.max(s.ax, s.bx) + 14) / SC);
    const z0 = Math.floor((Math.min(s.az, s.bz) - 14) / SC), z1 = Math.floor((Math.max(s.az, s.bz) + 14) / SC);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = nk(i, j); (sh.get(k) || sh.set(k, []).get(k)).push(id); }
  });
  // cruces propios
  const seen = new Set();
  for (const L of sh.values()) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
    const i = L[a], j = L[b], key = i < j ? i * 1e6 + j : j * 1e6 + i; if (seen.has(key)) continue; seen.add(key);
    const s = S[i], q = S[j]; if (s.r === q.r) continue;
    const rx = s.bx - s.ax, rz = s.bz - s.az, qx = q.bx - q.ax, qz = q.bz - q.az, den = rx * qz - rz * qx; if (Math.abs(den) < 1e-6) continue;
    const t = ((q.ax - s.ax) * qz - (q.az - s.az) * qx) / den, u = ((q.ax - s.ax) * rz - (q.az - s.az) * rx) / den;
    if (t > -1e-6 && t < 1 + 1e-6 && u > -1e-6 && u < 1 + 1e-6) { s.ts.push(Math.max(0, Math.min(1, t))); q.ts.push(Math.max(0, Math.min(1, u))); }
  }
  // empalmes en T (un extremo cerca de otra calle)
  for (const s of S) for (const [ex, ez] of [[s.ax, s.az], [s.bx, s.bz]]) {
    for (const j of near(ex, ez, 16)) { const q = S[j]; if (q.r === s.r) continue; const p = proj(q, ex, ez); if (p.d < 16) q.ts.push(p.t); }
  }
  for (const s of S) {
    const ts = [...new Set(s.ts.map(t => Math.round(t * 1e5) / 1e5))].sort((a, b) => a - b);
    let prev = null, pt = 0;
    for (const t of ts) {
      const x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t, id = nodeAt(x, z);
      if (prev !== null && prev !== id) addEdge(prev, id, s.r);
      prev = id; pt = t;
    }
  }
  function addEdge(a, b, r) { const len = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); const id = E.length; E.push({ a, b, len, name: r.name || 'Calle', kind: r.kind }); N[a].e.push(id); N[b].e.push(id); }
  // unir extremos en T al nodo proyectado (puente corto)
  for (const s of S) for (const [ex, ez] of [[s.ax, s.az], [s.bx, s.bz]]) {
    const a = nodeAt(ex, ez); if (N[a].e.length !== 1) continue;
    let best = null, bd = 16;
    for (const j of near(ex, ez, 16)) { const q = S[j]; if (q.r === s.r) continue; const p = proj(q, ex, ez); if (p.d < bd) { bd = p.d; best = p; } }
    if (best) { const b = nodeAt(best.x, best.z); if (b !== a && !N[a].e.some(e => E[e].a === b || E[e].b === b)) { addEdge(a, b, s.r); bridges.push([a, b]); } }
  }
    E.forEach((e, id) => { const A = N[e.a], B = N[e.b];
    for (let i = Math.floor((Math.min(A.x, B.x) - 10) / EC); i <= Math.floor((Math.max(A.x, B.x) + 10) / EC); i++)
      for (let j = Math.floor((Math.min(A.z, B.z) - 10) / EC); j <= Math.floor((Math.max(A.z, B.z) + 10) / EC); j++) { const k = nk(i, j); (edgeHash.get(k) || edgeHash.set(k, []).get(k)).push(id); } });
  }
  const bridges = [];
  const near = (x, z, R) => { const out = new Set(); const x0 = Math.floor((x - R) / SC), x1 = Math.floor((x + R) / SC), z0 = Math.floor((z - R) / SC), z1 = Math.floor((z + R) / SC);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const L = sh.get(nk(i, j)); if (L) for (const id of L) out.add(id); } return out; };
  const proj = (s, x, z) => { const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    return { t, x: s.ax + dx * t, z: s.az + dz * t, d: Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) }; };
  const carOK = e => E[e].kind !== 'baq';
  // diagnóstico: componentes y callejones (solo autos)
  function diag() {
    buildGraph();
    const comp = new Int32Array(N.length).fill(-1); let nc = 0; const sizes = [];
    for (let i = 0; i < N.length; i++) { if (comp[i] >= 0 || !N[i].e.some(carOK)) continue; const st = [i]; comp[i] = nc; let n = 0;
      while (st.length) { const u = st.pop(); n++; for (const e of N[u].e) { if (!carOK(e)) continue; const v = E[e].a === u ? E[e].b : E[e].a; if (comp[v] < 0) { comp[v] = nc; st.push(v); } } }
      sizes.push(n); nc++; }
    const dead = []; for (let i = 0; i < N.length; i++) { const d = N[i].e.filter(carOK).length; if (d === 1) dead.push([Math.round(N[i].x), Math.round(N[i].z)]); }
    return { nodes: N.length, edges: E.length, comps: nc, sizes: sizes.sort((a, b) => b - a).slice(0, 6), dead };
  }

  /* ---------- A* ---------- */
  function snap(x, z, car) {
    buildGraph();
    for (let R = 60; R <= 2000; R *= 2) {
      let best = null;
      const x0 = Math.floor((x - R) / EC), x1 = Math.floor((x + R) / EC), z0 = Math.floor((z - R) / EC), z1 = Math.floor((z + R) / EC);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const L = edgeHash.get(nk(i, j)); if (!L) continue;
        for (const id of L) { if (car && !carOK(id)) continue; const e = E[id], A = N[e.a], B = N[e.b];
          const p = proj({ ax: A.x, az: A.z, bx: B.x, bz: B.z }, x, z); if (!best || p.d < best.d) best = { ...p, e: id }; } }
      if (best && best.d <= R) return best;
    }
    return null;
  }
  const W = id => (E[id].kind === 'main' ? 1 : E[id].kind === 'baq' ? 1.6 : 1.3);
  function route(sx, sz, tx, tz, car = true) {
    const s = snap(sx, sz, car), t = snap(tx, tz, car); if (!s || !t) return null;
    const g = new Float64Array(N.length).fill(Infinity), from = new Int32Array(N.length).fill(-1), fe = new Int32Array(N.length).fill(-1), done = new Uint8Array(N.length);
    const heap = []; const push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const h = n => Math.hypot(N[n].x - tx, N[n].z - tz);
    const se = E[s.e]; const sl = se.len;
    for (const [n, d] of [[se.a, s.t * sl], [se.b, (1 - s.t) * sl]]) { g[n] = d * W(s.e); push(n, g[n] + h(n)); }
    const te = E[t.e], tl = te.len; const goalCost = new Map([[te.a, t.t * tl * W(t.e)], [te.b, (1 - t.t) * tl * W(t.e)]]);
    let best = Infinity, bestN = -1;
    if (s.e === t.e) { best = Math.abs(s.t - t.t) * sl * W(s.e); bestN = -2; }
    while (heap.length) {
      const [f, u] = pop(); if (done[u]) continue; done[u] = 1; if (f >= best) break;
      if (goalCost.has(u)) { const c = g[u] + goalCost.get(u); if (c < best) { best = c; bestN = u; } }
      for (const e of N[u].e) { if (car && !carOK(e)) continue; const v = E[e].a === u ? E[e].b : E[e].a; const c = g[u] + E[e].len * W(e);
        if (c < g[v]) { g[v] = c; from[v] = u; fe[v] = e; push(v, c + h(v)); } }
    }
    if (bestN === -1) return null;
    const pts = [[s.x, s.z]], names = [];
    if (bestN === -2) { pts.push([t.x, t.z]); names.push(se.name); }
    else {
      const chain = []; let n = bestN; while (n !== -1) { chain.push(n); n = from[n]; } chain.reverse();
      names.push(se.name);
      for (let i = 0; i < chain.length; i++) { const c = chain[i]; pts.push([N[c].x, N[c].z]); if (i > 0) names.push(E[fe[c]].name); }
      pts.push([t.x, t.z]); names.push(te.name);
    }
    // limpiar puntos duplicados
    const P = [pts[0]], NM = [];
    for (let i = 1; i < pts.length; i++) { if (Math.hypot(pts[i][0] - P[P.length - 1][0], pts[i][1] - P[P.length - 1][1]) < .5) continue; P.push(pts[i]); NM.push(names[i - 1]); }
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    // maniobras
    const man = [];
    for (let i = 1; i < P.length - 1; i++) {
      const a1 = Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), a2 = Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const nameChange = NM[i] !== NM[i - 1];
      if (Math.abs(d) > .55 || (nameChange && Math.abs(d) > .25)) man.push({ i, s: cum[i], d, name: NM[i] });
    }
    return { pts: P, names: NM, cum, len: cum[cum.length - 1], man, tx, tz, car };
  }

  /* ---------- estado GPS ---------- */
  const G = { dest: null, r: null, prog: 0, seg: 0, recalc: 0, fromMission: false, offT: 0 };
  const dirOf = d => { const a = d * 180 / Math.PI; return Math.abs(a) < 40 ? (a > 0 ? 'ligeramente a la ' : 'ligeramente a la ') + (a > 0 ? 'izquierda' : 'derecha') : (a > 0 ? 'a la izquierda' : 'a la derecha'); };
  // nota: en este mundo x=este, z=sur; atan2(dx,dz) crece hacia el este desde el sur => d>0 es giro a la izquierda para quien avanza
  const icon = d => Math.abs(d) < .7 ? (d > 0 ? '↖' : '↗') : (d > 0 ? '←' : '→');
  const fmt = m => m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';
  const card = (dx, dz) => { const a = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360; return ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(a / 45) % 8]; };
  const pos = () => { const c = SB.player.car; return c ? [c.x, c.z] : [SB.player.x, SB.player.z]; };

  function setDest(x, z, name, fromMission = false) {
    const [px, pz] = pos(); const car = !!SB.player.car || true;
    const r = route(px, pz, x, z, car); if (!r) { SB.showZone('GPS', 'No encuentro una ruta hasta ahí'); return false; }
    G.dest = { x: r.pts[r.pts.length - 1][0], z: r.pts[r.pts.length - 1][1], name: name || 'Destino', ox: x, oz: z }; G.r = r; G.seg = 0; G.prog = 0; G.fromMission = fromMission;
    document.body.classList.add('gpson'); panel.style.display = 'flex'; buildArrows(); placePin();
    return true;
  }
  function clear() { G.dest = null; G.r = null; G.fromMission = false; panel.style.display = 'none'; document.body.classList.remove('gpson'); arrows.visible = false; pin.visible = false; }

  /* ---------- flechas en el piso + pin ---------- */
  const AN = 34;
  const ag = new THREE.BufferGeometry();
  ag.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1.4, 1.5, 0, .6, .75, 0, .6, 0, 0, -.5, -.75, 0, .6, -1.5, 0, .6], 3));
  ag.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5].reverse());
  const am = new THREE.MeshBasicMaterial({ color: 0xd08cff, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide });
  const arrows = new THREE.InstancedMesh(ag, am, AN); arrows.frustumCulled = false; arrows.visible = false; arrows.renderOrder = 3; SB.scene.add(arrows);
  const pin = new THREE.Group();
  { const m = new THREE.MeshBasicMaterial({ color: 0xc27bff, transparent: true, opacity: .35, depthWrite: false });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 60, 20, 1, true), m); col.position.y = 30; pin.add(col);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3, 4.2, 32), new THREE.MeshBasicMaterial({ color: 0xc27bff, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .4; pin.add(ring); }
  pin.visible = false; SB.scene.add(pin);
  function placePin() { if (!G.dest) return; pin.position.set(G.dest.x, SB.groundAt(G.dest.x, G.dest.z), G.dest.z); pin.visible = true; }
  const o3 = new THREE.Object3D();
  function buildArrows(t = 0) {
    if (!G.r) return; const r = G.r; let i = 0; const start = G.prog + 8 + ((t * 6) % 9);
    let seg = G.seg;
    for (let s = start; s < start + AN * 9 && s < r.len - 3 && i < AN; s += 9) {
      while (seg < r.cum.length - 2 && r.cum[seg + 1] < s) seg++;
      const a = r.pts[seg], b = r.pts[seg + 1], L = r.cum[seg + 1] - r.cum[seg] || 1, k = (s - r.cum[seg]) / L;
      const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k;
      o3.position.set(x, SB.groundAt(x, z) + .3, z); o3.rotation.set(0, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), 0); const sc = 1.9; o3.scale.set(sc, 1, sc); o3.updateMatrix(); arrows.setMatrixAt(i++, o3.matrix);
    }
    arrows.count = i; arrows.instanceMatrix.needsUpdate = true; arrows.visible = i > 0;
  }

  /* ---------- seguimiento ---------- */
  let streetT = 0, lastStreet = '';
  function nearestOnRoute(px, pz) {
    const r = G.r; let best = { d: 1e9, seg: G.seg, s: G.prog };
    const a0 = Math.max(0, G.seg - 3), a1 = Math.min(r.pts.length - 2, G.seg + 40);
    for (let i = a0; i <= a1; i++) { const A = r.pts[i], B = r.pts[i + 1]; const p = proj({ ax: A[0], az: A[1], bx: B[0], bz: B[1] }, px, pz);
      if (p.d < best.d) best = { d: p.d, seg: i, s: r.cum[i] + p.t * (r.cum[i + 1] - r.cum[i]) }; }
    return best;
  }
  SB.HOOKS.world.push((dt, t, px, pz) => {
    // calle actual
    streetT -= dt; if (streetT < 0) { streetT = .5; const s = snap(px, pz, false); const nm = s && s.d < 22 ? E[s.e].name : ''; if (nm !== lastStreet) { lastStreet = nm; streetEl.textContent = nm; } }
    // misión de reparto: GPS automático al destino
    const M = SB.MIS;
    if (M && M.state === 'run' && M.dest && (!G.dest || (G.fromMission && (Math.abs(G.dest.ox - M.dest.x) > 1 || Math.abs(G.dest.oz - M.dest.z) > 1)))) setDest(M.dest.x, M.dest.z, M.dest.n, true);
    if (G.fromMission && (!M || M.state !== 'run')) clear();
    if (!G.r) return;
    const r = G.r, nr = nearestOnRoute(px, pz); G.seg = nr.seg; G.prog = Math.max(G.prog - 5, nr.s);
    const rem = Math.max(0, r.len - G.prog);
    if (Math.hypot(px - G.dest.x, pz - G.dest.z) < 15 && !G.fromMission) { SB.showZone('Llegaste', G.dest.name); SB.sfx.door && SB.sfx.door(); clear(); return; }
    G.recalc -= dt;
    if (nr.d > 25) { G.offT += dt; if (G.offT > 1.2 && G.recalc <= 0) { G.recalc = 2; G.offT = 0; const d = G.dest; const ok = route(px, pz, d.ox, d.oz, true); if (ok) { G.r = ok; G.seg = 0; G.prog = 0; } } } else G.offT = 0;
    // panel
    const nx = r.man.find(m => m.s > G.prog + 2);
    const ic = panel.firstChild, dd = panel.querySelector('.d'), ss = panel.querySelector('.s');
    const c = SB.player.car, spd = c ? Math.max(8, Math.abs(c.v || 0)) : 4.5, eta = Math.ceil(rem / (c ? 11 : 4.5) / 60);
    if (nx && nx.s - G.prog < 1200) { ic.textContent = icon(nx.d); dd.textContent = fmt(nx.s - G.prog); ss.textContent = 'Gira ' + dirOf(nx.d) + ' en ' + nx.name + ' · ' + G.dest.name + ' ' + fmt(rem); }
    else { const A = r.pts[Math.min(G.seg + 1, r.pts.length - 1)]; ic.textContent = '↑'; dd.textContent = fmt(rem); ss.textContent = 'Sigue por ' + (r.names[G.seg] || '') + ' hacia el ' + card(G.dest.x - px, G.dest.z - pz) + ' · ' + G.dest.name + ' · ' + eta + ' min'; }
    buildArrows(t);
  });

  /* ---------- minimapa y mapa grande ---------- */
  SB.HOOKS.mini.push((g, rot, sc, Sz, px, pz) => {
    if (!G.r) return; const r = G.r; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[13, 'rgba(20,0,40,.7)'], [8, '#c27bff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); let first = true;
      for (let i = Math.max(0, G.seg); i < r.pts.length; i++) { const p = r.pts[i]; if (Math.abs(p[0] - px) > 900 || Math.abs(p[1] - pz) > 900) { if (!first) break; continue; } const [x, y] = i === G.seg ? rot(px - px, pz - pz) : rot(p[0] - px, p[1] - pz); if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y); }
      g.stroke(); }
    g.restore();
  });
  SB.HOOKS.big.push((g, X, Z, f) => {
    // nombres de avenidas
    g.save(); g.font = `700 ${12 * f}px "Barlow Condensed",sans-serif`; g.fillStyle = 'rgba(255,240,200,.9)'; g.textAlign = 'center';
    for (const rd of SB.mapRoads) if (rd.kind === 'main' && rd.name !== 'Av. Arturo Prat') { const m = rd.pts[Math.floor(rd.pts.length / 2)], m2 = rd.pts[Math.floor(rd.pts.length / 2) + 1] || m;
      g.save(); g.translate(X(m[0]) + 10 * f, Z(m[1])); g.rotate(Math.atan2(Z(m2[1]) - Z(m[1]), X(m2[0]) - X(m[0]))); g.fillText(rd.name, 0, 0); g.restore(); }
    g.restore();
    if (!G.r) return; const r = G.r; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[7 * f, 'rgba(20,0,40,.8)'], [4 * f, '#c27bff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); r.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); }
    const d = G.dest; g.fillStyle = '#c27bff'; g.strokeStyle = '#111'; g.lineWidth = 2 * f; g.beginPath(); g.arc(X(d.x), Z(d.z) - 12 * f, 8 * f, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(X(d.x), Z(d.z)); g.lineTo(X(d.x) - 5 * f, Z(d.z) - 8 * f); g.lineTo(X(d.x) + 5 * f, Z(d.z) - 8 * f); g.fill();
    g.restore();
  });
  function showInfo() { if (!G.r) { info.style.display = 'none'; return; } info.style.display = 'block'; info.textContent = 'Ruta a ' + G.dest.name + ' · ' + fmt(G.r.len - G.prog) + ' · ' + Math.ceil((G.r.len - G.prog) / 11 / 60) + ' min en auto'; }
  SB.HOOKS.bigClick.push((x, z) => {
    const s = snap(x, z, true); if (!s || s.d > 260) { info.style.display = 'block'; info.textContent = 'Ahí no hay calles. Toca más cerca de una calle.'; return; }
    const zn = SB.zoneAt(s.x, s.z)[0]; const nm = E[s.e].name + (zn && zn !== E[s.e].name ? ' · ' + zn : '');
    if (setDest(s.x, s.z, nm)) { SB.drawBig(); showInfo(); }
  });
  function fillList() {
    const pri = ['Mi casa', 'Style.Bolt Focus Club', 'El Kine Tostado', 'Dojo STYLE.BOLT'];
    const items = SB.POIS.filter(p => !p.mis && !/Cerro Drag|Alto Hosp/.test(p.n)).sort((a, b) => ((pri.indexOf(a.n) + 1) || 99) - ((pri.indexOf(b.n) + 1) || 99));
    list.innerHTML = '<h3>GPS</h3><div class="hint">Toca cualquier calle del mapa o elige un destino.</div>' +
      (G.r ? '<button class="clr" data-c="1">Quitar ruta</button>' : '') +
      items.map((p, i) => `<button data-i="${i}"><i style="background:${p.c}">${p.i}</i>${p.n}</button>`).join('');
    list.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.c) { clear(); } else { const p = items[+b.dataset.i]; setDest(p.x, p.z, p.n); } SB.drawBig(); showInfo(); fillList(); });
  }
  new MutationObserver(() => { if (big.style.display === 'block') { fillList(); showInfo(); } }).observe(big, { attributes: true, attributeFilter: ['style'] });
  addEventListener('keydown', e => { if (e.code === 'KeyG' && G.r && !G.fromMission) { clear(); SB.showZone('GPS', 'Ruta quitada'); } });

  SB.gps = { route, setDest, clear, diag, snap, get state() { return G; }, N, E, bridges };
};
if (window.SB) boot(); else addEventListener('sb-ready', boot, { once: true });
