// STYLE.BOLT: Iquique · net.js 1.5 (beta 15.8) · MULTIJUGADOR
// Usa el canal en tiempo real del propio artifact (capability "room"): sin servidor ni cuentas extra.
// Cada sala es un room con nombre ("sb-xxxxxx"). Todo viaja por presencia (estado absoluto ~10 veces por segundo):
// posición, look del personaje, auto que maneja, pasajero, misión en equipo (la publica el anfitrión), emotes.
// El juego funciona igual sin conexión; el multijugador "se enciende" cuando el canal responde.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { if (SB.nico && SB.buildGoku) r(); else setTimeout(w, 200); }; w(); });
const { THREE } = SB, $ = id => document.getElementById(id);
const ART_URL = 'https://claude.ai/artifact/XBMLNCZn3D94A7TizaExfK';
let MAX = 8, RATE = 100; const LOW = SB.TOUCH || /baja/.test(localStorage.getItem('sb_q') || '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clean = (s, n = 16) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯]/g, '').slice(0, n);
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v)) ? v : d;

/* ---------------- conexión: canal real o simulador local para pruebas ---------------- */
function mockRoom() { // solo en localhost: varias pestañas del mismo navegador simulan jugadores
  const me = Math.random().toString(36).slice(2, 10), rooms = {};
  const bc = new BroadcastChannel('sb-mock');
  const mk = name => {
    const R = { name, pres: {}, peers: new Map(), subs: [], left: false };
    const snap = () => [{ peer: me, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: R.pres, updatedAt: Date.now() },
      ...[...R.peers.values()].map(p => ({ peer: p.peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: p.presence, updatedAt: p.t }))];
    const fire = (j = [], l = []) => { const ps = snap(); for (const f of R.subs) f({ peers: ps, joined: j, left: l, updated: [] }); };
    R.api = {
      name, presence(p) { for (const k in p) { if (p[k] === null) delete R.pres[k]; else R.pres[k] = p[k]; } bc.postMessage({ r: name, peer: me, presence: R.pres }); return Promise.resolve(); },
      peers: snap, onPeers(f) { R.subs.push(f); setTimeout(() => f({ peers: snap(), joined: snap(), left: [], updated: [] }), 0); return () => { R.subs = R.subs.filter(x => x !== f); }; },
      connected: () => true, onConnection(f) { setTimeout(() => f(true), 0); return () => {}; },
      leave() { R.left = true; bc.postMessage({ r: name, peer: me, bye: 1 }); delete rooms[name]; return Promise.resolve(); },
    };
    R.fire = fire; return R;
  };
  bc.onmessage = e => { const d = e.data, R = rooms[d.r]; if (!R) return; if (d.bye) { R.peers.delete(d.peer); R.fire(); return; }
    const was = R.peers.has(d.peer); R.peers.set(d.peer, { peer: d.peer, presence: d.presence, t: Date.now() }); if (!was) { R.api.presence({}); } R.fire(); };
  setInterval(() => { for (const n in rooms) { const R = rooms[n]; let ch = false; for (const [k, p] of R.peers) if (Date.now() - p.t > 6000) { R.peers.delete(k); ch = true; } if (ch) R.fire(); R.api.presence({}); } }, 2000);
  const lobby = mk('_lobby'); rooms._lobby = lobby;
  return Object.assign(lobby.api, { join(name) { if (!rooms[name]) rooms[name] = mk(name); rooms[name].api.presence({}); return Promise.resolve(rooms[name].api); }, mock: true });
}
let room = null, avail = 'wait';
function urlCode() {
  const src = [location.hash, location.search]; try { src.push(document.referrer); } catch (_) {}
  for (const s of src) { const m = /sala=([a-z0-9]{4,10})/i.exec(s || ''); if (m) return m[1].toLowerCase(); }
  return null;
}

