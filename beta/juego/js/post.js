// STYLE.BOLT: Iquique · post.js 1.5 (beta 15.7) · OCLUSIÓN DE CONTACTO Y REVELADO DE COLOR
// ContactAO: sombra suave donde los objetos se tocan (pie de muros, bajo autos y personas). Usa la profundidad que el
// render ya produjo, a media resolución, sin volver a dibujar la escena: por eso también funciona en celular.
// FilmPass: nitidez, viñeta, curva AgX con contraste de película y paso a sRGB, todo en una sola pasada.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
const DEPTH = `uniform highp sampler2D tD;uniform vec2 nf;float lz(vec2 u){float d=texture2D(tD,u).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`;

// 1.3 (beta 15.6): quita los valores imposibles (sin valor o infinitos) antes de que el desenfoque los reparta por la pantalla
const SAN = `bool sbMal(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return any(equal(b,uvec3(0x7f800000u)));}
vec3 sbS(vec3 c){return sbMal(c)?vec3(0.):clamp(c,vec3(0.),vec3(300.));}
`;
export function limpiaBrillo(bloom) {
  const m = bloom.materialHighPassFilter; m.fragmentShader = SAN + m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = min( sbS( texel.rgb ), vec3( 24. ) );'); m.needsUpdate = true;
  for (const b of bloom.separableBlurMaterials) { b.fragmentShader = SAN + b.fragmentShader.replace('gl_FragColor = vec4(diffuseSum/weightSum, 1.0);', 'gl_FragColor = vec4(sbS(diffuseSum/weightSum), 1.0);'); b.needsUpdate = true; }
}
// 15.9.1: la escena se dibuja siempre en el segundo búfer; el otro solo recibe efectos y no necesita profundidad ni suavizado (≈80 MB menos en iPhone)
export function depthFor(composer) { composer.renderTarget1.depthBuffer = false; composer.renderTarget1.samples = 0; for (const rt of [composer.renderTarget2]) { const d = new THREE.DepthTexture(rt.width, rt.height); d.type = THREE.UnsignedIntType; d.minFilter = d.magFilter = THREE.NearestFilter; rt.depthTexture = d; } }

// EspejoPass (beta 15.7): guarda una copia chica de la imagen con la distancia de cada punto; la arena mojada la usa en el cuadro siguiente
export class EspejoPass extends Pass {
  constructor(camera, u) { super(); this.needsSwap = false; this.camera = camera; this.u = u; this.enabled = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.m = mk({ tC: { value: null }, tD: { value: null }, nf: { value: new THREE.Vector2() } }, `varying vec2 vUv;uniform sampler2D tC;${DEPTH}${SAN}
void main(){gl_FragColor=vec4(sbS(texture2D(tC,vUv).rgb),min(lz(vUv),6e4));}`); this.q = new FullScreenQuad(this.m); }
  setSize(w, h) { const k = Math.min(.5, 900 / w); this.rt.setSize(Math.max(4, Math.round(w * k)), Math.max(4, Math.round(h * k))); }
  render(r, wb, rb) { const c = this.camera, u = this.m.uniforms, e = this.u; u.tC.value = rb.texture; u.tD.value = rb.depthTexture; u.nf.value.set(c.near, c.far);
    const old = r.getRenderTarget(); r.setRenderTarget(this.rt); this.q.render(r); r.setRenderTarget(old);
    e.tEsp.value = this.rt.texture; e.eVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); e.eOn.value = 1; }
}

