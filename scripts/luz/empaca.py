import numpy as np
from PIL import Image
O=np.load('/tmp/gi/raw.npy').astype('f8') # Z,Y,X,24
w=np.clip(1-O[...,20:21]*4,0,1);w[O[...,20]>.2]=0
A=O[...,:20]*w;W=w.copy()
def bl(q,k):
    for ax in(0,1,2):
        p=np.pad(q,[(1,1) if a==ax else (0,0) for a in range(4)],mode='edge');s=lambda i:np.take(p,range(i,i+q.shape[ax]),axis=ax);q=s(0)*k+s(1)+s(2)*k
    return q
V=np.where(W>.3,A/np.maximum(W,1e-6),0);ok=W[...,0]>.3;print('validos',ok.mean())
for it in range(14):
    n=bl(V*ok[...,None],1);c=bl(ok[...,None].astype(float),1);new=(~ok)&(c[...,0]>0);V[new]=(n/np.maximum(c,1e-6))[new];ok|=new
print('tras rellenar',ok.mean())
V=bl(V,.18)/(1.36**3) # suavizado leve: quita el grano del muestreo
Z,Y,X,_=V.shape;sets=[]
e=lambda v:np.clip(np.round(v*255),0,255).astype('u1')
sets.append(np.concatenate([e(V[...,0:1]),e(V[...,1:4]*.45+.5)],-1))
for s in range(3):
    c=V[...,4+4*s:7+4*s];l=c.mean(-1,keepdims=True);sets.append(np.concatenate([e(np.sqrt(np.clip(c*2,0,1))),e(V[...,7+4*s:8+4*s]/np.maximum(l,.004)*.25+.5)],-1))
a=V[...,16:17];sets.append(np.concatenate([e(np.sqrt(np.clip(a*5,0,1))),e(V[...,17:20]/np.maximum(a,1e-4)*.24+.5)],-1))
tile=lambda s:s.transpose(0,1,2,3).transpose(0,1,2,3).reshape(Z,Y*X,-1) # fila = z, columnas = pisos
S=[tile(s) for s in sets];im=[s[...,:3] for s in S];al=[s[...,3:] for s in S]+[np.zeros_like(S[0][...,3:])];im+=[np.concatenate(al[:3],-1),np.concatenate(al[3:],-1)]
im=np.concatenate(im,0);import os
f='/home/user/stylebolt-iquique-web/models/luz_centro.webp';Image.fromarray(im).save(f,lossless=True,quality=100,method=6);print(im.shape,os.path.getsize(f))
