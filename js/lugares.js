// STYLE.BOLT: Iquique · lugares.js 1.1 (beta 15.2) · MAPA INTERACTIVO Y FICHAS DE LUGARES
// Mapa con arrastre, acercamiento (rueda, pellizco o botones), nombres de calles reales y fichas.
// Cada dato lleva su etiqueta: Historia documentada, Leyenda o Ficción del juego. Ubicaciones: © OpenStreetMap contributors (ODbL).
// `m` dice con honestidad qué hay en el juego: 1 modelo propio, 0 solo la ubicación (el edificio todavía es genérico).
await new Promise(r => { if (window.SB && window.SB.b12) return r(); addEventListener('sb-b12', () => r(), { once: true }); });
const SB = window.SB, B = SB.b12, P = SB.player, CD = window.SB_CENTRO_DATA || { streets: [], blocks: [], bld: [], green: [] };
export const TAG = { doc: ['Historia documentada', '#9fd8b0'], ley: ['Leyenda', '#cdb1ff'], fic: ['Ficción del juego', '#ffc978'] };
const L = (id, n, x, z, k, d, h = [], o = {}) => ({ id, n, x, z, k, d, h, r: 45, m: 1, ...o });
const LUG = [
  L('plaza', 'Plaza Prat', 0, 0, 'hist', 'La plaza principal, donde parte Baquedano y se juntan la Torre del Reloj y el Teatro Municipal.', [['doc', 'La Torre del Reloj se levantó en 1878, después de que un incendio destruyera la iglesia y su reloj.']]),
  L('teatro', 'Teatro Municipal', -3, 62, 'hist', 'Teatro de madera frente a la plaza, hijo de los años de riqueza del salitre.', [['ley', 'Se cuenta que en la sala se queda el espíritu de una actriz. Otra versión dice que es un antiguo empleado. Nadie lo ha probado.']], { r: 26 }),
  L('baq', 'Paseo Baquedano', 37, 300, 'hist', 'Calle peatonal de casas de madera con corredores y balaustros, y rieles de tranvía en el suelo.', [['doc', 'Los tranvías a caballo empezaron a correr en 1885 y la ciudad los tuvo hasta 1930.'], ['ley', 'Hay quien habla de un túnel secreto entre la ex Aduana y Baquedano para mover mercadería. Nadie lo ha visto.']]),
  L('torre', 'Torre del Reloj', 0, 3, 'hist', 'Torre de pino oregón de tres cuerpos y unos 25 metros, al centro de la Plaza Prat. En el juego marca la hora y se puede pasar por debajo.', [['doc', 'Se levantó en 1878 con maquinaria de reloj traída de Inglaterra. Sus arcos ojivales mezclan estilo gótico y árabe.']], { r: 9 }),
  L('casinoesp', 'Casino Español', 44, -43, 'hist', 'Casa de la colectividad española, de fachada morisca, a un costado de la Plaza Prat.', [], { r: 14 }),
  L('protectora', 'Sociedad Protectora de Empleados', -27, 67, 'hist', 'Edificio de madera de dos pisos, vecino al Teatro Municipal.', [], { r: 13 }),
  L('cultura', 'Casa de la Cultura', 29, 140, 'hist', 'Casona de Baquedano 789, dedicada a actividades culturales.', [], { r: 13 }),
  L('regional', 'Museo Regional', 29, 299, 'hist', 'Baquedano 951. Reúne colecciones sobre los pueblos y la historia de la región.', [], { r: 14 }),
  L('collahuasi', 'Sala de Arte Casa Collahuasi', 46, 277, 'ciudad', 'Baquedano 930. Sala de exposiciones de arte.', [], { r: 12 }),
  L('astoreca', 'Palacio Astoreca', 59, 454, 'hist', 'Mansión salitrera de O\'Higgins 350. Hoy es centro de extensión cultural de la Universidad Arturo Prat.', [['doc', 'Lo proyectó el arquitecto Miguel Retornano a comienzos del siglo XX, en pino oregón, con fachada de tres cuerpos y frontón al centro.']]),
  L('catedral', 'Catedral de Iquique', 267, -243, 'hist', 'Iglesia de madera y caña de Guayaquil en la manzana de Bolívar, Eleuterio Ramírez, Obispo Labbé y Esmeralda.', [['doc', 'Reemplazó al templo que se quemó en 1883 y se inauguró a fines de esa década. Es catedral desde 1929 y Monumento Histórico desde 1989.'], ['doc', 'Los restos de Arturo Prat estuvieron aquí entre 1884 y 1888, antes de su traslado a Valparaíso.']]),
  L('aduana', 'Ex Aduana', -18, -287, 'hist', 'Edificio de dos pisos con patio y mirador octogonal, junto al puerto.', [['doc', 'Se encargó en 1871 y se inauguró en 1876, cuando Iquique era peruano. Un incendio lo dañó el 26 de febrero de 2015.']]),
  L('muelle', 'Muelle de Pasajeros', -68, -376, 'hist', 'El muelle histórico, con su corredor techado. Desde aquí salen los paseos por la bahía.', [['doc', 'Iquique fue Puerto Mayor en 1855. Durante décadas personas y carga pasaban de los barcos a tierra en lanchas.']]),
  L('corbeta', 'Museo Corbeta Esmeralda', 81, -520, 'hist', 'Réplica de la corbeta a tamaño real. Abrió como museo en 2011.', [['doc', 'La Esmeralda se hundió en esta bahía en el Combate Naval del 21 de mayo de 1879, al mando de Arturo Prat.']]),
  L('estacion', 'Estación del Ferrocarril', 382, -386, 'hist', 'Casa del administrador con torre de reloj, edificio principal y andén techado, en Sotomayor esquina Pasaje Estación.', [['doc', 'El primer tren corrió el 28 de julio de 1871 y el último de pasajeros el 13 de junio de 1975. Es Monumento Histórico desde 1977.']], { r: 60 }),
  L('cem1', 'Cementerio N.º 1', 1130, -176, 'hist', 'El cementerio más antiguo de la ciudad que sigue en pie, con su pórtico, mausoleos y nichos. Es un lugar de respeto.', [['doc', 'Guarda tumbas desde 1862. Aquí enterraron en 1879 a Arturo Prat e Ignacio Serrano; después los trasladaron.'], ['ley', 'Se habla de un taxista que lleva de noche a un pasajero callado hasta el cementerio y, al llegar, el asiento está vacío.']], { r: 60 }),
  L('escuela', 'Escuela Santa María', 565, 358, 'hist', 'Lugar de memoria de los obreros del salitre. Hoy hay un liceo y un museo.', [['doc', 'El 21 de diciembre de 1907 el Ejército disparó contra los obreros en huelga reunidos en la escuela, con sus familias. El número exacto de víctimas todavía se discute.']], { m: 0, resp: 1 }),
  L('mercado', 'Mercado Centenario', 570, 260, 'ciudad', 'Mercado de alimentos y cocinerías, en Barros Arana.', [], { m: 0 }),
  L('morro', 'El Morro', -331, 46, 'hist', 'Barrio de pescadores y deportistas en la punta de roca al poniente del centro.', [['ley', 'Un relato popular dice que en el morro hay un botín escondido que solo encontrará alguien de corazón puro.']], { m: 0, r: 70 }),
  L('darwin', 'Memorial Charles Darwin', -53, -231, 'hist', 'Recuerda el paso del naturalista por Iquique.', [['doc', 'Darwin desembarcó en Iquique en julio de 1835, durante el viaje del Beagle, y visitó una salitrera.']], { m: 0 }),
  L('naval', 'Museo Naval y Marítimo', 38, 798, 'hist', 'Colección ligada al Combate Naval de Iquique y a la vida en el mar.', [], { m: 0 }),
  L('militar', 'Museo Militar Tarapacá', 38, 785, 'hist', 'Baquedano 1396. Museo sobre la campaña de Tarapacá y la vida militar en la zona.', [], { r: 14 }),
  L('boxeo', 'Museo del Boxeo', 859, -167, 'ciudad', 'Un barrio y una ciudad con historia en el ring: por algo le dicen Tierra de Campeones.', [], { m: 0 }),
  L('estadio', 'Estadio Tierra de Campeones', 2013, 3131, 'ciudad', 'La casa de Deportes Iquique, con pista atlética y una cubierta liviana de lados angulosos.', [['doc', 'El estadio renovado se inauguró el 2 de febrero de 2020, con capacidad para 13.171 personas.']], { r: 130 }),
  L('bella', 'Playa Bellavista', null, 950, 'mar', 'Playa corta entre El Morro y Cavancha, buena para mirar las olas.', []),
  L('cavancha', 'Playa Cavancha', null, 2050, 'mar', 'La playa más concurrida de la ciudad, con paseo, canchas y mar tranquilo.', [['ley', 'Se dice que en noches muy oscuras se oye llorar a una mujer desde el mar. Otros cuentan que es una broma de pescadores.']], { r: 120 }),
  L('penin', 'Península de Cavancha', null, 2470, 'mar', 'Brazo de tierra con casas, hoteles, roqueríos y miradores entre Cavancha y Playa Brava.', []),
  L('brava', 'Playa Brava', null, 3800, 'mar', 'Playa larga y ventosa, de olas fuertes. No es apta para el baño.', [['ley', 'Circula el cuento de un tesoro que piratas habrían enterrado en estas arenas.']], { r: 120 }),
  L('dragon', 'Cerro Dragón', null, 3000, 'mar', 'Duna gigante pegada a la ciudad. Es Santuario de la Naturaleza.', [], { r: 260 }),
  L('lobos', 'Mirador de los lobos marinos', -30, -400, 'mar', 'Los lobos marinos descansan junto a la caleta Riquelme, en la entrada del puerto.', []),
  L('puerto', 'Puerto de Iquique', -300, -470, 'ciudad', 'Puerto comercial que conecta la Zona Franca y el norte con el Pacífico.', [], { r: 110 }),
  L('mall', 'Mall ZOFRI', 1408, -1016, 'ciudad', 'El centro comercial de la Zona Franca.', [['doc', 'La Zona Franca de Iquique se creó en 1975.']], { r: 110 }),
  L('term', 'Terminal Rodoviario', 395, -600, 'ciudad', 'Buses que unen Iquique con la pampa y el resto del país.', [], { r: 70 }),
  L('unap', 'Universidad Arturo Prat', 1240, 3330, 'ciudad', 'El campus frente al mar, entre Playa Brava y la avenida Arturo Prat.', [], { r: 90 }),
  L('pampino', 'Monumento al Pampino', 2129, 752, 'hist', 'Rotonda que recuerda a la gente que trabajó en la pampa salitrera.', [], { m: 0, r: 70 }),
  L('balma', 'Parque Balmaceda', 185, 1174, 'ciudad', 'Parque largo que acompaña la costanera.', [], { m: 0, r: 80 }),
  // secretos: no aparecen con nombre hasta que una historia o una visita los descubre
  L('s_tunel', 'La tapa del túnel', 34, -120, 'sec', 'Una tapa de hierro sin nombre, a medio camino entre la ex Aduana y Baquedano.', [['fic', 'La tapa la pusimos nosotros. El túnel es un rumor de la ciudad y nadie lo ha encontrado.']], { r: 9 }),
  L('s_tesoro', 'El hoyo de los piratas', null, 4090, 'sec', 'Un hoyo en la arena de Playa Brava con una caja que alguien dejó.', [['fic', 'El tesoro de este juego es inventado. Parte de un cuento popular sobre piratas en Playa Brava.']], { r: 8 }),
  L('s_dama', 'La banca de la dama', null, 1480, 'sec', 'Una banca que mira al mar en la avenida Arturo Prat.', [['ley', 'Choferes de micro cuentan que, con neblina, una mujer de blanco mira el mar desde la avenida. Cuando alguien se acerca, ya no está.']], { r: 9 })];
