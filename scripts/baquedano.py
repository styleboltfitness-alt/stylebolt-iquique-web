# Casas reales del Paseo Baquedano -> js/baq_data.js
# Uso: python3 scripts/baquedano.py <plantas.pkl> <salida.js> [plano.png]
#   plantas.pkl: ([(poligono shapely en metros del juego, fuente, altura, nombre)], [(x,z,nombre,tipo,confianza,direccion)]) sacado de
#   Overture Maps (edificios: OpenStreetMap, Google Open Buildings, Microsoft; lugares: numeración de Baquedano).
# Plantas y numeración son reales. Pisos: los de OSM cuando existen; el resto es estimado (el modelo no es un levantamiento).
import sys,json,math,pickle,re,random
from collections import Counter
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
SRC,OUT=sys.argv[1:3]
def load(f):
  s=open(f).read();o=[]
  if 'window.SB_CENTRO_DATA=' in s:
    D=json.JSONDecoder().raw_decode(s[s.index('window.SB_CENTRO_DATA=')+22:])[0];return D['streets'],D['bld'],D['blocks']
  g=lambda k:json.JSONDecoder().raw_decode(s[s.index(k)+len(k):])[0]
  return g('D.streets.push(...'),g('D.bld.push(...'),g('D.blocks.push(...')
c,u=load('js/centro_data.js'),load('js/sector_union.js')
BLD=c[1]+u[1]
ax=[p for S in (c[0],u[0]) for t in S if t['k']=='baq' and t['pts'][-1][1]>300 for p in t['pts']];ax=sorted({tuple(p) for p in ax},key=lambda p:p[1])
AX=LineString([(ax[0][0],50)]+[p for p in ax if p[1]>55])
def axx(z):
  P=list(AX.coords)
  for a,b in zip(P,P[1:]):
    if a[1]<=z<=b[1]:return a[0]+(b[0]-a[0])*(z-a[1])/((b[1]-a[1]) or 1)
  return P[-1][0]