/* ---------------- estado ---------------- */
const ME = { since: Date.now(), code: null, priv: false, R: null, unsub: null };
const remote = new Map(); // peer -> {av,tag,car,...}
let lobbyRooms = [], mis = null, myDone = null, rewarded = new Set(), emote = null, ride = null, sendT = 0;
const L = () => (SB.nico && SB.nico.look) || SB.getLook();
const packLook = l => [l.sex, l.skin, l.hair, l.hairC, l.beard, l.top, l.topC, l.bottom, l.botC, l.shoeC, l.cara | 0, l.clasico ? 1 : 0];
const unpackLook = a => Array.isArray(a) ? SB.lookFix({ sex: a[0] === 'f' ? 'f' : 'm', skin: num(a[1]), hair: String(a[2] || ''), hairC: num(a[3]), beard: num(a[4]), top: String(a[5] || ''), topC: num(a[6]), bottom: String(a[7] || ''), botC: num(a[8]), shoeC: num(a[9]), cara: num(a[10]), clasico: num(a[11]) ? 1 : 0 }) : SB.lookFix();
const r2 = v => Math.round(v * 100) / 100;
function newCode() { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
const isHost = () => { if (!ME.R) return false; const ps = ME.R.peers().filter(p => p.kind === 'viewer'); let h = null; for (const p of ps) { const s = num(p.presence.since, Infinity); if (!h || s < num(h.presence.since, Infinity) || (s === num(h.presence.since, Infinity) && p.peer < h.peer)) h = p; } return !!h && h.isMe && h.sameTab; };
const hostPeer = () => { if (!ME.R) return null; let h = null; for (const p of ME.R.peers()) { if (p.kind !== 'viewer') continue; const s = num(p.presence.since, Infinity); if (!h || s < num(h.presence.since, Infinity) || (s === num(h.presence.since, Infinity) && p.peer < h.peer)) h = p; } return h; };

/* ---------------- unirse / salir ---------------- */
async function joinRoom(code, create, priv = false) {
  if (!room) return;
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  if (code.length < 4) { msg('Código inválido'); return; }
  if (ME.R) await leaveRoom(true);
  let R; try { R = await room.join('sb-' + code); } catch (e) { msg('No pude entrar a la sala (' + (e && e.code || 'error') + ')'); return; }
  ME.R = R; ME.code = code; ME.priv = priv; ME.since = create ? Date.now() - 1 : Date.now();
  try { localStorage.setItem('sb_mp_last', code); sessionStorage.setItem('sb_mp_auto', '1'); } catch (_) {}
  ME.unsub = R.onPeers(roomChange, () => { msg('Se perdió la conexión con la sala'); leaveRoom(true); });
  send(true);
  setTimeout(() => { const vs = ME.R === R ? R.peers().filter(p => p.kind === 'viewer').sort((a, b) => (num(a.presence.since) || 9e15) - (num(b.presence.since) || 9e15)) : []; if (vs.length > MAX && vs.findIndex(p => p.isMe) >= MAX) { msg('La sala está llena (máximo ' + MAX + ')'); leaveRoom(); } }, 2500);
  SB.showZone(create ? 'Sala creada' : 'Entraste a la sala', 'Código ' + code.toUpperCase());
  ui(); lobbyPresence();
}
async function leaveRoom(silent) {
  const R = ME.R; if (!R) return; ME.R = null; ME.code = null; try { ME.unsub && ME.unsub(); } catch (_) {}
  try { await R.leave(); } catch (_) {}
  try { sessionStorage.removeItem('sb_mp_auto'); } catch (_) {}
  for (const [k] of remote) dropRemote(k);
  mis = null; ride = null; SB.nico.root.visible = !SB.player.car;
  if (!silent) SB.showZone('Saliste de la sala', 'Puedes volver con el mismo código');
  ui(); lobbyPresence();
}
function lobbyPresence() {
  if (!room) return; const n = ME.R ? ME.R.peers().filter(p => p.kind === 'viewer').length : 0;
  room.presence({ open: ME.R && !ME.priv && isHost() ? { code: ME.code, h: clean(L().name), c: n } : null }).catch(() => {});
}
function lobbyChange(ch) {
  const out = [];
  for (const p of ch.peers) { const o = p.presence && p.presence.open; if (!p.isMe && o && typeof o.code === 'string' && /^[a-z0-9]{4,10}$/.test(o.code)) out.push({ code: o.code, h: clean(o.h), c: Math.min(99, num(o.c)) }); }
  lobbyRooms = out; if (panelOpen) ui();
}

/* ---------------- envío de mi estado ---------------- */
// v3.3: golpes y patadas visibles para los demás jugadores (solo animación, sin daño entre jugadores)
function netAtk() { const C = SB.combat; if (!C || !C.PA) return 0; const A = C.PA; const a = A.a && A.a.name !== 'shoot' && A.a.name !== 'dodge' ? A.a : null;
  if (!a && A.guard < .3 && !A.block) return 0; return [a ? a.name : '', a ? Math.round(a.u * 100) / 100 : 0, Math.round((A.guard || 0) * 10) / 10, A.block ? 1 : 0]; }
function recvAtk(R, at) { if (!Array.isArray(at)) { R.atk = null; R.gd = 0; R.bl = 0; return; } const ATK = SB.fighter && SB.fighter.ATK, nm = typeof at[0] === 'string' ? at[0] : '';
  R.gd = Math.max(0, Math.min(1, num(at[2]))); R.bl = at[3] ? 1 : 0;
  if (nm && ATK && ATK[nm]) { const u = Math.max(0, Math.min(1, num(at[1]))); if (!R.atk || R.atk.name !== nm || u < R.atk.u - .3) R.atk = { name: nm, u, d: ATK[nm].d }; } else R.atk = null; }
function poseAtk(R, dt) { const F = SB.fighter; if (!F || (!R.atk && !R.gd && !R.bl)) return; if (R.atk) { R.atk.u += dt / R.atk.d; if (R.atk.u >= 1) R.atk = null; }
  try { F.poseCombat(R.av, R.gd || 0, R.atk, !!R.bl); } catch (_) {} }

function send(force) {
  if (!ME.R) return; const P = SB.player, c = P.car, t = performance.now();
  const nP = ME.R ? ME.R.peers().length : 1; if (!force && t - sendT < RATE * Math.max(1, nP / 6)) return; sendT = t;
  const st = { v: 1, n: clean(L().name), lk: packLook(L()), since: ME.since, hp: Math.round(num(P.hp, 100)),
    p: [r2(P.x), r2(P.y), r2(P.z), r2(P.face)], s: r2(num(P.speedNow)), cr: P.crouch ? 1 : 0, at: netAtk(),
    c: c ? [c.model, c.bodyC | 0, c.accC | 0, r2(c.x), r2(c.z), r2(c.h), r2(c.speed), c.taxi ? 1 : 0] : 0,
    r: ride ? ride.peer : 0, e: emote, d: myDone };
  for (const f of SB.HOOKS.netOut || []) try { f(st); } catch (_) {}
  if (isHost()) { st.m = mis; st.k = r2(SB.clock); st.w = SB.city ? SB.city.W.cur : 0; }
  ME.R.presence(st).catch(() => {});
}

/* ---------------- jugadores remotos ---------------- */
function tagSprite(name, host) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,10,12,.72)'; g.beginPath(); g.roundRect ? g.roundRect(4, 8, 248, 48, 12) : g.rect(4, 8, 248, 48); g.fill();
  g.font = '700 34px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText((host ? '★ ' : '') + name, 128, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.4, .35, 1); s.renderOrder = 10; return s;
}
function dropRemote(k) {
  const R = remote.get(k); if (!R) return; remote.delete(k);
  for (const o of [R.av && R.av.root, R.car, R.tag, R.bub]) if (o) { o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry && !m.isSkinnedMesh) m.geometry.dispose(); if (m.material && m.material.map && !m.material.map._fija) m.material.map.dispose(); /* 15.9.1: lo compartido con otras personas no se borra */ }); }
  if (ride && ride.peer === k) stopRide();
}
const warnV = new Set();
function roomChange(ch) {
  const seen = new Set();
  for (const p of ch.peers) {
    if (p.isMe || p.kind !== 'viewer') continue; seen.add(p.peer);
    const pr = p.presence || {}; if (pr.v !== 1 || !Array.isArray(pr.p)) { if (pr.v && pr.v !== 1 && !warnV.has(p.peer)) { warnV.add(p.peer); SB.showZone('Otro jugador tiene otra versión', 'Que recargue la página del juego'); } continue; }
    let R = remote.get(p.peer);
    const lookKey = JSON.stringify(pr.lk), name = clean(pr.n) || 'Jugador';
    if (!R) { R = { peer: p.peer, x: num(pr.p[0]), y: num(pr.p[1]), z: num(pr.p[2]), f: num(pr.p[3]), cx: 0, cz: 0, ch: 0 }; remote.set(p.peer, R); SB.showZone(name + ' entró', 'Sala ' + (ME.code || '').toUpperCase()); }
    if (R.lookKey !== lookKey) { if (R.av) { R.av.root.parent.remove(R.av.root); } R.av = SB.buildGoku(unpackLook(pr.lk), { noShadow: LOW }); R.lookKey = lookKey; }
    const host = hostPeer(), isH = host && host.peer === p.peer;
    if (R.name !== name || R.isH !== isH) { if (R.tag) R.tag.parent && R.tag.parent.remove(R.tag); R.tag = tagSprite(name, isH); SB.scene.add(R.tag); R.name = name; R.isH = isH; }
    R.tx = num(pr.p[0]); R.ty = num(pr.p[1]); R.tz = num(pr.p[2]); R.tf = num(pr.p[3]); R.sp = num(pr.s); R.cr = pr.cr ? 1 : 0; recvAtk(R, pr.at); R.hp = num(pr.hp, 100);
    for (const f of SB.HOOKS.netIn || []) try { f(R, pr); } catch (_) {}
    R.rideOn = typeof pr.r === 'string' ? pr.r : 0; R.done = typeof pr.d === 'string' ? pr.d : null;
    const c = Array.isArray(pr.c) && SB.CAR_MODELS[pr.c[0]] ? pr.c : null;
    if (c) { const key = c[0] + ':' + c[1] + ':' + c[2] + ':' + c[7];
      if (R.carKey !== key) { if (R.car) R.car.parent.remove(R.car); const G = SB.carGeo(c[0], num(c[1]) & 0xffffff, num(c[2]) & 0xffffff, { wheels: true, taxi: !!c[7] }); const m = new THREE.Mesh(G.body, SB.CARM); m.castShadow = !LOW; R.car = new THREE.Group(); R.car.rotation.order = 'YXZ'; R.car.add(m); SB.scene.add(R.car); R.carKey = key; R.cx = num(c[3]); R.cz = num(c[4]); R.ch = num(c[5]); }
      R.tcx = num(c[3]); R.tcz = num(c[4]); R.tch = num(c[5]); R.csp = num(c[6]);
    } else if (R.car) { R.car.parent.remove(R.car); R.car = null; R.carKey = null; }
    if (Array.isArray(pr.e) && pr.e[1] !== R.eT && EMOTES[pr.e[0]]) { R.eT = pr.e[1]; SB.say(() => [R.x, R.y + 2.3, R.z], EMOTES[pr.e[0]], 2.5); }
    if (isH) hostState(pr);
  }
  for (const k of [...remote.keys()]) if (!seen.has(k)) { const n = remote.get(k).name; dropRemote(k); SB.showZone((n || 'Un jugador') + ' salió', ''); }
  hud(); if (panelOpen) ui(); if (isHost()) lobbyPresence();
}
// lo que publica el anfitrión: hora, clima y misión en equipo
function hostState(pr) {
  if (typeof pr.k === 'number' && Math.abs(((pr.k - SB.clock + 36) % 24) - 12) < 11.75) SB.setClock(pr.k);
  if (typeof pr.w === 'string' && SB.city && SB.city.W.cur !== pr.w && ['despejado', 'camanchaca', 'viento', 'llovizna'].includes(pr.w)) SB.city.setWeather(pr.w);
  const m = pr.m;
  if (m && typeof m.id === 'string' && Array.isArray(m.p)) {
    if (!mis || mis.id !== m.id) { mis = { id: m.id, n: clean(m.n, 40) || 'Destino', p: [num(m.p[0]), num(m.p[1])], st: 'go', t0: num(m.t0) }; myDone = null; startCoop(); }
    if (m.st === 'ok' && !rewarded.has(m.id)) finishCoop(true, clean(m.wn));
    if (m.st === 'fail' && !rewarded.has(m.id)) finishCoop(false);
    mis.st = m.st;
  }
}