for (const l of LUG) if (l.x === null) l.x = l.id === 'dragon' ? SB.duneX(l.z) : l.id === 'penin' ? 129 : l.id === 's_dama' ? SB.costX(l.z) - 15 : SB.coastX(l.z) + (l.id === 's_tesoro' ? 48 : 40);
const ENL = {}; // historias que parten en cada lugar (las llena historias.js)
const by = Object.fromEntries(LUG.map(l => [l.id, l])), st = () => { const s = B.st(); s.lug ??= []; return s.lug; }, has = id => st().includes(id);
const KIND = { hist: ['Historia', '#e8c98a', '✦'], mar: ['Costa', '#7fd0dc', '≈'], ciudad: ['Ciudad', '#b9c4d2', '■'], juego: ['Actividades', '#f2f2ee', '●'], sec: ['Secretos', '#cdb1ff', '?'] };
const NLUG = LUG.filter(l => l.k !== 'sec').length;
function find(l, quiet) { if (has(l.id)) return false; st().push(l.id); const n = LUG.filter(q => q.k !== 'sec' && has(q.id)).length; if (!quiet) { SB.showZone(l.n, l.resp ? 'Lugar de memoria' : l.k === 'sec' ? 'Lugar secreto descubierto' : 'Lugar descubierto · ' + n + '/' + NLUG); if (!l.resp) B.reward(l.k === 'sec' ? 300 : 60, l.k === 'sec' ? 120 : 40, l.k === 'sec' ? 'Secreto' : 'Lugar nuevo'); } B.ev('lugar', n); if (n === NLUG && !has('_all')) { st().push('_all'); B.reward(3000, 600, 'Conoces Iquique'); } return true; }