B,PL=pickle.load(open(SRC,'rb'))
Z=lambda q:Polygon(q).buffer(0)
TEATRO=Z([(-27.7,114.1),(-30.7,112.8),(-24.8,95.1),(-26.7,94.2),(-19.2,71.9),(-14.4,72.4),(-14,70.3),(17.8,73.9),(16.1,78.6),(5.7,108.1),(-.5,125.8),(-6.9,123.1)])
CASINO=Z([(44,-40),(44.3,-50.5),(46.2,-50.5),(72.5,-49.9),(81.4,-49.7),(81,-33.3),(64.7,-33.7),(64.8,-37.6),(44,-38.1)])
PROTE=Z([(-19.2,71.9),(-34.8,70.1),(-35.6,90),(-26.7,94.2)])
big=lambda g:max([q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon'] or [Polygon()],key=lambda q:q.area)
slab=unary_union([Z(b['p']) for b in c[2]+u[2]])
KEEP=8.15
OSM={}  # pisos anotados en OSM, por posicion
LEV=[(12,143,3),(43,676,1),(48,783,2)]
NOM=[(18,97,-1,'PASEO ARTESANAL LUIS URIBE'),(12,143,-1,'CASA DE LA CULTURA'),(20,196,-1,'MUSEO DEL DEPORTE'),(12,300,-1,'MUSEO REGIONAL'),(50,279,1,'SALA DE ARTE CASA COLLAHUASI'),(18,450,-1,'MINISTERIO DE LAS CULTURAS'),(53,764,1,'UNIVERSIDAD BOLIVARIANA'),(48,783,1,'MUSEO MILITAR TARAPACÁ')]
raw=[]
for p,ds,h,n in B:
  q=p.centroid
  if not(-25<q.x<95 and 56<q.y<922) or 'Astoreca' in (n or ''):continue
  a=axx(q.y);s=1 if q.x>a else -1
  if min(abs(x-axx(z)) for x,z in p.exterior.coords)>14.5:continue
  raw.append((p,s,ds,0))
seen=unary_union([r[0] for r in raw]+[TEATRO,CASINO,PROTE])
ast=[Z(b['p']) for b in BLD if 'Astoreca' in b.get('n','')]
seen=unary_union([seen]+ast)
reales=[(min(z),max(z),q[1]) for q in raw for z in [[v[1] for v in q[0].exterior.coords]]];fuera=set()
# lo que el juego ya tenia en ese frente (lotes de relleno) pasa a ser casa del paseo si no choca con una planta real
for b in BLD:
  p=Z(b['p']);q=p.centroid
  if not(56<q.y<915) or 'Astoreca' in b.get('n',''):continue
  d=[abs(x-axx(z)) for x,z in p.exterior.coords]
  if min(d)>12.5 or abs(q.x-axx(q.y))>45:continue
  r=big(p.difference(seen.buffer(.25)))
  if r.is_empty or r.area<35:continue
  zz=[z for x,z in r.exterior.coords if abs(x-axx(z))<min(d)+3]
  k=1 if q.x>axx(q.y) else -1;w=max(zz)-min(zz) if len(zz)>1 else 0
  if r.area<70 or w<5.2 or r.area/w<7 or sum(max(0,min(max(zz),v)-max(min(zz),u)) for u,v,t in reales if t==k)>.3*w:fuera.add('%g,%g'%tuple(b['p'][0]));continue
  if len(zz)<2 or max(zz)-min(zz)<4.2:continue
  raw.append((r,1 if q.x>axx(q.y) else -1,'relleno',1))
casas=[];polys=[]
for p,s,ds,e in sorted(raw,key=lambda r:r[0].centroid.y):
  strip=Polygon([(x+s*KEEP,z) for x,z in AX.coords]+[(x+s*(KEEP+75),z) for x,z in reversed(AX.coords)])
  p=big(p.buffer(0).intersection(strip).intersection(slab.buffer(-.15)));p=big(p.difference(unary_union([q.buffer(.12) for q in polys+ast+[TEATRO,PROTE]])))
  p=big(p.buffer(-.4,join_style=2).buffer(.4,join_style=2)).simplify(.35)
  if p.is_empty or p.area<30:continue
  dist=lambda x,z:s*(x-axx(z));dm=min(dist(x,z) for x,z in p.exterior.coords)
  fz=[z for x,z in p.exterior.coords if dist(x,z)<dm+3.2];z0,z1=min(fz),max(fz)
  if z1-z0<3.4:continue
  def front(z):
    r=p.intersection(LineString([(axx(z),z),(axx(z)+s*90,z)]));return None if r.is_empty else min(s*(x-axx(z)) for g in getattr(r,'geoms',[r]) for x,_ in g.coords)
  L=z1-z0;f0,f1=front(z0+.12*L),front(z1-.12*L)
  if f0 is None or f1 is None:continue
  if abs(f0-f1)>3:f0=f1=min(f0,f1)
  k=(f1-f0)/(.76*L);d0=f0-k*.12*L;d1=f1+k*.12*L
  A=(axx(z0)+s*max(KEEP,d0),z0);Bq=(axx(z1)+s*max(KEEP,d1),z1)
  ct=p.centroid;num=Counter()
  for x,z,n,_,cf,ad in PL:
    m=re.search(r'Baquedano,?\s*(?:N[°o]?\s*)?(\d{3,4})\b',ad or '')
    if m and cf>.6 and (int(m[1])%2==0)==(s>0) and z0-.5<z<z1+.5 and s*(x-axx(z))>-6:num[int(m[1])]+=cf
  nm=next((n for x,z,q,n in NOM if q==s and not e and p.buffer(3).contains(Point(x,z))),'')
  lv=next((f for x,z,f in LEV if p.distance(Point(x,z))<2),0)
  casas.append(dict(P=p,s=s,a=A,b=Bq,n=nm,num=num.most_common(1)[0][0] if num else 0,f=lv,e=e,ds=ds));polys.append(p)
for h in casas:h['num']={'CASA DE LA CULTURA':789,'MUSEO REGIONAL':951,'MUSEO DEL DEPORTE':837,'PASEO ARTESANAL LUIS URIBE':0}.get(h['n'],h['num'])
used={h['num'] for h in casas if h['n']}
for h in casas:   # un numero solo una vez
  if h['num'] in used and not h['n']:h['num']=0
  used.add(h['num'])
ALL=unary_union(polys+[TEATRO,CASINO,PROTE]);quita={}
rest=[]
for b in BLD:
  p=Z(b['p']);key='%g,%g'%tuple(b['p'][0])
  if 'Astoreca' in b.get('n',''):rest.append(p);continue
  i=p.intersection(ALL).area
  if p.intersects(box(-44,48,32,70)) and p.centroid.y<74:quita[key]=0;continue   # Thompson es peatonal frente al teatro
  if key in fuera:quita[key]=0;continue
  if i<.5 and 50<p.centroid.y<918 and min(abs(x-axx(z)) for x,z in p.exterior.coords)<13:quita[key]=0;continue
  if i<.5:rest.append(p);continue
  r=big(p.difference(ALL.buffer(.2,join_style=2))).simplify(.2)
  if r.area<40 or r.area<.4*p.area or 50<r.centroid.y<918 and min(abs(x-axx(z)) for x,z in r.exterior.coords)<13:quita[key]=0
  else:quita[key]=[[round(x,1),round(z,1)] for x,z in list(r.exterior.coords)[:-1]];rest.append(r)
near=unary_union(polys+rest+[TEATRO,CASINO,PROTE])
R=lambda P:[[round(x,2),round(z,2)] for x,z in P]
def rec(h):
  c=[p for p in list(h['P'].exterior.coords)[:-1]]
  if h['P'].exterior.is_ccw is False:c=c[::-1]
  op=[]
  for i in range(len(c)):
    a,b=c[i],c[(i+1)%len(c)];l=math.dist(a,b)
    if l<2.6:continue
    m=((a[0]+b[0])/2,(a[1]+b[1])/2);n=((b[1]-a[1])/l,-(b[0]-a[0])/l)
    if not near.intersects(Point(m[0]+n[0]*2.6,m[1]+n[1]*2.6)):op.append(i)
  return {'p':R(c),'s':h['s'],'a':R([h['a']])[0],'b':R([h['b']])[0],'o':op,**({'n':h['n']} if h['n'] else {}),**({'u':h['num']} if h['num'] else {}),**({'f':h['f']} if h['f'] else {}),**({'e':1} if h['e'] else {})}
ccw=lambda P:list(P.exterior.coords)[:-1][::1 if P.exterior.is_ccw else -1]
D={'casas':[rec(h) for h in casas],'quita':quita,'teatro':R(ccw(TEATRO)),'casino':R(ccw(CASINO)),'protectora':R(ccw(PROTE)),'eje':R(AX.simplify(.05).coords)}
open(OUT,'w').write('/* baq_data.js 1.0 · Casas del Paseo Baquedano y edificios de la Plaza Prat (Iquique). Plantas: Overture Maps Foundation 2026-12-16 (© OpenStreetMap contributors, ODbL; Google Open Buildings, CC BY 4.0 / ODbL; Microsoft, ODbL). Generado por scripts/baquedano.py */\nwindow.SB_BAQ='+json.dumps(D,separators=(',',':'),ensure_ascii=False)+';\n(function(C,Q){if(!C)return;for(const b of C.bld){const k=b.p[0][0]+","+b.p[0][1];if(k in Q){if(Q[k])b.p=Q[k];else b.x=1}}for(const q of C.zonas||[])if(q.fence)q.fence=q.fence.filter(f=>!(f[1]<920&&Math.abs(f[0]-27)<17&&Math.abs(f[2]-27)<17))})(window.SB_CENTRO_DATA,window.SB_BAQ.quita);\n')
print(len(casas),'casas',Counter(h['ds'][:6] for h in casas),'con numero',sum(h['num']>0 for h in casas),'quitadas',sum(v==0 for v in quita.values()),'recortadas',sum(v!=0 for v in quita.values()))
for h in casas:print(round(h['a'][1]),round(h['b'][1]),h['s'],round(math.dist(h['a'],h['b']),1),round(h['P'].area),h['num'],h['n'],h['ds'][:5],h['f'])
if len(sys.argv)>3:
  import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
  fig,A=plt.subplots(1,3,figsize=(20,21))
  for k,(a,b) in enumerate([(-70,270),(260,600),(590,930)]):
    for p in rest:A[k].fill(*p.exterior.xy,c='#ccd')
    for h in casas:A[k].fill(*h['P'].exterior.xy,c='#e8b' if h['e'] else '#8c8',ec='k');A[k].plot(*zip(h['a'],h['b']),c='r',lw=2)
    for p in (TEATRO,CASINO,PROTE):A[k].fill(*p.exterior.xy,c='gold')
    A[k].plot(*AX.xy,c='b');A[k].set_xlim(-60,130);A[k].set_ylim(b,a);A[k].set_aspect('equal')
  fig.tight_layout();fig.savefig(sys.argv[3],dpi=50)