/* ---------------- misión en equipo ---------------- */
const COOP = [['Entrega en Plaza Prat', 'Plaza Prat'], ['Batidos para el Muelle Prat', 'Muelle Prat'], ['Poleras STYLE.BOLT a ZOFRI', 'Mall ZOFRI'], ['Paquete al Terminal', 'Terminal Rodoviario'], ['Pesas a Playa Brava', 'Playa Brava'], ['Encargo en Cavancha', 'Playa Cavancha'], ['Repartir volantes en Baquedano', 'Paseo Baquedano'], ['Llevar guantes al Box Dragón', 'Box Dragón']];
function hostStartCoop() {
  if (!isHost()) return; const P = SB.player, px = P.car ? P.car.x : P.x, pz = P.car ? P.car.z : P.z;
  const opts = COOP.map(([n, poi]) => { const p = SB.POIS.find(q => q.n === poi || q.n.startsWith(poi)); return p && { n, x: p.x, z: p.z, d: Math.hypot(p.x - px, p.z - pz) }; }).filter(o => o && o.d > 300);
  const o = opts[Math.floor(Math.random() * opts.length)] || { n: 'Entrega en Plaza Prat', x: 18, z: 40 };
  mis = { id: Math.random().toString(36).slice(2, 8), n: o.n, p: [Math.round(o.x), Math.round(o.z)], st: 'go', t0: Date.now() }; myDone = null; startCoop(); send(true);
}
function startCoop() { SB.showZone('Misión en equipo', mis.n + ' · el primero que llegue gana para todos'); try { SB.gps && SB.gps.setDest(mis.p[0], mis.p[1], mis.n); } catch (_) {} hud(); }
function finishCoop(ok, who) {
  rewarded.add(mis.id);
  if (ok) { SB.MIS.money += 400; const m = $('money'); if (m) m.textContent = '$' + SB.MIS.money.toLocaleString('es-CL'); SB.showZone('¡Misión en equipo cumplida!', (who ? who + ' llegó primero · ' : '') + '+$400 para cada uno'); }
  else SB.showZone('Misión en equipo fallida', 'Se acabó el tiempo');
  try { SB.gps && SB.gps.state && SB.gps.state().dest && SB.gps.clear(); } catch (_) {}
  setTimeout(() => { if (mis && rewarded.has(mis.id)) { mis = isHost() ? null : mis; hud(); send(true); } }, 4000);
  hud();
}
function coopTick() {
  if (!mis || rewarded.has(mis.id)) return;
  const P = SB.player, px = P.car ? P.car.x : P.x, pz = P.car ? P.car.z : P.z;
  if (!myDone && Math.hypot(px - mis.p[0], pz - mis.p[1]) < 22) { myDone = mis.id; send(true); SB.showZone('¡Llegaste!', 'Avisando al equipo…'); }
  if (isHost() && mis.st === 'go') {
    let win = myDone === mis.id ? L().name : null;
    if (!win) for (const R of remote.values()) if (R.done === mis.id) { win = R.name; break; }
    if (win) { mis.st = 'ok'; mis.wn = clean(win); send(true); finishCoop(true, mis.wn); }
    else if (Date.now() - mis.t0 > 6 * 60 * 1000) { mis.st = 'fail'; send(true); finishCoop(false); }
  }
}

