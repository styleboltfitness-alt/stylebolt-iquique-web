// STYLE.BOLT: Iquique · Dojo STYLE.BOLT · FOCUS CLUB (junto al gimnasio de Mar Egeo, Playa Brava)
// Interior con tatamis, sacos de boxeo, ring de sparring, zona de musculación y armero.
// Entrenamiento en el saco (minijuego de ritmo), sparring de kickboxing o taekwondo, alumnos y niveles del dojo.
const ready=()=>new Promise(r=>{if(window.SB)return r(window.SB);addEventListener('sb-ready',()=>r(window.SB),{once:true})});
const SB=await ready();
// esperar a que el mundo y el combate estén listos
await new Promise(r=>{const w=()=>{if(SB.nico&&SB.combat&&SB.LOGO&&SB.GYM.x)r();else setTimeout(w,200)};w()});
const {THREE,scene,player:P}=SB;const C=SB.combat,FI=SB.fighter;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rr=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const now=()=>performance.now()/1000;

/* ---------- ubicación y medidas ---------- */
const W=24,D=16,cx=SB.GYM.x+1,cz=SB.GYM.z-34;const X0=cx-W/2,X1=cx+W/2,Z0=cz-D/2,Z1=cz+D/2;
let fy=-1e9;for(const[x,z]of[[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1],[cx,cz]])fy=Math.max(fy,SB.groundAt(x,z));fy+=.25;
SB.platforms.push({x0:X0-.2,x1:X1+.2,z0:Z0-.2,z1:Z1+.2,y:fy});
const MC=new Map();const mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!MC.has(k))MC.set(k,new THREE.MeshStandardMaterial({color:c,roughness:.75,...o}));return MC.get(k)};
const g=new THREE.Group();g.position.set(0,0,0);scene.add(g);
const B=(w,h,d,x,y,z,c,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,o));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
const CY=(r1,r2,h,x,y,z,c,seg=12)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat(c));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m};
const K=0x141414,WH=0xf2f2f2,GR=0x3a3a3e,WOOD=0x8a6a48;
// base, piso de madera y muros (frente abierto hacia la costanera, al oriente)
B(W+.6,1.4,D+.6,cx,fy-.7,cz,0x2a2a2e);B(W,.06,D,cx,fy+.02,cz,WOOD);
const wallH=5.2;
B(.3,wallH,D,X0,fy+wallH/2,cz,0xe9e6df);SB.addColC(X0,cz,.4,D);
for(const z of[Z0,Z1]){B(W,wallH,.3,cx,fy+wallH/2,z,0xe9e6df);SB.addColC(cx,z,W,.4)}
const door=6;for(const s of[-1,1]){const len=(D-door)/2,zc=cz+s*(door/2+len/2);B(.3,wallH,len,X1,fy+wallH/2,zc,K);SB.addColC(X1,zc,.4,len)}
B(.3,1.2,door,X1,fy+wallH-.6,cz,K);
// franja negra inferior y zócalo
for(const z of[Z0+.16,Z1-.16])B(W,1.1,.04,cx,fy+.55,z,K);B(.04,1.1,D,X0+.16,fy+.55,cz,K);
// techo (se oculta cuando estás adentro para ver la acción)
const roof=B(W+.8,.3,D+.8,cx,fy+wallH+.15,cz,0x1c1c1c);const beams=[];for(let k=0;k<5;k++)beams.push(B(.2,.3,D,X0+2+k*5,fy+wallH-.25,cz,0x2a2a2a));
// letreros con el logo oficial: fachada y muro interior
const ar=SB.LOGO_IMG.height/SB.LOGO_IMG.width;
const logoMat=new THREE.MeshBasicMaterial({map:SB.LOGO,transparent:true});
const lg1=new THREE.Mesh(new THREE.PlaneGeometry(6.5,6.5*ar),logoMat);lg1.position.set(X1+.17,fy+wallH+1.6,cz);lg1.rotation.y=Math.PI/2;scene.add(lg1);
B(.2,6.5*ar+.4,6.9,X1+.05,fy+wallH+1.6,cz,K);
const lg2=new THREE.Mesh(new THREE.PlaneGeometry(9,9*ar),logoMat);lg2.position.set(X0+.17,fy+3.1,cz);lg2.rotation.y=Math.PI/2;scene.add(lg2);
const subT=SB.canvasTex(1024,128,(c,w,h)=>{c.fillStyle='#141414';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='600 70px "Barlow Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('DOJO · KICKBOXING · TAEKWONDO',w/2,h/2)});
const sub=new THREE.Mesh(new THREE.PlaneGeometry(6.5,.8),new THREE.MeshBasicMaterial({map:subT}));sub.position.set(X1+.18,fy+wallH-.6,cz);sub.rotation.y=Math.PI/2;scene.add(sub);
// tatamis en damero (negro y gris) con borde blanco
const tm=new THREE.InstancedMesh(new THREE.BoxGeometry(1.96,.06,.96),new THREE.MeshStandardMaterial({roughness:.9}),11*12);let ti=0;const o3=new THREE.Object3D(),col=new THREE.Color();
for(let i=0;i<6;i++)for(let j=0;j<14;j++){if(ti>=tm.count)break;o3.position.set(X0+1.3+i*2,fy+.08,Z0+1.2+j*1);o3.updateMatrix();tm.setMatrixAt(ti,o3.matrix);tm.setColorAt(ti,col.set((i+j)%2?0x1b1b1e:0x4a4a50));ti++}
tm.count=ti;tm.receiveShadow=true;g.add(tm);B(.1,.07,14,X0+12.4,fy+.09,cz,WH);
// sacos de boxeo colgando (oscilan al golpearlos)
const bags=[];for(let k=0;k<4;k++){const x=X0+2.2+k*2.6,z=Z1-1.6;B(.12,.12,.12,x,fy+wallH-.4,z,0x555555);
  const piv=new THREE.Group();piv.position.set(x,fy+wallH-.45,z);g.add(piv);const ch=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1.9,6),mat(0x888888));ch.position.y=-.95;piv.add(ch);
  const bag=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,1.25,16),mat(k%2?0x1a1a1a:0x8b1e1e,{roughness:.5}));bag.position.y=-2.55;bag.castShadow=true;piv.add(bag);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.245,.245,.12,16),mat(WH));band.position.y=-2.25;piv.add(band);
  const B0={x,z,piv,wx:0,wz:0,ax:0,az:0,r:.3,active:true,onHit(a,dmg){const fx=Math.sin(P.face),fz=Math.cos(P.face);B0.wz+=-fx*dmg*.06;B0.wx+=fz*dmg*.06;training&&training.hit(a)}};
  bags.push(B0);SB.addTarget(B0);SB.addColC(x,z,.45,.45)}
