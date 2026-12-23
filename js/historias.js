// STYLE.BOLT: Iquique · historias.js 1.0 (beta 15) · HISTORIAS DE IQUIQUE
// Cinco historias por pasos que se resuelven mirando la ciudad. Cada texto dice qué es: Historia documentada, Leyenda o
// Ficción del juego. Datos: Consejo de Monumentos Nacionales, Memoria Chilena y guía de Iquique de Fundación Futuro.
// La matanza de 1907 se trata con respeto: no hay juego ni premio en ese paso, solo un minuto de silencio.
await new Promise(r => { if (window.SB && window.SB.lugares) return r(); addEventListener('sb-lugares', () => r(), { once: true }); });
const SB = window.SB, B = SB.b12, P = SB.player, LG = SB.lugares, { THREE } = SB, TAG = LG.TAG;
const playa = (z, d) => [SB.coastX(z) + d, z];
const ST = [
  { id: 'antiguo', n: 'El misterio del antiguo Iquique', en: 'plaza', pago: 900, xp: 300,
    d: 'En la Torre del Reloj apareció un cuaderno sin firma. Tiene cuatro anotaciones y cada una lleva a un lugar de la ciudad.', k: ['doc', 'fic'],
    p: [{ n: 'Torre del Reloj', at: [9, 17], k: 'doc', t: 'La torre se levantó en 1878. La ciudad había perdido el reloj de su iglesia y la gente se había quedado sin hora.', q: ['¿Cómo se perdió el reloj de la iglesia?', 'En un incendio', 'En un terremoto', 'Lo vendieron'], pista: 'Primera anotación: «Donde la ciudad volvió a tener hora».' },
      { n: 'Rieles de Baquedano', at: [31, 178], k: 'doc', t: 'Por aquí pasaron los tranvías desde 1885 hasta 1930. Al principio no usaban motor.', q: ['¿Qué movía a los primeros tranvías?', 'Caballos', 'Vapor', 'Electricidad'], pista: 'Segunda anotación: «Dos líneas de hierro que no van a ninguna parte».' },
      { n: 'Frente a la Catedral', at: [231, -240], k: 'doc', t: 'En 1883 se quemó la iglesia de la ciudad. La nueva se hizo con lo que llegaba por mar: madera y caña de Guayaquil. Su nave central se apoya en dos hileras de seis columnas.', q: ['¿Cuántas columnas sostienen la nave?', '12', '6', '20'], pista: 'Tercera anotación: «Se quemó una vez. La levantaron de caña».' },
      { n: 'Ex Aduana', at: [-14, -268], k: 'doc', t: 'Se encargó en 1871 y se inauguró en 1876. Tres años después empezó la guerra que cambió la frontera.', q: ['¿De qué país era Iquique en 1876?', 'Perú', 'Chile', 'Bolivia'], pista: 'Cuarta anotación: «Dos banderas pagaron aquí sus impuestos».' },
      { n: 'La última página', at: [34, -120], k: 'fic', t: 'La tapa de hierro no se abre. En la última hoja del cuaderno dice: «No busques un túnel. La ciudad ya te mostró todo». El túnel es un rumor de Iquique; esta tapa y el cuaderno los inventamos para el juego.', pista: 'Última página: hay un dibujo de una tapa redonda, al norte de la plaza.', des: 's_tunel' }] },
  { id: 'cementerio', n: 'Historias del Cementerio', en: 'cem1', pago: 900, xp: 300,
    d: 'El pórtico, los nombres y un cuento que repiten los taxistas. Camina con respeto: es un cementerio de verdad.', k: ['doc', 'ley'],
    p: [{ n: 'Pórtico del Cementerio N.º 1', at: [1131, -177], k: 'doc', t: 'Hay tumbas desde 1862. El pórtico lleva escrito 1898. Adentro conviven mausoleos de mármol, nichos de ladrillo y tumbas de familias de muchos países que llegaron por el salitre.', q: ['¿Qué año se lee en el pórtico?', '1898', '1862', '1910'], pista: 'Llega al pórtico, en la calle 21 de Mayo.' },
      { n: 'Prat y Serrano', at: [1124, -188], k: 'doc', t: 'Después del combate del 21 de mayo de 1879, los cuerpos de Arturo Prat e Ignacio Serrano se enterraron aquí. En 1884 los de Prat pasaron a la iglesia de la ciudad y en 1888 a Valparaíso.', pista: 'Busca la esquina norte del pórtico.' },
      { n: 'Memorial de 1907', at: [1141, -167], k: 'doc', calma: 8, t: 'A las víctimas de la Escuela Santa María las dejaron en un terreno junto a este cementerio. A fines de los años 60 trasladaron sus restos al Cementerio N.º 3.', pista: 'Al otro lado del pórtico. Quédate quieto un momento.' },
      { n: 'El pasajero callado', taxi: 1, at: [0, 1480], to: [1131, -177], k: 'ley', t: 'Miras por el retrovisor y el asiento está vacío. La puerta nunca se abrió.\n\nLos taxistas de Iquique cuentan esta historia desde hace años. Es una leyenda urbana: cada uno la cuenta distinta y nadie la ha probado.', pista: 'Leyenda: consigue un auto y busca de noche a un pasajero en la Av. Arturo Prat.' }] },
  { id: 'puerto', n: 'El enigma del puerto', en: 'muelle', pago: 800, xp: 260,
    d: 'Tres pistas entre el muelle y el museo para entender por qué esta bahía aparece en los libros.', k: ['doc'],
    p: [{ n: 'Muelle de Pasajeros', at: [-44, -338], k: 'doc', t: 'Desde aquí la gente se subía a las lanchas que iban a los barcos. Una boya en la bahía marca desde 1928 el lugar donde descansa la Esmeralda, a unos 42 metros de profundidad.', pista: 'Llega a la entrada del muelle.' },
      { n: 'Mira hacia la réplica', at: [-44, -338], mira: [81, -520], k: 'doc', t: 'Esos mástiles son una réplica a tamaño real de la corbeta. Abrió como museo en 2011.', pista: 'Sin moverte del muelle, gira la vista hacia los mástiles de la corbeta, al noreste.' },
      { n: 'Corbeta Esmeralda', at: [104, -486], k: 'doc', t: 'El 21 de mayo de 1879 la Esmeralda, un barco de madera, enfrentó a un blindado peruano mucho más fuerte. Se hundió después de cerca de cuatro horas de combate.', q: ['¿Qué blindado enfrentó la Esmeralda?', 'El Huáscar', 'La Covadonga', 'El Beagle'], pista: 'Camina hasta la réplica de la corbeta.' },
      { n: 'Memorial Darwin', at: [-45, -225], k: 'doc', t: 'Mucho antes, en julio de 1835, un barco inglés dejó aquí a un naturalista de 26 años. Encontró un pueblo pequeño que traía el agua por mar y subió a conocer una salitrera.', q: ['¿En qué barco viajaba Darwin?', 'En el Beagle', 'En el Huáscar', 'En el Lamar'], pista: 'Vuelve hacia la ex Aduana y busca el memorial de un naturalista.' }] },
  { id: 'salitre', n: 'Los secretos de la época del salitre', en: 'estacion', pago: 1000, xp: 320,
    d: 'El camino del salitre: el tren que lo bajaba, las casas que pagó y la gente que lo trabajó.', k: ['doc'],
    p: [{ n: 'Estación del Ferrocarril', at: [333, -372], k: 'doc', t: 'El 28 de julio de 1871 corrió el primer tren. Bajaba el salitre desde la pampa hasta el puerto. El último tren de pasajeros salió el 13 de junio de 1975.', q: ['¿Qué bajaba el tren desde la pampa?', 'Salitre', 'Cobre', 'Agua'], pista: 'Llega a la antigua estación, en Sotomayor.' },
      { n: 'Palacio Astoreca', at: [36, 454], k: 'doc', t: 'Una familia salitrera encargó esta casa de pino oregón al arquitecto Miguel Retornano. La madera llegaba en los mismos barcos que se llevaban el salitre.', pista: 'Busca la mansión de Baquedano con O\'Higgins.' },
      { n: 'Escuela Santa María', at: [540, 392], k: 'doc', calma: 10, resp: 1, t: 'En diciembre de 1907 miles de obreros bajaron de la pampa con sus familias a pedir condiciones dignas. El 21 de diciembre el Ejército disparó contra ellos en la escuela que estaba aquí. No hay acuerdo sobre cuántos murieron.\n\nEste paso no tiene premio.', pista: 'Llega al lugar de la Escuela Santa María y quédate en silencio.' },
      { n: 'Monumento al Pampino', at: [2100, 739], k: 'doc', t: 'Pampa arriba quedaron los pueblos. La oficina La Palma nació en 1872, pasó a llamarse Humberstone en 1934 y cerró en 1960. Hoy se visita junto a Santa Laura.', q: ['¿Cómo se llamaba antes Humberstone?', 'La Palma', 'Santa Laura', 'La Noria'], pista: 'Sigue hasta la rotonda El Pampino, al oriente.' }] },
  { id: 'tesoro', n: 'El tesoro perdido', en: 'brava', pago: 1500, xp: 350,
    d: 'Un cuento popular habla de piratas y de un tesoro en Playa Brava. Este mapa y este tesoro los inventamos nosotros.', k: ['ley', 'fic'],
    p: [{ n: 'El mapa del pescador', at: playa(3480, 56), k: 'ley', t: 'Se cuenta que unos piratas escondieron su botín en estas arenas. No hay registro de que haya pasado. Un pescador te presta un detector y te guiña un ojo: «Mi abuelo ya cavó en todas partes, menos en tres».', pista: 'Baja a la arena de Playa Brava y busca la bandera.' },
      { n: 'Primera marca', at: playa(3625, 46), busca: 1, k: 'fic', t: 'Una moneda de bronce sin fecha. Alguien grabó un ancla y una flecha hacia el sur.', pista: 'Camina por la arena al sur. El detector pita más rápido cuando estás cerca.' },
      { n: 'Segunda marca', at: playa(3880, 58), busca: 1, k: 'fic', t: 'Una botella con arena de otro color. Adentro hay un papel: «Donde el mar suena más fuerte».', pista: 'Más al sur, a la altura de otra bajada.' },
      { n: 'El hoyo de los piratas', at: playa(4090, 48), busca: 1, k: 'fic', t: 'Una caja de madera con tres cosas: un silbato, una foto de la playa y una nota: «El tesoro era la caminata, pero igual te dejo algo para el almuerzo».', pista: 'La última marca está cerca de donde rompen las olas grandes.', des: 's_tesoro' }] }];
