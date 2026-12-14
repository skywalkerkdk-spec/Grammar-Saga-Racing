import {Vector3,type PerspectiveCamera} from 'three'
import {$} from './input'
import {labels,type Hazard} from './items'
import type {Race} from './race'
import {itemCue} from './sound'
const icons=['','🌠','💦','🍌','🛡️','⚡']
const descriptions=['빈칸','앞선 상대 한 명 추적','30m 앞에 물웅덩이','카트 뒤에 껍질 설치','6초 동안 한 번 방어','2.5초 가속']
const slots=Array.from({length:3},()=>document.createElement('button'))
const tray=$('itemTray'),notice=$('itemNotice'),effects=$('itemEffects') as HTMLCanvasElement
const ctx=effects.getContext('2d')!
export function bindItems(use:(index:number)=>void){
 slots.forEach((button,i)=>{
 button.onclick=()=>use(i)
 tray.append(button)
 })
 addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('hud').hidden||document.querySelector('dialog[open]'))return
 const digit=/^(?:Digit|Numpad)([123])$/.exec(e.code)
 if(digit)use(Number(digit[1])-1)
 })
}
let previous:Race|undefined,lastEvent=0
const v=new Vector3()
export function drawItems(car:Race,cam:PerspectiveCamera,hazards:Hazard[],english:boolean,personal:boolean){
 const b=car.bag
 if(previous!==car){previous=car;lastEvent=0}
 tray.hidden=!english
 slots.forEach((button,i)=>{
 const kind=b.slots[i]
 if(button.dataset.kind!==String(kind)){
 button.dataset.kind=String(kind)
 button.title=descriptions[kind]
 button.setAttribute('aria-label',(i+1)+'번 '+(labels[kind]||'빈칸')+' '+descriptions[kind])
 button.innerHTML='<small>'+(i+1)+'</small><b>'+(icons[kind]||'·')+'</b>'+(labels[kind]||'비어 있음')
 }
 button.disabled=!kind||personal||b.lock>0
 })
 if(b.event!==lastEvent){lastEvent=b.event;itemCue(!!(b.slow||b.slip||b.incoming))}
 const text=b.incoming?'🌠 접근 중 · '+(b.incoming/60).toFixed(1)+'초':b.ttl?b.message:b.shield?'🛡 보호막 '+Math.ceil(b.shield/60)+'초':''
 if(notice.textContent!==text)notice.textContent=text
 notice.hidden=personal||!text
 if(effects.width!==innerWidth||effects.height!==innerHeight){effects.width=innerWidth;effects.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight)
 if(personal)return
 if(b.shield||b.slow||b.slip||b.incoming){
 const color=b.shield?'#55ffee':b.incoming?'#ff5344':b.slip?'#ffca00':'#4dafff'
 const gradient=ctx.createRadialGradient(innerWidth/2,innerHeight/2,innerHeight*.25,innerWidth/2,innerHeight/2,Math.hypot(innerWidth,innerHeight)/2)
 gradient.addColorStop(0,color+'00');gradient.addColorStop(1,color+'aa')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,innerWidth,innerHeight)
 }
 if(!hazards.length)return
 cam.updateMatrixWorld()
 for(const h of hazards){
 v.set(h.x,h.y+.18,h.z)
 const d=v.distanceTo(cam.position)
 if(d>85||d<1)continue
 v.project(cam)
 if(v.z>1||v.z<0||Math.abs(v.x)>1.2)continue
 const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
 const radius=Math.min(innerHeight*.48,innerHeight*(h.kind===2?3.3:1.12)/d)
 ctx.fillStyle=h.kind===2?'#0ebaff9c':'#ffd33290'
 ctx.strokeStyle=h.kind===2?'#a6faff':'#ffe667'
 ctx.beginPath();ctx.ellipse(x,y,radius,radius*.19,0,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.font=Math.max(18,Math.min(54,innerHeight*1.5/d))+'px sans-serif'
 ctx.textAlign='center';ctx.fillText(icons[h.kind],x,y)
 }
}
