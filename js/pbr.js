// STYLE.BOLT: Iquique · pbr.js 2.0 (beta 15.3: muros de tabla, zinc y bloque; beta 14: tierra con piedras fuera de la playa y arena pisada; beta 13: baldosa de hormigón, tierra en sitios y desgaste de fachadas; beta 12: adoquín de Baquedano a escala; beta.8: también veredas del centro real) · MATERIALES FOTOGRÁFICOS
// Texturas reales de Poly Haven (licencia CC0): asfalto, baldosas, adoquines, madera, arena, roca y estuco.
// Cada una trae color + relieve (normal) + rugosidad empaquetados en dos archivos webp. Se cargan después de entrar
// al juego y se "inyectan" en los materiales que ya existen (calles, veredas, terreno y fachadas): no se reemplaza
// ningún sistema y, si algo falla, el juego sigue con el aspecto anterior.
const SB = await new Promise(r => { if (window.SB) return r(window.SB); addEventListener('sb-ready', () => r(window.SB), { once: true }); });
await new Promise(r => { const w = () => { const M = window.SB_MAT; if (M && M.road && M.slab && M.terrain && M.bld && (SB.started || !document.getElementById('go').disabled)) r(); else setTimeout(w, 300); }; w(); });
const { THREE } = SB, SMALL = SB.Q === 'baja' || (SB.TOUCH && SB.Q === 'media'); // v3.4: celular en alta/ultra usa texturas completas
const NAMES = ['asfalto', 'baldosa', 'adoquin', 'madera', 'arena', 'estuco', 'roca', 'vereda', 'eriazo', 'muro'];
const KEY = { asfalto: 'A', baldosa: 'B', adoquin: 'Q', madera: 'W', arena: 'S', estuco: 'E', roca: 'R', vereda: 'V', eriazo: 'Z', muro: 'M' };
const loader = new THREE.TextureLoader(), U = {}, P = { loaded: 0, ok: false };
const load = (f, srgb) => new Promise((res, rej) => loader.load(f, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, SB.renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; P.loaded++; res(window.SBV ? SBV.suelta(t) : t); }, undefined, rej));
try {
  const suf = SMALL ? '_s' : '', sc = SB.Q === 'baja' ? '_s' : ''; // 1.6: color completo también en celular; el relieve sigue liviano
  await Promise.all(NAMES.map(async n => { const [c, nr] = await Promise.all([load(`tex/${n}_c${sc}.webp`, true), n === 'muro' ? null : load(`tex/${n}_n${suf}.webp`, false)]); U['t' + KEY[n] + 'c'] = { value: c }; U['t' + KEY[n] + 'n'] = { value: nr }; }));
  P.ok = true;
} catch (e) { console.warn('pbr: texturas no cargaron', e); }

const DECL = NAMES.map(n => `uniform sampler2D t${KEY[n]}c;uniform sampler2D t${KEY[n]}n;`).join('') + `uniform float wT;uniform vec3 wH,wZ;` + (window.SB_MAT.REFL || 'uniform float eOn;vec4 espejo(vec3 P,vec3 R){return vec4(0.);}') + `
vec3 pbT(sampler2D t,vec2 uv){vec3 p=texture2D(t,uv).rgb;vec2 xy=p.rg*2.-1.;return vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));}
float pbL(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 pbView(vec3 nw){return normalize((viewMatrix*vec4(nw,0.)).xyz);}
`;
// promedios lineales de cada textura (para que el color medio siga siendo el que ya calibramos)
const AVG = { A: '.108,.107,.094', B: '.139,.115,.089', Q: '.281,.23,.16', W: '.064,.06,.052', S: '.226,.173,.109', E: '.68,.652,.631', R: '.09,.061,.031', V: '.243,.202,.163', Z: '.313,.183,.084', M: '.184,.156,.112' };
const av = k => `vec3(${AVG[k]})`;

// suelo plano: u = x, v = z  →  normal de mundo = (nx, nz, ny)
const floorN = (tex, uv, k) => `{vec3 nt=pbT(${tex},${uv});normal=normalize(mix(normal,pbView(normalize(vec3(nt.x,nt.z,nt.y))),${k}));}`;

