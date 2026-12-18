import json,math
exec(open('north2.py').read().split('for i,(t,nd)')[0])
d=json.load(open('/tmp/osm/coast.json'))
def cross(lines,z):
  out=[]
  for L in lines:
    for (x1,z1),(x2,z2) in zip(L,L[1:]):
      if (z1-z)*(z2-z)<=0 and z1!=z2: out.append(x1+(x2-x1)*(z-z1)/(z2-z1))
  return out
road=[pts for k,v in d['roads'].items() if 'Arturo Prat' in k for hw,pts in v]
zs=list(range(-2700,-299,50));C=[];R=[]
for z in zs:
  cx=cross(d['coast'],z);C.append(max(cx))
  rx=[x for x in cross(road,z) if x>max(cx)];R.append(sorted(rx)[len(rx)//2] if rx and not(-960<z<-760) else None)
for i in range(len(R)):
  if R[i] is None and zs[i]<-2100:R[i]=C[i]+160
for i in range(len(R)):
  if R[i] is None:
    j=i-1;k=i+1
    while R[k] is None:k+=1
    R[i]=R[j]+(R[k]-R[j])*(i-j)/(k-j)
sm=lambda a:[(a[max(0,i-1)]+2*a[i]+a[min(len(a)-1,i+1)])/4 for i in range(len(a))]
R=sm(R);
for z,c,r in zip(zs,C,R):print(z,round(c),round(r),round(r-c))
# port polygon simplified (RDP)
pts=[N[k] for k in W['114874523'][1]]
def rdp(P,e):
  if len(P)<3:return P
  a,b=P[0],P[-1];dx,dz=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dz) or 1
  dm,im=0,0
  for i,p in enumerate(P[1:-1],1):
    dd=abs(dx*(a[1]-p[1])-dz*(a[0]-p[0]))/L
    if dd>dm:dm,im=dd,i
  if dm>e:return rdp(P[:im+1],e)[:-1]+rdp(P[im:],e)
  return [a,b]
S=rdp(pts,3.5);print(len(pts),len(S))
json.dump({'z0':-2700,'coast':[round(c) for c in C],'road':[round(r) for r in R],'port':[[round(x),round(z)] for x,z in S[:-1]]},open('/tmp/osm/northfn.json','w'))
