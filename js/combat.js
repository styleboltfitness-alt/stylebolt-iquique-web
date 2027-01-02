// STYLE.BOLT: Iquique · combat.js 3.7 (beta 15.13: movimientos capturados; beta 14: los golpes llegan y tocan, reacción del jugador; beta 12: FOCO) · combate, 7 patadas, combos, reacciones, armas e inventario
// Combate cuerpo a cuerpo (golpes, patadas, combinaciones, bloqueo), rivales callejeros ficticios,
// inventario con armas de juego (bastón, nunchaku, bate, marcadora de paintball y táser) y tienda.
// Sin violencia gráfica: los rivales quedan K.O., se levantan y se rinden. Los peatones nunca son objetivo.
const ready=()=>new Promise(r=>{if(window.SB)return r(window.SB);addEventListener('sb-ready',()=>r(window.SB),{once:true})});
const SB=await ready();
const {THREE,scene,player:P,camera}=SB;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rr=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const sm=t=>t*t*(3-2*t);
const now=()=>performance.now()/1000;

/* ---------- progreso compartido (se guarda con la partida) ---------- */
function stats(){if(!P.stats)P.stats={};const S=P.stats;
  S.inv=S.inv||{fists:true};S.ammo=S.ammo||{paint:0,taser:0};S.xp=S.xp||0;S.str=S.str||0;S.tec=S.tec||0;S.res=S.res||0;S.wins=S.wins||0;S.sel=S.sel||'fists';return S}
stats();
function addXP(n,label){const S=stats();S.xp+=n;toast('+'+n+' XP'+(label?' · '+label:''))}
function pay(n){SB.MIS.money+=n;try{localStorage.setItem('sb_money',SB.MIS.money)}catch(_){}const m=document.getElementById('money');if(m)m.textContent='$'+SB.MIS.money.toLocaleString('es-CL')}

/* ---------- materiales y figura humana articulada ---------- */
const MC=new Map();const mat=c=>{if(!MC.has(c))MC.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.7,metalness:0}));return MC.get(c)};
const cap=(r,l,c)=>new THREE.Mesh(new THREE.CapsuleGeometry(r,l,4,10),mat(c));
const sph=(r,c)=>new THREE.Mesh(new THREE.SphereGeometry(r,14,10),mat(c));
const bx=(w,h,d,c)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));
function at(m,x,y,z,sx=1,sy=1,sz=1){m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;return m}
// o: {skin,top,bottom,shoe,hair,belt,gi}
function buildFighter(o){const G=()=>new THREE.Group();const root=G(),hips=G();hips.position.y=1;root.add(hips);
  hips.add(at(sph(.16,o.bottom),0,-.02,0,1.05,.75,.75));if(o.belt)hips.add(at(bx(.34,.05,.22,o.belt),0,.08,0));
  const spine=G();spine.position.y=.06;hips.add(spine);
  spine.add(at(cap(.17,.26,o.top),0,.3,0,1.15,1,.7),at(sph(.075,o.top),-.22,.48,0),at(sph(.075,o.top),.22,.48,0),at(cap(.055,.08,o.skin),0,.6,0));
  if(o.gi)spine.add(at(bx(.05,.4,.02,0xe8e8e8),.06,.32,.12),at(bx(.05,.4,.02,0xe8e8e8),-.06,.32,.12));
  const head=G();head.position.y=.68;spine.add(head);
  head.add(at(sph(.105,o.skin),0,.1,0,.92,1.12,1.02),at(sph(.11,o.hair),0,.15,-.01,.97,.62,1.03),at(sph(.02,0x1a1410),-.035,.11,.092),at(sph(.02,0x1a1410),.035,.11,.092),at(sph(.02,o.skin),0,.075,.1));
  const arm=sg=>{const sh=G();sh.position.set(sg*.24,.47,0);spine.add(sh);sh.add(at(cap(.05,.2,o.gi?o.top:o.skin),0,-.15,0));const el=G();el.position.y=-.31;sh.add(el);
    el.add(at(cap(.045,.18,o.skin),0,-.13,0),at(sph(.055,o.glove||o.skin),0,-.3,.01,1,1.1,1));return{sh,el}};
  const leg=sg=>{const th=G();th.position.set(sg*.1,-.05,0);hips.add(th);th.add(at(cap(.08,.28,o.bottom),0,-.22,0));const kn=G();kn.position.y=-.45;th.add(kn);
    kn.add(at(cap(.065,.28,o.gi?o.bottom:o.skin),0,-.19,0));const ft=G();ft.position.y=-.43;kn.add(ft);ft.add(at(bx(.11,.08,.26,o.shoe),0,-.03,.05));return{th,kn,ft}};
  const F={root,hips,spine,head,aL:arm(-1),aR:arm(1),lL:leg(-1),lR:leg(1),ph:0};root.rotation.order='YXZ';scene.add(root);
  // humano realista (js/human.js) sobre el mismo rig
  const fem=o.sex?o.sex==='f':o.gi&&!o._gang&&o.top>0x404040?Math.random()<.4:(!o.gi&&!o._gang&&o.glove===undefined&&Math.random()<.45);
  F.look={sex:fem?'f':'m',skin:2,skinHex:o.skin,hairHex:o.hair,hairC:0,hair:fem?pick(['cola','moño','largo','corto']):pick(o._gang?['rapado','degradado']:['degradado','rapado','corto','rulos']),beard:Math.random()<.4?1:0,
    top:o.gi?'poleron':fem?pick(['polera','top','musculosa']):pick(['polera','musculosa','polera']),topHex:o.top,topC:0,bottom:o.gi?'buzo':fem?pick(['calza','short','buzo']):pick(['short','buzo']),botHex:o.bottom,botC:0,shoeHex:o.shoe,shoeC:0,barefoot:!!o.gi,gi:o.gi?(o.top<0x404040?'profe':'alumno'):undefined,gloveHex:o.glove};
  F.opt={noLogo:true,noShadow:SB.TOUCH};(window.SB_RIGS||(window.SB_RIGS=[])).push(F);return F}

/* ---------- poses: guardia, golpes, patadas, armas, reacción y K.O. ---------- */
const ATK={
  jab:{d:.34,hit:.38,range:1.35,dmg:7,kind:'p',re:'head',tn:'Jab'},cross:{d:.42,hit:.42,range:1.45,dmg:10,kind:'p',re:'head',tn:'Recto'},hook:{d:.46,hit:.45,range:1.25,dmg:13,kind:'p',re:'head',tn:'Gancho'},
  front:{d:.62,hit:.45,range:1.7,dmg:12,kind:'k',re:'body',push:1.4,tn:'Patada frontal'},round:{d:.7,hit:.5,range:1.6,dmg:17,kind:'k',re:'head',tn:'Patada circular'},
  upper:{d:.54,hit:.5,range:1.2,dmg:16,kind:'p',kd:1,re:'head',tn:'Uppercut'},spin:{d:.8,hit:.6,range:1.95,dmg:25,kind:'k',kd:1,re:'head',tn:'Patada giratoria de gancho'},knee:{d:.68,hit:.42,range:1.9,dmg:22,kind:'k',kd:1,re:'body',tn:'Rodillazo volador'},
  side:{d:.7,hit:.52,range:1.9,dmg:18,kind:'k',re:'body',push:2.6,tn:'Patada lateral'},
  back:{d:.72,hit:.56,range:1.95,dmg:22,kind:'k',kd:1,re:'body',push:2.4,tn:'Patada hacia atrás'},
  axe:{d:.84,hit:.63,range:1.65,dmg:24,kind:'k',kd:1,re:'down',gb:1,tn:'Patada descendente'},
  low:{d:.5,hit:.5,range:1.5,dmg:10,kind:'k',re:'leg',ub:1,tn:'Patada baja'},
  staff:{d:.55,hit:.45,range:2.2,dmg:16,kind:'w',re:'head',tn:'Bastón'},nunchaku:{d:.4,hit:.45,range:1.7,dmg:13,kind:'w',re:'head',tn:'Nunchaku'},bat:{d:.6,hit:.45,range:1.9,dmg:19,kind:'w',re:'body',tn:'Bate'}};