// ring de sparring: plataforma baja, postes y tres cuerdas
const RX=X0+6.5,RZ=Z0+4.6,RS=6.4;B(RS,.22,RS,RX,fy+.11,RZ,0x22252b);B(RS-.3,.03,RS-.3,RX,fy+.235,RZ,0x3a5a8a);
SB.platforms.push({x0:RX-RS/2,x1:RX+RS/2,z0:RZ-RS/2,z1:RZ+RS/2,y:fy+.22});
for(const sx of[-1,1])for(const sz of[-1,1])CY(.07,.07,1.55,RX+sx*RS/2,fy+.95,RZ+sz*RS/2,sx*sz>0?0xb02020:0x2050b0);
for(const h of[.65,1.0,1.35]){B(RS,.03,.03,RX,fy+.22+h,RZ-RS/2,WH);B(RS,.03,.03,RX,fy+.22+h,RZ+RS/2,WH);B(.03,.03,RS,RX-RS/2,fy+.22+h,RZ,WH);
  for(const s of[-1,1]){const len=(RS-2.2)/2;B(.03,.03,len,RX+RS/2,fy+.22+h,RZ+s*(1.1+len/2),WH)}}
// zona de musculación: rack, banca, mancuernas, discos
const MX=X1-4.5,MZ=Z1-3.5;B(2.2,.06,2.2,MX,fy+.06,MZ,0x111111);
for(const sx of[-1,1])B(.08,2.3,.08,MX+sx*.9,fy+1.15,MZ-.6,0x555555);B(2.2,.05,.05,MX,fy+1.45,MZ-.6,0xaaaaaa);for(const sx of[-1,1])CY(.22,.22,.06,MX+sx*1.0,fy+1.45,MZ-.6,K).rotation.z=Math.PI/2;
B(.35,.45,1.3,MX,fy+.25,MZ+.4,K);for(let k=0;k<6;k++){const x=X1-1.2,z=Z1-6+k*.5;B(.5,.04,.25,x,fy+.65,z,0x333333);CY(.07,.07,.08,x-.2,fy+.72,z,0x222222).rotation.z=Math.PI/2;CY(.07,.07,.08,x+.2,fy+.72,z,0x222222).rotation.z=Math.PI/2}
B(.5,1.3,3.2,X1-1.2,fy+.32,Z1-4.75,0x2a2a2a);
// espejos y lockers
B(10,2.4,.04,X0+7,fy+1.9,Z0+.2,0xb8c4cc,{metalness:.9,roughness:.08});
for(let k=0;k<6;k++)B(.7,2,.5,X1-1.2-k*.75,fy+1,Z0+.45,k%2?0x2b2b2b:0x343434);
// armero: bastones, nunchakus y guantes
const AX=X1-7.5,AZ=Z0+.6;B(2.6,1.8,.3,AX,fy+1.2,AZ,0x3a2a1c);for(let k=0;k<5;k++)CY(.02,.02,1.6,AX-1+k*.25,fy+1.2,AZ+.2,0x8a5a2e,6);
for(let k=0;k<3;k++)B(.18,.18,.18,AX+.6+k*.25,fy+.9,AZ+.22,0xb02020);
// luces del dojo
const lamps=[];for(let k=0;k<3;k++){const l=new THREE.PointLight(0xfff2dc,0,16,1.6);l.position.set(X0+4+k*8,fy+wallH-.6,cz);scene.add(l);lamps.push(l);B(1.2,.08,.25,X0+4+k*8,fy+wallH-.4,cz,0xffffff,{emissive:0xffffff,emissiveIntensity:.8})}
SB.POIS.push({n:'Dojo STYLE.BOLT',x:cx,z:cz,c:'#ffffff',i:'D'});

