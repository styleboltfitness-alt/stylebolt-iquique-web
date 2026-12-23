// STYLE.BOLT: Iquique · módulo de guardado de partida
// Guarda posición, orientación, dinero, hora del día y salud en el navegador (localStorage).
const KEY='sb_save_v1';
const ready=()=>new Promise(r=>{if(window.SB)return r(window.SB);addEventListener('sb-ready',()=>r(window.SB),{once:true})});
const SB=await ready();

function read(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){return null}}
function write(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(_){}}
let data=read(),loaded=false,last=0;

function snapshot(){const p=SB.player,c=p.car;return{v:1,ts:Date.now(),x:c?c.x:p.x,z:c?c.z:p.z,face:c?c.h:p.face,
  money:SB.MIS.money,time:SB.timeIdx,clock:SB.clock,hp:p.hp??100,stats:p.stats||{}}}
function save(){if(window.__sbNoSave||!loaded)return;/* 3.5.0-beta.15: nadie guarda antes de cargar, o se pisa la partida anterior */if(!SB.started||!SB.nico||SB.player.seq)return;data=snapshot();write(data)}
function restore(){loaded=true;if(!data)return;
  SB.respawn(data.x,data.z,data.face||0);
  if(typeof data.money==='number'){SB.MIS.money=Math.max(SB.MIS.money,data.money);const m=document.getElementById('money');if(m)m.textContent='$'+SB.MIS.money.toLocaleString('es-CL')}
  if(typeof data.clock==='number'&&SB.setClock)SB.setClock(data.clock);else if(typeof data.time==='number'&&data.time!==SB.timeIdx)SB.setTime(data.time);
  if(typeof data.hp==='number')SB.player.hp=Math.max(30,data.hp);
  if(data.stats){const st=SB.player.stats||(SB.player.stats={});for(const k of Object.keys(st))if(!(k in data.stats))delete st[k];Object.assign(st,data.stats)}
  SB.showZone('Partida cargada','Sigues donde quedaste')}

// botón "Nueva partida" en la pantalla de inicio (solo si hay una partida guardada)
if(data){const card=document.getElementById('card'),go=document.getElementById('go');
  const b=document.createElement('button');b.id='newg';b.textContent='Nueva partida';
  b.style.cssText='margin:10px auto 0;display:block;background:none;border:1px solid rgba(255,255,255,.5);color:#fff;font:600 15px "Barlow Condensed",sans-serif;padding:6px 16px;border-radius:6px;cursor:pointer;min-height:36px';
  b.onclick=()=>{try{localStorage.removeItem(KEY)}catch(_){}data=null;b.remove();go.click()};
  go.insertAdjacentElement('afterend',b)}

function tick(){const t=performance.now();
  if(SB.started&&SB.nico&&!loaded){const had=!!data;restore();SB.restored=true;dispatchEvent(new CustomEvent('sb-restored',{detail:{hadSave:had}}))}
  if(SB.started&&loaded&&t-last>10000){last=t;save()}
  requestAnimationFrame(tick)}
tick();
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
SB.save=save;SB.hasSave=()=>!!data;SB.resetSave=()=>{try{localStorage.removeItem(KEY)}catch(_){}data=null};