const ph=(u,a,b)=>sm(clamp((u-a)/(b-a),0,1));
// distancia (centro a centro) a la que el puño o el pie de verdad llega: durante el golpe se da el paso que falta (beta 14)
const REACH={jab:.86,cross:.92,hook:.9,upper:.76,front:1.06,round:1.04,spin:1.04,side:1.18,back:1.18,axe:.98,low:1.12,knee:.82,staff:1.5,bat:1.25,nunchaku:1.15};
function closeIn(o,a,x,z,dt){const r=REACH[a.name];if(!r||a.hit)return;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||1,g=d-r;if(g>1.5)return;const rem=(ATK[a.name].hit-a.u)*ATK[a.name].d,st=Math.sign(g)*Math.min(Math.abs(g),g>0?Math.min(dt*9,g*dt/Math.max(rem,dt)):dt*1.6); // 3.7: el paso llega justo cuando llega el golpe
  if(g<-.02&&ATK[a.name].kind!=='k')return;o.x+=dx/d*st;o.z+=dz/d*st;SB.collide(o,.32)}
const _hp=new THREE.Vector3();
// punto real de contacto: puño, pie o rodilla de quien golpea
function strikePoint(F,n){const k=ATK[n]?.kind;if(n==='knee')F.lR.kn.getWorldPosition(_hp);else if(k==='k')F.lR.ft.getWorldPosition(_hp);else{const A=(n==='jab'||n==='hook'||(n==='upper'&&window.SBP&&SBP.on(F)))?F.aL:F.aR;A.el.updateWorldMatrix(true,false);_hp.set(0,k==='w'?-.8:-.33,0).applyMatrix4(A.el.matrixWorld)}return _hp}
const env=u=>u<.36?sm(u/.36):u<.6?1:1-sm((u-.6)/.4);
// aplica la pose de combate sobre una figura (Goku o rival). a = {name,u} ataque en curso, g = guardia 0..1
function poseCombat(F,g,a,block,re,rk,rs){const L=F.aL,R=F.aR,cap=window.SBP&&SBP.on(F);F.fist=Math.max(g,a&&a.name!=='dodge'?1:0);
  if(cap)SBP.pose(F,g,a,block,a&&ATK[a.name]?.hit,re,rk,rs); // 3.7: movimientos capturados (js/pelea.js); lo de abajo queda para el cuerpo clásico y las armas
  else if(g>0){L.sh.rotation.x=lerp(L.sh.rotation.x,-1.15,g);L.el.rotation.x=lerp(L.el.rotation.x,-2.1,g);L.sh.rotation.z=lerp(L.sh.rotation.z,-.3,g);
    R.sh.rotation.x=lerp(R.sh.rotation.x,-.95,g);R.el.rotation.x=lerp(R.el.rotation.x,-2.2,g);R.sh.rotation.z=lerp(R.sh.rotation.z,.3,g);F.spine.rotation.y+=.28*g}
  if(block){L.sh.rotation.x=-1.6;L.el.rotation.x=-2.4;R.sh.rotation.x=-1.5;R.el.rotation.x=-2.4;L.sh.rotation.z=-.05;R.sh.rotation.z=.05;F.head.rotation.x=.25}
  if(!a||(cap&&SBP.tiene(a.name)))return;const e=env(a.u);
  switch(a.name){
    case'jab':L.sh.rotation.x=lerp(-1.15,-1.86,e);L.el.rotation.x=lerp(-2.1,-.1,e);L.sh.rotation.z=lerp(-.3,.12,e);F.spine.rotation.y=lerp(.28,-.3,e);F.spine.rotation.x+=.12*e;F.lL.th.rotation.x-=.22*e;F.lR.th.rotation.x+=.16*e;break;
    case'cross':R.sh.rotation.x=lerp(-.95,-1.86,e);R.el.rotation.x=lerp(-2.2,-.1,e);R.sh.rotation.z=lerp(.3,-.14,e);F.spine.rotation.y=lerp(.28,-.62,e);F.spine.rotation.x+=.16*e;F.hips.rotation.y=-.34*e;F.lR.th.rotation.x+=.2*e;F.lR.kn.rotation.x+=.3*e;F.lR.ft.rotation.x=.35*e;break;
    case'hook':L.sh.rotation.x=-1.45;L.sh.rotation.z=lerp(-.3,-1.25,e);L.el.rotation.x=-1.6;F.spine.rotation.y=lerp(.4,-.75,e);break;
    case'front':{const ch=a.u<.4?sm(a.u/.4):1;F.lR.th.rotation.x=-1.55*e;F.lR.kn.rotation.x=a.u<.35?1.9*ch:lerp(1.9,.08,sm(clamp((a.u-.35)/.15,0,1)))*(e>.05?1:0);F.spine.rotation.x=-.2*e;break}
    case'round':F.hips.rotation.y=-1.1*e;F.hips.rotation.z=.5*e;F.lR.th.rotation.x=-1.2*e;F.lR.th.rotation.z=1.5*e;F.lR.kn.rotation.x=a.u<.4?1.6*sm(a.u/.4):lerp(1.6,.1,sm(clamp((a.u-.4)/.15,0,1)));F.spine.rotation.z=-.55*e;break;
    case'upper':{const d=a.u<.35?sm(a.u/.35):1;R.sh.rotation.x=lerp(-.5,-2.7,e*(a.u>.3?1:0))+(-.3*d*(a.u<=.3?1:0));R.el.rotation.x=lerp(-2.3,-1.2,e);R.sh.rotation.z=lerp(.3,.05,e);F.hips.position.y-=.12*(a.u<.35?d:1-e);F.spine.rotation.x=lerp(.25,-.3,e);F.spine.rotation.y=lerp(.2,-.45,e);F.lL.kn.rotation.x+=.4*(1-e);F.lR.kn.rotation.x+=.4*(1-e);break}
    case'spin':{F.hips.rotation.y=Math.PI*(1.5*ph(a.u,0,.6)+.5*ph(a.u,.66,1));const ext=a.u>.35&&a.u<.8?sm(clamp((a.u-.35)/.15,0,1))*(1-sm(clamp((a.u-.7)/.1,0,1))):0;const hk=ph(a.u,.56,.68);
      F.lR.th.rotation.x=-1.05*ext;F.lR.th.rotation.z=1.35*ext;F.lR.kn.rotation.x=ext>0?lerp(lerp(1.4,.05,ext),1.6,hk):0;F.spine.rotation.z=-.45*ext;F.lL.kn.rotation.x+=.25;L.sh.rotation.z=-.9*ext;R.sh.rotation.z=.9*ext;F.head.rotation.y=1.1*ext;break}
    case'side':{const tu=ph(a.u,0,.22)*(1-ph(a.u,.8,1)),ch=ph(a.u,.04,.3),ex=ph(a.u,.34,.5)*(1-ph(a.u,.62,.86));
      F.hips.rotation.y=-1.45*tu;F.lR.th.rotation.z=lerp(.5*ch,1.5,ex);F.lR.th.rotation.x=lerp(-1.35*ch*(1-ph(a.u,.8,1)),-.12,ex);F.lR.kn.rotation.x=lerp(2.25*ch*(1-ph(a.u,.82,1)),.04,ex);
      F.spine.rotation.z=-.55*ex-.1*tu;F.lL.kn.rotation.x+=.18*tu;F.head.rotation.z=.3*ex;R.sh.rotation.z=lerp(R.sh.rotation.z,.9,ex);R.sh.rotation.x=lerp(R.sh.rotation.x,-.3,ex);break}
    case'back':{const tu=ph(a.u,0,.3),bk=ph(a.u,.74,1),ch=ph(a.u,.18,.4),ex=ph(a.u,.44,.58)*(1-ph(a.u,.66,.86));
      F.hips.rotation.y=-Math.PI*tu-Math.PI*bk;F.lR.th.rotation.x=lerp(-1.1*ch*(1-bk),1.35,ex);F.lR.kn.rotation.x=lerp(2.1*ch*(1-bk),.05,ex);
      F.spine.rotation.x=.5*ex+.12*ch*(1-bk);F.head.rotation.y=-1.1*(tu-bk>0?Math.min(1,tu-bk):0);F.head.rotation.x=-.35*ex;F.lL.kn.rotation.x+=.3*ch*(1-bk);F.hips.position.y-=.06*ch*(1-bk);break}
    case'axe':{const ra=ph(a.u,.05,.5),dr=ph(a.u,.55,.68),rc=ph(a.u,.72,1),up=ra*(1-dr);
      F.lR.th.rotation.x=-2.45*up-.35*dr*(1-rc);F.lR.th.rotation.z=.65*Math.sin(Math.PI*ra)*(1-dr);F.lR.kn.rotation.x=.35*(1-ra)*(1-dr)+.08+.5*dr*(1-rc)*0;
      F.spine.rotation.x=-.28*up+.38*dr*(1-rc);F.hips.position.y+=.07*up-.12*dr*(1-rc);F.lL.kn.rotation.x+=.15*up+.55*dr*(1-rc);F.lL.th.rotation.x+=-.25*dr*(1-rc);
      L.sh.rotation.z=lerp(L.sh.rotation.z,-.75,up);R.sh.rotation.z=lerp(R.sh.rotation.z,.6,up);break}
    case'low':{const ch=ph(a.u,0,.3),ex=ph(a.u,.3,.48)*(1-ph(a.u,.6,1)),rc=1-ph(a.u,.6,1);
      F.hips.rotation.y=-.85*ex-.2*ch*rc;F.lR.th.rotation.z=.8*ex;F.lR.th.rotation.x=-.5*ex+.25*ch*(1-ex)*rc;F.lR.kn.rotation.x=lerp(.95*ch*rc,.22,ex);
      F.hips.position.y-=.12*ch*rc;F.lL.kn.rotation.x+=.35*ch*rc;F.spine.rotation.z=-.22*ex;F.spine.rotation.y+=.45*ex;break}
    case'knee':{const j=Math.sin(Math.PI*clamp(a.u/.85,0,1));F.hips.position.y+=.55*j;F.lR.th.rotation.x=-1.7*e;F.lR.kn.rotation.x=2.3*e;F.lL.th.rotation.x=.35*j;F.lL.kn.rotation.x=.9*j;L.sh.rotation.x=lerp(-1.15,-2.2,e);L.el.rotation.x=-1.4;R.sh.rotation.x=lerp(-.95,-2.2,e);R.el.rotation.x=-1.4;F.spine.rotation.x=.3*e;break}
    case'dodge':{const c=Math.sin(Math.PI*a.u);F.hips.position.y-=.35*c;F.spine.rotation.x=.55*c;F.lL.kn.rotation.x+=1.1*c;F.lR.kn.rotation.x+=1.1*c;F.lL.th.rotation.x-=.6*c;F.lR.th.rotation.x-=.3*c;L.sh.rotation.x=-1.3;R.sh.rotation.x=-1.2;L.el.rotation.x=-2.2;R.el.rotation.x=-2.2;F.spine.rotation.z=(a.side||0)*.35*c;break}
    case'staff':case'bat':R.sh.rotation.x=lerp(-2.7,-.7,sm(a.u));R.el.rotation.x=-.25;L.sh.rotation.x=lerp(-2.5,-.9,sm(a.u));L.el.rotation.x=-.6;F.spine.rotation.y=lerp(.5,-.5,sm(a.u));break;
    case'nunchaku':R.sh.rotation.x=-1.3;R.sh.rotation.z=lerp(1.2,-.6,sm(a.u));R.el.rotation.x=-.4;F.spine.rotation.y=lerp(.5,-.5,sm(a.u));break;
    case'shoot':R.sh.rotation.x=-1.57;R.el.rotation.x=-.05;R.sh.rotation.z=0;L.sh.rotation.x=-1.45;L.sh.rotation.z=.35;L.el.rotation.x=-.5;F.spine.rotation.y=-.1;break}}