/* ---------- interfaz ---------- */
const css = document.createElement('style'); css.textContent = `
#gpsL,#bigt{display:none!important}#bigc{touch-action:none;cursor:grab}#bigx{z-index:3;font-size:16px;padding:8px 14px}
#osmA{left:auto!important;right:0;bottom:0!important;font-size:11px!important;background:rgba(14,15,17,.75);padding:2px 10px}
.mpP{position:absolute;background:rgba(14,15,17,.93);color:#f1efe9;font:500 16px/1.3 "Barlow Condensed",sans-serif;border-radius:4px;z-index:2}
#mpL{left:max(12px,env(safe-area-inset-left));top:12px;bottom:12px;width:min(270px,34vw);display:flex;flex-direction:column;overflow:hidden}
#mpL.min{bottom:auto;width:auto}#mpL.min #mpLs,#mpL.min #mpF,#mpL.min .cnt{display:none}
#mpL header{display:flex;align-items:center;gap:10px;padding:9px 8px 5px 12px;font:400 21px/1 Anton,Impact,sans-serif}#mpL header span{flex:1}
.mpP button{all:unset;cursor:pointer;box-sizing:border-box}
#mpL header button{min-width:44px;min-height:34px;text-align:center;font:600 15px "Barlow Condensed",sans-serif;color:#cfcac0}
#mpL .cnt{padding:0 12px 6px;color:#b5b0a6;font-size:14px}
#mpF{display:flex;flex-wrap:wrap;gap:4px;padding:0 10px 8px}#mpF button{padding:5px 9px;min-height:30px;font-size:14px;border:1px solid #4a4b4d;border-radius:3px;color:#cfcac0}#mpF button.on{background:#f1efe9;color:#141517;border-color:#f1efe9}
#mpLs{overflow:auto;flex:1;padding:0 6px 8px}#mpLs button{display:flex;gap:9px;align-items:center;width:100%;min-height:40px;padding:3px 7px;border-top:1px solid #2b2d2f}#mpLs button:hover{background:#242628}#mpLs i{width:9px;height:9px;border-radius:50%;flex:none}#mpLs small{margin-left:auto;color:#928d84;font-size:13px;white-space:nowrap}
#mpK{right:max(14px,env(safe-area-inset-right));bottom:26px;display:flex;flex-direction:column;overflow:hidden}#mpK button{width:46px;height:44px;text-align:center;font:600 24px/44px "Barlow Condensed",sans-serif;border-top:1px solid #333}#mpK button:first-child{border:0}#mpK button.t{font-size:15px}
#mpI{right:max(72px,calc(env(safe-area-inset-right) + 72px));bottom:14px;width:min(350px,42vw);max-height:calc(100% - 78px);overflow:auto;padding:14px 16px;display:none}
#mpI h3{margin:0 0 2px;font:400 24px/1.05 Anton,Impact,sans-serif;letter-spacing:.01em}#mpI .z{color:#a8a399;font-size:14px;margin-bottom:8px}#mpI p{margin:0 0 9px}#mpI .t{border-left:3px solid;padding:1px 0 1px 10px;margin:0 0 9px}#mpI .t b{display:block;font-size:13px;font-weight:600}#mpI .n{color:#a8a399;font-size:14px}
#mpI .go{background:#f1efe9;color:#141517;font-weight:700;padding:0 18px;min-height:42px;line-height:42px;border-radius:3px;margin-right:8px;display:inline-block}#mpI .x{padding:0 12px;min-height:42px;line-height:42px;color:#cfcac0;display:inline-block}
body.touch .mpP{font-size:15px}body.touch #mpI{padding:10px 13px}`; document.head.appendChild(css);
const big = document.getElementById('big'), cv = document.getElementById('bigc'), g = cv.getContext('2d');
const el = (id, h) => { const d = document.createElement('div'); d.id = id; d.className = 'mpP'; d.innerHTML = h; big.appendChild(d); for (const e of ['pointerdown', 'touchstart', 'mousedown', 'wheel']) d.addEventListener(e, q => q.stopPropagation(), { passive: true }); return d; };
const pL = el('mpL', '<header><span>IQUIQUE</span><button data-h="1">Ocultar</button></header><div class="cnt"></div><div id="mpF"></div><div id="mpLs"></div>'), pK = el('mpK', '<button data-k="+" aria-label="Acercar">+</button><button data-k="-" aria-label="Alejar">−</button><button class="t" data-k="yo">Yo</button>'), pI = el('mpI', '');
const V = { x: 0, z: 0, s: .5, init: false }; let F = 'todo', sel = null, pins = [];
const dpr = () => Math.min(2, devicePixelRatio || 1), MINS = () => Math.min(cv.clientWidth, cv.clientHeight * 1.6) / 9000;
const juego = () => SB.POIS.filter(p => !/^(Plaza Prat|Paseo Baq|Muelle Prat|Puerto$|Playa |Península|Cerro Drag|Mall ZOFRI|Terminal)/.test(p.n)).map(p => ({ id: 'p:' + p.n, n: p.n, x: p.x, z: p.z, k: 'juego', c: p.c, d: '', h: [], g: 1 }));
const items = () => [...LUG, ...juego()].filter(l => F === 'todo' || l.k === F);
const dist = l => { const [x, z] = B.pos(); return Math.hypot(l.x - x, l.z - z); }, fmt = m => m >= 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m';
const name = l => l.k === 'sec' && !has(l.id) ? 'Secreto sin descubrir' : l.n;
function list() {
  pL.querySelector('.cnt').textContent = 'Descubiertos: ' + LUG.filter(q => q.k !== 'sec' && has(q.id)).length + ' de ' + NLUG + (SB.gps.state.r ? '' : '');
  pL.querySelector('#mpF').innerHTML = [['todo', 'Todo'], ...Object.entries(KIND).map(([k, v]) => [k, v[0]])].map(([k, n]) => `<button data-f="${k}" class="${F === k ? 'on' : ''}">${n}</button>`).join('');
  const I = items().filter(l => l.k !== 'sec' || has(l.id) || F === 'sec').sort((a, b) => dist(a) - dist(b));
  pL.querySelector('#mpLs').innerHTML = I.map(l => `<button data-l="${B.esc(l.id)}"><i style="background:${l.c || KIND[l.k][1]};${l.g || has(l.id) ? '' : 'opacity:.35'}"></i><span>${B.esc(name(l))}</span><small>${l.k === 'sec' && !has(l.id) ? '' : fmt(dist(l))}</small></button>`).join('');
}
function card(l) {
  sel = l; if (!l) { pI.style.display = 'none'; return; }
  const hid = l.k === 'sec' && !has(l.id), z = SB.zoneAt(l.x, l.z)[0];
  pI.innerHTML = `<h3>${B.esc(name(l))}</h3><div class="z">${l.st ? 'Calle' : KIND[l.k][0]} · ${hid ? 'ubicación desconocida' : B.esc(z) + ' · a ' + fmt(dist(l))}${!l.g && !l.st && !hid ? (has(l.id) ? ' · visitado' : ' · sin visitar') : ''}</div>` +
    (hid ? '<p>Una historia o una caminata curiosa te llevará hasta aquí.</p>' : (l.d ? `<p>${B.esc(l.d)}</p>` : '') + l.h.map(([k, t]) => `<div class="t" style="border-color:${TAG[k][1]}"><b style="color:${TAG[k][1]}">${TAG[k][0]}</b>${B.esc(t)}</div>`).join('') + (!l.g && !l.st && !l.m ? '<p class="n">La ubicación es la real. El edificio todavía no tiene modelo propio en el juego.</p>' : '')) +
    (hid ? '' : '<button class="go">Ir con GPS</button>') + (ENL[l.id] ? `<button class="x" data-s="${ENL[l.id]}">Empezar su historia</button>` : '') + (SB.gps.state.r ? '<button class="x" data-q="1">Quitar ruta</button>' : '') + '<button class="x">Cerrar</button>';
  pI.style.display = 'block'; pI.scrollTop = 0; draw();
}
pI.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'go') { const l = sel; if (SB.gps.setDest(l.x, l.z, l.n)) { card(null); SB.toggleMap(); } } else if (b.dataset.s) { card(null); SB.toggleMap(); SB.historias.empezar(b.dataset.s); } else { if (b.dataset.q) SB.gps.clear(); card(null); draw(); } });
pL.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.h) { pL.classList.toggle('min'); b.textContent = pL.classList.contains('min') ? 'Lugares' : 'Ocultar'; } else if (b.dataset.f) { F = b.dataset.f; list(); draw(); } else if (b.dataset.l) { const l = items().find(q => q.id === b.dataset.l); if (!l) return; if (l.k !== 'sec' || has(l.id)) go(l.x, l.z, Math.max(V.s, .75)); card(l); } });
pK.addEventListener('click', e => { const k = e.target.dataset.k; if (k === 'yo') { const [x, z] = B.pos(); go(x, z, Math.max(V.s, .9)); } else if (k) zoom(k === '+' ? 1.7 : 1 / 1.7, cx0(), cv.clientHeight / 2); });
const cx0 = () => { const w = pL.classList.contains('min') ? 0 : pL.offsetWidth + 12; return w + (cv.clientWidth - w) / 2; };
const lim = () => { V.s = Math.max(MINS(), Math.min(5, V.s)); V.x = Math.max(-1700, Math.min(4700, V.x)); V.z = Math.max(-3700, Math.min(6500, V.z)); };
let an = 0; function go(x, z, s) { const a = { ...V }, t0 = performance.now(), id = ++an; const f = () => { if (id !== an) return; const u = Math.min(1, (performance.now() - t0) / 380), e = 1 - (1 - u) ** 3; V.x = a.x + (x - a.x) * e; V.z = a.z + (z - a.z) * e; V.s = a.s * (s / a.s) ** e; lim(); draw(); if (u < 1) requestAnimationFrame(f); }; f(); }
function zoom(k, px, py) { an++; const s0 = V.s; V.s *= k; lim(); const r = 1 / s0 - 1 / V.s; V.x += (px - cx0()) * r; V.z += (py - cv.clientHeight / 2) * r; lim(); draw(); }