/* ---------------- pasajero en el auto de un amigo ---------------- */
function nearRemoteCar() { const P = SB.player; let best = null, bd = 5; for (const R of remote.values()) if (R.car) { const d = Math.hypot(R.cx - P.x, R.cz - P.z); if (d < bd) { bd = d; best = R; } } return best; }
function stopRide() { if (!ride) return; const R = remote.get(ride.peer); const P = SB.player; if (R) { const a = R.ch + Math.PI / 2; SB.respawn(R.cx + Math.sin(a) * 2.6, R.cz + Math.cos(a) * 2.6, R.ch); } SB.nico.root.visible = true; ride = null; send(true); }
SB.HOOKS.ride = () => {
  if (ride) { stopRide(); return true; }
  if (SB.player.car || SB.player.seq) return false;
  const R = nearRemoteCar(); if (!R) return false;
  ride = { peer: R.peer }; SB.showZone('Vas de copiloto', 'Con ' + R.name + (SB.TOUCH ? ' · toca AUTO para bajar' : ' · E para bajar')); send(true); return true;
};
SB.HOOKS.post.push(() => {
  const pr = $('prompt');
  if (ride) { const R = remote.get(ride.peer); if (!R || !R.car) { stopRide(); return; }
    const P = SB.player, a = R.ch - Math.PI / 2; P.x = R.cx + Math.sin(a) * .42 + Math.sin(R.ch) * -.2; P.z = R.cz + Math.cos(a) * .42 + Math.cos(R.ch) * -.2; P.y = R.car.position.y + .25; P.face = R.ch; P.vy = 0; SB.nico.root.visible = false;
    if (pr) { pr.style.display = 'block'; pr.innerHTML = (SB.TOUCH ? 'Toca <b>AUTO</b>' : '<b>E</b>') + ' Bajarte del auto de ' + esc(R.name); } return; }
  if (!SB.player.car && !SB.player.seq) { const R = nearRemoteCar(); if (R && pr) { pr.style.display = 'block'; pr.innerHTML = (SB.TOUCH ? 'Toca <b>AUTO</b> para ' : '<b>E</b> ') + 'Subirte de copiloto con ' + esc(R.name); $('bCar').classList.add('hot'); } }
});