export class ContactAO extends Pass {
  constructor(camera, touch) {
    super(); this.camera = camera; this.k = touch ? .5 : .6;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, depthBuffer: false });
    this.rt2 = this.rt.clone();
    this.ao = mk({ tD: { value: null }, nf: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv;uniform vec2 pr,px;${DEPTH}
vec3 P(vec2 u,float z){return vec3((u*2.-1.)*pr*z,-z);}
void main(){float z=lz(vUv);if(z>140.){gl_FragColor=vec4(1.);return;}
 vec3 p=P(vUv,z);
 float zr=lz(vUv+vec2(px.x,0.)),zl=lz(vUv-vec2(px.x,0.)),zu=lz(vUv+vec2(0.,px.y)),zd=lz(vUv-vec2(0.,px.y));
 vec3 dx=abs(zr-z)<abs(zl-z)?P(vUv+vec2(px.x,0.),zr)-p:p-P(vUv-vec2(px.x,0.),zl);
 vec3 dy=abs(zu-z)<abs(zd-z)?P(vUv+vec2(0.,px.y),zu)-p:p-P(vUv-vec2(0.,px.y),zd);
 vec3 n=cross(dx,dy);n/=max(length(n),1e-9);
 float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),occ=0.;
 const int N=${touch ? 9 : 14};
 for(int i=0;i<N;i++){float t=(float(i)+.5)/float(N),R=mix(.12,2.1,t*t),an=a+float(i)*2.39996;
  vec2 o=vec2(cos(an),sin(an))*R/(z*pr);o=clamp(o,-.22,.22);vec2 u=vUv+o;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;
  vec3 v=P(u,lz(u))-p;float l=length(v)+1e-4;occ+=max(0.,dot(n,v)/l-.09-.0012*z)*smoothstep(R*3.+.25,R*.8,l);}
 occ=1.-occ/float(N)*2.5;gl_FragColor=vec4(vec3(mix(clamp(occ,0.,1.),1.,smoothstep(70.,140.,z))),1.);}`);
    this.blur = mk({ tA: { value: null }, tD: { value: null }, nf: this.ao.uniforms.nf, px: { value: new THREE.Vector2() } }, `varying vec2 vUv;uniform sampler2D tA;uniform vec2 px;${DEPTH}
void main(){float z=lz(vUv),s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=vUv+(vec2(float(x),float(y))+.5)*px;float q=max(0.,1.-abs(lz(u)-z)/(.05*z+.05))+1e-3;s+=texture2D(tA,u).r*q;w+=q;}gl_FragColor=vec4(vec3(s/w),1.);}`);
    // la oclusión solo oscurece la luz ambiente: lo que está a pleno sol la recibe a medias. Tinte cálido, no negro.
    this.mix = mk({ pc: { value: new THREE.Vector2() }, tC: { value: null }, tA: { value: null }, amt: { value: .95 } }, `varying vec2 vUv;uniform sampler2D tC,tA;uniform float amt;uniform vec2 pc;
${SAN}void main(){vec4 c=texture2D(tC,vUv);c.rgb=sbS(c.rgb);
 // punto encendido suelto: no puede ser mucho más claro que sus vecinos
 {vec3 m=max(max(sbS(texture2D(tC,vUv+vec2(pc.x,0.)).rgb),sbS(texture2D(tC,vUv-vec2(pc.x,0.)).rgb)),max(sbS(texture2D(tC,vUv+vec2(0.,pc.y)).rgb),sbS(texture2D(tC,vUv-vec2(0.,pc.y)).rgb)));c.rgb=min(c.rgb,m*1.8+.06);}
 float a=texture2D(tA,vUv).r,l=dot(c.rgb,vec3(.2126,.7152,.0722));a=mix(1.,a,amt*mix(1.,.55,smoothstep(.25,1.1,l)));gl_FragColor=vec4(c.rgb*mix(vec3(a),vec3(a*.98+.02,a,a),.5)*1.,c.a);}`);
    this.q = new FullScreenQuad();
  }
  setSize(w, h) { const W = Math.max(2, Math.round(w * this.k)), H = Math.max(2, Math.round(h * this.k)); this.mix.uniforms.pc.value.set(1 / w, 1 / h); this.rt.setSize(W, H); this.rt2.setSize(W, H); this.ao.uniforms.px.value.set(1 / W, 1 / H); this.blur.uniforms.px.value.set(1 / W, 1 / H); }
  draw(r, m, t) { this.q.material = m; r.setRenderTarget(t); this.q.render(r); }
  render(r, wb, rb) {
    const c = this.camera, t = Math.tan(c.fov * Math.PI / 360) / c.zoom, U = this.ao.uniforms, D = rb.depthTexture;
    U.nf.value.set(c.near, c.far); U.pr.value.set(t * c.aspect, t); U.tD.value = D; this.draw(r, this.ao, this.rt);
    this.blur.uniforms.tA.value = this.rt.texture; this.blur.uniforms.tD.value = D; this.draw(r, this.blur, this.rt2);
    this.mix.uniforms.tC.value = rb.texture; this.mix.uniforms.tA.value = this.rt2.texture; this.draw(r, this.mix, this.renderToScreen ? null : wb);
  }
}

export class FilmPass extends Pass {
  constructor() {
    super(); this.uniforms = { tDiffuse: { value: null }, vig: { value: .22 }, sat: { value: 1.2 }, con: { value: 1.28 }, exp: { value: 1 }, blc: { value: 0 }, shp: { value: .18 }, px: { value: new THREE.Vector2() } };
    this.m = mk(this.uniforms, `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float vig,sat,con,exp,shp,blc;uniform vec2 px;
