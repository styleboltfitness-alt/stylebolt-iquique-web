import numpy as np,json,glob,sys,time
from multiprocessing import Pool
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
D='/tmp/gi/'
T=np.concatenate([np.fromfile(f,'<f4').reshape(-1,12) for f in glob.glob(D+'tri_*')])
xs=np.arange(-110,171,4);zs=np.arange(-130,963,4);G=np.fromfile(D+'ground','<f4').reshape(len(zs),len(xs))-.12
g=[]
for i in range(len(zs)-1):
    for j in range(len(xs)-1):
        a,b,c,d=[(xs[j+q],G[i+p,j+q],zs[i+p]) for p,q in((0,0),(0,1),(1,0),(1,1))]
        g.append([*a,*c,*b,.36,.32,.27]);g.append([*b,*c,*d,.36,.32,.27])
T=np.concatenate([T,np.array(g,'f4')]);V=T[:,:9].reshape(-1,3,3).astype('f4');A=np.clip(T[:,9:],.05,.62)
N=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);l=np.linalg.norm(N,axis=1);k=l>1e-7;V,A,N=V[k],A[k],(N[k]/l[k][:,None]).astype('f4')
X0,Z0,Y0=-64+.875,-70+.875,4.2;S=1.75;SY=1.6;NX,NZ,NY=96,560,9
SUN=[np.array(s)/np.linalg.norm(s) for s in([-.35,.85,.4],[-.9,.2,.36],[.85,.2,.3])]
F=np.array([[a,b,c] for a,b,c in json.load(open(D+'far'))]+[[x,4.2,z] for x,z in [[-24.2,-36.6],[-24.2,-20],[-24.2,25.5],[-24.2,36.9],[26,-36.9],[26,-20],[26,26],[26,36.8],[-9.8,-7.2],[10,-6.6],[-9.6,12.8],[9.8,12.6],[-13,-37],[14,-37],[-13,37],[14,37]]]);F[:,1]+=3.75
NR=400;i=np.arange(NR)+.5;ph=np.pi*(1+5**.5)*i;ct=1-2*i/NR;st=np.sqrt(1-ct*ct);DIR=np.stack([np.cos(ph)*st,ct,np.sin(ph)*st],1).astype('f4')
sc=None
def init():
    global sc;sc=rs.EmbreeScene();TriangleMesh(sc,V)
def occ(o,d,far): # 1 si queda tapado antes de far
    r=sc.run(o.astype('f4'),d.astype('f4'),query='DISTANCE');return r<far
def job(zi):
    x=X0+np.arange(NX)*S;y=Y0+np.arange(NY)*SY;P=np.stack(np.meshgrid(y,x,indexing='ij'),-1).reshape(-1,2);P=np.stack([P[:,1],P[:,0],np.full(len(P),Z0+zi*S)],1).astype('f4');n=len(P)
    # azar fijo por punto para no dejar bandas
    rng=np.random.default_rng(zi);a=rng.random(n)*2*np.pi;c,s=np.cos(a),np.sin(a);d=np.stack([DIR[None,:,0]*c[:,None]+DIR[None,:,2]*s[:,None],np.broadcast_to(DIR[None,:,1],(n,NR)),-DIR[None,:,0]*s[:,None]+DIR[None,:,2]*c[:,None]],-1).reshape(-1,3).astype('f4')
    o=np.repeat(P,NR,0);r=sc.run(o,d,output=1);hit=r['primID']>=0;pid=r['primID'];t=r['tfar']
    sky=((~hit)&(d[:,1]>0)).astype('f4');back=np.zeros(len(o));Nn=np.zeros((len(o),3),'f4');Nn[hit]=N[pid[hit]];dn=(Nn*d).sum(1);back[hit]=(dn[hit]>0)&(t[hit]<6)
    out=np.zeros((n,24),'f4');R=lambda q:q.reshape(n,NR,*q.shape[1:])
    out[:,0]=R(sky).mean(1);out[:,1:4]=2*(R(sky[:,None]*d)).mean(1)
    h=np.where(hit)[0];nn=np.where(dn[h][:,None]>0,-Nn[h],Nn[h]);hp=o[h]+d[h]*t[h][:,None]+nn*.03;al=A[pid[h]]
    for si,u in enumerate(SUN):
        nl=np.maximum((nn*u).sum(1),0);q=np.where(nl>0)[0];L=np.zeros((len(o),3),'f4')
        if len(q):
            b=occ(hp[q],np.broadcast_to(u,(len(q),3)),900);L[h[q]]=al[q]*(nl[q]*(~b))[:,None]
        m=R(L).mean(1);lum=L.mean(1);my=2*(R((lum*d[:,1])[:,None])).mean(1)[:,0];out[:,4+si*4:7+si*4]=m;out[:,7+si*4]=my
    # faroles: directo con sombra
    zz=P[0,2];K=F[np.abs(F[:,2]-zz)<24]
    for f in K:
        v=f-P;dd=np.linalg.norm(v,axis=1);q=np.where(dd<22)[0]
        if not len(q):continue
        u=v[q]/dd[q][:,None];ok=dd[q]<.5
        b=occ(P[q],u,dd[q]-.6);w=np.where(b&~ok,0,1/(np.maximum(dd[q],1.1)**2+.6))*np.clip(1-(dd[q]/22)**2,0,1)**2
        out[q,16]+=.25*w;out[q,17:20]+=(.5*w)[:,None]*u
    out[:,20]=R(back).mean(1);out[:,21]=R(np.where(hit,t,99)).min(1);return out
if __name__=='__main__':
    t=time.time();print(len(V),'tri',len(F),'faroles')
    with Pool(4,init) as p:
        ids=range(NZ) if len(sys.argv)<2 else range(0,NZ,20)
        O=np.stack(p.map(job,ids,chunksize=2))
    O=O.reshape(len(O),NY,NX,24);np.save(D+('raw' if len(sys.argv)<2 else 'raw_t'),O);print(O.shape,time.time()-t)
    bad=O[...,20]>.2;print('dentro',bad.mean(),'cielo',O[...,0][~bad].mean(),'rebote',O[...,4:7][~bad].mean(0),O[...,8:11][~bad].mean(0),'farol',np.percentile(O[...,16],[50,90,99]))