// 3.5: el mismo paso del protagonista (los pies apoyan de verdad)
function poseWalk(F,sp,dt){SB.animGoku(F,dt,{speed:sp,crouch:0,air:false,turn:0,t:performance.now()/1000,flinch:0})}
function poseStance(F,t,dt,sp=0){poseWalk(F,sp,dt);if(window.SBP&&SBP.on(F))return;F.lL.th.rotation.x+=-.25;F.lR.th.rotation.x+=.2;F.lL.kn.rotation.x+=.25;F.lR.kn.rotation.x+=.25;F.hips.position.y=.96+Math.sin(t*6)*.012;F.lL.th.rotation.z=-.08;F.lR.th.rotation.z=.08}
SB.fighter={buildFighter,poseCombat,poseWalk,poseStance,ATK};

/* ---------- armas: modelos ---------- */
const WEAP={
  fists:{n:'Puños',cat:'Cuerpo a cuerpo',icon:'✊'},
  staff:{n:'Bastón bo',cat:'Cuerpo a cuerpo',icon:'│',how:'Armero del dojo'},
  nunchaku:{n:'Nunchaku',cat:'Cuerpo a cuerpo',icon:'⫘',how:'Dojo nivel 2'},
  bat:{n:'Bate',cat:'Cuerpo a cuerpo',icon:'⟋',how:'Tienda ZOFRI $600',price:600},
  paint:{n:'Marcadora paintball',cat:'Distancia',icon:'●',how:'Tienda ZOFRI $800',price:800,ammo:'paint',add:40},
  taser:{n:'Táser',cat:'Distancia',icon:'ϟ',how:'Tienda ZOFRI $1.500',price:1500,ammo:'taser',add:8}};
const ORDER=['fists','staff','nunchaku','bat','paint','taser'];
function weaponMesh(id){const g=new THREE.Group();
  if(id==='staff')g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,1.8,8),mat(0x8a5a2e)),0,0,0));
  if(id==='bat')g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.045,.022,.85,10),mat(0xc9a36b)),0,-.3,0));
  if(id==='nunchaku'){g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.3,8),mat(0x111111)),0,-.12,0),at(new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.3,8),mat(0x111111)),.12,-.36,.05));g.children[1].rotation.z=.6}
  if(id==='paint'){g.add(at(bx(.07,.4,.1,0x1d1d1d),0,-.12,0),at(sph(.07,0x2fa36b),0,.02,.08),at(new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.25,8),mat(0x333333)),0,-.42,0))}
  if(id==='taser'){g.add(at(bx(.06,.2,.09,0xf2d230),0,-.08,0),at(bx(.05,.06,.04,0x222222),0,-.2,0))}
  return g}
const held={id:null,m:null};
addEventListener("sb-look",()=>{held.id=null;held.m=null});
function equipVisual(){const id=stats().sel;if(held.id===id)return;if(held.m)held.m.parent?.remove(held.m);held.m=null;held.id=id;if(id==='fists'||!SB.nico)return;
  held.m=weaponMesh(id);if(SB.nico.handR){held.m.position.set(0,0,0);SB.nico.handR.add(held.m)}else{held.m.position.set(0,-.34,.03);SB.nico.aR.el.add(held.m)}}

