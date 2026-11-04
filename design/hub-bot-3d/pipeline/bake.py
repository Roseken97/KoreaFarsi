import numpy as np
from PIL import Image
from scipy import ndimage
d=np.load('uvdata.npz'); P=d['pos']; Nn=d['nrm']; cov=d['cov']
M=np.load('masks.npz'); visor,chest,stripe,scarf=M['visor'],M['chest'],M['stripe'],M['scarf']
X,Y,Z=P[...,0],P[...,1],P[...,2]
valid=cov&(np.abs(X)<0.4)&(np.abs(Z)<0.33)
s2l=lambda c: np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
l2s=lambda c: np.where(c<=0.0031308,c*12.92,1.055*np.power(np.clip(c,0,1),1/2.4)-0.055)
base=s2l(np.asarray(Image.open('tex/cute_robot_3d_model_basecolor.jpg.webp').convert('RGB')).astype(np.float32)/255)
rm=np.asarray(Image.open('tex/cute_robot_3d_model_rm.jpg.webp').convert('RGB')).astype(np.float32)/255
bs=l2s(base); mx=bs.max(2); mn=bs.min(2); sat=(mx-mn)/(mx+1e-5); lum=bs.mean(2)
shellc=(sat<0.22)&(lum>0.55)
def fitfield(sel, feats):
    F=feats(sel); out=np.zeros(base.shape,np.float32); FA=feats(np.ones_like(sel))
    for ch in range(3):
        coef,*_=np.linalg.lstsq(F,base[...,ch][sel],rcond=None); out[...,ch]=(FA@coef).reshape(base.shape[:2])
    return np.clip(out,0,1)
q2=lambda sel: np.stack([np.ones(sel.sum()) ,X[sel],Y[sel],Z[sel],X[sel]**2,Y[sel]**2,Z[sel]**2,X[sel]*Y[sel],Y[sel]*Z[sel]],-1)
def q2all(sel):
    return np.stack([np.ones(X.size),X.ravel(),Y.ravel(),Z.ravel(),X.ravel()**2,Y.ravel()**2,Z.ravel()**2,(X*Y).ravel(),(Y*Z).ravel()],-1)
def field(sel):
    out=np.zeros(base.shape,np.float32); F=q2(sel); FA=q2all(sel)
    for ch in range(3):
        coef,*_=np.linalg.lstsq(F,base[...,ch][sel],rcond=None); out[...,ch]=(FA@coef).reshape(X.shape)
    return np.clip(out,0,1)
def sample(img, u, v):
    """bilinear sample of HxWx4 float image at u,v in [0,1] (v down)."""
    H,W=img.shape[:2]; x=np.clip(u*(W-1),0,W-1); y=np.clip(v*(H-1),0,H-1)
    x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); x1=np.minimum(x0+1,W-1); y1=np.minimum(y0+1,H-1)
    fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
    return (img[y0,x0]*(1-fx)*(1-fy)+img[y0,x1]*fx*(1-fy)+img[y1,x0]*(1-fx)*fy+img[y1,x1]*fx*fy)
