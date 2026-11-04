import numpy as np
from PIL import Image
from scipy import ndimage
d=np.load('uvdata.npz'); P=d['pos']; Nn=d['nrm']; cov=d['cov']
X,Y,Z=P[...,0],P[...,1],P[...,2]
valid=cov&(np.abs(X)<0.4)&(np.abs(Z)<0.33)
base=np.asarray(Image.open('tex/cute_robot_3d_model_basecolor.jpg.webp').convert('RGB')).astype(np.float32)/255
mx=base.max(2); mn=base.min(2); sat=(mx-mn)/(mx+1e-5); lum=base.mean(2)
r,g,b=base[...,0],base[...,1],base[...,2]
purple=(sat>0.35)&(b>g*1.25)&(r>g*1.05)&(lum>0.12)
shellc=(sat<0.22)&(lum>0.55)

# --- visor (front of head)
VX0,VX1,VY0,VY1=-0.199,0.208,0.572,0.806
def rrect(x,y,x0,x1,y0,y1,rad):
    cx=np.clip(x,x0+rad,x1-rad); cy=np.clip(y,y0+rad,y1-rad)
    return np.hypot(x-cx,(y-cy)*1.0)<=rad
seed=valid&rrect(X,Y,VX0+0.02,VX1-0.02,VY0+0.02,VY1-0.02,0.08)&(Nn[...,2]>0.3)&(Z>0.05)&(lum<0.35)
Av=lambda x,y: np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
vc,*_=np.linalg.lstsq(Av(X[seed],Y[seed]),Z[seed],rcond=None)
zv=Av(X,Y)@vc
visor=valid&rrect(X,Y,VX0-0.002,VX1+0.002,VY0+0.002,VY1-0.004,0.075)&(Z-zv<0.025)&(Z-zv>-0.045)

# --- chest: body surface via depth fit
CX0,CX1,CY0,CY1=-0.15,0.13,0.232,0.445
reg=valid&(X>CX0-0.05)&(X<CX1+0.05)&(Y>CY0-0.05)&(Y<CY1+0.05)&(Nn[...,2]>0.3)
A=lambda x,y: np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
fitpts=reg&shellc
coef,*_=np.linalg.lstsq(A(X[fitpts],Y[fitpts]),Z[fitpts],rcond=None)
zf=A(X,Y)@coef
body=reg&(np.abs(Z-zf)<0.012)
chest=body&(X>CX0)&(X<CX1)&(Y>CY0)&(Y<CY1)

# --- back-of-head stripe
stripe=valid&purple&(Y>0.64)&(Z<0.06)&(np.abs(X)<0.12)

# --- scarf
scarf=valid&purple&(Y>0.12)&(Y<0.68)&~((np.abs(X)>0.3)&(Y>0.6))&~chest
scarf=ndimage.binary_closing(scarf,iterations=2)&valid
np.savez_compressed('masks.npz',visor=visor,chest=chest,body=body,stripe=stripe,scarf=scarf,zcoef=coef)
dbg=(base*255).astype(np.uint8).copy()
for m,c in [(visor,[0,255,255]),(chest,[255,0,0]),(stripe,[255,255,0]),(scarf,[0,255,0])]:
    dbg[m]=(dbg[m]*0.4+np.array(c)*0.6).astype(np.uint8)
Image.fromarray(dbg).resize((1024,1024)).save('shots/masks_dbg.png')
for k,v in [('visor',visor),('chest',chest),('stripe',stripe),('scarf',scarf)]: print(k,v.sum())
