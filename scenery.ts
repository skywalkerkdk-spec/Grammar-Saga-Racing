import * as T from 'three'
import {sky,course} from './courses'
export function panorama(){
 const c=document.createElement('canvas')
 c.width=2048;c.height=1024
 const g=c.getContext('2d')!
 const dark=[4,5,7,9].includes(course)
 const horizon=new T.Color(sky).lerp(new T.Color(dark?0xbc73da:0xfff4da),dark?.24:.72)
 const gradient=g.createLinearGradient(0,260,0,535)
 gradient.addColorStop(0,dark?'#090829':'#2467df')
 gradient.addColorStop(.62,new T.Color(sky).getStyle())
 gradient.addColorStop(1,horizon.getStyle())
 g.fillStyle=gradient;g.fillRect(0,0,2048,1024)
 const dot=(x:number,y:number,r:number,h=r)=>{g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill()}
 if(dark){
 g.fillStyle='#fffbdc'
 for(let i=0;i<500;i++)dot(i*139%2048,200+Math.sin(i*45)*248,.35+i%3*.26)
 }else{
 for(let i=0;i<18;i++){
 const x=60+i*112,y=365+Math.sin(i*43)*59
 g.fillStyle='#ffffff9c'
 for(let j=-2;j<=2;j++)dot(x+j*14,y-Math.cos(j)*7,21,12+5*Math.cos(j))
 }
 }
 for(let i=0;i<4;i++){
 const x=210+512*i
 const glow=g.createRadialGradient(x,418,8,x,418,74)
 glow.addColorStop(0,'#ffefbdcc');glow.addColorStop(1,'#ffd49100')
 g.fillStyle=glow;dot(x,418,74)
 g.fillStyle='#fff9df';dot(x,418,13)
 }
 for(let layer=0;layer<3;layer++){
 g.fillStyle=horizon.clone().lerp(new T.Color(dark?0x19193d:0x345892),.25+layer*.21).getStyle()
 g.beginPath();g.moveTo(0,560)
 for(let x=0;x<=2048;x+=8){
 const t=x*Math.PI/1024
 g.lineTo(x,467+layer*19+Math.sin(15*t+layer)*15+Math.sin(41*t+layer)*9+Math.sin(109*t)*4)
 }
 g.lineTo(2048,560);g.fill()
 }
 const map=new T.CanvasTexture(c)
 map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace
 return {map,horizon}
}
export function grain(){
 const a=new Uint8Array(128*128*4)
 for(let i=0;i<a.length;i+=4){
 const n=211+Math.random()*44
 a[i]=a[i+1]=a[i+2]=n;a[i+3]=255
 }
 const map=new T.DataTexture(a,128,128)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