def load_rgba(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255
    a[...,:3]=s2l(a[...,:3]); return a
def over(dst, mask, img, u, v):
    inb=mask&(u>=0)&(u<=1)&(v>=0)&(v<=1)
    sm=sample(img,u[inb],v[inb]); a=sm[...,3:4]
    dst[inb]=dst[inb]*(1-a)+sm[...,:3]*a
out=base.copy(); rmo=rm.copy()

# --- chest: repaint body under the old print, then the clean logo
sel=chest&shellc
shell_chest=field(sel|(M['body']&shellc))
CX0,CX1,CY0,CY1=-0.15,0.13,0.232,0.445
w=np.clip(np.minimum.reduce([X-CX0,CX1-X,Y-CY0,CY1-Y])/0.015,0,1)*chest
out=out*(1-w[...,None])+shell_chest*w[...,None]
logo=load_rgba('gen/chest.png'); LW=0.26; LH=LW*logo.shape[0]/logo.shape[1]; LX0=-0.13; LY1=0.43
over(out, chest, logo, (X-LX0)/LW, (LY1-Y)/LH)
rmo[chest,1]=rmo[chest,1]*0+np.median(rm[sel,1]); rmo[chest,2]=np.median(rm[sel,2])

nmap=np.asarray(Image.open('tex/cute_robot_3d_model_normal.png.webp').convert('RGB')).astype(np.float32)/255
flat=chest&(((Y>0.248)&(Y<0.352)&(X>-0.125)&(X<0.125))|((X>-0.041)&(X<0.043)&(Y>0.349)&(Y<0.412)))
wf=np.clip(ndimage.distance_transform_edt(flat)/3,0,1)[...,None]
nmap=nmap*(1-wf)+np.array([0.5,0.5,1.0])*wf

# --- back-of-head stripe -> shell
hs=valid&shellc&(Y>0.6)&(Z<0.15)&(np.abs(X)<0.28)
shell_head=field(hs)
st=ndimage.binary_dilation(stripe,iterations=2)&valid&(sat>0.18)|stripe
ws=np.clip(ndimage.distance_transform_edt(st)/3,0,1)
out=out*(1-ws[...,None])+shell_head*ws[...,None]
rmo[st,1]=np.median(rm[hs,1]); rmo[st,2]=np.median(rm[hs,2])

# --- visor: clean dark screen
VX0,VX1,VY0,VY1=-0.199,0.208,0.572,0.806
vv=np.clip((VY1-Y)/(VY1-VY0),0,1)
top=s2l(np.array([0x1a,0x15,0x34])/255); mid=s2l(np.array([0x0b,0x09,0x20])/255); bot=s2l(np.array([0x05,0x04,0x0f])/255)
scr=np.where(vv[...,None]<0.55, top+(mid-top)*(vv[...,None]/0.55), mid+(bot-mid)*((vv[...,None]-0.55)/0.45))
visor=ndimage.binary_dilation(visor,iterations=2)&(cov|~cov)
specks=valid&((sat>0.45)&(bs[...,0]>0.6)&(bs[...,1]<0.45)|(bs[...,1]>0.6)&(bs[...,2]>0.6)&(bs[...,0]<0.5))&(Y>0.56)&(Y<0.82)&(np.abs(X)<0.24)&(Z>0.05)
visor=visor|ndimage.binary_dilation(specks,iterations=2)&valid&(Y>0.56)&(Y<0.82)&(np.abs(X)<0.24)&(Z>0.05)&(lum<0.6)
wv=np.clip(ndimage.distance_transform_edt(visor)/3,0,1)
blank=out*(1-wv[...,None])+scr*wv[...,None]
rmo[visor,1]=0.12; rmo[visor,2]=0.0
wn=np.clip(ndimage.distance_transform_edt(visor)/4,0,1)[...,None]
nmap=nmap*(1-wn)+np.array([0.5,0.5,1.0])*wn
full=blank.copy()
face=load_rgba('gen/face_happy.png')
over(full, visor, face, (X-VX0)/(VX1-VX0), vv)

# --- scarf: matte fabric + lattice hem + diagonal sash
sc=(ndimage.binary_dilation(scarf,iterations=3)&valid&(sat>0.2)&(bs[...,2]>bs[...,1]))|scarf
holes=ndimage.binary_fill_holes(sc)&~sc&valid
k=lambda a: ndimage.gaussian_filter(a,12)
wsum=k(sc.astype(np.float32))+1e-6
pavg=np.stack([k(base[...,c]*sc)/wsum for c in range(3)],-1)
for img in (full,blank):
    img[holes]=pavg[holes]
sc=(sc|holes)&~ndimage.binary_dilation(visor,iterations=4)&~((Y>0.55)&(np.abs(X)<0.26)&(Z>0.0))
th=np.arctan2(X,Z); bins=np.clip(((th+np.pi)/(2*np.pi)*90).astype(int),0,89)
hem=np.full(90,np.nan)
for b_ in range(90):
    ys=Y[sc&(bins==b_)]
    if ys.size>200: hem[b_]=np.percentile(ys,3)
hemf=np.interp(np.arange(90),np.where(~np.isnan(hem))[0],hem[~np.isnan(hem)])
t=Y-hemf[bins]
s=th*0.3
lav=s2l(np.array([0xe6,0xd6,0xff])/255)
cell=0.022
fs=(s/cell)%1; ft=(t/cell)%1; ci=np.floor(s/cell).astype(int); cj=np.floor(t/cell).astype(int)
lw=0.11
edge=(fs<lw)|(fs>1-lw)|(ft<lw)|(ft>1-lw)
alt=((ci+cj)%2==0)
inner=np.where(alt, ((np.abs(fs-0.5)<lw/1.4)&(ft>0.25)&(ft<0.5))|((np.abs(ft-0.5)<lw/1.4)&(fs>0.5)&(fs<0.75)),
                    ((np.abs(fs-0.5)<lw/1.4)&(ft>0.5)&(ft<0.75))|((np.abs(ft-0.5)<lw/1.4)&(fs>0.25)&(fs<0.5)))
band=(t>0.012)&(t<0.078)
pat=sc&band&(edge|inner)&(Y<0.48)&~((Z>0.12)&(np.abs(X)<0.25))
for img in (full,blank):
    img[pat]=img[pat]*0.35+lav*0.65
sash=sc&(Z<-0.02)&(np.abs(Y-(0.55+0.28*X))<0.0065)&(t>0.085)
for img in (full,blank):
    img[sash]=img[sash]*0.45+lav*0.55
rmo[sc,1]=0.82; rmo[sc,2]=0.0

# --- fill UV gutters from nearest covered texel so mips don't bleed
_,(iy,ix)=ndimage.distance_transform_edt(~cov,return_indices=True)
for name,img,lin in [('base_full',full,True),('base_blank',blank,True),('rm',rmo,False),('normal',nmap,False)]:
    img=img[iy,ix]
    if lin: img=l2s(img)
    Image.fromarray((np.clip(img,0,1)*255+0.5).astype(np.uint8)).save(f'tex/{name}.png')
print('pattern px',pat.sum(),'sash px',sash.sum(),'scarf px',sc.sum())
