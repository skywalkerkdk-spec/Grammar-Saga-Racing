import sys,glob,os,numpy as np,cv2
from PIL import Image
src,dst=sys.argv[1],sys.argv[2];os.makedirs(dst,exist_ok=True)
H=448  # output height in px
for b in range(11):
    im=cv2.imread(f'{src}/batch{b+1:02d}.png')  # BGR
    for row,view in ((0,'back'),(1,'front')):
        for col in range(4):
            idx=b*4+col
            c=im[row*512:(row+1)*512,col*512:(col+1)*512].astype(np.int16)
            B,G,R=c[...,0],c[...,1],c[...,2]
            mag=(np.minimum(R,B)-G)  # 255 on pure magenta
            near=(mag>150)&(R>170)&(B>170)
            # background = magenta-ish pixels connected to the cell border
            n,lab=cv2.connectedComponents(near.astype(np.uint8),connectivity=4)
            border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
            bg=np.isin(lab,list(border))
            # enclosed gaps (between arms, inside wings) are background too when clearly magenta
            strict=(mag>175)&(R>190)&(B>190)
            bg|=strict
            # soft edge: 2px ring outside the subject gets partial alpha by magenta-ness, then despill
            fg=~bg
            ring=cv2.dilate(fg.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2).astype(bool)&bg
            alpha=np.where(fg,255,0).astype(np.float32)
            a_ring=np.clip((230-mag)/180,0,1)*255
            alpha[ring]=a_ring[ring]
            inner=cv2.erode(fg.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
            edge=(fg&~inner)|ring
            out=c.astype(np.float32)
            # despill: pull R and B down toward G on edge pixels that lean magenta
            spill=np.clip(np.minimum(R,B)-np.maximum(G,0)-40,0,None).astype(np.float32)
            for ch in (0,2): out[...,ch]=np.where(edge,out[...,ch]-spill*0.8,out[...,ch])
            out=np.clip(out,0,255).astype(np.uint8)
            rgba=np.dstack([out[...,2],out[...,1],out[...,0],alpha.astype(np.uint8)])
            ys,xs=np.where(alpha>8)
            y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            img=Image.fromarray(rgba[y0:y1,x0:x1],'RGBA')
            w=round(img.width*H/img.height) if img.height>H else img.width
            if img.height>H: img=img.resize((w,H),Image.LANCZOS)
            img.save(f'{dst}/{idx:02d}_{view}.webp',quality=88,method=6)
print('done')
