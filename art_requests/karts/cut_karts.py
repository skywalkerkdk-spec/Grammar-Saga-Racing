# Cut a 5-angle kart sheet (rows = drivers) into public/karts/NN_k.webp, magenta keyed.
# Every frame keeps the full square cell so the ground line stays put when frames switch.
import sys,os,numpy as np,cv2
from PIL import Image
src,dst,ids=sys.argv[1],sys.argv[2],[int(x) for x in sys.argv[3].split(',')]
os.makedirs(dst,exist_ok=True)
im=cv2.imread(src);H,W=im.shape[:2];cw=W//5;ch=H//len(ids)
OUT=384
for r,idx in enumerate(ids):
    frames=[];bottoms=[]
    for k in range(5):
        c=im[r*ch:(r+1)*ch,k*cw:(k+1)*cw].astype(np.int16)
        B,G,R=c[...,0],c[...,1],c[...,2]
        mag=np.minimum(R,B)-G
        near=(mag>150)&(R>170)&(B>170)
        n,lab=cv2.connectedComponents(near.astype(np.uint8),connectivity=4)
        border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        bg=np.isin(lab,list(border))|((mag>175)&(R>190)&(B>190))
        fg=~bg
        ring=cv2.dilate(fg.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2).astype(bool)&bg
        alpha=np.where(fg,255,0).astype(np.float32)
        alpha[ring]=(np.clip((230-mag)/180,0,1)*255)[ring]
        inner=cv2.erode(fg.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
        edge=(fg&~inner)|ring
        out=c.astype(np.float32)
        spill=np.clip(np.minimum(R,B)-G-40,0,None).astype(np.float32)
        for chn in (0,2):out[...,chn]=np.where(edge,out[...,chn]-spill*.8,out[...,chn])
        out=np.clip(out,0,255).astype(np.uint8)
        rgba=np.dstack([out[...,2],out[...,1],out[...,0],alpha.astype(np.uint8)])
        ys=np.where(alpha.max(1)>8)[0];bottoms.append(ys.max())
        frames.append(rgba)
    # shift every frame so the tyres touch the same line (92% of the cell)
    target=int(ch*.92)
    for k,f in enumerate(frames):
        dy=target-bottoms[k]
        sh=np.zeros_like(f)
        if dy>=0:sh[dy:]=f[:ch-dy]
        else:sh[:ch+dy]=f[-dy:]
        Image.fromarray(sh,'RGBA').resize((OUT,OUT),Image.LANCZOS).save(f'{dst}/{idx:02d}_{k}.webp',quality=90,method=6)
print('ok')