/* ---------- dibujo ---------- */
const bbox = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
const BL = CD.blocks.map(b => [b.p, bbox(b.p), b.t]), BD = [...CD.bld.filter(b => !b.x).map(b => b.p), ...(window.SB_BAQ ? [...SB_BAQ.casas.map(h => h.p), SB_BAQ.teatro, SB_BAQ.casino, SB_BAQ.protectora] : [])].map(p => [p, bbox(p)]), GR = (CD.green || []).map(b => [b.p, bbox(b.p), b.t]), LMK = (CD.zonas || []).flatMap(q => Object.entries(q.lm || {}).map(([k, p]) => [p, bbox(p), k]));
let RD = null; const lens = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
function draw() {
  if (!SB.mapOpen) return; const f = dpr(), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * f) || cv.height !== Math.round(H * f)) { cv.width = Math.round(W * f); cv.height = Math.round(H * f); }
  if (!RD) RD = SB.mapRoads.map(r => ({ r, b: bbox(r.pts), l: lens(r.pts) }));
  const s = V.s, cx = cx0(), cy = H / 2, X = x => cx + (x - V.x) * s, Z = z => cy + (z - V.z) * s; g.setTransform(f, 0, 0, f, 0, 0);
  const vx0 = V.x - cx / s, vx1 = V.x + (W - cx) / s, vz0 = V.z - cy / s, vz1 = V.z + cy / s, on = b => b[1] > vx0 && b[0] < vx1 && b[3] > vz0 && b[2] < vz1;
  g.fillStyle = '#22486a'; g.fillRect(0, 0, W, H); const M = SB.mapC; g.imageSmoothingEnabled = true; g.drawImage(M, X(SB.MX0), Z(SB.MZ0), M.width * SB.MS * s, M.height * SB.MS * s);
  const path = p => { g.beginPath(); for (let i = 0; i < p.length; i++) i ? g.lineTo(X(p[i][0]), Z(p[i][1])) : g.moveTo(X(p[0][0]), Z(p[0][1])); };
  if (s > .16) { // orilla nítida: arena entre el mar y la costanera (en el puerto y la península se deja la imagen)
    const A = [], C = []; for (let z = Math.floor(vz0 / 10) * 10; z <= vz1 + 10; z += 10) { A.push([SB.coastX(z), z]); C.push([SB.costX(z), z]); }
    const strip2 = (z0, z1) => { const a = A.filter(p => p[1] >= z0 && p[1] <= z1), c = C.filter(p => p[1] >= z0 && p[1] <= z1); if (a.length < 2) return; path([...a, ...c.reverse()]); g.fillStyle = '#c8b280'; g.fill(); path([...a.map(p => [p[0] - 70, p[1]]), ...a.slice().reverse()]); g.fillStyle = '#22486a'; g.fill(); }; strip2(-150, 2320); strip2(2760, 6500);
    // de cerca se redibuja con los datos reales en vez de estirar la imagen
    for (const [p, b, t] of BL) if (on(b)) { path(p); g.fillStyle = t === 'plaza' ? '#c9a878' : t === 'park' || t === 'green' ? '#7f8c62' : '#8d8a83'; g.fill(); }
    if (s > .3) for (const b of SB.blocks.values()) if (!b.fake && on([b.cx - 43, b.cx + 43, b.cz - 43, b.cz + 43])) { g.fillStyle = b.style === 'park' ? '#7f8c62' : '#8d8a83'; g.fillRect(X(b.cx - 43), Z(b.cz - 43), 86 * s, 86 * s); }
    for (const [p, b, t] of GR) if (on(b)) { path(p); g.fillStyle = t === 'pool' ? '#5aa6c4' : t === 'pitch' ? '#4f7a4a' : '#7b9160'; g.fill(); }
    if (s > .55) { g.fillStyle = '#a9a59c'; for (const [p, b] of BD) if (on(b)) { path(p); g.fill(); } for (const b of SB.bld) { if (Math.abs(b[0] - V.x) * s > W || Math.abs(b[2] - V.z) * s > H) continue; g.fillRect(X(b[0] - b[3] / 2), Z(b[2] - b[5] / 2), b[3] * s, b[5] * s); } }
    for (const [p, b] of LMK) if (on(b)) { path(p); g.fillStyle = '#d9b06a'; g.fill(); }
  }
  g.lineCap = g.lineJoin = 'round';
  for (const k of ['street', 'baq', 'main']) for (const q of RD) { if (q.r.kind !== k || !on(q.b)) continue; path(q.r.pts); g.strokeStyle = k === 'main' ? '#f0cf74' : k === 'baq' ? '#d99a5b' : '#e6e4de'; g.lineWidth = Math.max(k === 'main' ? 2 : k === 'baq' ? 1.4 : .5, Math.min(q.r.w || 14, k === 'baq' ? 9 : 40) * s); g.stroke(); }
  for (const h of SB.HOOKS.big) { g.save(); if (h !== SB.gps.names) h(g, X, Z, 1); g.restore(); }
  const boxes = [], free = (x, y, w, h) => { for (const b of boxes) if (x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]) return false; boxes.push([x, y, x + w, y + h]); return true; };
  // pines
  pins = []; const I = items().filter(l => l.k !== 'sec' || has(l.id)), pr = l => l === sel ? 9 : l.k === 'hist' ? 4 : l.k === 'mar' ? 3 : l.k === 'ciudad' ? 2 : 1; I.sort((a, b) => pr(b) - pr(a));
  const vis = I.filter(l => l.x > vx0 && l.x < vx1 && l.z > vz0 && l.z < vz1); g.textBaseline = 'middle';
  for (const l of vis) { const x = X(l.x), y = Z(l.z), r = l === sel ? 9 : 6.5; if (l !== sel && !free(x - 7, y - 7, 14, 14) && s < .5) continue; pins.push([l, x, y]); l._p = 1; }
  for (const [l, x, y] of [...pins].reverse()) { g.beginPath(); g.arc(x, y, l === sel ? 9 : 6.5, 0, 7); g.fillStyle = l.c || KIND[l.k][1]; g.fill(); g.lineWidth = l === sel ? 3 : 2; g.strokeStyle = l === sel ? '#fff' : '#17181a'; g.stroke(); if (!l.g && !has(l.id)) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fillStyle = '#17181a'; g.fill(); } }
  g.font = '600 15px "Barlow Condensed",sans-serif'; g.textAlign = 'left'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(16,17,19,.85)';
  for (const [l, x, y] of pins) { const w = g.measureText(l.n).width; if (l !== sel && !free(x + 11, y - 8, w, 16)) continue; g.strokeText(l.n, x + 11, y); g.fillStyle = '#fff'; g.fillText(l.n, x + 11, y); }
  // nombres de calles, girados con la calle
  if (s > .42) { g.font = `600 ${Math.min(15, 10 + s * 2.2)}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.lineWidth = 3; const cnt = new Map();
    for (const q of RD) { const n = q.r.name; if (!n || !on(q.b) || (cnt.get(n) || 0) > 2) continue; const w = g.measureText(n).width; const p = q.r.pts; let bi = -1, bl = 0;
      for (let i = 1; i < p.length; i++) { const mx = (p[i][0] + p[i - 1][0]) / 2, mz = (p[i][1] + p[i - 1][1]) / 2; if (mx < vx0 || mx > vx1 || mz < vz0 || mz > vz1) continue; const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l > bl) { bl = l; bi = i; } }
      if (bi < 0 || q.l * s < w * 1.15) continue; const a = p[bi - 1], b = p[bi]; let ax = Math.max(Math.min(a[0], b[0]), Math.min(Math.max(a[0], b[0]), V.x)), t = Math.abs(b[0] - a[0]) > 1 ? (ax - a[0]) / (b[0] - a[0]) : .5; if (bl * s < w * 2) t = .5; t = Math.max(.15, Math.min(.85, t)); const x = X(a[0] + (b[0] - a[0]) * t), y = Z(a[1] + (b[1] - a[1]) * t);
      let an2 = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an2 > Math.PI / 2 + .01) an2 -= Math.PI; if (an2 < -Math.PI / 2 - .01) an2 += Math.PI; const hw = Math.abs(Math.cos(an2)) * w / 2 + 7, hh = Math.abs(Math.sin(an2)) * w / 2 + 7; if (!free(x - hw, y - hh, hw * 2, hh * 2)) continue;
      cnt.set(n, (cnt.get(n) || 0) + 1); g.save(); g.translate(x, y); g.rotate(an2); g.strokeStyle = 'rgba(240,238,232,.9)'; g.strokeText(n, 0, .5); g.fillStyle = '#2a2b2d'; g.fillText(n, 0, .5); g.restore(); } }
  // jugador
  const c = P.car, x = X(c ? c.x : P.x), y = Z(c ? c.z : P.z); g.save(); g.translate(x, y); g.rotate(Math.PI - (c ? c.h : P.face)); g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#d2453a'; g.stroke(); g.restore();
  // escala
  const op = [50, 100, 200, 500, 1000, 2000], m = op.find(v => v * s > 55) || 2000; const bx = W - 84 - m * s, by2 = 26; g.fillStyle = '#fff'; g.font = '500 13px "Barlow Condensed",sans-serif'; g.textAlign = 'right'; if (pI.style.display !== 'block' || H > 520) { g.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', W - 90, by2); g.fillRect(bx, by2 + 10, m * s, 2.5); }
}
SB.HOOKS.mapa = () => { if (!V.init) { V.init = true; const [x, z] = B.pos(); V.x = x; V.z = z; V.s = SB.TOUCH ? .34 : .42; } list(); draw(); };
/* ---------- gestos ---------- */
const pt = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { an++; pt.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (_) { } if (pt.size === 1) moved = 0; else { moved = 99; const [a, b] = [...pt.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
cv.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]);
  if (pt.size === 1) { moved += Math.hypot(dx, dy); if (moved > 7) { V.x -= dx / V.s; V.z -= dy / V.s; lim(); draw(); } } else if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); V.x -= dx / 2 / V.s; V.z -= dy / 2 / V.s; if (pinch > 0) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; } });
const up = e => { const had = pt.delete(e.pointerId); if (!had || e.type === 'pointercancel' || pt.size || moved > 7) return; const x = e.clientX, y = e.clientY; let bd = SB.TOUCH ? 26 : 16, b = null; for (const [l, a, c] of pins) { const d = Math.hypot(a - x, c - y); if (d < bd) { bd = d; b = l; } } if (b) return card(b);
  const wx = V.x + (x - cx0()) / V.s, wz = V.z + (y - cv.clientHeight / 2) / V.s, s = SB.gps.snap(wx, wz, true); if (!s || s.d > 60 / V.s + 20) return card(null); const n = SB.gps.E[s.e].name || 'Calle sin nombre registrado'; card({ id: '_c', n, x: s.x, z: s.z, k: 'ciudad', d: '', h: [], g: 1, st: 1, c: '#fff' }); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
addEventListener('resize', () => { if (SB.mapOpen) draw(); });
/* ---------- descubrir caminando ---------- */
let ck = 0; SB.HOOKS.world.push((dt, t, px, pz) => { if (!SB.started || (ck -= dt) > 0) return; ck = .5; for (const l of LUG) if (!has(l.id) && Math.hypot(l.x - px, l.z - pz) < l.r) { if (l.k === 'sec' && P.car) continue; find(l); break; } });
SB.lugares = { LUG, ENL, by, has, find, TAG, card, draw, V, go, abrir(id) { if (!SB.mapOpen) SB.toggleMap(); const l = by[id]; V.x = l.x; V.z = l.z; V.s = 1; card(l); draw(); } };
window.dispatchEvent(new Event('sb-lugares'));
