# STYLE.BOLT: Iquique · pelea_bvh.py 1.0 · movimientos de pelea capturados de personas reales -> models/rb/pelea.json
# Fuente: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), uso libre en proyectos comerciales; conversión BVH "MotionBuilder-friendly".
# Cada cuadro usa el mismo formato que anim.json: 11 cuaterniones del rig y la cadera; por pie: lugar, hacia dónde apunta la rodilla y giro. Uso: CMU=ruta/cmu-mocap/data python3 tools/pelea_bvh.py
import numpy as np,json,base64,os
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d
CMU=os.environ['CMU'];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../models/rb/pelea.json');M=.05644
def load(n):
    t=open(f'{CMU}/{n.split("_")[0].zfill(3)}/{n}.bvh').read();h,m=t.split('MOTION');N=[];par=[];off=[];ch=[];st=[];cur=-1
    for l in h.splitlines():
        w=l.split()
        if not w:continue
        if w[0] in('ROOT','JOINT'):N.append(w[1]);par.append(st[-1] if st else -1);off.append(0);ch.append([]);cur=len(N)-1
        elif w[0]=='End':cur=-2
        elif w[0]=='{':st.append(cur)
        elif w[0]=='}':st.pop();cur=st[-1] if st else -1
        elif w[0]=='OFFSET' and cur>=0:off[cur]=np.array(w[1:],float)
        elif w[0]=='CHANNELS':ch[cur]=w[2:]
    X=np.array([l.split() for l in m.strip().splitlines()[2:]],float);P={};R={};k=0
    for i,n in enumerate(N):
        pos=off[i][None].repeat(len(X),0).copy();ax='';an=[]
        for q in ch[i]:
            if 'position' in q:pos[:,'XYZ'.index(q[0])]=X[:,k]
            else:ax+=q[0];an.append(X[:,k])
            k+=1
        r=Ro.from_euler(ax,np.stack(an,1),degrees=True);p=par[i]
        P[n]=pos if p<0 else P[N[p]]+R[N[p]].apply(pos);R[n]=r if p<0 else R[N[p]]*r
    return {n:P[n]*M for n in N},R
cache={}
def data(n):
    if n not in cache:
        P,R=load(n);S={};hang=lambda g:Ro.from_euler('z',90*g,degrees=True) # brazo colgando (rig) -> brazo en cruz (pose T)
        d=lambda j,A=None:R[j]*R[j][0].inv()*(A if A is not None else Ro.identity())
        S.update(h=d('Hips'),s=d('Spine1'),hd=d('Head'))
        for l,s,g in(('l','Left',1),('r','Right',-1)):
            S['c'+l]=d(s+'Shoulder');a=d(s+'Arm',hang(g));f=P[s+'Hand']-P[s+'ForeArm'];f=a.inv().apply(f/np.linalg.norm(f,axis=1,keepdims=True))
            w=np.hypot(f[:,0],f[:,2]);b=w>.5;tw=np.arctan2(f[b,0].mean(),f[b,2].mean());T=Ro.from_euler('y',tw) # el codo del rig dobla hacia +z
            S['a'+l]=a*T;S['e'+l]=d(s+'ForeArm',hang(g))*T;S['m'+l]=d(s+'Hand',hang(g))*T;S['f'+l]=d(s+'Foot');S['tw'+l]=tw
        leg=np.mean([np.linalg.norm(P[s+'Leg'][0]-P[s+'UpLeg'][0])+np.linalg.norm(P[s+'Foot'][0]-P[s+'Leg'][0]) for s in('Left','Right')])
        ank=np.percentile(np.minimum(P['LeftFoot'][1:,1],P['RightFoot'][1:,1]),4);cache[n]=(P,S,.88/leg,ank)
    return cache[n]
def table(n,t,yaw,org): # org: posición (x,z) de la raíz en cada cuadro
    P,S,k,ank=data(n);Y=Ro.from_euler('y',-yaw);at=lambda p:Y.apply(P[p][t]-np.stack([org[:,0],0*org[:,0]+ank,org[:,1]],1))*k;G=lambda a:Y*S[a][t];rel=lambda a,b:(G(a).inv()*G(b)).as_quat()
    half=lambda q,w:Ro.from_rotvec(Ro.from_quat(q).as_rotvec()*w).as_quat()
    Q=[G('h').as_quat(),rel('h','s'),rel('s','hd')]
    for l in'rl':Q+=[half(rel('s','c'+l),.7),rel('s','a'+l),rel('a'+l,'e'+l),half(rel('e'+l,'m'+l),.55)]
    Q=[q*np.where(q[:,3:]<0,-1,1) for q in Q];hc=(at('LeftUpLeg')+at('RightUpLeg'))/2;q=at('Hips');o=[hc[:,0],.07+hc[:,1]+.05,hc[:,2]]
    for l,s in(('r','Right'),('l','Left')):
        a=at(s+'Foot');u=at(s+'UpLeg');n_=a-u;n_/=np.linalg.norm(n_,axis=1,keepdims=True);b=at(s+'Leg')-u;b-=n_*(b*n_).sum(1,keepdims=True) # hacia dónde apunta la rodilla
        fw=(Y*S['h'][t]).apply([0,0,1]);r=np.linalg.norm(b,axis=1,keepdims=True);b=b+fw*.02;b/=np.linalg.norm(b,axis=1,keepdims=True);q=G('f'+l).as_quat();q=q*np.where(q[:,3:]<0,-1,1)
        o+=[a[:,0],.07+a[:,1],a[:,2],*b.T,*q.T]
    return np.concatenate(Q+[np.stack(o,1)],1)
