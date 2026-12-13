import {Vector3,PerspectiveCamera} from 'three'
import type {Race} from './race'
import {at} from './track'
type Trace={p:Vector3,side:number,born:number,ready:boolean,angle:number}
const trail:Trace[]=[]
const canvas=document.createElement('canvas')
canvas.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%'
document.body.prepend(canvas)
const ctx=canvas.getContext('2d')!
let previous:Race|undefined
export function record(r:Race){
 if(previous!==r){trail.length=0;previous=r}
 while(trail.length&&r.ticks-trail[0].born>100)trail.shift()
 if(!r.drift)return
 const yaw=r.yaw+r.steer*.22
 for(const side of [-1,1]){
 const p=r.p.clone()
 p.x+=side*.60*Math.cos(yaw)-.54*Math.sin(yaw)
 p.z+=side*.60*Math.sin(yaw)+.54*Math.cos(yaw)
 const road=at(r.i)
 p.y=road.p.y+p.clone().sub(road.p).dot(road.t)*(at(r.i+1).p.y-at(r.i-1).p.y)/2+.06
 trail.push({p,side,born:r.ticks,ready:r.ready,angle:Math.random()*6.28})
 }
}
export function paint(cam:PerspectiveCamera,r:Race,active:boolean){
 const w=innerWidth,h=innerHeight
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h)
 if(!active||!trail.length||r!==previous)return
 const project=(p:Vector3)=>{
 const a=p.clone().project(cam)
 return {x:(1+a.x)*w*.5,y:(1-a.y)*h*.5,visible:a.z>0&&a.z<1}
 }
 ctx.save();ctx.lineCap='round'
 for(let i=0;i<trail.length;i++){
 const t=trail[i],age=r.ticks-t.born
 const a=project(t.p),last=trail[i-2]
 if(!a.visible)continue
 if(last&&last.born===t.born-1&&last.p.distanceToSquared(t.p)<1){
 const b=project(last.p)
 if(b.visible){
 ctx.strokeStyle='rgba(18,19,32,'+(.69*(1-age/100))+')'
 ctx.lineWidth=h*.015
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
 }
 }
 }
 for(const t of trail){
 const f=(r.ticks-t.born)/24
 if(f>=1)continue
 const v=t.p.clone()
 v.y+=.09+f*.86
 v.x+=Math.cos(t.angle)*f*.41;v.z+=Math.sin(t.angle)*f*.41
 const a=project(v)
 if(!a.visible)continue
 if(t.born%2===0){
 const radius=h*(.024+f*.059)
 const mist=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,radius)
 mist.addColorStop(0,'rgba(244,249,255,'+(.54*(1-f))+')');mist.addColorStop(1,'rgba(214,228,249,0)')
 ctx.fillStyle=mist;ctx.fillRect(a.x-radius,a.y-radius,2*radius,2*radius)
 }
 if(f>.55)continue
 const x=a.x+t.side*h*(.013+f*.088),y=a.y+Math.cos(t.angle)*f*.075*h
 ctx.strokeStyle=t.ready?'#5ffaff':'#ffb52d'
 ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=5
 ctx.lineWidth=2.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+t.side*h*.015,y+h*.014*Math.sin(t.angle));ctx.stroke()
 ctx.shadowBlur=0
 }
 ctx.restore()
}
