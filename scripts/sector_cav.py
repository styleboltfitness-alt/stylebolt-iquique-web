# Península de Cavancha desde OpenStreetMap (ODbL) -> js/sector_cav.js (se suma a SB_CENTRO_DATA)
import glob,math,json,xml.etree.ElementTree as ET
from shapely.geometry import Polygon,LineString
la0,lo0=-20.214065585714284,-70.15240047142858;C=math.cos(math.radians(la0))
g=lambda lat,lon:(round((lon-lo0)*C*111320,1),round(-(lat-la0)*110574,1))
cf=json.load(open('/tmp/osm/coastfn.json'))
def at(A,z):
  t=(z+300)/50;i=max(0,min(len(A)-2,int(math.floor(t))));f=max(0,min(1,t-i));return A[i]+(A[i+1]-A[i])*f
coast=lambda z:at(cf['coast'],z);road=lambda z:at(cf['road'],z)
Z0,Z1=2235,2790
def inside(x,z,m=2):return Z0<z<Z1 and coast(z)+m<x<road(z)-14
N={};W={}
for f in glob.glob('/tmp/osm/coast/*.osm'):
  r=ET.parse(f).getroot()
  for n in r.iter('node'):N[n.get('id')]=g(float(n.get('lat')),float(n.get('lon')))
  for w in r.iter('way'):W[w.get('id')]=({x.get('k'):x.get('v') for x in w.iter('tag')},[x.get('ref') for x in w.iter('nd')])
streets=[];bld=[];green=[]
PROF={'tertiary':('car',8.5),'residential':('car',7.5),'unclassified':('car',7.5),'living_street':('car',6),'service':('car',5),'pedestrian':('ped',5),'footway':('ped',2.6)}
LV={'apartments':6,'hotel':8,'house':2,'yes':2,'residential':3,'commercial':3}
for i,(t,nd) in W.items():
  pts=[N[k] for k in nd if k in N]
  if len(pts)<2:continue
  hw=t.get('highway')
  if hw in PROF:
    # recorta el tramo a la península
    cut=[p for p in pts if inside(p[0],p[1],0)]
    if len(cut)<2 or LineString(cut).length<(25 if hw!='footway' else 40):continue
    for e in(0,-1):
      x,z=cut[e]
      if hw!='footway' and road(z)-x<24:
        if e==0:cut.insert(0,(road(z),z))
        else:cut.append((road(z),z))
    k,w=PROF[hw];streets.append({'n':t.get('name',''),'k':k,'w':w,'sw':0,'ow':t.get('oneway')=='yes','pts':[list(p) for p in cut]})
    continue
  if len(pts)<4 or pts[0]!=pts[-1]:continue
  P=Polygon(pts)
  if not P.is_valid or P.area<12:continue
  cx,cz=P.centroid.x,P.centroid.y
  if not inside(cx,cz,4):continue
  if 'building' in t and t['building'] not in('roof',):
    lv=t.get('building:levels');f=int(float(lv)) if lv and lv.replace('.','').isdigit() else LV.get(t['building'],2)
    nm=t.get('name','')
    if nm=='Casino Dreams':f=6
    if P.area<40:f=min(f,1)
    s='mod' if f>=4 or t['building'] in('hotel','apartments') else 'res'
    if not all(inside(x,z,1) for x,z in pts[:-1]):continue
    bld.append({'p':[list(q) for q in pts[:-1]],'f':max(1,min(f,30)),'s':s,**({'n':nm} if nm else {})})
  elif t.get('landuse')=='grass' or t.get('leisure') in('park','garden','pitch','swimming_pool'):
    kind='pool' if t.get('leisure')=='swimming_pool' else 'pitch' if t.get('leisure')=='pitch' else 'grass'
    green.append({'t':kind,'p':[list(q) for q in pts[:-1]]})
