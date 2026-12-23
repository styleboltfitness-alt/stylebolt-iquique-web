// STYLE.BOLT: Iquique · pbr.js 1.3.1 (beta 12: adoquín de Baquedano a escala; beta.8: también veredas del centro real) · MATERIALES FOTOGRÁFICOS
// Texturas reales de Poly Haven (licencia CC0): asfalto, baldosas, adoquines, madera, arena, roca y estuco.
// Cada una trae color + relieve (normal) + rugosidad empaquetados en dos archivos webp. Se cargan después de entrar
// al juego y se "inyectan" en los materiales que ya existen (calles, veredas, terreno y fachadas): no se reemplaza
// ningún sistema y, si algo falla, el juego sigue con el aspecto anterior.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { const M = window.SB_MAT; if (M && M.road && M.slab && M.terrain && M.bld && (SB.started || !document.getElementById('go').disabled)) r(); else setTimeout(w, 300); }; w(); });
const { THREE } = SB, SMALL = SB.Q === 'baja' || (SB.TOUCH && SB.Q === 'media'); // v3.4: celular en alta/ultra usa texturas completas
const NAMES = ['asfalto', 'baldosa', 'adoquin', 'madera', 'arena', 'estuco', 'roca'];
const KEY = { asfalto: 'A', baldosa: 'B', adoquin: 'Q', madera: 'W', arena: 'S', estuco: 'E', roca: 'R' };
const loader = new THREE.TextureLoader(), U = {}, P = { loaded: 0, ok: false };
const load = (f, srgb) => new Promise((res, rej) => loader.load(f, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, SB.renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; P.loaded++; res(t); }, undefined, rej));
try {
  const suf = SMALL ? '_s' : '';
  await Promise.all(NAMES.map(async n => { const [c, nr] = await Promise.all([load(`tex/${n}_c${suf}.webp`, true), load(`tex/${n}_n${suf}.webp`, false)]); U['t' + KEY[n] + 'c'] = { value: c }; U['t' + KEY[n] + 'n'] = { value: nr }; }));
  P.ok = true;
} catch (e) { console.warn('pbr: texturas no cargaron', e); }

const DECL = NAMES.map(n => `uniform sampler2D t${KEY[n]}c;uniform sampler2D t${KEY[n]}n;`).join('') + `
vec3 pbT(sampler2D t,vec2 uv){vec3 p=texture2D(t,uv).rgb;vec2 xy=p.rg*2.-1.;return vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));}
float pbL(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 pbView(vec3 nw){return normalize((viewMatrix*vec4(nw,0.)).xyz);}
`;
// promedios lineales de cada textura (para que el color medio siga siendo el que ya calibramos)
const AVG = { A: '.108,.107,.094', B: '.139,.115,.089', Q: '.281,.23,.16', W: '.064,.06,.052', S: '.226,.173,.109', E: '.68,.652,.631', R: '.09,.061,.031' };
const av = k => `vec3(${AVG[k]})`;

// suelo plano: u = x, v = z  →  normal de mundo = (nx, nz, ny)
const floorN = (tex, uv, k) => `{vec3 nt=pbT(${tex},${uv});normal=normalize(mix(normal,pbView(normalize(vec3(nt.x,nt.z,nt.y))),${k}));}`;