/* ---------- progreso del dojo ---------- */
const S=C.stats();S.dojo=S.dojo||{xp:0,sessions:0};
const lvl=()=>1+Math.floor(students()/4);
const students=()=>Math.min(12,2+Math.floor(S.dojo.xp/120));
function gainDojo(n){const before=lvl(),stu=students();S.dojo.xp+=n;if(students()>stu){C.toast('¡Llegó un alumno nuevo al dojo! ('+students()+')');syncStudents()}
  if(lvl()>before){C.toast('¡Dojo nivel '+lvl()+'!');if(lvl()>=2&&!S.inv.nunchaku){S.inv.nunchaku=true;C.drawInv();SB.showZone('Desbloqueaste el nunchaku','Dojo STYLE.BOLT nivel '+lvl())}}}
if(lvl()>=2&&!S.inv.nunchaku){S.inv.nunchaku=true;C.drawInv()}

/* ---------- alumnos y sensei ---------- */
const team=[];const SK=[0xb07a52,0x8d5a3b,0xc89470,0x9c6b48,0xd2a27c],HR=[0x18120e,0x2b1d14,0x4a3020,0x0e0e0e];
function mkStudent(i){const belt=[0xffffff,0xf2d230,0xe08a2a,0x2fa36b,0x2d6aa8,0x7a4a2a,0x111111][Math.min(6,Math.floor(i/2))];
  const F=FI.buildFighter({skin:pick(SK),top:0xf4f4f4,bottom:0xf4f4f4,shoe:0xd9b99a,hair:pick(HR),belt,gi:true,glove:i%3===0?0xb02020:undefined});
  const r=Math.floor(i/4),c=i%4;return{F,x:X0+2+c*2.2,z:Z0+9.6+r*1.5-(r>1?0:0),face:-Math.PI/2,ph:rr(0,6),drill:pick(['jab','cross','front','round','jab','front']),t:rr(0,1)}}