/* ---------------- animación por cuadro ---------------- */
SB.HOOKS.world.push((dt, t) => {
  if (!ME.R) return;
  send(false); coopTick();
  const k = Math.min(1, dt * 10), cam = SB.camera.position;
  for (const R of remote.values()) {
    if (R.tx === undefined) continue;
    const far = Math.hypot(R.tx - R.x, R.tz - R.z) > 40;
    R.x = far ? R.tx : R.x + (R.tx - R.x) * k; R.z = far ? R.tz : R.z + (R.tz - R.z) * k; R.y += (R.ty - R.y) * k;
    R.f += SB.angDiff(R.tf, R.f) * k;
    const inCar = !!R.car || !!R.rideOn;
    if (R.car) { const fc = Math.hypot(R.tcx - R.cx, R.tcz - R.cz) > 40; R.cx = fc ? R.tcx : R.cx + (R.tcx - R.cx) * k; R.cz = fc ? R.tcz : R.cz + (R.tcz - R.cz) * k; R.ch += SB.angDiff(R.tch, R.ch) * k;
      R.car.position.set(R.cx, SB.groundAt(R.cx, R.cz), R.cz); R.car.rotation.y = R.ch; }
    if (R.av) { const d2 = (R.x - cam.x) ** 2 + (R.z - cam.z) ** 2, vis = (LOW ? 220 : 400) ** 2; R.av.root.visible = !inCar && d2 < vis; if (R.av.root.visible) { R.av.root.position.set(R.x, R.y, R.z); R.av.root.rotation.y = R.f; if (d2 < 160 * 160) SB.animGoku(R.av, dt, { speed: R.sp, crouch: R.cr, air: false, turn: 0, t, flinch: 0 }); poseAtk(R, dt); } }
    if (R.tag) { const hx = R.car ? R.cx : R.x, hz = R.car ? R.cz : R.z, hy = R.car ? R.car.position.y + 2.2 : R.y + 2.15; R.tag.position.set(hx, hy, hz); const d = Math.hypot(hx - cam.x, hz - cam.z); const s = Math.max(1, d / 14); R.tag.scale.set(1.4 * s, .35 * s, 1); R.tag.visible = d < 600; }
  }
});
// jugadores en el minimapa y el mapa grande
SB.HOOKS.mini.push((g, rot, sc, S, px, pz) => {
  if (!ME.R) return;
  const dot = (x0, z0, col, r0) => { let [x, y] = rot(x0 - px, z0 - pz); const dx = x - S, dy = y - S, r = Math.hypot(dx, dy), lim = S - 10; if (r > lim) { x = S + dx * lim / r; y = S + dy * lim / r; } g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r0, 0, 7); g.fill(); g.stroke(); };
  for (const R of remote.values()) dot(R.car ? R.cx : R.x, R.car ? R.cz : R.z, R.isH ? '#ffd23f' : '#5ee0ff', 7);
  if (mis && !rewarded.has(mis.id)) dot(mis.p[0], mis.p[1], '#c86bff', 9);
});
SB.HOOKS.big.push((g, X, Z, f) => {
  if (!ME.R) return; g.font = '700 14px "Barlow Condensed",sans-serif'; g.textAlign = 'left';
  for (const R of remote.values()) { const x = X(R.car ? R.cx : R.x), y = Z(R.car ? R.cz : R.z); g.fillStyle = R.isH ? '#ffd23f' : '#5ee0ff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#fff'; g.fillText(R.name, x + 10, y + 4); }
});