for (const s of ST) for (const p of s.p) { if (p.taxi) p.at = [SB.costX(p.at[1]) + 5, p.at[1]]; else if (!p.busca) p.at = SB.start.safe(p.at[0], p.at[1]); LG.ENL[s.en] ??= s.id; }
const sv = id => { const h = (B.st().his ??= {}); return h[id] ??= { s: 0 }; };

/* ---------- hoja de texto ---------- */
const css = document.createElement('style'); css.textContent = `
body.acting #gps{margin-top:58px}body.leyendo #hud{opacity:.25;pointer-events:none}body.leyendo #hud *{pointer-events:none!important}
#hoja{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(480px,74vw);max-height:88%;overflow:auto;background:#ece6d8;color:#1d1c1a;font:500 18px/1.4 "Barlow Condensed",sans-serif;padding:20px 24px 18px;border-radius:2px;box-shadow:0 14px 50px rgba(0,0,0,.55);display:none;pointer-events:auto;z-index:40;white-space:pre-line}
#hoja h3{margin:0 0 4px;font:400 26px/1.05 Anton,Impact,sans-serif}#hoja .tg{display:inline-block;font-size:14px;font-weight:700;padding:1px 9px;border-radius:2px;margin-bottom:10px;color:#1d1c1a}#hoja p{margin:0 0 12px}#hoja .q{font-weight:700;margin-bottom:6px}
#hoja button{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;min-height:44px;padding:9px 14px;margin-top:6px;border:1px solid #8c8473;border-radius:2px;font-weight:600}#hoja button:hover{background:#ddd4c0}#hoja button.ok{background:#1d1c1a;color:#ece6d8;text-align:center;border:0}#hoja button.no{opacity:.45;text-decoration:line-through;pointer-events:none}
body.touch #hoja{font-size:16px;padding:14px 18px}`; document.head.appendChild(css);
const hoja = document.createElement('div'); hoja.id = 'hoja'; document.body.appendChild(hoja); for (const e of ['pointerdown', 'touchstart', 'mousedown', 'wheel']) hoja.addEventListener(e, q => q.stopPropagation(), { passive: true });
let abierta = false;
function leer(p, fin) {
  abierta = true; document.body.classList.add('leyendo'); document.exitPointerLock?.(); for (const k in SB.keys) SB.keys[k] = false; const [tn, tc] = TAG[p.k];
  const cerrar = () => { hoja.style.display = 'none'; abierta = false; document.body.classList.remove('leyendo'); fin(); };
  hoja.innerHTML = `<h3>${B.esc(p.n)}</h3><span class="tg" style="background:${tc}">${tn}</span><p>${B.esc(p.t)}</p>`; hoja.style.display = 'block'; hoja.scrollTop = 0;
  const bt = (t, c, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.onclick = e => { e.stopPropagation(); f(b); }; hoja.appendChild(b); return b; };
  if (!p.q) return bt('Seguir', 'ok', cerrar);
  const h = document.createElement('div'); h.className = 'q'; h.textContent = p.q[0]; hoja.appendChild(h); const ops = p.q.slice(1).map((t, i) => [t, i === 0]), g = p.n.length % ops.length; ops.push(...ops.splice(0, g));
  for (const [t, ok] of ops) bt(t, '', b => { if (ok) { SB.sfx.door?.(); cerrar(); } else b.className = 'no'; });
}

