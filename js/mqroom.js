// STYLE.BOLT: Iquique · salas multijugador sobre un broker MQTT público (versión web, sin cuentas ni registro).
// Imita la API "room" que usa net.js: presence(), peers(), onPeers(), join(name), leave(), connected(), onConnection().
// Tópicos:  P/r/{sala}/{peer} = presencia JSON (se reenvía cada 2 s)   P/l/{peer} = presencia del lobby   P/bye/{peer} = salida
// Al cortarse la conexión, el broker publica el "testamento" P/bye/{peer}. Jugadores sin señal por 7 s se descartan.
const P0 = 'stylebolt-iquique-v1';
export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
export async function makeMqttRoom(opt = {}) {
  const P = opt.ns || P0; // la beta web usa su propio espacio: no se mezcla con las salas de la estable
  const mqtt = await import(opt.lib || './mqtt.esm.js');
  const connect = mqtt.connect || (mqtt.default && mqtt.default.connect);
  const list = opt.brokers || BROKERS;
  const me = Math.random().toString(36).slice(2, 12);
  const STALE = 15000, KEEP = 2000, MAXB = 4000;
  // prueba los brokers en orden; el primero que conecte se usa para toda la partida
  let client = null, used = -1;
  const pref = +(new URLSearchParams(location.search).get('mb') || 0);
  const order = [...list.keys()].sort((a, b) => (a === pref ? -1 : b === pref ? 1 : a - b));
  for (const i of order) {
    const c = connect(list[i], { clientId: 'sb_' + me, clean: true, keepalive: 20, reconnectPeriod: 2000, connectTimeout: 6000,
      will: { topic: `${P}/bye/${me}`, payload: '1', qos: 0, retain: false } });
    const ok = await new Promise(res => { const t = setTimeout(() => res(false), 7000); c.once('connect', () => { clearTimeout(t); res(true); }); c.once('error', () => {}); });
    if (ok) { client = c; used = i; break; }
    try { c.end(true); } catch (_) {}
  }
  if (!client) throw { code: 'unavailable' };
  let online = true; const connSubs = new Set();
  const setOn = v => { if (v !== online) { online = v; for (const f of connSubs) f(v); } };
  client.on('connect', () => { setOn(true); for (const R of all) R.resub(); });
  client.on('close', () => setOn(false)); client.on('offline', () => setOn(false)); client.on('error', () => {});
  const all = new Set(), byPrefix = new Map();
  function mk(base) {
    const R = { pres: {}, others: new Map(), subs: new Set(), last: 0, timer: null, left: false, prev: new Set([me]) };
    const selfEntry = () => ({ peer: me, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: Object.freeze({ ...R.pres }), updatedAt: Date.now() });
    const build = () => { const now = Date.now(), out = [selfEntry()];
      for (const [k, v] of R.others) { if (now - v.at > STALE) { R.others.delete(k); continue; } out.push({ peer: k, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: v.p, updatedAt: v.at }); }
      return Object.freeze(out); };
    R.fire = () => { if (R.left) return; const ps = build(), ids = new Set(ps.map(p => p.peer));
      const joined = ps.filter(p => !R.prev.has(p.peer)), left = [...R.prev].filter(i => !ids.has(i)).map(peer => ({ peer }));
      R.prev = ids; R.peers = ps; for (const f of R.subs) { try { f({ peers: ps, joined, left, updated: ps }); } catch (_) {} } };
    R.empty = () => !Object.keys(R.pres).length;
    // el lobby solo publica cuando hay algo que anunciar (sala abierta); las salas publican siempre
    R.flush = () => { R.timer = null; R.last = Date.now(); if (R.left || !online) return;
      if (base.lobby && R.empty()) return;
      client.publish(`${base.t}/${me}`, JSON.stringify(R.pres), { qos: 0 }); };
    R.resub = () => { if (!R.left) client.subscribe(`${base.t}/+`, { qos: 0 }); };
    R.onMsg = (peer, buf) => { if (peer === me || buf.length > MAXB) return; let p; try { p = JSON.parse(buf.toString()); } catch (_) { return; }
      if (!p || typeof p !== 'object' || Array.isArray(p)) return;
      if (base.lobby && !p.open) { if (R.others.delete(peer)) R.fire(); return; }
      const isNew = !R.others.has(peer); R.others.set(peer, { p: Object.freeze(p), at: Date.now() }); if (isNew) R.fire(); else R.dirty = true; };
    R.bye = peer => { if (R.others.delete(peer)) R.fire(); };
    // mensajes: notificamos a lo más 10 veces por segundo
    R.tick = setInterval(() => { if (R.dirty) { R.dirty = false; R.fire(); } }, 100);
    R.keep = setInterval(() => { R.flush(); R.fire(); }, KEEP);
    byPrefix.set(base.t, R); all.add(R); R.resub(); R.peers = build();
    R.api = {
      presence(patch) { for (const k in patch) { if (patch[k] === null) delete R.pres[k]; else R.pres[k] = patch[k]; }
        if (base.lobby && R.empty() && online) client.publish(`${base.t}/${me}`, '{}', { qos: 0 });
        const wait = 120 - (Date.now() - R.last); if (wait <= 0) R.flush(); else if (!R.timer) R.timer = setTimeout(R.flush, wait); return Promise.resolve(); },
      peers: () => R.peers,
      onPeers(f) { R.subs.add(f); setTimeout(() => f({ peers: R.peers, joined: R.peers, left: [], updated: [] }), 0); return () => R.subs.delete(f); },
      connected: () => online, onConnection(f) { connSubs.add(f); setTimeout(() => f(online), 0); return () => connSubs.delete(f); },
      async leave() { if (R.left) return; R.left = true; clearInterval(R.tick); clearInterval(R.keep); clearTimeout(R.timer);
        try { client.publish(`${P}/bye/${me}`, base.t, { qos: 0 }); client.unsubscribe(`${base.t}/+`); } catch (_) {}
        all.delete(R); byPrefix.delete(base.t); },
    };
    return R;
  }
  client.on('message', (topic, buf) => {
    if (topic.startsWith(P + '/bye/')) { const peer = topic.slice(P.length + 5); if (peer === me) return; const t = buf.toString();
      for (const R of all) if (t === '1' || t === R.t0) R.bye(peer); return; }
    const i = topic.lastIndexOf('/'); const R = byPrefix.get(topic.slice(0, i)); if (R) R.onMsg(topic.slice(i + 1), buf);
  });
  client.subscribe(`${P}/bye/+`, { qos: 0 });
  addEventListener('pagehide', () => { try { client.publish(`${P}/bye/${me}`, '1', { qos: 0 }); } catch (_) {} });
  const lobbyBase = { t: `${P}/l`, lobby: true }; const lobby = mk(lobbyBase); lobby.t0 = lobbyBase.t;
  const rooms = {};
  return Object.assign(lobby.api, {
    mqtt: true, broker: used, me,
    async join(name) { if (!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(name)) throw { code: 'invalid_argument' };
      if (!rooms[name]) { const base = { t: `${P}/r/${name}` }; const R = mk(base); R.t0 = base.t; const leave = R.api.leave;
        R.api.leave = async () => { await leave(); delete rooms[name]; }; rooms[name] = R; R.api.presence({}); }
      return rooms[name].api; },
  });
}
