// STYLE.BOLT: Iquique · paraglide.js 1.1 (beta 12: joystick corregido) · REGALITO: PARAPENTE desde Alto Hospicio
// Iquique es una de las capitales mundiales del parapente: despegas del borde del acantilado,
// aprovechas la ascendente de ladera (el viento que sube por el cerro) y aterrizas en Playa Brava.
// Ala con el logo STYLE.BOLT. Controles: A/D o joystick para girar, W acelera (baja más), S frena (planea más).
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.nico && SB.combat && SB.LOGO_IMG && SB.start && SB.mapRoads.length) r(); else setTimeout(w, 300); }; w(); });
const { THREE } = SB, P = SB.player, C = SB.combat, $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- lugares ---------- */
const LZ = (() => { const z = 3330; return { x: SB.coastX(z) + 38, z }; })();               // zona de aterrizaje en Playa Brava
const KZ = (() => { const z = 3390; const [x, zz] = SB.start.safe(SB.costX(z) - 12, z); return { x, z: zz }; })(); // kiosco en la costanera
// despegue: el primer punto sobre el borde del acantilado (arriba de 450 m) mirando al mar
const LAUNCH = (() => { const z = 3150; let x = SB.cliffX(z) - 200, best = null;
  for (let k = 0; k < 160; k++, x += 5) { const y = SB.groundAt(x, z); if (y > 450) { best = { x: x + 8, z, y }; break; } }
  return best || { x: SB.cliffX(z) + 30, z, y: SB.groundAt(SB.cliffX(z) + 30, z) }; })();

/* ---------- ala con el logo ---------- */
function wingTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#111111' : '#f2f2ee'; g.fillRect(i * 64, 0, 64, 256); }
  g.fillStyle = '#111'; g.fillRect(300, 40, 424, 176);
  const L = SB.LOGO_IMG, w = 380, h = w * L.height / L.width; g.drawImage(L, 512 - w / 2, 128 - h / 2, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const wing = new THREE.Group(); wing.visible = false; SB.scene.add(wing);
{
  const geo = new THREE.PlaneGeometry(10, 2.4, 24, 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = x / 5 * 1.05; p.setXYZ(i, Math.sin(a) * 5.2, Math.cos(a) * 5.2 - 5.2 + 7.2, p.getY(i) * -1); }
  geo.rotateX(0); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: wingTex(), side: THREE.DoubleSide, roughness: .7 }));
  m.rotation.x = -Math.PI / 2 + Math.PI / 2; wing.add(m);
  const lines = []; for (let i = -6; i <= 6; i += 2) { const a = i / 5 * 1.05 * (5 / 6); lines.push(0, 1.25, 0, Math.sin(a) * 5.2, Math.cos(a) * 5.2 - 5.2 + 7.2, 0); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  wing.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x333333, transparent: true, opacity: .7 })));
}
/* ---------- kiosco y zona de aterrizaje ---------- */
{
  const k = new THREE.Group(), gy = SB.groundAt(KZ.x, KZ.z);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 });
  const box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; k.add(m); };
  box(3, 1.1, 1.4, 0, .55, 0, 0x111111); box(3.2, .1, 1.8, 0, 2.5, 0, 0xf2f2ee); box(.1, 2.4, .1, -1.4, 1.2, .7, 0x888888); box(.1, 2.4, .1, 1.4, 1.2, .7, 0x888888);
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 128; const g = sc.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = '700 64px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARAPENTE IQUIQUE', 256, 66);
  const t = new THREE.CanvasTexture(sc); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Mesh(new THREE.PlaneGeometry(3, .75), new THREE.MeshBasicMaterial({ map: t })); sp.position.set(0, 3, .02); k.add(sp); const sp2 = sp.clone(); sp2.position.z = -.02; sp2.rotation.y = Math.PI; k.add(sp2);
  k.position.set(KZ.x, gy, KZ.z); k.rotation.y = -Math.PI / 2; SB.scene.add(k); SB.addColC(KZ.x, KZ.z, .8, 1.6);
  // diana de aterrizaje en la arena
  const tg = new THREE.Group();
  for (const [r0, r1, c] of [[0, 4, 0xffffff], [4, 8, 0x111111], [8, 15, 0xf2f2ee], [15, 16, 0x111111]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; tg.add(m); }
  tg.position.set(LZ.x, SB.groundAt(LZ.x, LZ.z) + .05, LZ.z); SB.scene.add(tg);
  // manga de viento en el despegue
  const wm = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 4), mat(0xaaaaaa)); pole.position.y = 2; wm.add(pole); const sock = new THREE.Mesh(new THREE.ConeGeometry(.35, 1.6, 12, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff6a3d, side: THREE.DoubleSide })); sock.position.set(.8, 3.8, 0); wm.add(sock);
  wm.position.set(LAUNCH.x + 6, SB.groundAt(LAUNCH.x + 6, LAUNCH.z + 4), LAUNCH.z + 4); SB.scene.add(wm);
  SB.POIS.push({ n: 'Parapente (kiosco)', x: KZ.x, z: KZ.z, c: '#ffffff', i: '🪂' }, { n: 'Despegue Alto Hospicio', x: LAUNCH.x, z: LAUNCH.z, c: '#ffffff', i: '🪂' });
}