const sensei={F:FI.buildFighter({skin:0x9c6b48,top:K,bottom:K,shoe:K,hair:0x111111,belt:0x111111,gi:true}),x:X0+3.2,z:Z0+11.5,face:Math.PI/2};
function syncStudents(){const n=students();while(team.length<n){const s=mkStudent(team.length);s.x=X0+1.8+(team.length%4)*2.2;s.z=Z0+9.4+Math.floor(team.length/4)*1.5;s.face=-Math.PI/2;team.push(s)}}
syncStudents();

/* ---------- minijuego: entrenar en el saco ---------- */
const css=document.createElement('style');css.textContent=`
#dojoP{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(130px,env(safe-area-inset-top));background:rgba(10,10,14,.82);border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:8px 12px;color:#fff;font:500 15px/1.35 "Barlow Condensed",sans-serif;display:none;min-width:170px}
#dojoP b{font:400 18px Anton,Impact,sans-serif;letter-spacing:.03em}
#rhy{position:fixed;left:50%;top:30%;transform:translateX(-50%);text-align:center;display:none;color:#fff;pointer-events:none}
#rhy .k{font:400 74px Anton,Impact,sans-serif;text-shadow:0 4px 0 #000}#rhy .bar{width:240px;height:8px;background:rgba(0,0,0,.5);border-radius:4px;overflow:hidden;margin:6px auto}#rhy .bar i{display:block;height:100%;background:#fff}
#rhy .sc{font:700 20px "Barlow Condensed",sans-serif}
body.touch #dojoP{top:auto;bottom:230px;font-size:13px}`;document.head.appendChild(css);
const panel=document.createElement('div');panel.id='dojoP';document.getElementById('hud').appendChild(panel);
const rhy=document.createElement('div');rhy.id='rhy';rhy.innerHTML='<div class="k"></div><div class="bar"><i></i></div><div class="sc"></div>';document.body.appendChild(rhy);
let training=null;
function startTraining(bag){if(training||spar)return;SB.dojoBusy=false;C.select('fists');
  P.x=bag.x+1.15;P.z=bag.z;P.face=-Math.PI/2;
  training={bag,t:0,dur:25,score:0,miss:0,combo:0,best:0,want:null,win:0,next:.8,
    hit(a){if(!this.want)return;const ok=(this.want==='J'&&a.kind==='p')||(this.want==='K'&&a.kind==='k');if(ok){this.combo++;this.best=Math.max(this.best,this.combo);this.score+=10+this.combo*2;this.flash='¡Bien!'}else{this.combo=0;this.miss++;this.flash='Fallaste'}this.want=null;this.next=rr(.35,.7)}};
  rhy.style.display='block';SB.showZone('Entrenamiento en el saco','J = golpe · K = patada, cuando aparezca la letra')}
function endTraining(){const T=training;training=null;rhy.style.display='none';const pts=Math.round(T.score/10);
  S.str+=Math.round(pts*.4);S.tec+=Math.round(pts*.4+T.best*.3);S.res+=Math.round(pts*.2);S.dojo.sessions++;C.addXP(pts*3,'Entrenamiento');gainDojo(pts*4);
  for(const f of (SB.HOOKS.ev||[]))f('bag',T.score);SB.showZone('Sesión terminada: '+T.score+' pts','Mejor combo x'+T.best+' · fuerza '+S.str+' · técnica '+S.tec);SB.save&&SB.save()}
