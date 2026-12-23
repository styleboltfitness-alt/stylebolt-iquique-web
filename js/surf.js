// STYLE.BOLT: Iquique · surf.js 1.0 (beta 12) · BODYBOARD EN CAVANCHA Y PLAYA BRAVA (idea original)
// Remas mar adentro, esperas la serie, tomas la ola y la corres delante de la espuma. Trucos reales de bodyboard:
// El Rollo, ARS e Invert. El tubo (ir pegado a la espuma) es lo que más puntos da.
await new Promise(r => { if (window.SB && window.SB.b12) return r(); addEventListener('sb-b12', () => r(), { once: true }); });
const SB = window.SB, B = SB.b12, P = SB.player, C = SB.combat, { THREE } = SB, cl = SB.clamp, lerp = SB.lerp;
const spots = [{ n: 'Cavancha', z: 1885, dir: 1, pow: 1 }, { n: 'Playa Brava', z: 3420, dir: -1, pow: 1.25 }].map(s => ({ ...s, x: SB.coastX(s.z) + 20 }));
/* ---------- tablas en la arena ---------- */
const boardGeo = (() => { const s = new THREE.Shape(); s.moveTo(-.2, -.5); s.lineTo(.2, -.5); s.quadraticCurveTo(.31, 0, .2, .42); s.quadraticCurveTo(.1, .54, 0, .54); s.quadraticCurveTo(-.1, .54, -.2, .42); s.quadraticCurveTo(-.31, 0, -.2, -.5); const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }); g.rotateX(Math.PI / 2); return g; })();
const bMat = new THREE.MeshStandardMaterial({ color: 0xb02a24, roughness: .45 }), dMat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .5 });
for (const s of spots) { const g = new THREE.Group(), y = SB.groundAt(s.x, s.z); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(boardGeo, i % 2 ? dMat : bMat); m.position.set((i - 1.5) * .7, .52, 0); m.rotation.set(Math.PI / 2 - .25, 0, 0); m.castShadow = true; g.add(m); } const rail = new THREE.Mesh(new THREE.BoxGeometry(3, .06, .06), new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: .9 })); rail.position.set(0, .6, -.18); g.add(rail); for (const k of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.07, .9, .07), rail.material); p.position.set(k, .3, -.18); g.add(p); } g.position.set(s.x, y, s.z); g.rotation.y = Math.PI / 2; SB.scene.add(g);
  SB.POIS.push({ n: 'Bodyboard ' + s.n, x: s.x, z: s.z, c: '#7fe3d0', i: '~' }); B.spot({ x: s.x, z: s.z, r: 3.4, text: 'Tomar una tabla y entrar al mar', fn: () => enter(s) }); }
const board = new THREE.Mesh(boardGeo, bMat); board.visible = false; board.castShadow = true; SB.scene.add(board);
/* ---------- ola: franja de 90 m con perfil que se levanta y rompe ---------- */
const NZ = 72, NU = 13, LEN = 96; const wg = new THREE.PlaneGeometry(1, 1, NU - 1, NZ - 1), wp = wg.attributes.position, wc = new Float32Array(wp.count * 3); wg.setAttribute('color', new THREE.BufferAttribute(wc, 3));
const wave = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: 0, transparent: true, opacity: .95, side: THREE.DoubleSide })); wave.frustumCulled = false; wave.visible = false; SB.scene.add(wave);
const ST = { on: false }; let hold = null;
// perfil de la cara: u 0 = pie (hacia la playa), 1 = labio, >1 espalda. Devuelve desplazamiento x (hacia la playa +) y altura
function prof(u, H, curl) { if (u <= 1) { const a = u * Math.PI / 2; return [(1 - Math.sin(a)) * H * 1.25 + curl * u * u * u * H * .5, (1 - Math.cos(a)) * H * (1 - .06 * curl * u)]; } const k = u - 1; return [-k * H * 3.4 + curl * (1 - k) * (1 - k) * H * .5, H * Math.max(0, 1 - k) ** 1.6]; }
const hAt = c => cl((105 - c) / 45, 0, 1) * cl((c - 4) / 9, 0, 1); // altura según distancia a la orilla
function enter(s) { if (!B.begin('surf', () => leave(true))) return; if (P.seq || P.car) return B.end(); Object.assign(ST, { on: true, hd: s.dir > 0 ? 0 : Math.PI, s, st: 'paddle', z: s.z, d: 26, crest: 150, t: 0, wT: 6, score: 0, waves: 0, best: 0, u: .45, v: 0, sp: 0, tube: 0, air: null, trick: '', H: 0, gap: 9, wScore: 0, combo: 1, pop: 0 }); board.visible = true; P.crouchOn = false; SB.cam.dist = 6.5; SB.cam.yaw = Math.PI / 2; SB.showZone('Bodyboard · ' + s.n, SB.TOUCH ? 'Joystick arriba: remar mar adentro · SALTO: tomar la ola' : 'W rema mar adentro · Espacio toma la ola'); }
function leave(quit) { const s = ST.s, tot = Math.round(ST.score); ST.on = false; board.visible = false; wave.visible = false; for (const l of [SB.nico.lL, SB.nico.lR]) l.th.rotation.z = 0; SB.nico.hips.rotation.set(0, 0, 0); SB.nico.root.rotation.set(0, 0, 0); B.end(); SB.respawn(s.x + 3, s.z + 2.5, -Math.PI / 2);
  if (tot > 0) { const S = B.st(), rec = tot > S.surf; S.surf = Math.max(S.surf, tot); const pay = Math.min(900, Math.round(tot * .35 / 10) * 10); B.reward(pay, Math.min(250, Math.round(tot * .12)), 'Bodyboard'); B.ev('surf', ST.best); SB.showZone('Sesión de ' + tot + ' puntos', (rec ? 'Nuevo récord · ' : 'Récord: ' + S.surf + ' · ') + '+$' + pay); } else SB.showZone('Saliste del mar', s.n); }