def mirror(X):
    Y=X.copy();q=lambda i,j:X[:,i:i+4]*[1,-1,-1,1]
    for i in(0,4,8):Y[:,i:i+4]=q(i,i)
    Y[:,12:28]=np.concatenate([q(i,i) for i in range(28,44,4)],1);Y[:,28:44]=np.concatenate([q(i,i) for i in range(12,28,4)],1)
    Y[:,44]*=-1;m=[-1,1,1,-1,1,1,1,-1,-1,1];Y[:,47:57]=X[:,57:67]*m;Y[:,57:67]=X[:,47:57]*m;return Y
FPS=40
def clip(n,a,hit,b,limb,mir=0,yaw=None,keep=1):
    P,S,k,_=data(n);t=np.arange(a,b+1,3);h=P['Hips'][:,[0,2]]
    if yaw is None:d=P[limb][hit]-P['Hips'][a+ (hit-a)//2];yaw=np.arctan2(d[0],d[2])
    u=((t-a)/(t[-1]-a))[:,None];org=h[a]*(1-u)+h[t[-1]]*u if keep else np.repeat(h[a][None],len(t),0);X=table(n,t,yaw,org);return (mirror(X) if mir else X),dict(fps=FPS,h=round((hit-a)/3,2))
C={ # clip: captura, primer cuadro, golpe, último cuadro, extremidad, ¿espejo?
 'jab':('14_02',1938,1965,1986,'RightHand'),'cross':('14_01',1805,1836,1872,'LeftHand'),'hook':('14_02',2790,2822,2866,'RightHand'),'upper':('17_10',2134,2170,2222,'RightHand'),
 'front':('86_06',3446,3511,3570,'RightFoot',1),'round':('135_07',716,773,838,'RightFoot',1),'side':('135_11',563,608,668,'RightFoot',1),'low':('143_24',585,620,660,'RightFoot',1),'knee':('86_06',6222,6265,6325,'RightLeg',1),'axe':('144_05',756,804,850,'RightFoot',1)}
if __name__=='__main__':
    out={};B=[]
    def add(k,r):X,m=r;out[k]=dict(m,o=sum(map(len,B)),n=len(X));B.append(X);print(k,m,len(X),'pies',X[0,[47,49,57,59]].round(2),X[-1,[47,49,57,59]].round(2),'cadera y',X[:,45].min().round(2),X[:,45].max().round(2))
    for k,c in C.items():add(k,clip(*c))
    n,a,b='14_02',330,440;P,S,_,_=data(n);d=P['RightFoot'][a]-P['LeftFoot'][a];X,m=clip(n,a,a,b,None,0,Y:=np.arctan2(d[0],d[2])+.75);w=10
    for i in range(w):u=(i+1)/(w+1);X[-w+i]=X[-w+i]*(1-u)+X[0]*u
    add('guardia',(X,m));add('esquiva',clip(n,430,500,640,None,0,Y))
    add('cae',clip('90_18',62,120,190,'LeftFoot',0,None,0));add('para',clip('111_07',1440,1440,1745,None,0,0,0))
    for k,n,a,b in(('salto','16_01',131,173),('saltoc','16_05',137,185)): # en el aire y al caer; la altura la pone el juego
        c=clip(n,a-6,a,b+44,None,0,(lambda P,S:np.arctan2(*S['h'][a].apply([0,0,1])[[0,2]]))(*data(n)[:2]));X=c[0];y=np.maximum(0,np.minimum(X[:,48],X[:,58])-.07)
        for i in(45,48,58):X[:,i]-=y
        c[1]['f']=round((b-a+6)/3,2);add(k,c)
    X=np.concatenate(B)
    for i in (*range(0,44,4),53,63):X[:,i:i+4]/=np.linalg.norm(X[:,i:i+4],axis=1,keepdims=True)
    print(X.shape,np.abs(X).max());json.dump(dict(w=67,clips=out,d=base64.b64encode(np.round(X*12000).clip(-32767,32767).astype('<i2').tobytes()).decode()),open(OUT,'w'),separators=(',',':'));print(os.path.getsize(OUT)//1024,'KB')