function updTraining(dt){const T=training;T.t+=dt;
  if(!T.want){T.next-=dt;if(T.next<=0){T.want=Math.random()<.6?'J':'K';T.win=1.1-Math.min(.5,T.t/60)}}
  else{T.win-=dt;if(T.win<=0){T.want=null;T.combo=0;T.miss++;T.flash='Tarde';T.next=.4}}
  rhy.querySelector('.k').textContent=T.want?(SB.TOUCH?(T.want==='J'?'GOLPE':'PATADA'):T.want):(T.flash||'');
  rhy.querySelector('.bar i').style.width=(T.want?clamp(T.win/1.1,0,1)*100:0)+'%';
  rhy.querySelector('.sc').textContent=T.score+' pts · combo x'+T.combo+' · '+Math.max(0,Math.ceil(T.dur-T.t))+' s';
  if(T.t>=T.dur||Math.hypot(P.x-T.bag.x,P.z-T.bag.z)>4)endTraining()}

/* ---------- sparring en el ring ---------- */
let spar=null;
function startSpar(mode){if(spar||training)return;C.select('fists');P.x=RX+1.8;P.z=RZ;P.face=-Math.PI/2;
  const lv=1+Math.min(2,S.wins/6+S.dojo.sessions/10);
  const e=C.spawnEnemy(RX-1.8,RZ,{spar:true,hp:50+lv*15,lvl:lv,gi:true,top:0xf4f4f4,bottom:0xf4f4f4,belt:0x111111,glove:0x2050b0,mode,onKO(){finishSpar(true)}});
  e.face=Math.PI/2;e.state='fight';spar={e,mode,t:0};SB.showZone('Sparring · '+(mode==='taekwondo'?'Taekwondo':'Kickboxing'),mode==='taekwondo'?'Las patadas valen más que los golpes':'Golpes y patadas valen igual');
  SB.say(()=>[e.x,e.y+2.1,e.z],'¡Vamos, '+(SB.getLook?SB.getLook().name:'Goku')+'! Con respeto.',2.4)}
function finishSpar(win){const s=spar;spar=null;if(!s)return;
  setTimeout(()=>{const i=C.enemies.indexOf(s.e);if(i>=0){scene.remove(s.e.F.root);C.enemies.splice(i,1)}},3500);
  for(const f of (SB.HOOKS.ev||[]))f('spar',win);if(win){C.pay(300);S.tec+=3;S.wins++;gainDojo(60);SB.showZone('¡Ganaste el sparring!','+$300 · técnica +3')}else SB.showZone('Perdiste el sparring','Entrena en el saco y vuelve a intentarlo')}

/* ---------- interacción ---------- */
const inside=()=>P.x>X0&&P.x<X1&&P.z>Z0&&P.z<Z1&&!P.car;
function nearBag(){let b=null,bd=1.8;for(const x of bags){const d=Math.hypot(P.x-x.x,P.z-x.z);if(d<bd){bd=d;b=x}}return b}
const nearRing=()=>Math.hypot(P.x-RX,P.z-RZ)<RS/2+.8;
const nearRack=()=>Math.hypot(P.x-AX,P.z-(AZ+1))<1.8;
SB.HOOKS.interact.push(code=>{if(!inside())return false;
  if(training){endTraining();return true}
  const b=nearBag();if(b){startTraining(b);return true}
  if(nearRack()){if(!S.inv.staff){S.inv.staff=true;C.drawInv();SB.showZone('Recibiste el bastón bo','Selecciónalo con la tecla 2')}else C.toast(lvl()>=2?'Ya tienes el bastón y el nunchaku':'Nunchaku: sube el dojo a nivel 2');return true}
  if(nearRing()&&!spar){startSpar('kickboxing');return true}
  return false});