# Pisos de torres sin dato en OSM. La cámara de una foto del usuario se ubicó cruzando 4 edificios del plano (error 2 px de 2000);
# con esa posición, el borde superior de cada torre da su altura. id de OSM -> pisos, color aproximado de la fachada
ALT={'620165438':(13,0xcdb67e),'620165449':(25,0x8fa5aa),'788593097':(24,0xd8d3c8),'620165454':(25,0xd8d3c8),'620165450':(29,0xbfc9cd),'1388079795':(18,0x8d8a82),
 '620165423':(19,0xe2dfd8),'620165426':(14,0xd5d0c6),'620165428':(19,0xb9a48c),'620165445':(21,0xdcd9d2),'620165447':(17,0xcfc09a),'620165435':(14,0x7c5a4a),
 '620165441':(3,0xe4e2dc),'620165442':(3,0xdcd8cf)}
def alturas(bld,W,N):   # las dos torres cilíndricas quedan en la punta, fuera del borde suavizado del juego: se agregan igual
  for i,(f,c) in ALT.items():
    p=[[round(N[k][0],1),round(N[k][1],1)] for k in W[i][1] if k in N][:-1];mx,mz=sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p)
    b=next((b for b in bld if abs(sum(q[0] for q in b['p'])/len(b['p'])-mx)<3 and abs(sum(q[1] for q in b['p'])/len(b['p'])-mz)<3),None)
    if not b:b={'p':p};bld.append(b)
    b.update(f=f,s='mod',c=c)
alturas(bld,W,N)
# lotes por frente de calle donde OSM no tiene huellas (casas y edificios bajos del barrio Cavancha)
import random
from shapely.ops import unary_union
from shapely.strtree import STRtree
random.seed(7)
occ=[Polygon(b['p']).buffer(1.2) for b in bld]+[Polygon(a['p']) for a in green if len(a['p'])>2]
roadsU=unary_union([LineString(t['pts']).buffer(t['w']/2+2.2) for t in streets])
lots=[]
for t in streets:
  if t['k']!='car':continue
  L=LineString(t['pts']);n=int(L.length//12)
  for sd in(-1,1):
    for i in range(n):
      d=6+i*12+random.uniform(-1,1)
      if d>L.length-6:break
      a=L.interpolate(d);b=L.interpolate(min(L.length,d+.5));dx,dz=b.x-a.x,b.y-a.y;l=math.hypot(dx,dz) or 1;dx/=l;dz/=l
      nx,nz=-dz*sd,dx*sd;W=random.uniform(9,12);D=random.uniform(11,16);o=t['w']/2+2.6
      c=(a.x+nx*(o+D/2),a.y+nz*(o+D/2))
      q=[(c[0]+dx*u*W/2+nx*v*D/2,c[1]+dz*u*W/2+nz*v*D/2) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]
      P=Polygon(q)
      if not all(inside(x,z,3) for x,z in q):continue
      if P.intersects(roadsU) or any(P.intersects(o2) for o2 in occ):continue
      occ.append(P.buffer(.6))
      f=random.choice([1,2,2,2,3]) ;lots.append({'p':[[round(x,1),round(z,1)] for x,z in q],'f':f,'s':'res'})
bld+=lots
print(len(lots),'lotes')
print(len(streets),'calles',len(bld),'edificios',len(green),'áreas')
open('/home/user/game/js/sector_cav.js','w').write('/* Península de Cavancha (Iquique). Datos © OpenStreetMap contributors, licencia ODbL. Generado por scripts/sector_cav.py */\n(function(D){if(!D)return;D.streets.push(...'+json.dumps(streets,separators=(',',':'),ensure_ascii=False)+');D.bld.push(...'+json.dumps(bld,separators=(',',':'),ensure_ascii=False)+');D.green=(D.green||[]).concat('+json.dumps(green,separators=(',',':'))+');D.sectors=(D.sectors||[]).concat(["cavancha"])})(window.SB_CENTRO_DATA);\n')