${SAN}vec3 agx(vec3 c){
 const mat3 A=mat3(vec3(.6274,.0691,.0164),vec3(.3293,.9195,.0880),vec3(.0433,.0113,.8956)),B=mat3(vec3(1.6605,-.1246,-.0182),vec3(-.5876,1.1329,-.1006),vec3(-.0728,-.0083,1.1187));
 const mat3 I=mat3(vec3(.856627153315983,.137318972929847,.11189821299995),vec3(.0951212405381588,.761241990602591,.0767994186031903),vec3(.0482516061458583,.101439036467562,.811302368396859));
 const mat3 O=mat3(vec3(1.1271005818144368,-.1413297634984383,-.14132976349843826),vec3(-.11060664309660323,1.157823702216272,-.11060664309660294),vec3(-.016493938717834573,-.016493938717834257,1.2519364065950405));
 c=I*(A*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);
 vec3 x=c*c,y=x*x;c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;
 c=pow(max(c,0.),vec3(con));float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),l+sat*(c-l));
 c=O*c;c=pow(max(c,0.),vec3(2.2));return clamp(B*c,0.,1.);}
void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb=sbS(c.rgb);
 vec3 a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb,b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb,d=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb,e=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;
 a=sbS(a);b=sbS(b);d=sbS(d);e=sbS(e);
 vec3 mn=min(min(a,b),min(min(d,e),c.rgb)),mx=max(max(a,b),max(max(d,e),c.rgb));c.rgb=clamp(c.rgb+(c.rgb-(a+b+d+e)*.25)*shp,mn,mx);
 vec2 q=vUv-.5;c.rgb*=exp*(1.-vig*dot(q,q)*2.2);
 vec3 o=agx(c.rgb);o=mix(o*12.92,1.055*pow(max(o,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,o));
 // blancos limpios (beta 15.4): AgX deja el blanco al sol en gris; se estira la parte alta con hombro suave, sin quemar
 vec3 w=o*1.3;w=1.045*w/pow(1.+w*w*w*w*w,vec3(.2));float l=dot(o,vec3(.2126,.7152,.0722));w=mix(o,w,smoothstep(.12,.6,l)*.75+.25);
 gl_FragColor=vec4(mix(o,w,blc),1.);}`);
    this.q = new FullScreenQuad(this.m);
  }
  render(r, wb, rb) { this.uniforms.tDiffuse.value = rb.texture; this.uniforms.exp.value = r.toneMappingExposure; r.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(r); }
}

// 1.1 (beta 15.3) · SALIDA A LA RESOLUCIÓN DE LA PANTALLA
// El 3D se puede calcular con menos píxeles que los de la pantalla; antes el navegador lo estiraba y se veía pixelado.
// Este paso reconstruye los bordes siguiendo su dirección (adaptación de FSR 1, EASU, de AMD, licencia MIT) y da nitidez al final.
export class SalidaPass extends Pass {
  constructor() {
    super(); this.uniforms = { tDiffuse: { value: null }, nit: { value: .35 } };
    this.m = mk(this.uniforms, `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float nit;