/* ---------- HUD: inventario, mira, botones táctiles ---------- */
const css=document.createElement('style');css.textContent=`
#inv{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);display:none;gap:6px}
#inv .sl{width:52px;height:52px;border-radius:8px;background:rgba(10,12,18,.72);border:2px solid rgba(255,255,255,.18);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 20px/1 sans-serif;position:relative}
#inv .sl small{font:600 10px "Barlow Condensed",sans-serif;opacity:.8;margin-top:3px;white-space:nowrap}
#inv .sl b{position:absolute;left:4px;top:2px;font:700 10px sans-serif;opacity:.6}
#inv .sl.on{border-color:#fff;background:rgba(40,40,46,.9)}#inv .sl.off{opacity:.3}
#inv .sl i{position:absolute;right:3px;bottom:2px;font:700 10px sans-serif;font-style:normal;color:#9fe39f}
#xh{position:fixed;left:50%;top:45%;width:22px;height:22px;margin:-11px;border:2px solid rgba(255,255,255,.85);border-radius:50%;display:none;pointer-events:none}
#xh:after{content:'';position:absolute;left:8px;top:8px;width:2px;height:2px;background:#fff;border-radius:50%}
#ctoast{position:absolute;left:50%;top:max(96px,env(safe-area-inset-top));transform:translateX(-50%);font:700 18px "Barlow Condensed",sans-serif;color:#fff;text-shadow:0 2px 0 #000;opacity:0;transition:opacity .3s;pointer-events:none;white-space:nowrap}
#shop{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(12,12,16,.95);border:2px solid #fff;border-radius:10px;padding:16px 18px;color:#fff;font:500 16px "Barlow Condensed",sans-serif;display:none;min-width:280px;z-index:5}
#shop h3{margin:0 0 8px;font:400 26px Anton,Impact,sans-serif}#shop button{display:block;width:100%;margin:6px 0;padding:10px;background:#222;color:#fff;border:1px solid #555;border-radius:6px;font:600 16px "Barlow Condensed",sans-serif;text-align:left;cursor:pointer;min-height:44px}
#shop button:disabled{opacity:.4}
/* controles táctiles v3.3: botones grandes agrupados para el pulgar derecho (mín. 60 px) */
#touch .tb{font-size:15px}
#touch .tb#bJump{right:max(16px,env(safe-area-inset-right));bottom:96px;width:70px;height:70px}
#touch .tb#bPunch{right:max(98px,calc(env(safe-area-inset-right) + 98px));bottom:16px;width:80px;height:80px;display:none;font-size:16px}
#touch .tb#bKick{right:max(190px,calc(env(safe-area-inset-right) + 190px));bottom:44px;width:80px;height:80px;display:none;font-size:16px}
#touch .tb#bRun{right:max(98px,calc(env(safe-area-inset-right) + 98px));bottom:106px;width:62px;height:62px}
#touch .tb#bBlock{right:max(16px,env(safe-area-inset-right));bottom:176px;width:60px;height:60px;display:none;font-size:13px}
#touch .tb#bDodge{right:max(190px,calc(env(safe-area-inset-right) + 190px));bottom:138px;width:64px;height:64px;display:none;font-size:13px}
#touch .tb#bCar{right:max(16px,env(safe-area-inset-right));bottom:16px;width:66px;height:66px}
#touch .tb#bCrouch{right:max(98px,calc(env(safe-area-inset-right) + 98px));bottom:178px;width:56px;height:56px;font-size:13px}
#touch .tb#bTalk{right:max(270px,calc(env(safe-area-inset-right) + 270px));bottom:140px;width:62px;height:62px;font-size:13px}
#touch .tb#bWeap{right:max(280px,calc(env(safe-area-inset-right) + 280px));bottom:16px;width:58px;height:58px;display:none;font-size:13px}
body.touch #inv{display:none!important}
#touch .tb#bGas{display:none}
/* 15.5: pedales al manejar */
body.driving #touch .tb#bGas{display:flex;right:max(14px,env(safe-area-inset-right));bottom:18px;width:96px;height:96px;font-size:17px;border-color:#fff}
body.driving #touch .tb#bJump{right:max(124px,calc(env(safe-area-inset-right) + 124px));bottom:18px;width:80px;height:80px;font-size:16px}
body.driving #touch .tb#bRun{right:max(124px,calc(env(safe-area-inset-right) + 124px));bottom:112px;width:66px;height:66px;font-size:13px}
body.driving #touch .tb#bCar{right:max(20px,env(safe-area-inset-right));bottom:128px;width:62px;height:62px}
body.driving #touch .tb#bCam{right:max(202px,calc(env(safe-area-inset-right) + 202px));bottom:117px}
html body.hudL.driving #speed{right:calc(env(safe-area-inset-right,0px) + 226px)!important;bottom:22px!important}
html body.hudP.driving #touch .tb#bCam{right:20px;bottom:204px}
html body.hudP.driving #speed{left:16px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 236px)!important}
#touch .tb:active{transform:scale(.93);background:rgba(255,255,255,.35)}
@media (orientation:portrait){#touch .tb#bBlock{bottom:270px}#touch .tb#bDodge{right:max(98px,calc(env(safe-area-inset-right) + 98px));bottom:270px}#touch .tb#bCrouch{right:max(180px,calc(env(safe-area-inset-right) + 180px));bottom:270px}#touch .tb#bTalk{right:max(260px,calc(env(safe-area-inset-right) + 260px));bottom:200px}#touch .tb#bWeap{right:max(16px,env(safe-area-inset-right));bottom:350px}}
#cmbHud{position:absolute;right:max(24px,env(safe-area-inset-right));top:40%;font:700 22px/1 'Barlow Condensed',sans-serif;color:#fff;text-align:right;text-shadow:0 2px 6px #000;opacity:0;transition:opacity .3s,transform .09s;pointer-events:none}
#techHud{position:absolute;left:50%;bottom:24%;transform:translateX(-50%);font:700 24px/1.05 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff;text-align:center;text-shadow:0 2px 8px #000;opacity:0;transition:opacity .35s;pointer-events:none;white-space:nowrap}#techHud small{font-size:15px;opacity:.85}
#cmbHud b{font-size:46px}#cmbHud small{font-size:16px;letter-spacing:.08em}
@media (max-width:700px){#inv .sl{width:40px;height:40px;font-size:15px}#inv .sl small{display:none}}`;
document.head.appendChild(css);
const hud=document.getElementById('hud');
const inv=document.createElement('div');inv.id='inv';hud.appendChild(inv);
const xh=document.createElement('div');xh.id='xh';document.body.appendChild(xh);
const ct=document.createElement('div');ct.id='ctoast';hud.appendChild(ct);
let ctT=0;function toast(t){ct.textContent=t;ct.style.opacity=1;ctT=2.2}
function drawInv(){const S=stats();inv.innerHTML=ORDER.map((id,i)=>{const w=WEAP[id],own=!!S.inv[id],am=w.ammo?S.ammo[w.ammo]:null;
  return `<div class="sl ${S.sel===id?'on':''} ${own?'':'off'}" data-w="${id}" title="${w.n}${own?'':' · '+w.how}"><b>${i+1}</b>${w.icon}<small>${w.n.split(' ')[0]}</small>${am!==null&&own?`<i>${am}</i>`:''}</div>`}).join('');
  inv.querySelectorAll('.sl').forEach(e=>e.onclick=()=>select(e.dataset.w))}
function select(id){const S=stats();if(!S.inv[id]){toast(WEAP[id].n+': '+WEAP[id].how);return}S.sel=id;drawInv();toast(WEAP[id].n);equipVisual()}
function cycle(d=1){const S=stats();const own=ORDER.filter(id=>S.inv[id]);let i=own.indexOf(S.sel);i=(i+d+own.length)%own.length;select(own[i])}
drawInv();
const tz=document.getElementById('touch');const mkBtn=(id,t)=>{const b=document.createElement('div');b.className='tb';b.id=id;b.textContent=t;tz&&tz.appendChild(b);return b};
const bP=mkBtn('bPunch','GOLPE'),bK=mkBtn('bKick','PATADA'),bW=mkBtn('bWeap','ARMA'),bB=mkBtn('bBlock','BLOQ'),bD=mkBtn('bDodge','ESQUIVA');
bB.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();PA.block=true;PA.blockT=now()},{passive:false});bB.addEventListener('touchend',e=>{e.preventDefault();PA.block=false},{passive:false});bB.addEventListener('touchcancel',()=>PA.block=false);
const tapB=(b,f)=>{b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();f()},{passive:false});b.addEventListener('mousedown',e=>{e.stopPropagation();f()})};
tapB(bP,()=>attack('p'));bK.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();kPress()},{passive:false});bK.addEventListener('touchend',e=>{e.preventDefault();kRelease()},{passive:false});bK.addEventListener('touchcancel',()=>kRelease());tapB(bD,()=>dodge());
// ayuda
// la tabla de controles está en hud.js (tecla H)

/* ---------- ataque del jugador ---------- */
const PA={a:null,t:0,combo:0,lastP:-9,lastK:-9,guard:0,lastFight:-99,block:false,cd:0,blockT:-9,freeze:0,dg:null,kc:0};
function canFight(){return SB.started&&!P.car&&!P.seq&&SB.nico&&!shopOpen&&!SB.dojoBusy}
// dirección pedida por el jugador, relativa hacia donde mira (adelante/atrás/lado)
function inputRel(){const k=SB.keys,j=SB.joy;let ix=0,iy=0;if(k.KeyW||k.ArrowUp)iy+=1;if(k.KeyS||k.ArrowDown)iy-=1;if(k.KeyD||k.ArrowRight)ix+=1;if(k.KeyA||k.ArrowLeft)ix-=1;
  if(j&&j.id!==null){ix=j.x;iy=j.y}const mag=Math.hypot(ix,iy);if(mag<.45)return{f:0,l:0,mag:0};
  const yaw=SB.cam.yaw,fx=-Math.sin(yaw),fz=-Math.cos(yaw);const mx=fx*iy+(-fz)*ix,mz=fz*iy+fx*ix;const sx=Math.sin(P.face),sz=Math.cos(P.face);
  return{f:(mx*sx+mz*sz)/mag,l:(mx*sz-mz*sx)/mag,mag}}