addEventListener('keydown',e=>{if(e.code==='KeyR'&&inside()&&nearRing()&&!spar&&!training)startSpar('taekwondo')});
SB.dojoHook=(ev,x)=>{if(ev==='hitPlayer'&&spar&&P.hp<25){finishSpar(false);x.state='done';x.hp=0}};

/* ---------- bucles ---------- */
SB.HOOKS.post.push((dt,carNear)=>{const pr=document.getElementById('prompt');const tag=SB.TOUCH?'Toca <b>AUTO</b>: ':'<b>E</b> ';
  if(inside()&&!carNear){let m='';if(training)m=tag+'Terminar entrenamiento';else if(nearBag())m=tag+'Entrenar en el saco';else if(nearRack())m=tag+'Armero del dojo';else if(nearRing()&&!spar)m=tag+'Sparring kickboxing'+(SB.TOUCH?'':' · <b>R</b> taekwondo');if(m){pr.style.display='block';pr.innerHTML=m}}
  if(training)updTraining(dt);
  if(spar&&(Math.hypot(P.x-RX,P.z-RZ)>RS)){finishSpar(false)}});
SB.HOOKS.world.push((dt,t,px,pz)=>{const near=Math.hypot(px-cx,pz-cz)<160;const ins=inside();
  roof.visible=!ins;for(const b of beams)b.visible=!ins;
  const night=SB.timeIdx===2;for(const l of lamps)l.intensity=near?(night?14:(ins?6:0)):0;
  panel.style.display=ins?'block':'none';
  if(ins)panel.innerHTML=`<b>DOJO STYLE.BOLT</b><br>Nivel ${lvl()} · Alumnos ${students()}<br>Fuerza ${S.str} · Técnica ${S.tec} · Resistencia ${S.res}<br>Sparring ganados ${S.wins}`;
  for(const b of bags){b.wx+=-b.ax*7*dt;b.wz+=-b.az*7*dt;b.wx*=Math.exp(-1.5*dt);b.wz*=Math.exp(-1.5*dt);b.ax=clamp(b.ax+b.wx*dt,-.5,.5);b.az=clamp(b.az+b.wz*dt,-.5,.5);b.piv.rotation.set(b.ax,0,b.az)}
  for(const s of team){s.F.root.visible=near;if(!near)continue;const u=((t+s.ph)%1.6)/1.6;FI.poseStance(s.F,t,dt,0);FI.poseCombat(s.F,1,{name:s.drill,u},false);
    if(u<.02)s.drill=pick(['jab','cross','front','round','jab','hook']);
    s.F.root.position.set(s.x,fy,s.z);s.F.root.rotation.set(0,s.face,0)}
  sensei.F.root.visible=near;if(near){FI.poseWalk(sensei.F,0,dt);sensei.F.aL.sh.rotation.x=-.3;sensei.F.aR.sh.rotation.x=-1.4+Math.sin(t*2)*.15;sensei.F.aR.el.rotation.x=-.6;sensei.F.root.position.set(sensei.x,fy,sensei.z);sensei.F.root.rotation.set(0,sensei.face+Math.sin(t*.5)*.4,0)}});
// 15.8: los arbustos sembrados antes de levantar el dojo asomaban por el piso
let poda=0;SB.HOOKS.world.push(()=>{if(poda||!SB.foliage||!SB.foliage.shrub||!SB.player||Math.abs(SB.player.z-cz)>200)return;poda=1;const im=SB.foliage.shrub,M=new THREE.Matrix4(),Z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<im.count;i++){im.getMatrixAt(i,M);const x=M.elements[12],z=M.elements[14];if(x>X0-1&&x<X1+1&&z>Z0-1&&z<Z1+1)im.setMatrixAt(i,Z)}im.instanceMatrix.needsUpdate=true});
SB.dojo={cx,cz,fy,startTraining,startSpar,bags,X0,X1,Z0,Z1,RX,RZ,RS,AX,AZ,wallH,gainDojo,lvl,students,inside,get busy(){return !!(spar||training)},sensei,lamps};
