# Sectores reales de Iquique desde OpenStreetMap (ODbL) -> js/sector_<id>.js (se suma a SB_CENTRO_DATA)
# Uso: python3 scripts/sector_osm.py <id> <carpetas con .osm separadas por coma> <costx.json: [[z, x del eje de la costanera del juego], ...]> <salida.js> [plano.png]
# Calles, sentidos de tránsito, áreas verdes, canchas y 100 huellas son de OSM. Donde OSM no tiene huellas, las casas son relleno por frente de calle.
import sys,glob,math,json,random,xml.etree.ElementTree as ET
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,polygonize
from shapely.strtree import STRtree
SEC,SRCS,CX,OUT=sys.argv[1:5]
CFG={'brava':dict(n='Playa Brava interior',x1=2150,z0=2950,z1=4350,hist=0,seed=15,libre=[[[1915,3036],[2112,3005],[2112,3275],[1925,3275]]],av={'Playa Brava','Genaro Gallo','Manuel Castro Ramos','Avenida Santiago Polanco','Tadeo Haenke','Avenida Salvador Allende Gossens','Playa Blanca','Playa El Águila'},lm={'estadio':'w38341486'}),
 'sur':dict(n='Iquique',x1=2150,z0=-150,z1=2950,x0=450,zx=650,auto=1,seed=33,av=None,hist=lambda x,z:.42 if x<1000 and z<1000 else .15 if z<1200 else 0,lm={'mercado':'w448686459','mall':'w114876945','hospital':'w114874530','cementerio3':'w196846557'}),
 'union':dict(n='Baquedano a Cavancha',paseo={'Baquedano':'Paseo Baquedano'},x1=850,z0=650,z1=1750,auto=1,seed=61,av=None,hist=lambda x,z:.42 if z<1000 else .15 if z<1200 else 0,lm={}),
 'morro':dict(n='El Morro',x1=-50,z0=-150,z1=650,auto=1,seed=47,av=None,hist=.6,lm={}),
 'norte':dict(n='Centro norte',x1=1350,z0=-450,z1=-150,hist=.5,seed=21,drop={'San Martín'},libre=[[[1088,-215],[1124,-204],[1156,-157],[1112,-152],[1088,-165]]],av={'Esmeralda','Bolívar','Sotomayor','Obispo Labbé','Eleuterio Ramírez','Barros Arana','Vivar','Héroes de la Concepción','21 de Mayo','Patricio Lynch','Juan Martínez'},lm={'catedral':'w620516809','cementerio1':'w30732404','estacion':[[338,-408],[338,-366],[425,-372],[425,-408]]})}[SEC]