// objetivo más cercano para apuntado suave y para encarar al rival
function nearTarget(maxD=6){let best=null,bd=maxD;for(const T of targets()){const d=Math.hypot(T.x-P.x,T.z-P.z);if(T.e&&T.e.state!=='fight'&&d>3)continue;if(d<bd){bd=d;best=T}}return best?{T:best,d:bd}:null}
function chooseKick(t,mode){const fast=P.speedNow>4.6;
  if(mode==='axe')return{name:'axe'};
  if(fast)return{name:'knee'};
  if(P.crouchOn||P.crouch>.5)return{name:'low'};
  const r=PA.lock?inputRel():{f:0,l:0,mag:0};
  if(r.mag&&r.f<-.55)return{name:'back'};
  if(r.mag&&Math.abs(r.l)>.6)return{name:'side'};
  if(t-PA.lastP<.8){if(PA.combo>=1){PA.combo=0;return{name:'round',fin:'1-2 + circular'}}return{name:'low',fin:'Jab + patada baja'}}
  PA.kc=(t-PA.lastK<.95&&PA.lastKn&&PA.lastKn!=='axe')?Math.min(2,(PA.kc||0)+1):0;return{name:['front','round','spin'][PA.kc],fin:PA.kc===2?'Cadena de patadas':null}}
function attack(kind){if(PA.drawing&&kind==='p'&&stats().sel!=='fists')return;if(!canFight())return;const S=stats(),w=S.sel,t=now();PA.lastFight=t;
  if(w==='paint'||w==='taser'){shoot(w);return}
  if(PA.a&&PA.a.u<(PA.a.kd?.74:.6))return;let name,fin=null;
  if(kind==='k'||kind==='axe'){const c=chooseKick(t,kind==='axe'?'axe':null);name=c.name;fin=c.fin||null;PA.lastK=t;PA.lastKn=name}
  else if(w==='staff'||w==='bat'||w==='nunchaku')name=w;
  else{if(t-PA.lastK<.7&&PA.lastKn&&PA.lastKn!=='axe'&&PA.combo===0&&PA.lastP<PA.lastK){name='cross';fin='Patada + recto';PA.combo=1}else{PA.combo=(t-PA.lastP<.7)?(PA.combo+1)%4:0;name=['jab','cross','hook','upper'][PA.combo]}PA.lastP=t}
  const isK=ATK[name].kind==='k';
  if(P.stam<.06&&isK){toast('Sin energía');return}
  P.stam=Math.max(0,P.stam-(isK?(ATK[name].kd?.09:.06):.03));
  // apuntado suave: gira hacia el rival si está cerca y más o menos al frente
  const nt=nearTarget(ATK[name].range+1.6);if(nt){const want=Math.atan2(nt.T.x-P.x,nt.T.z-P.z);const d=SB.angDiff(want,P.face);if(Math.abs(d)<2.2)P.face+=d}
  PA.a={...ATK[name],name,u:0,hit:false,fin:!!fin,to:nt?nt.T:null};if(fin)PA.a.dmg*=1.3;showTech(ATK[name].tn,fin);SB.dojoHook&&SB.dojoHook('attack',name)}
// nombre de la técnica en pantalla (ayuda a aprender los movimientos)
const tech=document.createElement('div');tech.id='techHud';hud.appendChild(tech);let techT=0;
// patada: toque = patada según dirección/combo; mantener 0,3 s = patada descendente
function kPress(){if(PA.kDown==null){PA.kDown=now();PA.axeDone=false}}
function kRelease(){if(PA.kDown==null)return;PA.kDown=null;if(!PA.axeDone)attack('k');PA.axeDone=false}
function showTech(n,fin){if(!n)return;tech.innerHTML=(fin?`<small>${fin}</small><br>`:'')+n;tech.style.opacity=1;techT=now()}
function dmgMul(){const S=stats();return(1+S.str*.02)*(SB.focusMul||1)}
const emit=(n,v)=>{for(const f of SB.HOOKS.ev||[])f(n,v)};
function frontTargets(x,z,face,range){const fx=Math.sin(face),fz=Math.cos(face),out=[];
  for(const T of targets()){const dx=T.x-x,dz=T.z-z,d=Math.hypot(dx,dz);if(d<range+T.r&&(dx*fx+dz*fz)>-.2*d)out.push({T,d})}
  return out.sort((a,b)=>a.d-b.d)}
// objetivos: rivales y elementos registrados por otros módulos (sacos del dojo)
const extraTargets=[];SB.addTarget=t=>extraTargets.push(t);
function targets(){return[...enemies.filter(e=>e.state!=='ko'&&e.state!=='gone').map(e=>({x:e.x,z:e.z,r:.35,e})),...extraTargets.filter(t=>t.active!==false)]}
function landHit(a){const hits=frontTargets(P.x,P.z,P.face,a.range);
  if(hits.length){const h=hits[0].T;const dmg=a.dmg*dmgMul();if(h.e){const bl=h.e.blocking&&!a.ub&&!a.gb;hurtEnemy(h.e,dmg,a.kind,P.x,P.z,a);if(a.kd&&!bl&&h.e.state!=='ko'){h.e.kx*=1.9;h.e.kz*=1.9;h.e.stun=Math.max(h.e.stun||0,1.1)}}else if(h.onHit)h.onHit(a,dmg);
    SB.sfx.hit&&SB.sfx.hit(a.kd?1:.7);impact(h,a);return}
  // reacción de peatones cercanos: se asustan, nunca reciben daño
  for(const p of SB.peds){if(p.x===undefined)continue;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<a.range+.5){p.scare=5;if(Math.random()<.5)SB.say(()=>[p.x,SB.groundAt(p.x,p.z)+2.1,p.z],pick(['¡Oye, qué te pasa!','¡Ya po, tranquilo!','¡Ándate pa otro lado!']),2.2);break}}}

/* ---------- sensación de golpe: pausa breve, sacudida, destello y contador de combo ---------- */
const spark=new THREE.SpriteMaterial({map:SB.canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,240,200,.8)');r.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
const sparks=[];
const cmb=document.createElement('div');cmb.id='cmbHud';hud.appendChild(cmb);let cmbN=0,cmbT=0;
function impact(h,a){PA.freeze=a.kd?.09:.055;SB.shake&&SB.shake(a.kd?.32:.14);
  const x=(h.x??h.e?.x??P.x),z=(h.z??h.e?.z??P.z),y=(h.e?h.e.y:SB.groundAt(x,z))+(a.name==='knee'||a.name==='upper'?1.45:a.kind==='k'?1.0:1.35);
  const s=new THREE.Sprite(spark);s.position.set(lerp(P.x,x,.7),y,lerp(P.z,z,.7));s.visible=false;PA.sp={s,n:a.name,x,y,z};s.scale.setScalar(.1);scene.add(s);sparks.push({s,t:0,big:a.kd?1.6:1});
  cmbN=(now()-cmbT<1.6)?cmbN+1:1;cmbT=now();if(cmbN>=2){cmb.innerHTML=`<b>${cmbN}</b> GOLPES${a.fin?'<br><small>¡REMATE!</small>':a.name==='spin'?'<br><small>PATADA GIRATORIA</small>':a.name==='knee'?'<br><small>RODILLAZO VOLADOR</small>':a.name==='upper'?'<br><small>UPPERCUT</small>':''}`;cmb.style.opacity=1;cmb.style.transform='scale(1.18)';setTimeout(()=>cmb.style.transform='scale(1)',90)}
  emit('hit',cmbN);if(cmbN>=5&&cmbN%5===0){addXP(10,'Combo x'+cmbN)}}
function updateFX(dt){for(let i=sparks.length-1;i>=0;i--){const q=sparks[i];q.t+=dt;const k=q.t/.22;q.s.scale.setScalar((.1+k*.34)*q.big);q.s.material.opacity=.5*(1-k);if(k>=1){scene.remove(q.s);sparks.splice(i,1)}}
  if(cmbN&&now()-cmbT>1.6){cmb.style.opacity=0;cmbN=0}}
// esquive: paso rápido con invulnerabilidad breve (R o botón ESQUIVA)
function dodge(){if(!canFight()||PA.dg||(PA.a&&PA.a.u<.5))return;if(P.stam<.05){toast('Sin energía');return}P.stam=Math.max(0,P.stam-.05);
  const k=SB.keys||{};let ix=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),iy=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0);const j=SB.joy;if(j&&j.id!==null&&(Math.abs(j.x)>.2||Math.abs(j.y)>.2)){ix=j.x;iy=-j.y}
  let dx,dz;if(ix||iy){const yw=SB.cam.yaw,fx=-Math.sin(yw),fz=-Math.cos(yw);const mx=fx*iy-fz*ix,mz=fz*iy+fx*ix,l=Math.hypot(mx,mz)||1;dx=mx/l;dz=mz/l}else{dx=-Math.sin(P.face);dz=-Math.cos(P.face)}
  const side=Math.sign(dx*Math.cos(P.face)-dz*Math.sin(P.face))||0;
  PA.dg={t:0,dx,dz};PA.a={name:'dodge',u:0,d:.36,hit:true,side};PA.lastFight=now()}
