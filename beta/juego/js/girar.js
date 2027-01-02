// STYLE.BOLT: Iquique · girar.js 1.0 (beta 15.16) · SIEMPRE EN HORIZONTAL
// Si el teléfono queda en vertical (bloqueo de rotación, navegador dentro de otra app), el juego completo se dibuja girado 90°:
// basta con poner el teléfono de lado. Si el teléfono sí gira, todo vuelve solo a lo normal.
// Va primero en la página, como script común: el resto del juego pregunta el tamaño de la pantalla y recibe el tamaño ya girado.
(function () {
  var W = window, D = document, R = D.documentElement; if (W.SB_GIRO) return;
  var dW = Object.getOwnPropertyDescriptor(W, 'innerWidth'), dH = Object.getOwnPropertyDescriptor(W, 'innerHeight');
  if (!dW || !dW.get || !dH || !dH.get || !dW.configurable) return;
  var rw = function () { return dW.get.call(W); }, rh = function () { return dH.get.call(W); }, mm0 = W.matchMedia.bind(W);
  var G = W.SB_GIRO = { on: false, ancho: rw, alto: rh }, tactil = function () { return 'ontouchstart' in W || navigator.maxTouchPoints > 0; };
  var quiere = function () { var w = rw(), h = rh(); return tactil() && mm0('(pointer:coarse)').matches && h > w && w < 600; };
  Object.defineProperty(W, 'innerWidth', { configurable: true, get: function () { return G.on ? rh() : rw(); }, set: function () {} });
  Object.defineProperty(W, 'innerHeight', { configurable: true, get: function () { return G.on ? rw() : rh(); }, set: function () {} });
  // dedos y punteros: del punto de la pantalla al punto del juego girado (x = y real, y = ancho - x real)
  var gira = function (P, a, b) { if (!P) return; var x = Object.getOwnPropertyDescriptor(P, a), y = Object.getOwnPropertyDescriptor(P, b); if (!x || !y || !x.get || !x.configurable) return;
    Object.defineProperty(P, a, { configurable: true, enumerable: true, get: function () { return G.on ? y.get.call(this) : x.get.call(this); } });
    Object.defineProperty(P, b, { configurable: true, enumerable: true, get: function () { return G.on ? rw() - x.get.call(this) : y.get.call(this); } }); };
  [W.Touch && Touch.prototype, W.MouseEvent && MouseEvent.prototype, W.PointerEvent && PointerEvent.prototype].forEach(function (P) { gira(P, 'clientX', 'clientY'); gira(P, 'pageX', 'pageY'); });
  if (W.MouseEvent) gira(MouseEvent.prototype, 'x', 'y');
  var bcr = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { var r = bcr.call(this); return G.on ? new DOMRect(r.top, rw() - r.right, r.height, r.width) : r; };
  var efp = D.elementFromPoint; D.elementFromPoint = function (x, y) { return G.on ? efp.call(D, rw() - y, x) : efp.call(D, x, y); };
  // consultas de pantalla (@media y matchMedia) con el tamaño girado
  var vale = function (q) { var w = W.innerWidth, h = W.innerHeight; return q.split(',').some(function (p) { var ok = true, resto = p.replace(/\(\s*([a-z-]+)\s*:\s*([^)]+)\)/g, function (t, k, v) { v = v.trim(); var n = parseFloat(v), e;
      if (k === 'orientation') e = v === (h >= w ? 'portrait' : 'landscape'); else if (k === 'max-width') e = w <= n; else if (k === 'min-width') e = w >= n; else if (k === 'max-height') e = h <= n; else if (k === 'min-height') e = h >= n;
      else if (k === 'min-aspect-ratio' || k === 'max-aspect-ratio') { var f = v.split('/'), a = f[0] / (f[1] || 1); e = k[1] === 'i' ? w / h >= a : w / h <= a; } else return t; if (!e) ok = false; return ''; });
      if (!ok) return false; resto = resto.replace(/\band\b/g, ' ').trim(); if (!resto || resto === 'screen' || resto === 'all' || resto === 'only screen') return true; return mm0(p.trim()).matches; }); };
  W.matchMedia = function (q) { var m = mm0(q); if (!G.on || !/width|height|orientation|aspect/.test(q)) return m; return { matches: vale(q), media: q, onchange: null, addListener: function (f) { m.addListener(f); }, removeListener: function (f) { m.removeListener(f); }, addEventListener: function (t, f) { m.addEventListener(t, f); }, removeEventListener: function (t, f) { m.removeEventListener(t, f); }, dispatchEvent: function () { return false; } }; };
  // estilos: vw/vh y bordes seguros pasan a variables; las @media se encienden o apagan a mano mientras está girado
  var uni = function (s) { return s.replace(/(^|[^\w.+\/-])(-?)(\d*\.?\d+)[sdl]?(vw|vh)(?![\w+\/])/g, '$1calc($2$3*var(--$4))').replace(/env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,[^)]*)?\)/g, 'var(--seg-$1)'); };
  var vistos = [], medias = [];
  var media = function (m) { var t = m.orig; try { m.r.media.mediaText = G.on ? (vale(t) ? 'all' : 'not all') : t; } catch (e) {} };
  var junta = function (L) { for (var i = 0; L && i < L.length; i++) if (L[i].media && L[i].cssRules) { var m = { r: L[i], orig: L[i].media.mediaText }; if (/width|height|orientation|aspect/.test(m.orig)) { medias.push(m); if (G.on) media(m); } junta(L[i].cssRules); } };
  var hoja = function (s) { if (s.id === 'sbGiro' || vistos.indexOf(s) >= 0 || !s.textContent) return; vistos.push(s); var t = s.textContent; if (t.length > 60000) return; var n = uni(t); if (n !== t) s.textContent = n; try { junta(s.sheet && s.sheet.cssRules); } catch (e) {} };
  var css = D.createElement('style'); css.id = 'sbGiro';
  css.textContent = ':root{--seg-top:env(safe-area-inset-top,0px);--seg-right:env(safe-area-inset-right,0px);--seg-bottom:env(safe-area-inset-bottom,0px);--seg-left:env(safe-area-inset-left,0px);--vw:1vw;--vh:1vh}' +
    'html.girado{--seg-left:env(safe-area-inset-top,0px);--seg-top:env(safe-area-inset-right,0px);--seg-right:env(safe-area-inset-bottom,0px);--seg-bottom:env(safe-area-inset-left,0px)}' +
    'html.girado,html.girado body{overflow:hidden!important}html.girado body{position:fixed!important;left:0;top:0;right:auto;bottom:auto;margin:0;width:calc(100*var(--vw))!important;height:calc(100*var(--vh))!important;transform-origin:0 0;transform:translateX(calc(100*var(--vh))) rotate(90deg)}';
  D.head.appendChild(css);
  var barre = function () { var L = D.getElementsByTagName('style'); for (var i = 0; i < L.length; i++) hoja(L[i]); };
  new MutationObserver(barre).observe(D.head, { childList: true }); D.addEventListener('DOMContentLoaded', barre);
  function pon() { var o = quiere(), c = o !== G.on; G.on = o; R.classList.toggle('girado', o); R.style.setProperty('--vw', W.innerWidth / 100 + 'px'); R.style.setProperty('--vh', W.innerHeight / 100 + 'px'); medias.forEach(media); return c; }
  pon(); W.addEventListener('resize', pon); // se anota antes que el juego: cuando el juego mide, el giro ya está puesto
  W.addEventListener('orientationchange', function () { [120, 400, 900].forEach(function (t) { setTimeout(function () { if (pon()) W.dispatchEvent(new Event('resize')); }, t); }); });
  W.addEventListener('scroll', function () { if (G.on && (W.scrollX || W.scrollY)) W.scrollTo(0, 0); });
})();
