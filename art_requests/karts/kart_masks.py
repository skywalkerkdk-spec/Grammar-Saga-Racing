# Mask of the kart BODY paint (not rider, tyres, exhausts or gold trim) for each 2D kart frame,
# plus masks.json: mean linear luminance of the painted body per driver (for shading-preserving recolour).
import sys,json,numpy as np,cv2
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
def hsv(a):return cv2.cvtColor(a[...,:3].astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.int16)
base={}
for i in range(44):
    kind=i%4;lums=[]
    for k in range(5):
        a=np.array(Image.open(f'{src}/{i:02d}_{k}.webp').convert('RGBA'))
        H,W=a.shape[:2];h=hsv(a);A=a[...,3]>128
        hue,sat,val=h[...,0],h[...,1],h[...,2]
        if kind==0:m=(hue>=95)&(hue<=128)&(sat>100)&(val>50)
        elif kind==1:m=(sat<40)&(val>180)
        elif kind==2:m=((hue<=22)|(hue>=172))&(sat>60)&(val>30)&(val<200)
        else:m=(hue>=5)&(hue<=20)&(sat>140)&(val>170)
        m&=A&(np.arange(H)[:,None]>H*.55)
        n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
        keep=np.zeros_like(m)
        if n>1:
            big=st[1:,cv2.CC_STAT_AREA].max()
            for c in range(1,n):
                if st[c,cv2.CC_STAT_AREA]>=max(big*.06,H*W*.0012):keep|=lab==c
        keep=cv2.morphologyEx(keep.astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
        keep=cv2.GaussianBlur(keep,(3,3),0)
        Image.fromarray(keep).resize((256,256),Image.BILINEAR).save(f'{out}/{i:02d}_{k}m.webp',quality=80)
        sel=keep>128
        if sel.any():
            lin=((a[...,:3]/255.)**2.2)@np.array([.2126,.7152,.0722])
            lums.append(lin[sel].mean())
    base[i]=round(float(np.mean(lums)) if lums else .3,4)
json.dump(base,open(f'{out}/masks.json','w'))
print('ok',min(base.values()),max(base.values()))