function updateDodge(dt){if(!PA.dg)return;PA.dg.t+=dt;const v=9*(1-PA.dg.t/.36);if(v>0){P.x+=PA.dg.dx*v*dt;P.z+=PA.dg.dz*v*dt;SB.collide(P,.35)}if(PA.dg.t>=.36)PA.dg=null}
SB.combatFX={impact,dodge};

/* ---------- disparo (paintball y táser) ---------- */
const ray=new THREE.Raycaster(),v2=new THREE.Vector2(0,.1);
const splats=[];const tracerMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9});
function shoot(w){const S=stats(),am=WEAP[w].ammo;if(S.ammo[am]<=0){toast('Sin munición · recarga en la tienda de ZOFRI');return}
  const t=now();if(t<PA.cd)return;PA.cd=t+(w==='paint'?.18:.9);S.ammo[am]--;drawInv();
  P.face=SB.cam.yaw+Math.PI;PA.a={name:'shoot',u:0,d:.25,hit:true};PA.lastFight=t;
  ray.setFromCamera(v2,camera);const o=ray.ray.origin,d=ray.ray.direction;let best=null,bd=60;
  for(const e of enemies){if(e.state==='ko'||e.state==='gone')continue;const c=new THREE.Vector3(e.x,e.y+1.1,e.z);const tt=c.clone().sub(o).dot(d);if(tt<0||tt>bd)continue;const p=o.clone().addScaledVector(d,tt);if(p.distanceTo(c)<.55){best=e;bd=tt}}
  const end=o.clone().addScaledVector(d,best?bd:40);const hand=new THREE.Vector3();SB.nico.aR.el.getWorldPosition(hand);
  const g=new THREE.BufferGeometry().setFromPoints([hand,end]);const ln=new THREE.Line(g,w==='taser'?new THREE.LineBasicMaterial({color:0x9fd8ff}):tracerMat);scene.add(ln);setTimeout(()=>{scene.remove(ln);g.dispose()},w==='taser'?250:80);
  if(SB.sfx.horn&&w==='taser'){}
  if(best){if(w==='paint'){hurtEnemy(best,8*dmgMul(),'r',P.x,P.z);best.paint=Math.min(1,(best.paint||0)+.25);splat(end,best)}else{best.stun=3;hurtEnemy(best,14,'r',P.x,P.z)}}
  // peatones cerca de la línea de tiro se asustan
  for(const p of SB.peds){if(p.x===undefined)continue;if(Math.hypot(p.x-P.x,p.z-P.z)<25&&Math.random()<.3){p.scare=6}}}
function splat(pt,e){const colors=[0x2fa36b,0xe24c3b,0x3a7bd5,0xf2c230];const s=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:pick(colors)}));s.position.copy(pt);scene.add(s);splats.push({s,t:3});
  e.F.spine.children[0].material=mat(pick(colors))}

/* ---------- rivales callejeros (ficticios) ---------- */
const enemies=[];SB.enemies=enemies;
const GANG={skin:[0xb07a52,0x8d5a3b,0xc89470,0x9c6b48],top:[0x2b2b33,0x5a2a2a,0x1f3a5a,0x3a3a2a],bottom:[0x1f1f1f,0x2b3a55,0x3d3d3d],hair:[0x18120e,0x2b1d14,0x0e0e0e]};
const TAUNT=['¡Oye, el de la polera STYLE.BOLT! ¿Te creí muy choro?','¡Este barrio es de Los Cóndor Negro, compadre!','¡A ver si peleai tan bien como entrenai!','¡Ya po, vamos a ver quién es más bravo!'];
const GIVEUP=['¡Ya, ya, me rindo!','¡Pucha, pegai fuerte!','¡Ok, ok, tú ganaste!','¡Me voy, me voy!'];
function spawnEnemy(x,z,o={}){const F=buildFighter({_gang:1,skin:pick(GANG.skin),top:o.top??pick(GANG.top),bottom:o.bottom??pick(GANG.bottom),shoe:0x222222,hair:pick(GANG.hair),belt:o.belt,gi:o.gi,glove:o.glove});
  const e={F,x,z,y:SB.groundAt(x,z),face:0,hp:o.hp??60,max:o.hp??60,state:'idle',a:null,cd:rr(.8,1.6),hitT:0,koT:0,stun:0,spar:!!o.spar,lvl:o.lvl??1,name:o.name||'Rival',onKO:o.onKO,home:[x,z],mode:o.mode};
  enemies.push(e);return e}
function hurtEnemy(e,dmg,kind,fx,fz,a){if(e.state==='ko')return;
  if(e.spar&&e.mode==='taekwondo'){dmg*=kind==='k'?1.6:.5}
  let guard=e.blocking&&kind!=='r';
  if(guard&&a&&a.ub)guard=false; // la patada baja pasa por debajo de la guardia
  if(guard&&a&&a.gb){guard=false;e.blocking=false;e.stun=Math.max(e.stun||0,.9);dmg*=.8;toast('¡Rompiste la guardia!')} // la descendente la rompe
  if(guard)dmg*=.3;
  const re=guard?'block':(a&&a.re)||(kind==='k'?'body':'head');
  e.hp-=dmg;e.re=re;e.reSide=Math.random()<.5?-1:1;e.hitT={head:.4,body:.45,leg:.55,down:.75,block:.25}[re]||.35;e.hit0=e.hitT;e.a=null;
  const dx=e.x-fx,dz=e.z-fz,d=Math.hypot(dx,dz)||1,pu=2.2*(guard?.6:(a&&a.push)||1);e.kx=dx/d*pu;e.kz=dz/d*pu;
  if(re==='leg')e.slow=1.6;
  if(e.state==='idle'){e.state='fight'}
  if(e.hp<=0){e.state='ko';e.koA=0;e.koT=e.spar?4:7;addXP(e.spar?30:25,e.spar?'Sparring':'Rival');if(!e.spar){S0().wins++;pay(400);toast('¡K.O.! +$400')}
    SB.say(()=>[e.x,e.y+1.2,e.z],pick(['¡Uff!','¡Auch!','¡Ya, para!']),1.4);e.onKO&&e.onKO(e)}}
