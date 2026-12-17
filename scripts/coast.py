import glob,math,xml.etree.ElementTree as ET,json
la0,lo0=-20.214065585714284,-70.15240047142858;C=math.cos(math.radians(la0))
def g(lat,lon):return ((lon-lo0)*C*111320,-(lat-la0)*110574)
N={};W={}
for f in glob.glob('/tmp/osm/coast/*.osm'):
  r=ET.parse(f).getroot()
  for n in r.iter('node'):N[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
  for w in r.iter('way'):
    t={x.get('k'):x.get('v') for x in w.iter('tag')};W[w.get('id')]=(t,[x.get('ref') for x in w.iter('nd')])
coast=[];roads={}
for i,(t,nd) in W.items():
  pts=[g(*N[k]) for k in nd if k in N]
  if t.get('natural')=='coastline':coast.append(pts)
  hw=t.get('highway')
  if hw in('trunk','primary','secondary','tertiary','motorway'):roads.setdefault(t.get('name','?'),[]).append((hw,pts))
json.dump({'coast':coast,'roads':{k:v for k,v in roads.items()}},open('/tmp/osm/coast.json','w'))
# coast x at z bands: max x (eastmost sea edge?) -> report min/max x per 100m band
band={}
for c in coast:
  for x,z in c:band.setdefault(int(z//100),[]).append(x)
for k in sorted(band):print(k*100,round(min(band[k])),round(max(band[k])),len(band[k]))
print(sorted((k,len(v),v[0][0]) for k,v in roads.items()))