/* ---------- vuelo ---------- */
const F = { on: false, x: 0, y: 0, z: 0, h: 0, v: 10, bank: 0, t: 0, best: 0 };
const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:110px;font:600 18px "Barlow Condensed",sans-serif;color:#fff;text-shadow:0 2px 2px #000;display:none;text-align:center;pointer-events:none'; $('hud').appendChild(hud);
function takeOff(x, y, z, h) {
  if (P.car || P.seq) return;
  Object.assign(F, { on: true, x, y: y + 1.2, z, h, v: 10, bank: 0, t: 0 }); wing.visible = true; hud.style.display = 'block';
  SB.cam.dist = 11; SB.showZone('¡A volar!', SB.TOUCH ? 'Joystick: girar · arriba acelera, abajo frena' : 'A/D girar · W acelerar · S frenar');
  try { SB.gps.setDest(LZ.x, LZ.z, 'Aterrizaje Playa Brava'); } catch (_) {}
}
function land(crash) {
  F.on = false; wing.visible = false; hud.style.display = 'none'; const gy = SB.groundAt(F.x, F.z);
  SB.respawn(F.x, F.z, F.h); P.y = gy; SB.cam.dist = 4.8; try { SB.gps.clear(); } catch (_) {}
  const d = Math.hypot(F.x - LZ.x, F.z - LZ.z), air = Math.round(F.t);
  if (crash) { P.hp = Math.max(20, (P.hp ?? 100) - 35); SB.showZone('Aterrizaje forzoso', 'Vuelo de ' + air + ' s · cuidado con los edificios'); return; }
  let money = 120, xp = 60, t = 'Aterrizaste';
  if (d < 4) { money = 1200; xp = 300; t = '¡Aterrizaje PERFECTO en la diana!'; } else if (d < 16) { money = 700; xp = 200; t = '¡Aterrizaje en la diana!'; } else if (d < 80) { money = 300; xp = 100; t = 'Aterrizaste en Playa Brava'; }
  C.pay(money); C.addXP(xp, 'Parapente'); for (const f of SB.HOOKS.ev || []) f('para', d);
  SB.showZone(t, 'Vuelo de ' + air + ' s · a ' + Math.round(d) + ' m de la diana · +$' + money.toLocaleString('es-CL'));
  SB.save && SB.save();
}
SB.HOOKS.post.push(dt => {
  if (!F.on) return;
  const K = SB.keys, J = SB.joy || { x: 0, y: 0 };
  let turn = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0) - clamp(J.x, -1, 1);
  let spd = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - clamp(J.y, -1, 1);
  F.bank += (turn * .55 - F.bank) * Math.min(1, dt * 2.5); F.h += F.bank * .9 * dt;
  const tv = 10 + spd * 3; F.v += (tv - F.v) * Math.min(1, dt * 1.5);
  let sink = 1.15 + Math.max(0, spd) * 1.1 - Math.min(0, spd) * -.25 + Math.abs(F.bank) * 1.3;
  // ascendente de ladera: el viento del mar sube por el acantilado y el Dragón
  const gx = SB.groundAt(F.x, F.z), up = SB.groundAt(F.x + 35, F.z) - gx, agl = F.y - gx;
  const ridge = up > 25 && agl < 220 ? clamp(up / 60, 0, 1.6) * clamp(1 - agl / 220, 0, 1) * 2.4 : 0;
  sink -= ridge;
  F.x += Math.sin(F.h) * F.v * dt; F.z += Math.cos(F.h) * F.v * dt; F.y -= sink * dt; F.t += dt;
  const g2 = SB.groundAt(F.x, F.z);
  if (F.y <= g2 + .4) { const hard = sink > 3.2; land(hard); return; }
  // choque con un edificio
  const q = { x: F.x, z: F.z }; SB.collide(q, .5); if (F.y - g2 < 40 && Math.hypot(q.x - F.x, q.z - F.z) > .05) { land(true); return; }
  P.x = F.x; P.z = F.z; P.y = F.y; P.vy = 0; P.face = F.h; P.speedNow = 0;
  const n = SB.nico; n.root.position.set(F.x, F.y, F.z); n.root.rotation.set(0, F.h, 0); n.root.rotation.z = -F.bank * .25;
  n.aL.sh.rotation.set(-2.7, 0, -.25 - Math.max(0, -turn) * .3); n.aR.sh.rotation.set(-2.7, 0, .25 + Math.max(0, turn) * .3); n.aL.el.rotation.x = -.3 - Math.max(0, turn) * .5; n.aR.el.rotation.x = -.3 - Math.max(0, -turn) * .5;
  n.lL.th.rotation.x = n.lR.th.rotation.x = -1.2; n.lL.kn.rotation.x = n.lR.kn.rotation.x = 1.3;
  wing.position.set(F.x, F.y + .6, F.z); wing.rotation.set(0, F.h, -F.bank * .35);
  hud.textContent = `Altura ${Math.round(agl)} m · ${Math.round(F.v * 3.6)} km/h · ${ridge > .3 ? '⬆ ascendente ' : ''}diana a ${Math.round(Math.hypot(F.x - LZ.x, F.z - LZ.z))} m`;
});
/* ---------- interacción ---------- */
const nearKiosk = () => !P.car && Math.hypot(P.x - KZ.x, P.z - KZ.z) < 4;
const nearLaunch = () => !P.car && Math.hypot(P.x - LAUNCH.x, P.z - LAUNCH.z) < 12;
function ride() {
  if (SB.MIS.money < 200) { SB.showZone('Parapente', 'El traslado a Alto Hospicio cuesta $200'); return; }
  C.pay(-200); const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .5s;z-index:30;pointer-events:none'; document.body.appendChild(fade);
  requestAnimationFrame(() => fade.style.opacity = 1);
  setTimeout(() => { SB.respawn(LAUNCH.x, LAUNCH.z, -Math.PI / 2); SB.showZone('Despegue de Alto Hospicio', (SB.TOUCH ? 'Toca AUTO' : 'E') + ' para despegar hacia el mar'); fade.style.opacity = 0; setTimeout(() => fade.remove(), 700); }, 700);
}
SB.HOOKS.interact.push(() => { if (F.on) return true; if (nearKiosk()) { ride(); return true; } if (nearLaunch()) { takeOff(P.x, P.y, P.z, -Math.PI / 2); return true; } return false; });
SB.HOOKS.post.push(() => { if (F.on) return; const pr = $('prompt'); if (!pr) return; const tag = SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ';
  if (nearKiosk()) { pr.style.display = 'block'; pr.innerHTML = tag + 'Subir a Alto Hospicio a volar en parapente ($200)'; $('bCar').classList.add('hot'); }
  else if (nearLaunch()) { pr.style.display = 'block'; pr.innerHTML = tag + '¡Despegar en parapente!'; $('bCar').classList.add('hot'); } });
SB.para = { LAUNCH, LZ, KZ, F, takeOff, ride };