X0,ZX=CFG.get('x0'),CFG.get('zx')   # al norte de zx la zona empieza en x0 (el centro ya es real) y al sur en la costanera
random.seed(CFG['seed'])
FILES=sorted(f for d in SRCS.split(',') for f in glob.glob(d+'/*.osm'))
la0,lo0=-20.214065585714284,-70.15240047142858;C=math.cos(math.radians(la0))
g=lambda lat,lon:(round((lon-lo0)*C*111320,1),round(-(lat-la0)*110574,1))
X1,Z0,Z1=CFG['x1'],CFG['z0'],CFG['z1']          # límites oriente, norte y sur: calles de la grilla del juego
cx=json.load(open(CX))
def costx(z):
  i=max(0,min(len(cx)-2,int((z-cx[0][0])//10)));a,b=cx[i],cx[i+1];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])
coast=[(costx(z),z) for z in range(ZX if X0 is not None else Z0,Z1+1,10)];COR=[(X0,Z0),(X0,ZX)] if X0 is not None else []
ZONE=Polygon(COR+coast+[(X1,Z1),(X1,Z0)])
INT=Polygon([(x+7,z) for x,z in COR]+[(x+10,z+(7 if COR and i==0 else 0)) for i,(x,z) in enumerate(coast)]+[(X1,Z1),(X1,Z0)]).buffer(0).intersection(box(-1000,Z0+7,X1-7,Z1-7)).buffer(0)
if COR:INT=INT.difference(box(-1000,ZX-1,X0+7,ZX+7)).buffer(0)
N={};W={};R=[]
for f in FILES:
  try:r=ET.parse(f).getroot()
  except ET.ParseError:continue
  for n in r.iter('node'):N[n.get('id')]=g(float(n.get('lat')),float(n.get('lon')))
  for w in r.iter('way'):W[w.get('id')]=({x.get('k'):x.get('v') for x in w.iter('tag')},[x.get('ref') for x in w.iter('nd')])
  for q in r.iter('relation'):R.append(({x.get('k'):x.get('v') for x in q.iter('tag')},[m.get('ref') for m in q.iter('member') if m.get('type')=='way' and m.get('role')!='inner']))
def prof(t):
  h=t.get('highway','').replace('_link','');one=t.get('oneway')=='yes';ln=int(t.get('lanes') or 0) if (t.get('lanes') or '').isdigit() else 0
  if h in('primary','trunk'):return (7.4 if one else 11),3.0
  if h=='secondary':return (3.3*max(2,ln)+.8 if one else 10.5),3.0
  if h=='tertiary':return (7.4 if one else 9.5),3.0
  if h in('residential','unclassified'):return (7.2 if ln!=1 else 6),2.4
  if h=='living_street':return 5.6,1.3
  if h=='pedestrian' and t.get('name','') in CFG.get('paseo',()):return 16,0   # paseo peatonal ancho
  return None
B=[LineString([(X1,Z0-60),(X1,Z1+60)]),LineString([(X0 if COR else coast[0][0],Z0),(X1+60,Z0)]),LineString([(coast[-1][0],Z1),(X1+60,Z1)]),LineString(coast)]
if COR:B+=[LineString([(X0,Z0),(X0,ZX)]),LineString([(coast[0][0],ZX),(X0,ZX)])]
BB=[l.buffer(15 if k!=3 else 19,cap_style=2) for k,l in enumerate(B)];CLS=set()
raw=[]
for i,(t,nd) in W.items():
  if t.get('name','').startswith('Avenida Arturo Prat') or t.get('name') in CFG.get('drop',()):continue
  p=prof(t);pts=[N[k] for k in nd if k in N]
  if not p or len(pts)<2:continue
  ls=LineString(pts).intersection(ZONE)
  if CFG.get('auto'):
    if t.get('junction')=='roundabout' and ls.distance(LineString(coast))<45:continue
    for bb in BB:   # lo que corre pegado a una calle de borde se suprime: ya está esa calle
      if ls.intersection(bb).length>42:ls=ls.difference(bb)
    if t.get('highway') in('primary','trunk','secondary','tertiary') and t.get('name'):CLS.add(t['name'])
  for q in getattr(ls,'geoms',[ls]):
    if q.geom_type=='LineString' and q.length>8:raw.append([t.get('name',''),p[0],p[1],t.get('oneway')=='yes',list(q.coords)])
# une tramos consecutivos de la misma calle: menos cruces falsos y tráfico más largo
def ang(a,b):return math.atan2(b[1]-a[1],b[0]-a[0])
def ok(u,v):return abs((u-v+math.pi)%(2*math.pi)-math.pi)<.6
def une(raw):
  ch=True
  while ch:
    ch=False
    for i in range(len(raw)):
      for j in range(len(raw)):
        if i==j:continue
        a,b=raw[i],raw[j]
        if abs(a[1]-b[1])>2:continue
        A,Bq=a[4],b[4]
        if not a[3]:
          if math.dist(A[-1],Bq[-1])<1:Bq=Bq[::-1]
          elif math.dist(A[0],Bq[0])<1:A=A[::-1]
        if math.dist(A[-1],Bq[0])<1 and ok(ang(A[-2],A[-1]),ang(Bq[0],Bq[1])):
          raw[i]=[a[0],max(a[1],b[1]),max(a[2],b[2]),a[3],A+Bq[1:]];raw.pop(j);ch=True;break
      if ch:break
  return raw
gru={}
for a in raw:gru.setdefault((a[0],a[3]),[]).append(a)
raw=[a for l in gru.values() for a in une(l)]
# alarga hasta el límite los extremos que quedan a menos de 26 m
def ext(a,b):
  L=math.dist(a,b) or 1;dx,dz=(a[0]-b[0])/L,(a[1]-b[1])/L;ray=LineString([a,(a[0]+dx*26,a[1]+dz*26)]);best=None
  for l in B:
    q=ray.intersection(l)
    for p in ([q] if q.geom_type=='Point' else []):
      d=Point(a).distance(p)
      if d>.5 and (best is None or d<best[0]):best=(d,(p.x,p.y))
  return best and best[1]
streets=[]
for n,w,sw,ow,c in raw:
  e=ext(c[0],c[1]);c=([e] if e else [])+c;e=ext(c[-1],c[-2]);c=c+([e] if e else [])
  c=list(LineString(c).simplify(.35).coords)
  if LineString(c).length<14:continue
  streets.append({'n':CFG.get('paseo',{}).get(n,n),'k':'baq' if n in CFG.get('paseo',()) else 'car','w':round(w,1),'sw':sw,'ow':ow,'pts':[[round(x,1),round(z,1)] for x,z in c]})
L=[LineString(s['pts']) for s in streets]
road=unary_union([l.buffer(s['w']/2,cap_style=1,join_style=1) for l,s in zip(L,streets)]).buffer(.01)
fac=unary_union([l.buffer(s['w']/2+s['sw'],cap_style=1,join_style=1) for l,s in zip(L,streets)]+[LineString(B[3]).buffer(10+3.6)]+[l.buffer(7+3) for k,l in enumerate(B) if k!=3])
def area_of(test):
  o=[]
  for t,nd in W.values():
    if test(t):
      p=[N[k] for k in nd if k in N]
      if len(p)>3 and nd[0]==nd[-1]:o.append((t,Polygon(p).buffer(0)))
  for t,ms in R:
    if test(t):
      for q in polygonize(unary_union([LineString([N[k] for k in W[m][1] if k in N]) for m in ms if m in W and len(W[m][1])>1])):o.append((t,q))
  return [(t,p) for t,p in o if p.intersects(INT)]
parks=area_of(lambda t:t.get('leisure') in('park','garden') or t.get('landuse')=='grass')
pitch=area_of(lambda t:t.get('leisure')=='pitch');pool=area_of(lambda t:t.get('leisure')=='swimming_pool')
campus=area_of(lambda t:(t.get('amenity') in('university','college','school')+(('hospital','kindergarten','marketplace','parking','prison','police','grave_yard') if CFG.get('auto') else ()) or CFG.get('auto') and (t.get('landuse') in('military','cemetery','railway') or t.get('leisure')=='sports_centre' or t.get('power')=='substation')) and 'building' not in t)
PK=unary_union([p for _,p in parks+pitch+pool]) ;LM={k:Polygon([N[q] for q in W[v[1:]][1] if q in N]).buffer(0) if isinstance(v,str) else Polygon(v) for k,v in CFG['lm'].items()}
LMU=unary_union(list(LM.values()))
UN=[p for t,p in area_of(lambda t:'building' in t and ('UNAP' in t.get('name','') or 'Facultad' in t.get('name','') or 'Universidad' in t.get('name','')))]
CAMP=unary_union([p for _,p in campus]+[LMU.buffer(9)]+[Polygon(p) for p in CFG.get('libre',[])]+([unary_union(UN).convex_hull.buffer(24)] if UN else []))
blocks=[];cores=[]
for b in INT.difference(road).geoms:
  if b.area<25:continue
  thin=4*math.pi*b.area/b.length**2
  k=b.intersection(PK).area/b.area
  t='green' if (thin<.12 and b.area/b.length<4.2) or (b.area<260) or k>.7 and b.area<3000 else 'park' if k>.6 else 'block'
  s=b.simplify(.25)
  blocks.append({'t':t,'p':[[round(x,1),round(z,1)] for x,z in list(s.exterior.coords)[:-1]]})
  if t=='block':
    c=b.difference(fac)
    cores+= [q for q in getattr(c,'geoms',[c]) if q.geom_type=='Polygon' and q.area>40]
CORE=unary_union(cores)
bld=[];occ=[]
NOSHOW={'Pronto','Shell','Baño'}   # marcas comerciales y menores: sin nombre
def push(p,f,s,n='',**k):
  p=p.buffer(-.12).simplify(.25)
  if p.is_empty:return False
  if hasattr(p,'geoms'):p=max(p.geoms,key=lambda q:q.area)
  if p.area<20:return False
  bld.append({'p':[[round(x,1),round(z,1)] for x,z in list(p.exterior.coords)[:-1]],'f':f,'s':s,**({'n':n} if n else {}),**k});return True
HF={'apartments':12,'hotel':6,'house':2,'university':3,'stadium':3,'church':2}
nO=nT=0
for t,p in area_of(lambda t:'building' in t and t['building']!='roof'):
  if p.intersection(LMU).area>.3*p.area:continue
  q=p.intersection(INT).difference(road.buffer(.8))
  for q in getattr(q,'geoms',[q]):
    if q.geom_type!='Polygon' or q.area<20:continue
    lv=t.get('building:levels');f=int(float(lv)) if lv else HF.get(t['building'],3 if q.area>350 else 2 if q.area>90 else 1)
    n=t.get('name','')
    if CFG.get('auto'):
      if t.get('shop') or t.get('amenity') in('fuel','fast_food','bank','pharmacy','cafe','restaurant','convenience') or 'Isla verde' in n:n=''
      ct=q.centroid;alto=1250<ct.y<2950 and ct.x-costx(ct.y)<340 and 240<q.area<1300 and 4*math.pi*q.area/q.length**2>.5
      if not lv and alto and t['building'] in('yes','apartments','residential') and not t.get('amenity') and not n:f=random.randint(11,23);nT+=1   # torres frente al mar: OSM trae la huella, la altura es estimada
      if f>=9:n='' if t['building']!='hotel' else n
    if push(q,f,'mod' if f>=3 or n else 'res','' if n in NOSHOW else n,o=1):nO+=1;occ.append(q.buffer(.8))
OCC=unary_union(occ+[PK.buffer(1),CAMP])
# casas y locales por frente de calle
AV=CFG['av'] or CLS;_t=None
hst=(lambda m:CFG['hist'] if not callable(CFG['hist']) else CFG['hist'](*m))
SL=list(zip(L,streets));CL=LineString(coast);BL=[l for k,l in enumerate(B) if k!=3];ST=STRtree(L);OT=STRtree(list(OCC.geoms))
def facing(m,nr):
  q=Point(m[0]+nr[0]*4,m[1]+nr[1]*4)
  if CL.distance(q)<16:return 'COSTA',0
  c=[SL[int(k)] for k in ST.query(q.buffer(30))]
  if not c:return (None,0)
  b=min(c,key=lambda e:e[0].distance(q)-e[1]['w']/2);d=b[0].distance(q)-b[1]['w']/2
  if min(l.distance(q) for l in BL)-7<d:return 'BORDE',9
  return (b[1]['n'],b[1]['w']) if d<6 else (None,0)
fence=[];nl=0
for core in sorted(getattr(CORE,'geoms',[CORE]),key=lambda q:-q.area):
  cs=core.simplify(.7);ex=list(cs.exterior.coords);free=core.difference(unary_union([OT.geometries[int(k)] for k in OT.query(core)]));E=[]
  for i in range(len(ex)-1):
    a,b=ex[i],ex[i+1];l=math.dist(a,b)
    if l<5:continue
    u=((b[0]-a[0])/l,(b[1]-a[1])/l);n=(u[1],-u[0]);m=((a[0]+b[0])/2,(a[1]+b[1])/2)
    if cs.contains(Point(m[0]+n[0]*.5,m[1]+n[1]*.5)):n=(-n[0],-n[1])
    nm,w=facing(m,n)
    if nm is None:continue
    E.append((0 if nm=='COSTA' else 1 if nm in AV else 2,-l,a,b,l,u,n,nm,w))
  for pr,_,a,b,l,u,n,nm,w in sorted(E,key=lambda e:e[:2]):
    t=0.
    while t<l-4:
      zc=a[1]+u[1]*t;tower=bool(CFG.get('auto')) and pr==0 and (1240<zc<1720 or 2560<zc<2860) and l-t>24 and random.random()<.5   # solo el frente de Cavancha, donde sí hay torres y OSM trae pocas huellas
      ww=random.uniform(22,28) if tower else random.uniform(9,16) if pr<2 else random.uniform(7,10.5)
      if l-t-ww<5:ww=l-t
      if ww>30:ww=22
      D=random.uniform(20,26) if tower else random.uniform(12,18) if pr<2 else random.uniform(11,16)
      front=0 if tower or (pr<2 and random.random()<.75) else random.choice([0,2.2,2.8,3.2]) if w>5.7 else random.choice([0,0,1.6,2.2])
      P=lambda s,d:(a[0]+u[0]*s-n[0]*d,a[1]+u[1]*s-n[1]*d)
      lot=Polygon([P(t,0),P(t+ww,0),P(t+ww,D),P(t,D)]);q=lot.intersection(free)
      if front:q=q.intersection(Polygon([P(t,front),P(t+ww,front),P(t+ww,D),P(t,D)]))
      if hasattr(q,'geoms'):q=max([k for k in q.geoms if k.geom_type=='Polygon'] or [Polygon()],key=lambda k:k.area)
      if q.geom_type=='Polygon' and q.area>32 and q.area>.35*ww*D and random.random()>(.45 if pr==0 and not tower else .03):
        r=random.random()
        if tower:f,s=random.randint(9,19),'mod'
        elif pr==0:f,s=(1 if r<.35 else 2 if r<.75 else 3),('mod' if r<.8 else 'res')
        elif pr==1:f,s=(1 if r<.35 else 2 if r<.82 else 3 if r<.95 else random.randint(4,6)),('hist' if f<4 and random.random()<hst(a) else 'mod' if random.random()<.55 else 'res')
        else:f,s=(1 if r<.42 else 2 if r<.95 else 3),('hist' if random.random()<hst(a) else 'res')
        if push(q,f,s,**({'h':1} if s=='res' and f<3 else {})):
          nl+=1;free=free.difference(lot if front else q)
          if front:
            k=random.randint(0,3);A,B=P(t+.1,.12),P(t+ww-.1,.12);A,B=(A,B) if u[1]*n[0]-u[0]*n[1]>0 else (B,A);fence.append([round(v,1) for v in(*A,*B)]+[round(front,1),k])  # el fondo del lote queda hacia (-dz,dx)
      t+=ww
green=[]
def gr(k,L2):
  for t,p in L2:
    p=p.intersection(INT).difference(road.buffer(.3))
    for q in getattr(p,'geoms',[p]):
      if q.geom_type=='Polygon' and q.area>15:
        for o in ([q] if not q.interiors else [q.difference(box(-1e5,-1e5,q.centroid.x,1e5)),q.intersection(box(-1e5,-1e5,q.centroid.x,1e5))]):
          for v in getattr(o,'geoms',[o]):
            if v.geom_type=='Polygon' and v.area>15:green.append({'t':k,'p':[[round(x,1),round(z,1)] for x,z in list(v.simplify(.3).exterior.coords)[:-1]]})
gr('grass',parks);gr('pitch',pitch);gr('pool',pool)
trees=[]
for f in FILES:
  try:rt=ET.parse(f).getroot()
  except ET.ParseError:continue
  for n in rt.iter('node'):
    if any(x.get('k')=='natural' and x.get('v')=='tree' for x in n.iter('tag')):
      p=N[n.get('id')]
      if INT.contains(Point(p)) and not road.contains(Point(p)) and list(p) not in trees:trees.append(list(p))
zona={**({'x0':X0,'zx':ZX} if COR else {}),'id':SEC,'n':CFG['n'],'x1':X1,'z0':Z0,'z1':Z1,'coast':[[round(x,1),z] for x,z in coast[::2]]}
J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
zona.update(libre=CFG.get('libre',[]),fence=fence,trees=trees,lm={k:[[round(x,1),round(z,1)] for x,z in list(p.simplify(.4).exterior.coords)[:-1]] for k,p in ((k,p.intersection(INT.buffer(-3))) for k,p in LM.items())})
HEAD=f"/* sector_{SEC}.js 1.0 · {CFG['n']} (Iquique). Datos © OpenStreetMap contributors, licencia ODbL. Generado por scripts/sector_osm.py */\n"
open(OUT,'w').write(HEAD+'(function(D){if(!D)return;D.streets.push(...'+J(streets)+');D.blocks.push(...'+J(blocks)+');D.bld.push(...'+J(bld)+');D.green=(D.green||[]).concat('+J(green)+');(D.zonas=D.zonas||[]).push('+J(zona)+');D.sectors=(D.sectors||[]).concat('+J([SEC])+')})(window.SB_CENTRO_DATA);\n')
from collections import Counter
print('torres estimadas',nT,end=' · ');print(len(streets),'calles',len(blocks),Counter(b['t'] for b in blocks),nO,'huellas OSM',nl,'lotes',len(fence),'rejas',len(green),'verdes',len(trees),'árboles',[t.get('name') for t,_ in campus])
if len(sys.argv)>5:
  import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
  fig,ax=plt.subplots(figsize=(17,17))
  for b in blocks:ax.fill(*zip(*b['p']),c={'block':'#ddd','green':'#8c8','park':'#cb8'}[b['t']])
  for b in green:ax.fill(*zip(*b['p']),c={'grass':'#7b6','pitch':'#474','pool':'#4ad'}[b['t']])
  for b in bld:ax.fill(*zip(*b['p']),c='#c55' if b.get('o') else '#36c' if b['f']>5 else '#88b' if b['s']=='mod' else '#ca7',ec='k',lw=.2)
  for s in streets:ax.plot(*zip(*s['pts']),c='r' if s['ow'] else 'k',lw=.6)
  for p in LM.values():ax.fill(*p.exterior.xy,c='gold')
  for a in fence:ax.plot([a[0],a[2]],[a[1],a[3]],c='m',lw=.5)
  ax.set_aspect('equal');ax.invert_yaxis();fig.tight_layout();fig.savefig(sys.argv[5],dpi=80)