/* ---------------- emotes rápidos (frases fijas) ---------------- */
const EMOTES = ['¡Oss!', '¡Vamos!', 'Aquí estoy', 'Sígueme', '¡A entrenar!', 'Jajaja', '¡Buena!', 'Espérenme'];
function doEmote(i) { emote = [i, Date.now() % 1e9]; send(true); const P = SB.player; SB.say(() => [P.x, P.y + 2.3, P.z], EMOTES[i], 2.5); }

/* ---------------- interfaz ---------------- */
const css = document.createElement('style');
css.textContent = `
#mpBtn{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(160px,env(safe-area-inset-top));font:700 15px "Barlow Condensed",sans-serif;background:rgba(10,10,12,.7);color:#fff;border:1px solid rgba(255,255,255,.45);border-radius:6px;padding:6px 12px;min-height:36px;cursor:pointer;pointer-events:auto;z-index:6}
body.touch #mpBtn{top:max(10px,env(safe-area-inset-top));right:150px;padding:4px 10px;min-height:34px}
#mpBtn.on{background:#f2f2ee;color:#111}
#mpP{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,94vw);max-height:88vh;overflow:auto;background:rgba(12,12,14,.96);border:1px solid rgba(255,255,255,.2);border-radius:10px;color:#fff;padding:16px 18px;font:500 16px/1.3 "Barlow Condensed",sans-serif;z-index:50;display:none}
#mpP h2{margin:0 0 6px;font:400 28px Anton,Impact,sans-serif}
#mpP .s{color:#aaa;font-size:14px;margin:4px 0}
#mpP button{font:600 16px "Barlow Condensed",sans-serif;border-radius:6px;padding:8px 12px;min-height:40px;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:#1a1a1c;color:#fff;margin:4px 6px 4px 0}
#mpP button.pri{background:#f2f2ee;color:#111;border-color:#fff}
#mpP input{font:600 20px "Barlow Condensed",sans-serif;letter-spacing:.12em;text-transform:uppercase;background:#141414;color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:6px 10px;width:150px;min-height:40px}
#mpP .code{font:400 38px Anton,Impact,sans-serif;letter-spacing:.12em}
#mpP .pl{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08)}
#mpP a.wa{display:inline-block;background:#25d366;color:#062;font:700 16px "Barlow Condensed",sans-serif;border-radius:6px;padding:9px 12px;text-decoration:none;margin:4px 6px 4px 0}
#mpP textarea{width:100%;box-sizing:border-box;background:#141414;color:#ddd;border:1px solid rgba(255,255,255,.25);border-radius:6px;font:500 14px "Barlow Condensed",sans-serif;height:58px;margin-top:4px}
#mpHud{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(204px,env(safe-area-inset-top));font:600 15px "Barlow Condensed",sans-serif;color:#fff;text-shadow:0 1px 2px #000;text-align:right;pointer-events:none;display:none}
body.touch #mpHud{top:max(58px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left));right:auto;text-align:left}
#mpEm{position:absolute;left:50%;transform:translateX(-50%);bottom:84px;display:none;gap:6px;flex-wrap:wrap;justify-content:center;max-width:90vw;pointer-events:auto}
#mpEm button{font:600 15px "Barlow Condensed",sans-serif;background:rgba(10,10,12,.75);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:16px;padding:5px 10px;min-height:34px;cursor:pointer}
`;
document.head.appendChild(css);
const hudEl = $('hud');
const btn = document.createElement('button'); btn.id = 'mpBtn'; btn.textContent = 'MULTI'; hudEl.appendChild(btn);
const hudInfo = document.createElement('div'); hudInfo.id = 'mpHud'; hudEl.appendChild(hudInfo);
const em = document.createElement('div'); em.id = 'mpEm'; em.innerHTML = EMOTES.map((e, i) => `<button data-e="${i}">${esc(e)}</button>`).join(''); hudEl.appendChild(em);
em.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { doEmote(+b.dataset.e); em.style.display = 'none'; } });
const panel = document.createElement('div'); panel.id = 'mpP'; document.body.appendChild(panel);
let panelOpen = false, lastHtml = '';
function openPanel(v) { panelOpen = v ?? !panelOpen; panel.style.display = panelOpen ? 'block' : 'none'; lastHtml = ''; if (panelOpen) { ui(); try { document.exitPointerLock && document.exitPointerLock(); } catch (_) {} } }
btn.onclick = e => { e.stopPropagation(); openPanel(); };
for (const ev of ['pointerdown', 'touchstart', 'mousedown']) { btn.addEventListener(ev, e => e.stopPropagation()); panel.addEventListener(ev, e => e.stopPropagation()); em.addEventListener(ev, e => e.stopPropagation()); }
addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (e.key === 'Enter' && e.target.id === 'mpCode') joinRoom(e.target.value, false); e.stopImmediatePropagation(); return; }
  if (!SB.started) return;
  if (e.code === 'KeyP') { openPanel(); e.preventDefault(); }
  if (e.code === 'KeyY' && ME.R) { em.style.display = em.style.display === 'flex' ? 'none' : 'flex'; }
  if (e.code === 'Escape' && panelOpen) openPanel(false);
}, true);
const WEB = !(window.claude && window.claude.use) && !!window.SB_MQTT;
function inviteLink() { return WEB ? location.origin + location.pathname + '?sala=' + ME.code + (room && room.broker ? '&mb=' + room.broker : '') : ART_URL; }
function inviteText() { return WEB ? `¡Ven a jugar conmigo a STYLE.BOLT: Iquique! Toca este link y entras directo a mi sala: ${inviteLink()} (código ${ME.code.toUpperCase()})` : `¡Ven a jugar conmigo a STYLE.BOLT: Iquique! Abre ${ART_URL} , toca MULTI y escribe el código ${ME.code.toUpperCase()}`; }
function copy(t) { const ta = $('mpTxt'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => msg('Invitación copiada'), () => { ta && ta.select(); msg('Selecciona y copia el texto'); }); else { ta && ta.select(); try { document.execCommand('copy'); msg('Invitación copiada'); } catch (_) {} } }
function msg(t) { SB.showZone('Multijugador', t); const s = $('mpMsg'); if (s) s.textContent = t; }
function ui() {
  btn.classList.toggle('on', !!ME.R); hud();
  if (!panelOpen) return;
  let h = `<h2>MULTIJUGADOR</h2>`;
  if (avail === 'wait') h += `<div class="s">Conectando con el canal del juego…</div>`;
  else if (avail === 'no') h += WEB ? `<div class="s">No pude conectar con el servidor de salas. Revisa tu internet y vuelve a abrir el juego.</div>` : `<div class="s">Aquí el multijugador necesita abrir el juego dentro de Claude con sesión iniciada. Para jugar con amigos sin Claude, usa la versión web: <a style="color:#fff" target="_blank" rel="noopener" href="https://styleboltfitness-alt.github.io/stylebolt-iquique-web/">styleboltfitness-alt.github.io/stylebolt-iquique-web</a></div>`;
  else if (!ME.R) {
    const last = localStorage.getItem('sb_mp_last');
    h += `<div class="s">Juega con hasta ${MAX} amigos en salas privadas. Cada uno ve su propio personaje y el de los demás.</div>
    <button class="pri" data-a="new">Crear sala privada</button><button data-a="newpub">Crear sala abierta</button>
    <div class="s" style="margin-top:10px">¿Te pasaron un código?</div><input id="mpCode" maxlength="10" placeholder="CÓDIGO"> <button class="pri" data-a="join">Unirme</button>
    ${last ? `<div><button data-a="rejoin">Volver a la sala ${esc(last.toUpperCase())}</button></div>` : ''}
    ${lobbyRooms.length ? `<div class="s" style="margin-top:10px">Salas abiertas ahora</div>` + lobbyRooms.map(r => `<div class="pl"><span>${esc(r.h)} · ${r.c} jugador${r.c === 1 ? '' : 'es'}</span><button data-a="lob" data-c="${esc(r.code)}">Entrar</button></div>`).join('') : ''}`;
  } else {
    const ps = ME.R.peers().filter(p => p.kind === 'viewer'), host = hostPeer();
    h += `<div class="s">Sala ${ME.priv ? 'privada' : 'abierta'} · ${ps.length}/${MAX} jugadores</div><div class="code">${esc(ME.code.toUpperCase())}</div>
    <button class="pri" data-a="copy">Copiar invitación</button><a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(inviteText())}">Enviar por WhatsApp</a>
    <textarea id="mpTxt" readonly>${esc(inviteText())}</textarea>
    <div class="s" style="margin-top:8px">Jugadores</div>
    ${ps.map(p => { const n = p.isMe ? clean(L().name) + ' (tú)' : esc(clean(p.presence.n) || 'Jugador'); const R = remote.get(p.peer); const where = p.isMe ? '' : R ? (R.car ? 'manejando' : R.rideOn ? 'de copiloto' : 'a pie') : ''; return `<div class="pl"><span>${host && host.peer === p.peer ? '★ ' : ''}${n}${p.guest ? ' · invitado' : ''}</span><span class="s">${where}${!p.isMe && R ? ` · <button data-a="goto" data-p="${esc(p.peer)}">Ir</button>` : ''}</span></div>`; }).join('')}
    ${isHost() ? `<div class="s" style="margin-top:8px">Eres el anfitrión: la hora, el clima y las misiones en equipo salen de tu partida.</div><button data-a="coop">${mis && !rewarded.has(mis.id) ? 'Nueva misión en equipo' : 'Misión en equipo'}</button>` : `<div class="s" style="margin-top:8px">El anfitrión (★) maneja la hora, el clima y las misiones en equipo.</div>`}
    <div><button data-a="emo">Frases rápidas (Y)</button><button data-a="leave">Salir de la sala</button></div>
    <div class="s">Súbete de copiloto: acércate al auto de un amigo y presiona ${SB.TOUCH ? 'AUTO' : 'E'}.</div>`;
  }
  h += `<div class="s" id="mpMsg"></div><button data-a="close">Cerrar</button>`;
  if (h === lastHtml) return; lastHtml = h;
  const inp = $('mpCode'), val = inp ? inp.value : '', foc = document.activeElement === inp, m = $('mpMsg'), mt = m ? m.textContent : '';
  panel.innerHTML = h;
  const ni = $('mpCode'); if (ni) { ni.value = val; if (foc) ni.focus(); } const nm = $('mpMsg'); if (nm) nm.textContent = mt;
}
panel.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'close') openPanel(false);
  else if (a === 'new' || a === 'newpub') joinRoom(newCode(), true, a === 'new');
  else if (a === 'join') joinRoom(($('mpCode') || {}).value, false);
  else if (a === 'rejoin') joinRoom(localStorage.getItem('sb_mp_last'), false);
  else if (a === 'lob') joinRoom(b.dataset.c, false);
  else if (a === 'copy') copy(inviteText());
  else if (a === 'leave') leaveRoom();
  else if (a === 'coop') { hostStartCoop(); openPanel(false); }
  else if (a === 'emo') { openPanel(false); em.style.display = 'flex'; }
  else if (a === 'goto') { const R = remote.get(b.dataset.p); if (R) { try { SB.gps.setDest(R.car ? R.cx : R.x, R.car ? R.cz : R.z, R.name); openPanel(false); } catch (_) {} } }
});
function hud() {
  if (!ME.R) { hudInfo.style.display = 'none'; em.style.display = 'none'; return; }
  const n = ME.R.peers().filter(p => p.kind === 'viewer').length;
  let t = `👥 ${n} · ${esc(ME.code.toUpperCase())}${isHost() ? ' ★' : ''}`;
  if (mis && !rewarded.has(mis.id)) t += `<br>◆ ${esc(mis.n)}`;
  hudInfo.innerHTML = t; hudInfo.style.display = 'block';
}
addEventListener('sb-look', () => send(true));
setInterval(() => { if (ME.R) { send(true); if (isHost()) lobbyPresence(); hud(); } }, 3000);
ui();
SB.net = { joinRoom, leaveRoom, remote, get room() { return ME.R; }, get code() { return ME.code; }, isHost, hostStartCoop, get mis() { return mis; }, doEmote, get avail() { return avail; }, openPanel };
(async () => {
  try {
    if (window.claude && window.claude.use) room = await window.claude.use('room');
    else if (window.SB_MQTT) { const { makeMqttRoom } = await import('./mqroom.js'); room = await makeMqttRoom(window.SB_MQTT === true ? {} : window.SB_MQTT); RATE = 150; MAX = 8; } // 8 por sala: no subir sin prueba de carga real (ver panel de control)
    else if (/^(localhost|127\.)/.test(location.hostname)) room = mockRoom();
  } catch (_) { room = null; }
  avail = room ? 'ok' : 'no'; ui();
  if (room) {
    try { room.onPeers(lobbyChange, () => {}); } catch (_) {}
    try { let off = false; room.onConnection(v => { if (!v && !off) { off = true; if (ME.R) SB.showZone('Conexión perdida', 'Reconectando automáticamente…'); } else if (v && off) { off = false; if (ME.R) { SB.showZone('Conectado de nuevo', 'Sala ' + (ME.code || '').toUpperCase()); send(true); } } }); } catch (_) {}
    const c = urlCode() || (sessionStorage.getItem('sb_mp_auto') && localStorage.getItem('sb_mp_last'));
    if (c) { const go = () => joinRoom(c, false); if (SB.started) go(); else { const iv = setInterval(() => { if (SB.started) { clearInterval(iv); setTimeout(go, 1500); } }, 400); } }
  }
})();