/* ---------- marcador ---------- */
const mk = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: .8 }), d = new THREE.MeshStandardMaterial({ color: 0x3a342b, roughness: .8 }); const a = new THREE.Mesh(new THREE.BoxGeometry(.34, .05, .46), d), b = new THREE.Mesh(new THREE.BoxGeometry(.31, .052, .43), m); b.position.x = .02; const q = new THREE.Group(); q.add(a, b); q.position.y = 1.25; q.rotation.x = .9; mk.add(q); mk.userData.q = q; const r = new THREE.Mesh(new THREE.RingGeometry(.8, .92, 40), new THREE.MeshBasicMaterial({ color: 0xece6d8, transparent: true, opacity: .75, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = .06; mk.add(r); mk.visible = false; SB.scene.add(mk); }
// pasajero de la leyenda: silueta quieta con abrigo oscuro
const pas = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 1 }), f = (g, y, x = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, 0); pas.add(q); }; f(new THREE.CylinderGeometry(.19, .27, 1.1, 12), .6); f(new THREE.CapsuleGeometry(.2, .3, 4, 10), 1.3); f(new THREE.SphereGeometry(.12, 14, 12), 1.69); f(new THREE.CylinderGeometry(.21, .21, .03, 18), 1.77); f(new THREE.CylinderGeometry(.11, .12, .14, 14), 1.85); for (const s of [-1, 1]) f(new THREE.CapsuleGeometry(.055, .55, 4, 8), 1.15, s * .25); pas.visible = false; SB.scene.add(pas); }