const S0=stats;
function updateEnemies(dt,t){const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  for(const e of enemies){if(e.state==='gone')continue;const F=e.F;const dx=px-e.x,dz=pz-e.z,dist=Math.hypot(dx,dz);
    const far=dist>160;F.root.visible=!far;if(far&&!e.spar){if(e.state==='flee'||dist>260){e.state='gone';scene.remove(F.root)}continue}
    e.stun=Math.max(0,e.stun-dt);e.slow=Math.max(0,(e.slow||0)-dt);
    if(e.hitT>0){e.hitT-=dt;e.x+=e.kx*dt;e.z+=e.kz*dt;{const f=Math.exp(-dt*9.5);e.kx*=f;e.kz*=f}}
    let sp=0;
    if(e.state==='ko'){e.koT-=dt;if(e.koT<=0){if(e.spar){e.state='done'}else{e.state='flee';SB.say(()=>[e.x,e.y+2,e.z],pick(GIVEUP),2.5)}}}
    else if(e.state==='flee'){const a=Math.atan2(-dx,-dz);e.face=a;sp=4.5;e.x+=Math.sin(a)*sp*dt;e.z+=Math.cos(a)*sp*dt}
    else if(e.state==='idle'){if(dist<(e.spar?30:16)&&!P.car){e.state='fight';if(!e.spar)SB.say(()=>[e.x,e.y+2.1,e.z],pick(TAUNT),3)}}
    else if(e.state==='fight'&&e.stun<=0&&e.hitT<=0){e.face=Math.atan2(dx,dz);
      if(P.car||dist>25){if(!e.spar)e.state='idle'}
      else if(dist>1.25&&!e.a){sp=(dist>4?3.4:1.6)*(e.slow>0?.45:1);e.x+=Math.sin(e.face)*sp*dt;e.z+=Math.cos(e.face)*sp*dt}
      else if(dist<.9){e.x-=Math.sin(e.face)*dt*1.5;e.z-=Math.cos(e.face)*dt*1.5}
      e.cd-=dt;e.blocking=PA.a&&PA.a.u<.3&&Math.random()<.02*e.lvl?true:(e.blocking&&Math.random()<.97);
      if(!e.a&&e.cd<=0&&dist<1.8){const nm=pick(e.spar&&e.mode==='taekwondo'?['front','round','side','jab','spin','low','back']:e.spar?['jab','cross','low','round','front','hook']:['jab','cross','jab','hook','front','low']);e.a={...ATK[nm],name:nm,u:0,hit:false};e.cd=rr(1.1,2.0)/e.lvl}}
    // ataque del rival
    if(e.a&&!(PA.freeze>0)){if(!P.car&&dist<2.2)closeIn(e,e.a,px,pz,dt);e.a.u+=dt/e.a.d;if(!e.a.hit&&e.a.u>=ATK[e.a.name].hit){e.a.hit=true;const ex=Math.sin(e.face),ez=Math.cos(e.face);const ahead=dx*ex+dz*ez;
        if(!P.car&&dist<e.a.range+.3&&ahead>0){if(PA.dg){toast('¡Esquivado!');addXP(2,'Esquive');emit('dodge',1)}else if(PA.block&&now()-PA.blockT<.32){e.stun=1.4;e.a=null;e.hitT=.25;const q=Math.hypot(dx,dz)||1;e.kx=-dx/q*2;e.kz=-dz/q*2;toast('¡PARADA PERFECTA! Contraataca');PA.freeze=.08;SB.shake&&SB.shake(.12);addXP(4,'Parada');emit('perfect',1);SB.dojoHook&&SB.dojoHook('parry',e)}else{let dmg=e.a.dmg*.55*(e.spar?.6:1);if(PA.block){dmg*=.2;toast('¡Bloqueado!')}else{P.flinch=Math.max(P.flinch,.5)}SB.sfx.hit&&SB.sfx.hit(PA.block?.35:.6);if(!PA.block){P.hurt=.38;P.hurtS=Math.random()<.5?-1:1;P.hurtK=e.a.re}SB.damage&&SB.damage(dmg,'golpe');SB.dojoHook&&SB.dojoHook('hitPlayer',e)}}}
      if(e.a&&e.a.u>=1)e.a=null}
    // separación del jugador
    if(!P.car&&dist<.8&&dist>0){e.x=px-dx/dist*.8;e.z=pz-dz/dist*.8}
    e.y=SB.groundAt(e.x,e.z);
    // pose
    F.root.position.set(e.x,e.y,e.z);F.root.rotation.set(0,e.face,0);
    if((e.state==='ko'||e.state==='done')&&window.SBP&&SBP.on(F)){e.koS=e.koA===0?0:(e.koS||0)+dt;e.koA=1;poseWalk(F,0,dt);SBP.caida(F,e.koS,e.state==='ko'&&!e.spar?e.koT:null)}
    else if(e.state==='ko'||e.state==='done'){e.koA=Math.min(1,(e.koA??1)+dt*2.2);const k=sm(e.koA);poseWalk(F,0,dt);
      if(k<1){F.lL.kn.rotation.x=1.2*Math.sin(Math.PI*k);F.lR.kn.rotation.x=1.0*Math.sin(Math.PI*k);F.hips.position.y=1-.35*Math.sin(Math.PI*k*.5)}
      F.root.rotation.x=-1.45*k;F.root.position.y=e.y+.2*k;F.aL.sh.rotation.z=-1.2*k;F.aR.sh.rotation.z=1.2*k}
    else if(e.state==='flee')poseWalk(F,4.5,dt);
    else if(e.state==='fight'&&window.SBP&&SBP.on(F)){poseStance(F,t,dt,sp);const q=e.hitT>0?e.hitT/(e.hit0||.35):0,st=e.stun>0?.3+.2*Math.sin(t*9):0;poseCombat(F,1,e.a,e.blocking,q>0?e.re:st?'head':0,Math.max(q>0?sm(clamp(q/.75,0,1))*Math.min(1,(1-q)*7+.15):0,st),e.reSide||1)}
    else if(e.state==='fight'){poseStance(F,t,dt,sp);poseCombat(F,1,e.a,e.blocking);if(e.hitT>0){const k=sm(clamp(e.hitT/(e.hit0||.35),0,1)),sd=e.reSide||1;
        switch(e.re){
          case'head':F.head.rotation.x=-.6*k;F.head.rotation.z=.4*k*sd;F.spine.rotation.x=-.3*k;F.spine.rotation.z=.25*k*sd;break;
          case'body':F.spine.rotation.x=.6*k;F.hips.position.y-=.08*k;F.aL.sh.rotation.x=lerp(F.aL.sh.rotation.x,-.5,k);F.aR.sh.rotation.x=lerp(F.aR.sh.rotation.x,-.5,k);F.head.rotation.x=.3*k;break;
          case'leg':F.lR.kn.rotation.x+=1.1*k;F.lL.kn.rotation.x+=.3*k;F.hips.position.y-=.2*k;F.hips.rotation.z=.22*k*sd;F.spine.rotation.z=-.2*k*sd;break;
          case'down':F.hips.position.y-=.5*k;F.lL.kn.rotation.x+=1.4*k;F.lR.kn.rotation.x+=1.4*k;F.lL.th.rotation.x-=.7*k;F.lR.th.rotation.x-=.5*k;F.spine.rotation.x=.55*k;F.head.rotation.x=.3*k;break;
          default:F.spine.rotation.x=-.15*k}}
      if(e.slow>0&&!(e.hitT>0)){F.lR.kn.rotation.x+=.25;F.hips.rotation.z=.06}if(e.stun>0){F.spine.rotation.z=Math.sin(t*20)*.1;F.head.rotation.z=Math.sin(t*14)*.2}}
    else poseStance(F,t,dt,0)}
  for(let i=enemies.length-1;i>=0;i--)if(enemies[i].state==='gone')enemies.splice(i,1)}

// puntos donde aparecen desafíos callejeros
const SPOTS=[{x:263,z:-600,n:'Terminal'},{x:1408,z:-918,n:'ZOFRI'},{x:SB.costX(2950)+30,z:2950,n:'Cavancha'},{x:37,z:420,n:'Baquedano'}];
for(const s of SPOTS)s.cd=0;
function updateSpots(dt){const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  for(const s of SPOTS){s.cd-=dt;const d=Math.hypot(px-s.x,pz-s.z);
    if(s.cd<=0&&d<70&&d>25&&!P.car){const n=enemies.filter(e=>!e.spar&&e.state!=='gone'&&e.state!=='flee').length;if(n===0){const k=2+(Math.random()<.4?1:0);
      for(let i=0;i<k;i++)spawnEnemy(s.x+rr(-4,4),s.z+rr(-4,4),{hp:45+stats().xp/40,lvl:1+Math.min(1,stats().xp/800)});s.cd=180;toast('Desafío callejero cerca: '+s.n)}}}}