const CODE = {
  road: `
  {vec2 ru=vRP.xz;
   if(dark>.5){vec3 c=mix(texture2D(tAc,ru/4.).rgb,texture2D(tAc,ru/13.+.37).rgb,.35);diffuseColor.rgb*=clamp(c/${av('A')},.3,2.2);${floorN('tAn', 'ru/4.', '.85')}}
   else if(distance(vc0,cBaq)<.02){vec3 c=texture2D(tQc,ru/1.5).rgb;diffuseColor.rgb=c*.92*(.85+.3*pa);${floorN('tQn', 'ru/1.5', '1.')}}
   else if(distance(vc0,cWood)<.02){vec2 wu=vec2(ru.y,ru.x)/2.6;vec3 c=texture2D(tWc,wu).rgb;diffuseColor.rgb=vec3(.30,.22,.15)*clamp(pbL(c)/pbL(${av('W')}),.2,2.5);{vec3 nt=pbT(tWn,wu);normal=normalize(mix(normal,pbView(normalize(vec3(nt.y,nt.z,nt.x))),1.));}}
   else if(distance(vc0,cProm)<.02||distance(vc0,cProm2)<.02){vec3 c=texture2D(tBc,ru/2.).rgb;diffuseColor.rgb=vc0*clamp(c/${av('B')},.3,2.)*(.9+.2*pa);${floorN('tBn', 'ru/2.', '.9')}}}
  `,
  slab: `
  {vec3 nW=normalize(cross(dFdx(vSP),dFdy(vSP)));float top=step(.5,abs(nW.y));
   vec2 su=top>.5?vSP.xz/2.:vec2(vSP.x+vSP.z,vSP.y)/2.;vec3 c=texture2D(tBc,su).rgb;
   diffuseColor.rgb=vColor.rgb*clamp(c/${av('B')},.35,1.9)*(.94+.12*(sbF(vSP.xz*.3)-.5));
   if(top>.5){${floorN('tBn', 'su', '.9')}}}
  `,
  terrain: `
  {vec3 nW=normalize(cross(dFdx(vTP),dFdy(vTP)));if(nW.y<0.)nW=-nW;float steep=smoothstep(.82,.6,nW.y);
   vec2 tu=vTP.xz/5.;vec3 cs=mix(texture2D(tSc,tu).rgb,texture2D(tSc,vTP.xz/17.+.21).rgb,.4);
   vec3 sandC=vColor.rgb*clamp(cs/${av('S')},.4,1.8);
   vec2 ru2=abs(nW.x)>abs(nW.z)?vTP.zy/6.:vTP.xy/6.;vec3 cr=texture2D(tRc,ru2).rgb;vec3 rockC=vColor.rgb*.8*clamp(pbL(cr)/pbL(${av('R')}),.3,2.2)*vec3(1.05,.95,.85);
   diffuseColor.rgb=mix(diffuseColor.rgb*.5+sandC*.5,rockC,steep*.85);
   vec3 nt=pbT(tSn,tu);vec3 nS=normalize(vec3(nt.x,nt.z,nt.y));normal=normalize(mix(normal,pbView(nS),.7*(1.-steep)));}
  `,
  bld: `
  {vec2 eu=uq/2.4;vec3 ce=texture2D(tEc,eu).rgb;float k=solid;
   diffuseColor.rgb*=mix(1.,clamp(pbL(ce)/pbL(${av('E')}),.6,1.25),k);
   vec3 nt=pbT(tEn,eu);vec3 nw=normalize(tg*nt.x+vec3(0.,1.,0.)*nt.y+vWN*nt.z);normal=normalize(mix(normal,pbView(nw),k*.9));
   roughnessFactor=mix(roughnessFactor,.78+.2*texture2D(tEn,eu).b,k);}
  `,
};
function inject(mat, kind) {
  if (!mat || mat.userData.pbr) return; const orig = mat.onBeforeCompile; mat.userData.pbr = kind;
  mat.onBeforeCompile = (sh, r) => {
    if (orig) orig.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DECL)
      .replace('#include <emissivemap_fragment>', CODE[kind] + '\n#include <emissivemap_fragment>');
  };
  const key = (mat.customProgramCacheKey && mat.customProgramCacheKey()) || '';
  mat.customProgramCacheKey = () => key + '|pbr-' + kind;
  mat.needsUpdate = true;
}
if (P.ok) {
  const M = window.SB_MAT;
  inject(M.road, 'road'); inject(M.slab, 'slab'); inject(M.slab2, 'slab'); inject(M.terrain, 'terrain');
  if (SB.Q !== 'baja') for (const b of M.bld) if (b.isMeshStandardMaterial) inject(b, 'bld');
}
try { const SU = window.SB_MAT.seaU; if (SU) { SU.wN.value = await load('tex/agua_n.webp', false); SU.wOn.value = 1; } } catch (e) { console.warn('pbr: agua', e); }
SB.pbr = P;