/* ---------- motor ---------- */
let A = null; // {s, i, calma, arriba, beep}
const paso = () => A && A.s.p[A.i];
function pintar() { const p = paso(); if (!p) return; B.text(`<b>${B.esc(A.s.n)}</b> <small>${A.i + 1}/${A.s.p.length} · ${B.esc(p.n)}</small>`); }
function apuntar() {
  const p = paso(); mk.visible = pas.visible = false; A.calma = 0; A.arriba = false; A.mirar = 0; pintar(); SB.showZone(p.n, p.pista);
  if (p.taxi) { SB.setClock(23.2); pas.position.set(p.at[0] + 5.2, SB.groundAt(p.at[0] + 5.2, p.at[1]), p.at[1]); pas.rotation.y = -Math.PI / 2; pas.visible = true; SB.gps.setDest(p.at[0], p.at[1], 'Pasajero'); return; }
  if (!p.busca && !p.mira) { mk.position.set(p.at[0], SB.groundAt(p.at[0], p.at[1]), p.at[1]); mk.visible = true; }
  if (!p.mira) SB.gps.setDest(p.at[0] + (p.busca ? 18 : 0), p.at[1] + (p.busca ? -26 : 0), p.n);
}
function empezar(id) { const s = ST.find(q => q.id === id); if (!s || A) { if (A) SB.combat.toast('Ya estás en una historia. Sal primero de ella.'); return; } if (!B.begin('historia', salir)) return; const v = sv(id); if (v.s >= s.p.length) v.s = 0; A = { s, i: v.s }; SB.quests.openPanel(false); apuntar(); }
function salir() { const n = A && A.s.n; A = null; mk.visible = pas.visible = false; hoja.style.display = 'none'; abierta = false; document.body.classList.remove('leyendo'); SB.gps.clear(); B.end(); if (n) SB.showZone(n, 'Guardada. Puedes seguirla desde MISIONES, pestaña Historias'); }
function avanzar() {
  if (!A) return; const p = paso(), s = A.s, v = sv(s.id); if (p.des) LG.find(LG.by[p.des]); A.i++; v.s = A.i; if (!p.resp) B.reward(120, 50, 'Pista'); else SB.save && SB.save();
  if (A.i < s.p.length) return apuntar();
  const first = !v.done; v.done = 1; A = null; mk.visible = pas.visible = false; SB.gps.clear(); B.end(); if (first) B.reward(s.pago, s.xp, s.n); SB.showZone('Historia completa', s.n + (first ? ' · +$' + s.pago.toLocaleString('es-CL') : '')); B.ev('historia', ST.filter(q => sv(q.id).done).length);
}
const abrir = () => { const p = paso(); if (p && !abierta) leer(p, avanzar); };
const listo = () => { const p = paso(); if (!p || abierta || p.taxi || p.mira || p.calma || P.car) return false; return Math.hypot(p.at[0] - P.x, p.at[1] - P.z) < (p.busca ? 2.6 : 3); };
SB.HOOKS.interact.unshift(() => { if (!listo()) return false; abrir(); return true; });
SB.HOOKS.post.push((dt, car) => { if (car || !listo()) return; const pr = document.getElementById('prompt'); pr.style.display = 'block'; pr.innerHTML = (SB.TOUCH ? 'Toca <b>AUTO</b>: ' : '<b>E</b> ') + (paso().busca ? 'Cavar aquí' : 'Leer'); document.getElementById('bCar').classList.add('hot'); });
const dir = new THREE.Vector3(); let msg = '';
const estado = t => { if (t === msg) return; msg = t; if (t) { const p = paso(); B.text(`<b>${B.esc(p.n)}</b> <small>${t}</small>`); } else pintar(); };
SB.HOOKS.world.push((dt, t, px, pz) => {
  if (!A || abierta) return; const p = paso(), d = Math.hypot(p.at[0] - px, p.at[1] - pz); if (mk.visible) { mk.userData.q.rotation.y = t * .7; mk.userData.q.position.y = 1.25 + Math.sin(t * 1.6) * .05; }
  if (p.calma) { const q = d < 6 && !P.car && P.speedNow < .4; A.calma = q ? A.calma + dt : 0; estado(d < 6 ? (P.car ? 'Baja del auto' : q ? 'En silencio…' : 'Quédate quieto un momento') : ''); if (A.calma > p.calma) { estado(''); abrir(); } }
  else if (p.mira) { if (d > 14) { estado('Vuelve al muelle'); return; } SB.camera.getWorldDirection(dir); const e = Math.abs(SB.angDiff(Math.atan2(p.mira[0] - px, p.mira[1] - pz), Math.atan2(dir.x, dir.z))); A.mirar = e < .16 ? A.mirar + dt : 0; estado(e < .16 ? 'Ahí está…' : 'Gira la vista hacia los mástiles'); if (A.mirar > 1.1) { estado(''); abrir(); } }
  else if (p.busca) { const c = d < 2.6 ? 'Aquí. Cava.' : d < 9 ? 'El detector pita sin parar' : d < 20 ? 'Pita rápido' : d < 45 ? 'Pita cada tanto' : 'No hay señal'; estado(P.car ? 'Baja a la arena' : c); A.beep = (A.beep ?? 0) - dt; if (d < 45 && !P.car && A.beep <= 0) { A.beep = Math.max(.12, d / 26); pip(700 + 500 * (1 - d / 45)); } }
  else if (p.taxi) {
    if (!A.arriba) { const c = P.car; estado(c ? d < 14 ? 'Detente a su lado' : 'Alguien espera en la vereda' : 'Consigue un auto y vuelve'); if (c && d < 11 && Math.abs(c.speed) < 1.5) { A.arriba = true; pas.visible = false; SB.sfx.door?.(); SB.showZone('«Al Cementerio N.º 1, por favor»', 'No dice nada más'); SB.gps.setDest(p.to[0], p.to[1], 'Cementerio N.º 1'); } }
    else { const e = Math.hypot(p.to[0] - px, p.to[1] - pz); estado(!P.car ? 'Vuelve al auto' : e > 900 ? 'El pasajero mira por la ventana' : e > 300 ? 'Sientes frío' : 'Ya casi llegas'); if (P.car && e < 32) { estado(''); abrir(); } }
  }
});
let ac = null; function pip(f) { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; v.gain.setValueAtTime(.05, ac.currentTime); v.gain.exponentialRampToValueAtTime(.0008, ac.currentTime + .07); o.connect(v).connect(ac.destination); o.start(); o.stop(ac.currentTime + .08); } catch (_) { } }
SB.HOOKS.big.push((g, X, Z) => { const p = paso(); if (!p || p.busca) return; const [x, z] = A.arriba ? p.to : p.at; g.beginPath(); g.arc(X(x), Z(z), 13, 0, 7); g.lineWidth = 3; g.strokeStyle = '#ece6d8'; g.stroke(); });
(SB.HOOKS.qtabs ??= []).push({ id: 'his', label: 'Historias', html() {
  return '<h2>HISTORIAS DE IQUIQUE</h2><div>Cada texto dice si es historia documentada, leyenda o ficción del juego.</div>' + ST.map(s => { const v = sv(s.id), on = A && A.s === s;
    return `<div class="it"><span class="${v.done ? 'ok' : ''}">${B.esc(s.n)}<small>${B.esc(s.d)}</small><small>${s.k.map(k => `<span style="color:${TAG[k][1]}">${TAG[k][0]}</span>`).join(' · ')}${v.done ? ' · Completa' : v.s ? ` · Vas en ${v.s + 1} de ${s.p.length}` : ` · ${s.p.length} pasos`}</small></span>${on ? '<button data-do="fin">SALIR</button>' : `<button data-do="ir" data-v="${s.id}">${v.done ? 'REPETIR' : v.s ? 'SEGUIR' : 'EMPEZAR'}</button>`}</div>`; }).join(''); },
  act(a, v) { if (a === 'fin') salir(); else empezar(v); } });
SB.historias = { ST, empezar, salir, get actual() { return A; }, avanzar, abrir, get abierta() { return abierta; } };
