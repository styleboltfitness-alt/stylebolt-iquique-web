import glob,math,xml.etree.ElementTree as ET,json
from PIL import Image,ImageDraw
exec(open('north2.py').read().split('for i,(t,nd)')[0])
im=Image.new('RGB',(1000,1000),'#26445a');d=ImageDraw.Draw(im)
X=lambda x:(x+1300)/2.4;Z=lambda z:(z+2700)/2.4
for i,(t,nd) in W.items():
  pts=[N[k] for k in nd if k in N]
  if not pts:continue
  P=[(X(x),Z(z)) for x,z in pts]
  if t.get('natural')=='coastline':d.line(P,fill='#ffe066',width=2)
  elif i=='114874523':d.polygon(P,outline='#ff5050')
  elif t.get('man_made')=='pier':d.line(P,fill='#ffffff',width=2)
  elif t.get('highway') in('primary','secondary','trunk','tertiary'):d.line(P,fill='#bbbbbb',width=1)
  elif t.get('amenity')=='bus_station' or 'Corbeta' in t.get('name','') or 'Zofri' in t.get('name','') or 'ZOFRI' in t.get('name',''):d.polygon(P,outline='#40ff40')
for z in range(-2600,0,200):d.text((2,Z(z)),str(z),fill='white')
for x in range(-1200,1100,200):d.text((X(x),2),str(x),fill='white')
im.save('/tmp/north2.png')
