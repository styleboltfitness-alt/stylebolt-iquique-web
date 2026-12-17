import json,math
d=json.load(open('/tmp/osm/coast.json'))
def cross(lines,z):
  out=[]
  for L in lines:
    for (x1,z1),(x2,z2) in zip(L,L[1:]):
      if (z1-z)*(z2-z)<=0 and z1!=z2: out.append(x1+(x2-x1)*(z-z1)/(z2-z1))
  return out
road=[pts for k,v in d['roads'].items() if 'Arturo Prat' in k for hw,pts in v]
R=[];C=[]
for z in range(-300,5351,50):
  rx=cross(road,z)
  if not rx: R.append(None);C.append(None);continue
  rx=sorted(rx);r=rx[len(rx)//2]
  cx=[x for x in cross(d['coast'],z) if x<r-5]
  if not cx: C.append(None)
  elif 2170<=z<=2470 and min(cx)<300: C.append(min(cx))
  else: C.append(max(cx))
  R.append(r)
zs=list(range(-300,5351,50))
def fill(a):
  for i in range(len(a)):
    if a[i] is None:
      j=i-1;k=i+1
      while k<len(a) and a[k] is None:k+=1
      a[i]=a[j] if k>=len(a) else (a[j]+a[k])/2
  return a
R=fill(R);C=fill(C)
sm=lambda a:[ (a[max(0,i-1)]+2*a[i]+a[min(len(a)-1,i+1)])/4 for i in range(len(a))]
R=sm(R);C2=sm(C)
# keep peninsula unsmoothed-ish
C=[C[i] if 2170<=zs[i]<=2470 else C2[i] for i in range(len(C))]
for z,c,r in zip(zs,C,R):
  if z%250==0:print(z,round(c),round(r),round(r-c))
json.dump({'z':zs,'coast':[round(c,1) for c in C],'road':[round(r,1) for r in R]},open('/tmp/osm/coastfn.json','w'))