const TRK = { roll: ['El Rollo', 180], ars: ['ARS', 320], inv: ['Invert', 260] };
function jump(ix, iy) { if (ST.st === 'paddle') { ST.pop = .5; return; } if (ST.st !== 'ride' || ST.air) return; if (ST.u < .55) { C.toast('Sube al labio antes de saltar'); return; } const k = iy < -.4 ? 'inv' : Math.abs(ix) > .4 ? 'ars' : 'roll'; ST.air = { k, t: 0, d: k === 'ars' ? 1.15 : .95 }; }
addEventListener('keydown', e => { if (e.code === 'Space' && ST.on && !e.repeat) hold = 1; });
document.getElementById('bJump').addEventListener('touchstart', () => { if (ST.on) hold = 1; }, { passive: true });
function wipe(t) { ST.st = 'wipe'; ST.wt = 1.6; ST.air = null; const lost = Math.round(ST.wScore * .5); ST.score += ST.wScore - lost; ST.best = Math.max(ST.best, ST.wScore - lost); ST.waves++; SB.shake(.4); SB.sfx.crash(.15); C.toast(t + (ST.wScore ? ' · −' + lost : '')); for (let i = 0; i < 6; i++) SB.puff(P.x + Math.random() * 2 - 1, .4, P.z + Math.random() * 2 - 1, 0xffffff, 1.6, 1.1); }
function done() { ST.score += ST.wScore; ST.best = Math.max(ST.best, ST.wScore); ST.waves++; ST.st = 'paddle'; ST.d = Math.max(14, ST.crest); ST.wT = 5; ST.crest = 150; SB.showZone('Ola de ' + Math.round(ST.wScore) + ' puntos', ST.waves < 3 ? 'Te quedan ' + (3 - ST.waves) + ' olas' : ''); if (ST.waves >= 3) leave(); }
SB.HOOKS.post.push(dt => {
  if (!ST.on) return; const K = SB.keys, J = SB.joy, S = ST.s, n = SB.nico; ST.t += dt;
  let ix = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), iy = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); if (J.id !== null) { ix = J.x; iy = J.y; }
  if (hold) { hold = null; jump(ix, iy); } ST.pop = Math.max(0, ST.pop - dt);
  const Hm = 2.3 * S.pow; // altura máxima de la ola
  if (ST.crest < 149 || ST.st !== 'paddle') { ST.crest -= dt * (5.2 + S.pow * .6) * (ST.st === 'ride' ? .62 : 1); } else { ST.wT -= dt; if (ST.wT <= 0) { ST.crest = 118; } }
  ST.H = Hm * hAt(ST.crest); if (ST.crest < 5 && ST.st !== 'ride') { ST.crest = 150; ST.wT = 5; }
  let x, y = 0, z = ST.z, yaw, lean = 0, roll = 0, flip = 0, spin = 0; const bob = Math.sin(ST.t * 1.3) * .08;
  if (ST.st === 'paddle') { // en el agua: se ve la línea de la ola venir desde el fondo
    ST.d = cl(ST.d + iy * 3.4 * dt, 9, 78); ST.z = z = cl(z + ix * -2 * dt, S.z - 90, S.z + 90); x = SB.coastX(z) - ST.d; const dd = ST.crest - ST.d; y = bob + ST.H * Math.exp(-(dd * dd) / 14); yaw = -Math.PI / 2;
    if (ST.crest < 149) { if (ST.pop > 0 && dd > -1 && dd < 6 && ST.H > Hm * .45) { ST.st = 'ride'; ST.u = .5; ST.sp = 6.5; ST.gap = 9; ST.tube = 0; ST.wScore = 0; ST.combo = 1; ST.rz = z; SB.showZone('¡La tomaste!', SB.TOUCH ? 'Arriba y abajo por la cara · SALTO en el labio: trucos' : 'W/S sube y baja la cara · Espacio en el labio: trucos'); } else if (Math.abs(dd) < 1.2 && ST.d < 24 && ST.H > .8) { ST.d -= 7 * dt; } }
    B.text(`<b>${Math.round(ST.score)}</b> pts <small>· ola ${Math.min(3, ST.waves + 1)}/3 · ${ST.crest > 148 ? 'esperando la serie' : ST.crest - ST.d > 6 ? 'viene una a ' + Math.round(ST.crest - ST.d) + ' m' : ST.crest > ST.d ? '¡AHORA! ' + (SB.TOUCH ? 'SALTO' : 'ESPACIO') : 'se pasó'}${ST.d < 32 ? ' · rema más afuera' : ''}</small>`);
  } else if (ST.st === 'ride') {
    const D = S.dir, u0 = ST.u; if (!ST.air) ST.u = cl(ST.u + (iy * .85 - .1) * dt, .06, .97);
    // bajar da velocidad, quedarse arriba o ir muy abajo la quita
    const du = (ST.u - u0) / Math.max(dt, 1e-3); ST.sp += (-du * 5.5 + (ST.u > .25 && ST.u < .8 ? .9 : -1.1) - (ST.sp - 7) * .16 + (D * -ix > .3 ? 1.6 : D * -ix < -.3 ? -4 : 0)) * dt; ST.sp = cl(ST.sp, 2.5, 13); ST.z = z = z + D * ST.sp * dt;
    ST.gap = Math.min(26, ST.gap + (ST.sp - (6.3 + S.pow * .7)) * dt); // distancia a la espuma que persigue
    const inTube = ST.gap < 5.5 && ST.u > .22 && ST.u < .72 && !ST.air; if (inTube) { ST.tube += dt; ST.wScore += dt * 110; } ST.wScore += dt * 14;
    const [ox, oy] = prof(ST.u, ST.H, cl(1.15 - ST.gap / 12, 0, 1)); x = SB.coastX(z) - ST.crest + ox; y = oy + .4; ST.hd = yaw = Math.atan2(SB.coastX(z + 12 * D) - SB.coastX(z - 12 * D), 24 * D); lean = D * lerp(.15, .95, ST.u);
    if (ST.air) { const A = ST.air; A.t += dt; const k = A.t / A.d; y += Math.sin(Math.PI * Math.min(1, k)) * (1.1 + S.pow * .5); x += k * 1.2; if (A.k === 'roll') roll = -D * k * Math.PI * 2; else if (A.k === 'ars') { flip = -k * Math.PI * 2; roll = D * Math.sin(k * Math.PI) * .8; } else { flip = -Math.sin(k * Math.PI) * 2.4; spin = Math.sin(k * Math.PI) * .7 * D; }
      if (k >= 1) { const T = TRK[A.k], pts = Math.round(T[1] * ST.combo * (ST.sp > 8 ? 1.2 : 1)); ST.air = null; ST.u = .5; ST.wScore += pts; C.toast(T[0] + ' +' + pts + (ST.combo > 1 ? ' (x' + ST.combo.toFixed(1).replace('.', ',') + ')' : '')); ST.combo += .4; ST.sp = Math.max(ST.sp, 7.4); SB.focus && SB.focus.add(12); SB.sfx.crash(.05); for (let i = 0; i < 3; i++) SB.puff(x, y + .2, z, 0xffffff, 1, .8); } }
    else if (Math.random() < dt * 14) SB.puff(x + .3, y + .1, z - D * .6, 0xffffff, .5, .5);
    B.text(`<b>${Math.round(ST.wScore)}</b> pts <small>· ${inTube ? '¡TUBO ' + ST.tube.toFixed(1).replace('.', ',') + ' s!' : ST.u > .55 ? 'en el labio: ' + (SB.TOUCH ? 'SALTO' : 'Espacio') + ' · solo: El Rollo · lado: ARS · abajo: Invert' : ST.gap < 5 ? 'la espuma te alcanza, baja para tomar velocidad' : 'sube al labio'}</small>`);
    if (ST.gap < .8 && !ST.air) wipe('Te agarró la espuma'); else if (ST.crest < 9) done(); else if (Math.abs(z - S.z) > 330) done();
  } else { ST.wt -= dt; x = SB.coastX(z) - ST.crest + 2; y = -.5 + Math.sin(ST.t * 9) * .15; yaw = ST.t * 3; roll = Math.sin(ST.t * 5); if (ST.wt <= 0) { ST.st = 'paddle'; ST.d = Math.max(12, ST.crest - 4); ST.crest = 150; ST.wT = 5; if (ST.waves >= 3) { leave(); return; } } }
  P.x = x; P.z = z; P.y = y; P.vy = 0; P.wasAir = false; P.speedNow = 0; P.face = yaw; P.stam = 1;
  // pose tendida sobre la tabla
  const R = n.root; R.rotation.order = 'YXZ'; R.position.set(x, y + .16, z); R.rotation.set(0, yaw, 0);
  const pv = n.hips; pv.position.set(0, .12, -.1); const qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.36 + flip, spin, lean + roll, 'YXZ')); pv.quaternion.copy(qt); n.spine.rotation.set(-.34, 0, 0); n.head.rotation.set(-.75, 0, 0);
  const pd = ST.st === 'paddle' ? Math.sin(ST.t * 5) * Math.abs(iy) : 0; n.aL.sh.rotation.set(-2.2 + pd * .7, 0, -.22); n.aR.sh.rotation.set(-2.2 - pd * .7, 0, .22); n.aL.el.rotation.x = n.aR.el.rotation.x = -.95; n.lL.th.rotation.set(.12 + Math.sin(ST.t * 8) * .1, 0, -.12); n.lR.th.rotation.set(.12 - Math.sin(ST.t * 8) * .1, 0, .12); n.lL.kn.rotation.x = n.lR.kn.rotation.x = ST.air ? 1.1 : .15; n.lL.ft.rotation.x = n.lR.ft.rotation.x = .9;
  board.position.set(x, y + .1, z); board.rotation.order = 'YXZ'; board.rotation.set(flip, yaw + spin, lean + roll); board.translateZ(.32); if (ST.air) board.translateY(.02);
  // cámara: en la ola mira a lo largo de la pared; remando mira hacia afuera
  const cam = SB.cam, now = performance.now() / 1000; if (now - cam.lastInput > 1.4) { const w = ST.st === 'ride' ? ST.hd + Math.PI - .85 * S.dir : ST.crest < 149 ? Math.PI / 2 + .2 : Math.PI / 2; cam.yaw += SB.angDiff(w, cam.yaw) * Math.min(1, dt * 1.8); cam.pitch = lerp(cam.pitch, ST.st === 'ride' ? .3 : .22, Math.min(1, dt * 2)); }
  drawWave();
});
const cDeep = new THREE.Color(0x1f5a63), cLip = new THREE.Color(0x4fa39c), cF = new THREE.Color(0xf4f7f5), tc = new THREE.Color();
function drawWave() {
  const on = ST.crest < 149 && ST.H > .05; wave.visible = on; if (!on) return; const D = ST.s.dir, z0 = Math.round(ST.z / 4) * 4 - LEN / 2;
  for (let j = 0; j < NZ; j++) { const z = z0 + j * LEN / (NZ - 1), cx = SB.coastX(z) - ST.crest; const edge = cl(Math.min(j, NZ - 1 - j) / 9, 0, 1); const rel = (z - ST.z) * D, g = ST.st === 'ride' ? rel + ST.gap : 30; // g<0: ya rompió
    const br = cl(-g / 5, 0, 1), curl = ST.st === 'ride' ? cl(1.15 - g / 12, 0, 1) * (1 - br) : cl((30 - ST.crest) / 20, 0, 1), H = ST.H * edge * (1 - .42 * br) * (.93 + .07 * Math.sin(z * .21 + ST.t));
    for (let i = 0; i < NU; i++) { const u = i / (NU - 1) * 1.75, k = j * NU + i, [px, py] = prof(u, H, curl); const fo = br > 0 ? Math.sin(z * 3.1 + u * 9 + ST.t * 7) * .16 * br * H : 0; wp.setXYZ(k, cx + px + br * (1 - Math.min(1, u)) * 1.6 + fo, py + Math.abs(fo) - .05 + .4 * Math.min(1, u * 7) * cl((1.75 - u) * 3, 0, 1) * edge, z);
      const lip = cl((u - .72) / .25, 0, 1) * (u < 1.12 ? 1 : 0); const foam = cl(br * 1.3 + lip * curl * .9 + (u < .1 ? .25 * curl : 0) + (.5 + .5 * Math.sin(z * 1.7 + u * 13)) * .08, 0, 1); tc.copy(cDeep).lerp(cLip, cl(Math.min(u, 1.1) * .95, 0, 1)).lerp(cF, foam); tc.toArray(wc, k * 3); } }
  wp.needsUpdate = true; wg.attributes.color.needsUpdate = true; wg.computeVertexNormals();
}
SB.surf = { ST, spots, enter, leave };
