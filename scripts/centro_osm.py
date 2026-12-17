# Extrae la zona piloto del centro histórico de Iquique desde OpenStreetMap (© OpenStreetMap contributors, ODbL)
import json, math, random
from shapely.geometry import LineString, Polygon, box, Point, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
exec(open('/home/user/osmw/parse.py').read())
random.seed(7)
ZX0,ZX1,ZZ0,ZZ1=-50,450,-150,650          # centro de las calles límite (grilla del juego)
CL=box(ZX0,ZZ0,ZX1,ZZ1)
INT=box(ZX0+7,ZZ0+7,ZX1-7,ZZ1-7)         # interior (después de la calzada límite)
DROP={'Aníbal Pinto','San Martín','Ingeniero Hyatt'}
# calzada y vereda por tipo
def prof(tg):
  h=tg.get('highway');n=tg.get('name','')
  if h=='pedestrian' or h=='living_street':
    if n in('Baquedano','Paseo Baquedano'): return 'baq',16.0,0.0
    return 'ped',11.0,0.0
  if h in('tertiary','secondary','primary'): return 'car',8.5,3.0
  if h in('residential','unclassified'): return 'car',7.5,2.8
  return None
streets=[]
for id,tg,pts,refs in W:
  if 'highway' not in tg or len(pts)<2: continue
  p=prof(tg)
  if not p: continue
  n=tg.get('name','')
  if n in DROP or not n: continue
  ls=LineString(pts).intersection(CL)
  if ls.is_empty: continue
  parts=[ls] if ls.geom_type=='LineString' else [g for g in getattr(ls,'geoms',[]) if g.geom_type=='LineString']
  for g in parts:
    if g.length<6: continue
    c=list(g.coords)
    # alargar extremos que quedan cerca del límite hasta la calle límite
    def ext(a,b):
      dx,dz=a[0]-b[0],a[1]-b[1];L=math.hypot(dx,dz) or 1;dx/=L;dz/=L
      for t in range(1,26):
        q=(a[0]+dx*t,a[1]+dz*t)
        if not CL.contains(Point(q)) or q[0]<=ZX0 or q[0]>=ZX1 or q[1]<=ZZ0 or q[1]>=ZZ1:
          return (min(max(q[0],ZX0),ZX1),min(max(q[1],ZZ0),ZZ1))
      return None
    a=ext(c[0],c[1]);
    if a and math.hypot(a[0]-c[0][0],a[1]-c[0][1])>.5: c=[a]+c
    b=ext(c[-1],c[-2])
    if b and math.hypot(b[0]-c[-1][0],b[1]-c[-1][1])>.5: c=c+[b]
    streets.append({'n':n,'k':p[0],'w':p[1],'sw':p[2],'ow':tg.get('oneway')=='yes','pts':[(round(x,1),round(z,1)) for x,z in c],'osm':id})
# fusionar Paseo Baquedano + Baquedano como un solo nombre
for s in streets:
  if s['n']=='Baquedano' and s['k']=='baq': s['n']='Paseo Baquedano'
print('calles',len(streets),sorted(set(s['n'] for s in streets)))
road=unary_union([LineString(s['pts']).buffer(s['w']/2,cap_style=2,join_style=1) for s in streets])
fac=unary_union([LineString(s['pts']).buffer(s['w']/2+s['sw'],cap_style=2,join_style=1) for s in streets])
road=road.buffer(.01)
blocks=INT.difference(road)
blocks=[g for g in (blocks.geoms if hasattr(blocks,'geoms') else [blocks]) if g.area>60]
parks=[Polygon(pts) for id,tg,pts,_ in W if tg.get('leisure')=='park' and len(pts)>3]
print('manzanas',len(blocks))
def ring(g,tol=.25):
  g=g.simplify(tol)
  return [(round(x,1),round(z,1)) for x,z in list(g.exterior.coords)[:-1]]
OUT={'attr':'© OpenStreetMap contributors (ODbL)','zone':[ZX0,ZZ0,ZX1,ZZ1],'streets':[],'blocks':[],'bld':[]}
for s in streets: OUT['streets'].append({k:s[k] for k in('n','k','w','sw','ow','pts')})
# edificios OSM
TEATRO=box(-24,58,24,90)
def casino_poly(): return Polygon([(34,-62),(44,-40),(44,-38),(65,-38),(65,-34),(81,-33),(81,-50),(72,-50),(46,-50),(46,-62)])
reserved=[TEATRO,casino_poly()]
cores=[]
for bi,bk in enumerate(blocks):
  c=bk.representative_point()
  t='block'
  if bk.contains(Point(0,0)): t='plaza'
  elif any(pk.buffer(5).contains(c) and bk.area<pk.area*2.5 for pk in parks): t='park'
  OUT['blocks'].append({'t':t,'p':ring(bk)})
  if t!='block': continue
  core=bk.difference(fac)
  for r in reserved: core=core.difference(r)
  if core.is_empty: continue
  cores.append(core)
