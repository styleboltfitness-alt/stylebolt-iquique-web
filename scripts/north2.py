import glob,math,xml.etree.ElementTree as ET,json
la0,lo0=-20.214065585714284,-70.15240047142858;C=math.cos(math.radians(la0))
g=lambda lat,lon:((lon-lo0)*C*111320,-(lat-la0)*110574)
N={};W={};R={}
for f in glob.glob('/tmp/osm/coast/*.osm')+['/tmp/osm/center.osm']:
  r=ET.parse(f).getroot()
  for n in r.iter('node'):N[n.get('id')]=g(float(n.get('lat')),float(n.get('lon')))
  for w in r.iter('way'):W[w.get('id')]=({x.get('k'):x.get('v') for x in w.iter('tag')},[x.get('ref') for x in w.iter('nd')])
  for rl in r.iter('relation'):R[rl.get('id')]=({x.get('k'):x.get('v') for x in rl.iter('tag')},[(m.get('ref'),m.get('role')) for m in rl.iter('member') if m.get('type')=='way'])
for i,(t,nd) in W.items():
  pts=[N[k] for k in nd if k in N]
  if not pts:continue
  xs=[p[0] for p in pts];zs=[p[1] for p in pts]
  if max(zs)>-250 or min(xs)>700 :continue
  if t.get('natural')=='coastline' or t.get('landuse') in('port','industrial') or t.get('man_made') in('breakwater','pier','groyne') or t.get('place') in('island','islet') or t.get('natural')=='beach' or 'Serrano' in t.get('name',''):
    print(i,t.get('name'),t.get('natural') or t.get('landuse') or t.get('man_made') or t.get('place'),len(pts),round(min(xs)),round(max(xs)),round(min(zs)),round(max(zs)),nd[0]==nd[-1])
for i,(t,m) in R.items():
  if t.get('landuse')=='port' or t.get('industrial')=='port' or 'Puerto' in t.get('name','') or t.get('place') in('island','islet'):print('REL',i,t,len(m))
