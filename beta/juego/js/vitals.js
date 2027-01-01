// STYLE.BOLT: Iquique · módulo de salud y energía
// Salud: baja con atropellos, choques fuertes y caídas; se recupera sola. En 0, Goku se desmaya y despierta en Plaza Prat.
// Energía: la resistencia del sprint (player.stam), ahora visible.
const ready=()=>new Promise(r=>{if(window.SB)return r(window.SB);addEventListener('sb-ready',()=>r(window.SB),{once:true})});
const SB=await ready();
const P=SB.player;P.hp=P.hp??100;

const css=document.createElement('style');css.textContent=`
#vit{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 204px);width:190px;display:none}
#vit .bar{height:9px;background:rgba(10,12,18,.75);border:1px solid rgba(255,255,255,.25);border-radius:5px;margin-top:5px;overflow:hidden}
#vit .bar i{display:block;height:100%;width:100%;transition:width .25s}
#vit #hpB i{background:linear-gradient(90deg,#d63a3a,#ff6b5a)}#vit #enB i{background:linear-gradient(90deg,#d9d9d9,#ffffff)}
#vit.hurt #hpB{box-shadow:0 0 10px #ff3b3b}
#vfade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .8s}
#vhit{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(190,0,0,.55));transition:opacity .4s}
@media (max-width:700px){#vit{width:140px;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 152px)}}`;
document.head.appendChild(css);
const hud=document.getElementById('hud');
const vit=document.createElement('div');vit.id='vit';vit.innerHTML='<div class="bar" id="hpB" title="Salud"><i></i></div><div class="bar" id="enB" title="Energía"><i></i></div>';hud.appendChild(vit);
const fade=document.createElement('div');fade.id='vfade';document.body.appendChild(fade);
const hit=document.createElement('div');hit.id='vhit';document.body.appendChild(hit);

let lastDmg=-99,prevFl=0,prevDmg=new Map(),airTop=null,down=false,hitT=0;
function damage(n,why){if(down||n<=0)return;P.hp=Math.max(0,P.hp-n);lastDmg=performance.now()/1000;hitT=.6;
  if(P.hp<=0)faint();}
function faint(){down=true;const H=SB.home&&SB.player.stats&&SB.player.stats.home&&SB.player.stats.home.spawn?SB.home:null;SB.showZone('Te desmayaste','Pierdes $500 y despiertas en '+(H?'tu casa':'Plaza Prat'));fade.style.opacity=1;
  setTimeout(()=>{SB.MIS.money=Math.max(0,SB.MIS.money-500);const m=document.getElementById('money');if(m)m.textContent='$'+SB.MIS.money.toLocaleString('es-CL');
    if(H)SB.respawn(H.x,H.z,H.face);else SB.respawn(18,40,Math.PI);P.hp=60;setTimeout(()=>{fade.style.opacity=0;down=false},400)},1300)}

let t0=performance.now();
function tick(){const now=performance.now(),dt=Math.min(.1,(now-t0)/1000);t0=now;
  if(SB.started&&SB.nico){vit.style.display='block';
    // atropello: el tráfico marca flinch al pasar rozando a velocidad
    if(!P.car&&P.flinch>prevFl+.3)damage(14,'atropello');prevFl=P.flinch;
    // choques fuertes en auto: sube el daño del vehículo
    for(const c of SB.cars){const d0=prevDmg.get(c)??c.damage;if(c===P.car&&c.damage>d0+.02)damage((c.damage-d0)*120,'choque');prevDmg.set(c,c.damage)}
    // caídas desde altura
    if(!P.car&&!P.seq){if(P.vy<-1){airTop=airTop===null?P.y:Math.max(airTop,P.y)}else if(airTop!==null){const drop=airTop-P.y;if(drop>6)damage((drop-5)*9,'caída');airTop=null}}
    else airTop=null;
    // recuperación
    if(now/1000-lastDmg>6&&P.hp<100)P.hp=Math.min(100,P.hp+dt*2.5);
    hitT=Math.max(0,hitT-dt);hit.style.opacity=Math.max(hitT*1.4,P.hp<30?.35+Math.sin(now/250)*.15:0);
    vit.firstChild.firstChild.style.width=P.hp+'%';vit.lastChild.firstChild.style.width=(P.stam*100)+'%';vit.classList.toggle('hurt',P.hp<30)}
  requestAnimationFrame(tick)}
tick();
SB.damage=damage;SB.heal=n=>{P.hp=Math.min(100,P.hp+n)};