CORE=unary_union(cores)
osmB=[]
for id,tg,pts,_ in W:
  if 'building' not in tg or len(pts)<4: continue
  if tg.get('building') in('roof',): continue
  P=Polygon(pts)
  if not P.is_valid: P=P.buffer(0)
  if not P.intersects(INT): continue
  q=P.intersection(CORE)
  if q.is_empty or q.area<20: continue
  lv=tg.get('building:levels')
  bt=tg.get('building')
  if lv: f=int(float(lv))
  else: f={'apartments':10,'commercial':3,'retail':2,'supermarket':1,'public':3,'civic':3,'office':6,'terrace':2}.get(bt,2)
  if tg.get('name','').startswith('Hotel'): f=max(f,6)
  for g in (q.geoms if hasattr(q,'geoms') else [q]):
    if g.geom_type!='Polygon' or g.area<20: continue
    osmB.append((g,f,tg.get('name',''),'osm'))
print('osm edificios',len(osmB))
occ=unary_union([g for g,_,_,_ in osmB]) if osmB else Polygon()
# estilo por calle
MAIN={'Tarapacá','Serrano','Obispo Labbé','Eleuterio Ramírez','Bartolomé Vivar','Vicente Zegers','Patricio Lynch','Thompson','Sargento Aldea'}
SL=[(LineString(s['pts']),s) for s in streets]
def facing(mid,nrm):
  q=Point(mid[0]+nrm[0]*9,mid[1]+nrm[1]*9);best=None;bd=1e9
  for ls,s in SL:
    d=ls.distance(q)
    if d<bd: bd,best=d,s
  return best if bd<14 else None
lots=[]
for core in (CORE.geoms if hasattr(CORE,'geoms') else [CORE]):
  if core.geom_type!='Polygon': continue
  cs=core.simplify(.6)
  ex=list(cs.exterior.coords)
  # orientación: normal hacia afuera
  ccw=cs.exterior.is_ccw
  for i in range(len(ex)-1):
    a,b=ex[i],ex[i+1];L=math.hypot(b[0]-a[0],b[1]-a[1])
    if L<5: continue
    ux,uz=(b[0]-a[0])/L,(b[1]-a[1])/L
    # normal hacia afuera (en coords x,z con z hacia abajo, se prueba con un punto)
    nx,nz=uz,-ux
    m=((a[0]+b[0])/2,(a[1]+b[1])/2)
    if cs.contains(Point(m[0]+nx*.5,m[1]+nz*.5)): nx,nz=-nx,-nz
    st=facing(m,(nx,nz))
    name=st['n'] if st else ''
    baq=name=='Paseo Baquedano';ped=st and st['k']=='ped'
    t=0.
    while t<L-3:
      w=random.uniform(8,12) if baq else random.uniform(7,15)
      if L-t-w<5: w=L-t
      D=random.uniform(13,17) if baq else random.uniform(12,22)
      p0=(a[0]+ux*t,a[1]+uz*t);p1=(a[0]+ux*(t+w),a[1]+uz*(t+w))
      quad=Polygon([p0,p1,(p1[0]-nx*D,p1[1]-nz*D),(p0[0]-nx*D,p0[1]-nz*D)])
      g=quad.intersection(core).difference(occ)
      if not g.is_empty:
        if hasattr(g,'geoms'): g=max([x for x in g.geoms if x.geom_type=='Polygon'] or [Polygon()],key=lambda x:x.area)
        if g.geom_type=='Polygon' and g.area>28:
          if baq: f=2;sty='geo'
          elif ped and abs(m[0])<130 and m[1]<120: f=random.choice([2,2,3]);sty='hist'
          elif name in MAIN:
            r=random.random();f=1 if r<.22 else 2 if r<.6 else 3 if r<.82 else random.randint(4,6) if r<.96 else random.randint(7,11);sty='hist' if (f<=3 and random.random()<.6 and m[1]<500) else ('mod' if f>=3 or random.random()<.5 else 'res')
          else:
            r=random.random();f=1 if r<.45 else 2 if r<.85 else random.randint(3,5);sty='hist' if random.random()<.45 else 'res'
          lots.append((g,f,'',sty))
          occ=occ.union(g)
      t+=w
print('lotes',len(lots))
def sty_osm(name,f):
  if 'Astoreca' in name: return 'geo'
  return 'mod' if f>=4 else 'hist'
for g,f,n,s in osmB+lots:
  if s=='osm': s=sty_osm(n,f)
  g=g.buffer(-.15).simplify(.3)
  if g.is_empty: continue
  if hasattr(g,'geoms'): g=max(g.geoms,key=lambda x:x.area)
  if g.area<20: continue
  OUT['bld'].append({'p':ring(g,.0),'f':f,'s':s,**({'n':n} if n else {})})
print('edificios',len(OUT['bld']))
OUT['teatro']=[0,75];OUT['casino']=[[34,-62],[44,-40],[44,-38],[65,-38],[65,-34],[81,-33],[81,-50],[72,-50],[46,-50],[46,-62]]
s=json.dumps(OUT,separators=(',',':'),ensure_ascii=False)
open('/home/user/game/js/centro_data.js','w').write('/* Centro histórico de Iquique. Datos © OpenStreetMap contributors, licencia ODbL (openstreetmap.org/copyright). Generado por scripts/centro_osm.py */\nwindow.SB_CENTRO_DATA='+s+';\n')
print(len(s))