/* ---------- tienda (ZOFRI) ---------- */
const SHOP={x:1185,z:-1690};let shopOpen=false;
{const y=SB.groundAt(SHOP.x,SHOP.z),g=new THREE.Group();g.add(at(bx(6,3.2,4,0x2b2f36),0,1.6,0),at(bx(6.4,.3,4.4,0x111111),0,3.3,0),at(bx(3,2.2,.1,0x9fc0d0),0,1.3,2.02));
  const tex=SB.canvasTex(512,128,(c,w,h)=>{c.fillStyle='#111';c.fillRect(0,0,w,h);c.fillStyle='#2fa36b';c.font='400 64px Anton,Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('PAINTBALL · DEPORTES',w/2,h/2)});
  const s=new THREE.Mesh(new THREE.PlaneGeometry(5.6,1.2),new THREE.MeshBasicMaterial({map:tex}));s.position.set(0,2.75,2.03);g.add(s);g.position.set(SHOP.x,y,SHOP.z);scene.add(g);SB.addColC(SHOP.x,SHOP.z,6,4);
  SB.POIS.push({n:'Tienda de deportes',x:SHOP.x,z:SHOP.z,c:'#2fa36b',i:'$'})}
const shop=document.createElement('div');shop.id='shop';document.body.appendChild(shop);
function openShop(){shopOpen=true;const S=stats();const M=SB.MIS.money;
  const row=(id,label,price,fn,dis)=>`<button data-k="${id}" ${dis||M<price?'disabled':''}>${label} · $${price.toLocaleString('es-CL')}</button>`;
  shop.innerHTML=`<h3>Tienda de deportes</h3><div style="opacity:.75;margin-bottom:6px">Tienes $${M.toLocaleString('es-CL')}</div>`+
    row('bat',S.inv.bat?'Bate (ya lo tienes)':'Bate de béisbol',600,0,S.inv.bat)+
    row('paint',S.inv.paint?'Recarga paintball (+40)':'Marcadora de paintball (+40 bolas)',S.inv.paint?150:800)+
    row('taser',S.inv.taser?'Recarga táser (+8)':'Táser (+8 cargas)',S.inv.taser?300:1500)+
    `<button data-k="x">Cerrar</button>`;shop.style.display='block';
  shop.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='x'){closeShop();return}
    const w=WEAP[k],price=k==='bat'?600:(S.inv[k]?(k==='paint'?150:300):w.price);if(SB.MIS.money<price)return;pay(-price);S.inv[k]=true;if(w.ammo)S.ammo[w.ammo]+=w.add;drawInv();toast('Compraste: '+w.n);openShop()})}
function closeShop(){shopOpen=false;shop.style.display='none'}
addEventListener('keydown',e=>{if(e.code==='Escape'&&shopOpen)closeShop()});

/* ---------- entrada ---------- */
addEventListener('keydown',e=>{if(!SB.started||e.repeat)return;
  if(e.code==='KeyJ')attack('p');if(e.code==='KeyK')kPress();
  const n=+e.key;if(n>=1&&n<=6&&!P.car)select(ORDER[n-1]);
  if(e.code==='KeyL'){PA.block=true;PA.blockT=now()}
  if(e.code==='KeyR')dodge()});
addEventListener('keyup',e=>{if(e.code==='KeyL')PA.block=false;if(e.code==='KeyK')kRelease()});
addEventListener('mousedown',e=>{if(!SB.started||SB.TOUCH)return;if(document.pointerLockElement){if(e.button===0)attack('p');if(e.button===2)kPress()}});
addEventListener('mouseup',e=>{if(e.button===2)kRelease()});
addEventListener('contextmenu',e=>{if(document.pointerLockElement)e.preventDefault()});
addEventListener('wheel',e=>{if(SB.started&&!P.car&&document.pointerLockElement)cycle(e.deltaY>0?1:-1)},{passive:true});
SB.HOOKS.interact.push(code=>{if(Math.hypot(P.x-SHOP.x,P.z-(SHOP.z+3))<4){shopOpen?closeShop():openShop();return true}return false});

/* ---------- bucles ---------- */
SB.HOOKS.post.push((dt,carNear)=>{const t=now();equipVisual();
  const S=stats(),ranged=S.sel==='paint'||S.sel==='taser';
  const fighting=t-PA.lastFight<4||PA.block||enemies.some(e=>e.state==='fight'&&Math.hypot(e.x-P.x,e.z-P.z)<6);
  PA.guard=lerp(PA.guard,fighting&&!ranged&&S.sel==='fists'?1:0,Math.min(1,dt*8));
  if(PA.kDown!=null&&!PA.axeDone&&now()-PA.kDown>.3){PA.axeDone=true;attack('axe')}
  if(techT&&now()-techT>1.3){tech.style.opacity=0;techT=0}
  { const nt=(!P.car&&!ranged&&S.sel==='fists'&&P.speedNow<4.6)?nearTarget(5.5):null; PA.lock=nt&&(fighting||nt.d<2.6)?nt.T:null; P.lockFace=PA.lock?Math.atan2(PA.lock.x-P.x,PA.lock.z-P.z):null; P.lockPt=PA.lock?{x:PA.lock.x,z:PA.lock.z}:null; }
  updateFX(dt);updateDodge(dt);if(PA.freeze>0){PA.freeze-=dt}else if(PA.a){if(PA.a.to&&!P.car){const q=PA.a.to.e||PA.a.to;closeIn(P,PA.a,q.x,q.z,dt)}PA.a.u+=dt/PA.a.d;if(!PA.a.hit&&PA.a.u>=(ATK[PA.a.name]?.hit??1)){PA.a.hit=true;landHit(PA.a)}if(PA.a.u>=1)PA.a=null}
  P.moveMul=PA.dg?0:PA.a&&PA.a.name==='knee'?.9:PA.a&&PA.a.name!=='shoot'?.25:(PA.block?.35:1);
  if(ranged&&(t-PA.lastFight<2))P.face=SB.cam.yaw+Math.PI;
  const cap=window.SBP&&SBP.on(SB.nico),hq=P.hurt>0?P.hurt/.38:0;poseCombat(SB.nico,PA.guard,PA.a,PA.block,hq?P.hurtK||'head':0,hq?sm(clamp(hq/.75,0,1))*Math.min(1,(1-hq)*7+.15):0,P.hurtS);
  // el destello nace donde está el puño o el pie en la pose ya aplicada
  if(PA.sp){const q=PA.sp;PA.sp=null;SB.nico.root.updateMatrixWorld(true);strikePoint(SB.nico,q.n);if(Math.hypot(_hp.x-q.x,_hp.z-q.z)<.9)q.s.position.copy(_hp);q.s.visible=true}
  if(P.hurt>0){P.hurt-=dt;const k=sm(clamp(P.hurt/.38,0,1)),s=P.hurtS||1,F=SB.nico;if(cap);else if(P.hurtK==='body'){F.spine.rotation.x+=.5*k;F.hips.position.y-=.06*k}else if(P.hurtK==='leg'){F.lL.kn.rotation.x+=.7*k;F.hips.position.y-=.1*k;F.hips.rotation.z+=.14*k*s}else{F.head.rotation.x-=.42*k;F.head.rotation.z+=.35*k*s;F.spine.rotation.x-=.2*k;F.spine.rotation.z+=.16*k*s}}
  if(held.m&&S.sel!=='fists'&&!PA.a&&(S.sel==='staff'||S.sel==='bat')){SB.nico.aR.el.rotation.x=-1.2}
  xh.style.display=ranged&&!P.car?'block':'none';
  // tienda
  const pr=document.getElementById('prompt');if(!carNear&&Math.hypot(P.x-SHOP.x,P.z-(SHOP.z+3))<4){pr.style.display='block';pr.innerHTML=(SB.TOUCH?'Toca <b>AUTO</b>: ':'<b>E</b> ')+'Tienda de deportes'}
  if(shopOpen&&Math.hypot(P.x-SHOP.x,P.z-(SHOP.z+3))>6)closeShop()});
SB.HOOKS.world.push((dt,t)=>{updateEnemies(dt,t);updateSpots(dt);
  for(let i=splats.length-1;i>=0;i--){splats[i].t-=dt;if(splats[i].t<=0){scene.remove(splats[i].s);splats.splice(i,1)}}
  if(ctT>0){ctT-=dt;if(ctT<=0)ct.style.opacity=0}
  const show=SB.started&&!P.car;inv.style.display=show?'flex':'none';
  if(SB.TOUCH){bP.style.display=bK.style.display=bW.style.display=show?'flex':'none';bB.style.display=bD.style.display=show&&(now()-PA.lastFight<6||enemies.some(e=>e.state==='fight'))?'flex':'none';const w=WEAP[stats().sel],am=w.ammo?' '+stats().ammo[w.ammo]:'';const lbl=w.icon+am;if(bW.textContent!==lbl)bW.textContent=lbl}});
SB.combat={held,cycle,ORDER,spawnEnemy,enemies,attack,select,stats,addXP,pay,toast,drawInv,WEAP,hurtEnemy,PA};