const CODE = {
  road: `
  {vec2 ru=vRP.xz;
   if(dark>.5){vec3 c=mix(texture2D(tAc,ru/4.).rgb,texture2D(tAc,ru/13.+.37).rgb,.35);diffuseColor.rgb*=clamp(c/${av('A')},.3,2.2);${floorN('tAn', 'ru/4.', '.85')}}
   else if(distance(vc0,cBaq)<.02){vec3 c=texture2D(tQc,ru/1.5).rgb;diffuseColor.rgb=mix(c,vec3(pbL(c)),.45)*.86*(.8+.4*pa);${floorN('tQn', 'ru/1.5', '1.')}}
   else if(distance(vc0,cWood)<.02){vec2 wu=vec2(ru.y,ru.x)/2.6;vec3 c=texture2D(tWc,wu).rgb;diffuseColor.rgb=vec3(.30,.22,.15)*clamp(pbL(c)/pbL(${av('W')}),.2,2.5);{vec3 nt=pbT(tWn,wu);normal=normalize(mix(normal,pbView(normalize(vec3(nt.y,nt.z,nt.x))),1.));}}
   else if(distance(vc0,cProm)<.02||distance(vc0,cProm2)<.02){vec3 c=texture2D(tBc,ru/1.1).rgb;diffuseColor.rgb=mix(vc0,vec3(pbL(vc0)),.45)*.72*clamp(c/${av('B')},.4,1.7)*(.8+.4*pa);${floorN('tBn', 'ru/1.1', '.9')}}}
  `,
  // vereda: baldosa de hormigón de 40 cm; el centro de las manzanas residenciales es tierra, no pavimento
  slab: `
  {vec3 nW=normalize(cross(dFdx(vSP),dFdy(vSP)));float top=step(.5,abs(nW.y));
   vec2 su=top>.5?vSP.xz/2.4:vec2(vSP.x+vSP.z,vSP.y)/2.4;vec3 c=texture2D(tVc,su).rgb;
   float gm=.72+.56*sbF(vSP.xz*.11+5.),spot=smoothstep(.55,.75,sbN(vSP.xz*.9))*smoothstep(.5,.8,sbN(vSP.xz*.13+9.));
   vec3 pav=vec3(.33,.315,.29)*clamp(c/${av('V')},.35,1.9)*gm*(1.-.3*spot);
   if(vColor.r>.6)pav*=vec3(1.42,1.3,1.08);
   // plaza: pastelones de 1,2 m con junta y tono propio por pieza, en vez de una mancha lisa (15.4)
   if(vColor.r>.66&&vColor.r<.72&&vColor.b<.55){vec2 q=vSP.xz/1.2,f=fract(q);float w=max(fwidth(q.x),fwidth(q.y)),a=1.-smoothstep(.3,.9,w);vec2 e=min(f,1.-f);float j=1.-smoothstep(.008,.022+w,min(e.x,e.y));
    float tn=sbN(floor(q)*3.7+.5);pav*=1.+a*(.26*(tn-.5));pav*=1.-.42*j*a;vec2 g=abs(fract(vSP.xz/9.6)-.5);pav=mix(pav,pav*vec3(.66,.60,.56),smoothstep(.435,.44,max(g.x,g.y))*(1.-smoothstep(.02,.08,fwidth(vSP.x)/9.6)));}
   #ifdef USE_INSTANCING_COLOR
   vec2 bq=abs(mod(vSP.xz+50.,100.)-50.);float er=smoothstep(38.2,37.4,max(bq.x,bq.y)+.5*sbN(vSP.xz*1.3))*step(vColor.r,.6);
   vec3 ce=mix(texture2D(tZc,vSP.xz/3.1).rgb,texture2D(tZc,vSP.zx/11.+.3).rgb,.4);pav=mix(pav,vec3(.42,.355,.27)*clamp(ce/${av('Z')},.3,1.9)*gm,er);
   #else
   float er=0.;
   #endif
   diffuseColor.rgb=mix(vec3(.34,.33,.31)*clamp(pbL(c)/pbL(${av('V')}),.5,1.5),pav,top);
   if(top>.5){if(er>.5){${floorN('tZn', 'vSP.xz/3.1', '1.')}}else{${floorN('tVn', 'su', '.9')}}}}
  `,
  terrain: `
  {vec3 nW=normalize(cross(dFdx(vTP),dFdy(vTP)));if(nW.y<0.)nW=-nW;float steep=smoothstep(.82,.6,nW.y);
   vec2 tu=vTP.xz/5.;vec3 cs=mix(texture2D(tSc,tu).rgb,texture2D(tSc,vTP.xz/17.+.21).rgb,.4);
   vec3 sandC=vColor.rgb*clamp(cs/${av('S')},.4,1.8);
   vec2 ru2=abs(nW.x)>abs(nW.z)?vTP.zy/6.:vTP.xy/6.;vec3 cr=texture2D(tRc,ru2).rgb;vec3 rockC=vColor.rgb*.8*clamp(pbL(cr)/pbL(${av('R')}),.3,2.2)*vec3(1.05,.95,.85);
   // beta 14: lejos de la playa no hay arena sino tierra compactada con piedras (franja norte, sitios, faldeos)
   float dirt=smoothstep(.5,.34,pbL(vColor.rgb))*smoothstep(1.3,2.,vTP.y)*(1.-steep);
   vec3 cz=mix(texture2D(tZc,vTP.xz/3.4).rgb,texture2D(tZc,vTP.zx/12.7+.3).rgb,.45);vec3 dirtC=vColor.rgb*.86*clamp(cz/${av('Z')},.25,2.)*(.8+.4*sbF(vTP.xz*.045+3.));
   diffuseColor.rgb=mix(mix(diffuseColor.rgb*.5+sandC*.5,rockC,steep*.85),dirtC,dirt);
   // arena pisada: hoyos suaves de cerca
   float nr=1.-smoothstep(14.,60.,length(vViewPosition));float ho=sbN(vTP.xz*1.7)*.6+sbN(vTP.xz*3.9)*.4;diffuseColor.rgb*=1.-(.16*smoothstep(.55,.3,ho))*nr*(1.-dirt)*(1.-steep);
   vec3 nt=mix(pbT(tSn,tu),pbT(tZn,vTP.xz/3.4),dirt);nt.xy+=(1.-dirt)*nr*1.1*vec2(sbN(vTP.xz*1.7+vec2(.12,0.))-sbN(vTP.xz*1.7-vec2(.12,0.)),sbN(vTP.xz*1.7+vec2(0.,.12))-sbN(vTP.xz*1.7-vec2(0.,.12)));vec3 nS=normalize(vec3(nt.x,nt.z,nt.y));
   // 15.7 · playa como en las fotos: franjas removidas más oscuras, huellas y rodadas de vehículo paralelas a la orilla
   float ply=smoothstep(.40,.47,pbL(vColor.rgb))*(1.-dirt)*(1.-steep)*step(vTP.y,2.75)*smoothstep(.55,.95,vTP.y),dv=length(vViewPosition);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.635,.69),smoothstep(.40,.47,pbL(vColor.rgb))*(1.-dirt)*step(vTP.y,2.9)*(1.-steep));
   if(ply>.01){float d=(vTP.y+.6)/.045,z=vTP.z;
    float re=smoothstep(.46,.72,sbN(vec2(d*.10+sbN(vTP.xz*.05)*2.,z*.012))*.6+sbN(vTP.xz*.33)*.4),gr=sbN(vTP.xz*2.3)*.55+sbN(vTP.xz*5.1)*.45;
    diffuseColor.rgb*=1.-ply*re*(.20+.34*smoothstep(.62,.34,gr)*(1.-smoothstep(40.,110.,dv)));
    float ce=1.-smoothstep(18.,46.,dv);
    if(ce>.01){vec2 g=vTP.xz/vec2(.50,.56),ic=floor(g);float hu=0.,bo2=0.;for(int k=0;k<2;k++){vec2 c=ic+vec2(float(k),0.);vec2 r=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);vec2 q=(g-c-vec2(.1+.5*r.x,.3+.4*r.y))*vec2(.50,.56);float a=r.x*6.28;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float e=length(q/vec2(.055,.125));float on2=step(.45,r.y);hu=max(hu,on2*smoothstep(1.05,.6,e));bo2=max(bo2,on2*smoothstep(.30,.0,abs(e-1.25)));}
     diffuseColor.rgb*=1.-ply*ce*(.24*hu-.10*bo2);nt.xy+=ply*ce*(hu-bo2)*.25;}
    float cr2=1.-smoothstep(45.,120.,dv);if(cr2>.01){float rd=0.,rb=0.;for(int k=0;k<3;k++){float fk=float(k),c=d-(25.+fk*8.5+2.4*sin(z*(.021+.006*fk)+fk*2.1)+1.1*sin(z*.057+fk));float a=abs(abs(c)-.78);rd=max(rd,smoothstep(.17,.09,a)*(.7+.3*step(.5,fract(z*3.4+sign(c)*a*2.))));rb=max(rb,smoothstep(.09,.0,abs(a-.21)));}
     float in2=smoothstep(.3,.5,sbN(vec2(z*.018,3.)));diffuseColor.rgb*=1.-ply*cr2*in2*(.40*rd-.13*rb);}}
   // orilla (15.4, 15.7): la ola sube y baja sobre la arena, deja una lámina de agua que refleja lo que hay detrás, un borde de espuma y arena mojada
   float oy=vTP.y,mo=0.,lam=0.;if(oy<1.1&&oy>-2.){float fa=sbN(vTP.xz*.06)*5.+sbN(vTP.xz*.021+7.)*6.,sw=.15+.13*sin(wT*.62+fa)+.04*(sbN(vTP.xz*.45)-.5)+.03*sin(wT*1.3+fa*1.7);
    mo=smoothstep(.66,.34,oy+.12*(sbN(vTP.xz*.22)-.5));lam=smoothstep(sw+.012,sw-.02,oy);float film=smoothstep(.46,.24,oy+.10*(sbN(vTP.xz*.16)-.5)+.03*(sbN(vTP.xz*.9)-.5));
    float en=sbN(vTP.xz*2.6+wT*.12)*.55+sbN(vTP.xz*6.3-wT*.1)*.45,en2=sbN(vTP.xz*13.+wT*.3),bo=smoothstep(.030,.0,abs(oy-sw+.016))*smoothstep(.36,.56,en*.5+en2*.5),re=lam*smoothstep(.035,.0,abs(en-.52))*smoothstep(.45,.75,en2)*.4*smoothstep(-.35,.05,oy);
    diffuseColor.rgb*=1.-.48*mo;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8+vec3(.02,.045,.05),lam);
    vec3 V=normalize(cameraPosition-vTP),rp=vec3((sbN(vTP.xz*vec2(3.1,1.3)+wT*.5)-.5)*.02,1.,(sbN(vTP.zx*vec2(2.3,1.7)-wT*.4)-.5)*.02),R2=reflect(-V,normalize(mix(vec3(0.,1.,0.),rp,.35+.65*lam)));R2.y=max(R2.y,.004);
    float mz=max(lam,film),kf=mz*(.03+.90*pow(1.-clamp(V.y,0.,1.),4.))*(1.-max(bo,re));vec3 ck=mix(wH,wZ,pow(clamp(R2.y,0.,1.),.55))*.92;
    if(kf>.02&&dv<190.){vec4 e4=espejo(vTP+vec3(0.,.02,0.),R2);ck=mix(ck,e4.rgb,e4.a*(1.-smoothstep(140.,190.,dv)));}
    diffuseColor.rgb*=1.-kf;totalEmissiveRadiance+=ck*kf;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.9),max(bo,re)*.9);nS=normalize(vec3(nt.x,nt.z,nt.y));mo=max(mo,film);}
   else nS=normalize(vec3(nt.x,nt.z,nt.y));
   normal=normalize(mix(normal,pbView(nS),.7*(1.-steep)*(1.-.85*lam)*(1.-.4*mo)));}
  `,
  bld: `
  {vec2 eu=uq/2.4;vec3 ce=texture2D(tEc,eu).rgb;float k=solid;
   diffuseColor.rgb*=mix(1.,clamp(pbL(ce)/pbL(${av('E')}),.6,1.25),k);
   vec3 nt=pbT(tEn,eu);vec3 nw=normalize(tg*nt.x+vec3(0.,1.,0.)*nt.y+vWN*nt.z);normal=normalize(mix(normal,pbView(nw),k*.9));
   roughnessFactor=mix(roughnessFactor,.78+.2*texture2D(tEn,eu).b,k);
   // desgaste: pintura gastada y sombreada por zonas, chorreo bajo ventanas y cornisa, zócalo con polvo del desierto
   float sd=fract(vInfo.y*7.31+floor(vInfo.x*3.));float cm=pbL(texture2D(tMc,uq/7.3+sd*3.).rgb)/pbL(${av('M')});
   float age=mix(.25,.95,sd);diffuseColor.rgb*=mix(1.,clamp(cm,.5,1.25),k*age*.6);
   float str=sbN(vec2(uq.x*5.+sd*9.,uq.y*.35)),un=step(abs(fq.x-.5),.34)*smoothstep(.0,.28,fq.y)*step(fq.y,.27);
   diffuseColor.rgb*=1.-k*(.34*age*smoothstep(.45,.85,str)*(un*.9+smoothstep(2.4,.2,topd)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.33,.25),k*.38*age*smoothstep(1.1,.0,hy+.5*sbN(uq*1.4)));
   // torres: tres composiciones (franjas de vidrio, paños verticales, antepechos de color) para que no sean todas la misma grilla
   {float tw=com*step(24.,vInfo.y-vInfo.x)*wall*upper,v=fract(sd*5.7),op=1.-win;
    float band=step(.24,fq.y)*step(fq.y,.9),col=step(.14,fq.x)*step(fq.x,.86),mu=step(.03,fq.x)*step(fq.x,.97);
    float gz=tw*op*(v<.36?band*mu:v<.7?col*step(.06,fq.y):0.);vec3 gc=mix(vec3(.05,.07,.085),vec3(.13,.17,.19),hq(cl+3.))*(.8+.4*step(.5,fract(sd*31.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,gc,gz*.92);roughnessFactor=mix(roughnessFactor,.12,gz);metalnessFactor=mix(metalnessFactor,.5,gz);
    if(v>=.7)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.20,.15),vec3(.42,.45,.46),step(.85,v)),tw*op*step(fq.y,.24)*.8);
    float cor=smoothstep(.0,.6,topd-.2);diffuseColor.rgb*=mix(1.,.86+.14*cor,tw);}
   // muros distintos según el edificio (15.3): estuco, tabla horizontal, zinc acanalado o bloque pintado, con relieve
   {float bajo=step(vInfo.y-vInfo.x,11.),mt=fract(sd*17.3)*bajo,q=k*wall,dn=length(vViewPosition),cerca=1.-smoothstep(45.,110.,dn);vec3 up=vec3(0.,1.,0.);
    if(mt>.62&&mt<.84){float y=uq.y/.19,fy=fract(y),w=fwidth(y),a=1.-smoothstep(.25,.7,w);diffuseColor.rgb*=1.-q*a*.42*(1.-smoothstep(0.,.16,fy));diffuseColor.rgb*=1.+q*.1*(sbN(vec2(floor(y)*3.1,floor(uq.x/2.9)))-.5);normal=normalize(normal+pbView(-up)*.22*q*a*(1.-fy));}
    else if(mt>=.84){float x=uq.x/.2,w=fwidth(x),a=1.-smoothstep(.2,.6,w),c=cos(x*6.2832);normal=normalize(normal+pbView(tg)*.75*q*a*sin(x*6.2832));diffuseColor.rgb*=1.-q*a*.16*(.5-.5*c);float ox=smoothstep(.55,.85,sbN(vec2(uq.x*.8,uq.y*.25)+sd*7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.13,.07),q*ox*.45);roughnessFactor=mix(roughnessFactor,.5,q*(1.-ox));}
    else if(mt>.46){vec2 b=vec2(uq.x/.4,uq.y/.2);b.x+=.5*mod(floor(b.y),2.);vec2 fb=fract(b);float w=max(fwidth(b.x),fwidth(b.y)),a=1.-smoothstep(.25,.8,w);float j=1.-smoothstep(.03,.09,min(min(fb.x,1.-fb.x)*2.,min(fb.y,1.-fb.y)));diffuseColor.rgb*=1.-q*a*.24*j;diffuseColor.rgb*=1.+q*a*.1*(sbN(floor(b)*1.7)-.5);}
    // cinta entre pisos y remate superior: canto iluminado arriba y sombra debajo
    float ci=smoothstep(.05,.03,abs(fq.y-.045))*upper*wall*(1.-win)*cerca;normal=normalize(normal+pbView(up)*.5*ci*step(.045,fq.y));diffuseColor.rgb*=1.-.35*wall*upper*(1.-win)*smoothstep(.05,.0,1.-fq.y);
    diffuseColor.rgb*=1.-.4*k*smoothstep(.95,.55,topd)*step(.55,topd);}
   // de lejos la grilla de ventanas se funde con el muro en vez de titilar
   float fw=smoothstep(.12,.42,fwidth(uq.y)/3.3)*win;diffuseColor.rgb=mix(diffuseColor.rgb,bc0*.42,fw*.6);}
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
{ const S = window.SB_MAT.seaU || {}; U.wZ = S.zen || { value: new THREE.Color(0) }; for (const k of ['tEsp', 'eVP', 'eOn']) U[k] = S[k] || { value: 0 }; }
U.wT = (window.SB_MAT.seaU || {}).t || { value: 0 }; U.wH = (window.SB_MAT.seaU || {}).hor || { value: new THREE.Color(0) };
if (P.ok) {
  const M = window.SB_MAT;
  inject(M.road, 'road'); inject(M.slab, 'slab'); inject(M.slab2, 'slab'); inject(M.terrain, 'terrain');
  if (SB.Q !== 'baja') for (const b of M.bld) if (b.isMeshStandardMaterial) inject(b, 'bld');
}
try { const SU = window.SB_MAT.seaU; if (SU) { SU.wN.value = await load('tex/agua_n.webp', false); SU.wOn.value = 1; } } catch (e) { console.warn('pbr: agua', e); }
SB.pbr = P;