float lu(vec3 c){return c.g+.5*(c.r+c.b);}
void tap(inout vec3 aC,inout float aW,vec2 off,vec2 dir,vec2 len,float lob,float clp,vec3 c){vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len;float d=min(dot(v,v),clp),b=.4*d-1.,a=lob*d-1.;b*=b;a*=a;b=1.5625*b-.5625;float w=b*a;aC+=c*w;aW+=w;}
void dirL(inout vec2 dir,inout float len,float w,float A,float B,float C,float D,float E){float x=D-B,y=E-A,l=clamp(abs(x)/max(max(abs(D-C),abs(C-B)),1e-4),0.,1.),k=clamp(abs(y)/max(max(abs(E-C),abs(C-A)),1e-4),0.,1.);dir+=vec2(x,y)*w;len+=(l*l+k*k)*w;}
vec3 T(ivec2 p,ivec2 s){return texelFetch(tDiffuse,clamp(p,ivec2(0),s-1),0).rgb;}
void main(){ivec2 s=textureSize(tDiffuse,0);vec2 pp=vUv*vec2(s)-.5,fp=floor(pp);pp-=fp;ivec2 q=ivec2(fp);
 vec3 b=T(q+ivec2(0,-1),s),c=T(q+ivec2(1,-1),s),e=T(q+ivec2(-1,0),s),f=T(q,s),g=T(q+ivec2(1,0),s),h=T(q+ivec2(2,0),s),i=T(q+ivec2(-1,1),s),j=T(q+ivec2(0,1),s),k=T(q+ivec2(1,1),s),l=T(q+ivec2(2,1),s),n=T(q+ivec2(0,2),s),o=T(q+ivec2(1,2),s);
 float bL=lu(b),cL=lu(c),eL=lu(e),fL=lu(f),gL=lu(g),hL=lu(h),iL=lu(i),jL=lu(j),kL=lu(k),lL=lu(l),nL=lu(n),oL=lu(o);
 vec2 dir=vec2(0.);float len=0.;
 dirL(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);dirL(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);dirL(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);dirL(dir,len,pp.x*pp.y,gL,jL,kL,lL,oL);
 float r=dot(dir,dir);if(r<3e-5)dir=vec2(1.,0.);else dir*=inversesqrt(r);
 len*=.5;len*=len;float st=1./max(abs(dir.x),abs(dir.y));vec2 l2=vec2(1.+(st-1.)*len,1.-.5*len);float lob=.5-.29*len,clp=1./lob;
 vec3 aC=vec3(0.);float aW=0.;
 tap(aC,aW,vec2(0.,-1.)-pp,dir,l2,lob,clp,b);tap(aC,aW,vec2(1.,-1.)-pp,dir,l2,lob,clp,c);tap(aC,aW,vec2(-1.,1.)-pp,dir,l2,lob,clp,i);tap(aC,aW,vec2(0.,1.)-pp,dir,l2,lob,clp,j);
 tap(aC,aW,-pp,dir,l2,lob,clp,f);tap(aC,aW,vec2(-1.,0.)-pp,dir,l2,lob,clp,e);tap(aC,aW,vec2(1.,1.)-pp,dir,l2,lob,clp,k);tap(aC,aW,vec2(2.,1.)-pp,dir,l2,lob,clp,l);
 tap(aC,aW,vec2(2.,0.)-pp,dir,l2,lob,clp,h);tap(aC,aW,vec2(1.,0.)-pp,dir,l2,lob,clp,g);tap(aC,aW,vec2(1.,2.)-pp,dir,l2,lob,clp,o);tap(aC,aW,vec2(0.,2.)-pp,dir,l2,lob,clp,n);
 vec3 mn=min(min(f,g),min(j,k)),mx=max(max(f,g),max(j,k)),x=clamp(aC/aW,mn,mx);
 // nitidez con tope local: realza sin dejar halos
 vec3 m=(b+c+e+h+i+l+n+o)*.0625+(f+g+j+k)*.125;x=clamp(x+(x-m)*nit,mn-(mx-mn)*.08,mx+(mx-mn)*.08);
 gl_FragColor=vec4(clamp(x,0.,1.),1.);}`);
    this.q = new FullScreenQuad(this.m);
  }
  render(r, wb, rb) { this.uniforms.tDiffuse.value = rb.texture; r.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(r); }
}
