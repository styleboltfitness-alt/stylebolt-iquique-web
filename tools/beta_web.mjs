// Arma la carpeta de la beta para GitHub Pages: la puerta liviana en beta/ y el juego en beta/juego/.
// Uso: node tools/beta_web.mjs salida https://sitio/carpeta/beta/
// La beta vive en el mismo sitio que la estable: usa su propio guardado (prefijo "beta:") y sus propias salas.
import fs from 'fs'; import path from 'path';
const [out, url] = process.argv.slice(2), R = path.resolve(new URL('..', import.meta.url).pathname); if (!out || !/^https:.*\/$/.test(url || '')) throw new Error('faltan la salida o la dirección terminada en /');
if (fs.existsSync(out)) throw new Error('la salida ya existe: ' + out); const J = path.join(out, 'juego'); fs.mkdirSync(J, { recursive: true });
for (const d of ['js', 'models', 'tex', 'assets']) fs.cpSync(path.join(R, d), path.join(J, d), { recursive: true });
for (const f of ['puerta.js', 'portada.jpg']) fs.copyFileSync(path.join(R, 'web-beta', f), path.join(out, f));
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(R, 'web-beta/index.html'), 'utf8').replaceAll('__URL__', url));
let h = fs.readFileSync(path.join(R, 'index.html'), 'utf8'); const m = '<script>window.SB_MQTT=true;</script>'; if (h.split(m).length !== 2) throw new Error('cambió la línea de SB_MQTT');
const guarda = `<meta charset="utf-8">
<script src="../puerta.js"></script>
<script>if(!/[?&]aqui=1/.test(location.search)&&window.SB_DENTRO&&SB_DENTRO(navigator.userAgent,navigator.standalone===true).app){location.replace('../'+location.search+location.hash)}
window.SB_MQTT={ns:'stylebolt-iquique-beta'};
window.SBLS=(function(){var P='beta:',S=null;try{S=window['local'+'Storage']}catch(e){}var K=function(){var r=[];for(var i=0;S&&i<S.length;i++){var k=S.key(i);if(k.indexOf(P)===0)r.push(k.slice(P.length))}return r};
return{getItem:function(k){return S?S.getItem(P+k):null},setItem:function(k,v){S&&S.setItem(P+k,v)},removeItem:function(k){S&&S.removeItem(P+k)},key:function(i){var r=K();return i<r.length?r[i]:null},get length(){return K().length}}})();</script>
<meta property="og:image" content="${url}portada.jpg"><meta property="og:url" content="${url}">`;
const ls = s => s.replace(/(?<![\w.'"])(?:window\.)?localStorage(?=\s*[.)])/g, 'SBLS'); fs.writeFileSync(path.join(J, 'index.html'), ls(h).replace(m, () => guarda));
let n = 0; for (const f of fs.readdirSync(path.join(J, 'js'))) { if (f === 'mqtt.esm.js') continue; const p = path.join(J, 'js', f), a = fs.readFileSync(p, 'utf8'), b = ls(a); if (a !== b) { fs.writeFileSync(p, b); n++; } }
const queda = fs.readdirSync(path.join(J, 'js')).filter(f => f !== 'mqtt.esm.js' && /localStorage\./.test(fs.readFileSync(path.join(J, 'js', f), 'utf8').replace(/\/\/.*$/gm, ''))); if (queda.length) throw new Error('guardado compartido en ' + queda);
console.log('listo', out, n, 'archivos con guardado propio');
