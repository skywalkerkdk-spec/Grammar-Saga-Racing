import {surfaces} from './surfaces'
import {picture} from './media.ts'
import {Vector3,type PerspectiveCamera} from 'three'
import {$} from './input'
import {names} from "./portraits"
import {stopTicks,type Bag,type Outcome,labels,fusion,type Hazard} from './items'
import type {Race} from './race'
import {surface,at} from './track'
import {itemCue,targetAlert,kartImpact} from './sound'
export const icons=['','🌠','💦','🍌','🛡️','⚡','🛢️','💊','🧲','🪽','🌩️','🔮','💥','🚀']
export const descriptions=['빈칸','앞선 상대 1명 · 폭발 후 1초 정지','30m 앞에 물웅덩이','카트 뒤에 껍질 설치','6초 동안 한 번 방어','2.5초 가속','뒤에 12초간 기름 설치 · 두 바퀴 회전','정지·감속·회전 해제 · 2초 보호','앞선 상대가 있으면 3.5초 추격','3초 무적·충돌 통과·가속','앞선 최대 3명 감속','팀 전체 4초 보호','주변 최대 3명 감속','5초 연속 가속']
const slots=Array.from({length:3},()=>document.createElement('button'))
const combine=document.createElement('button')
combine.id='combine'
const special=document.createElement('button')
special.id='ultimate'
const tray=$('itemTray'),notice=$('itemNotice'),effects=$('itemEffects') as HTMLCanvasElement
const ctx=effects.getContext('2d')!
export function bindItems(use:(index:number)=>void){
 slots.forEach((button,i)=>{
 button.onclick=()=>use(i)
 tray.append(button)
 })
 special.onclick=()=>use(3)
 combine.onclick=()=>use(4)
 tray.append(special,combine)
 addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('hud').hidden||document.querySelector('dialog[open]'))return
 if(e.code==='KeyG'&&!(e.target instanceof HTMLInputElement))use(4)
 if(e.code==='KeyF'&&!(e.target instanceof HTMLInputElement))use(3)
 const digit=/^(?:Digit|Numpad)([123])$/.exec(e.code)
 if(digit)use(Number(digit[1])-1)
 })
}
const feedback=document.createElement('aside')
feedback.id='itemReplay'
feedback.hidden=true
feedback.setAttribute('role','status')
$('hud').append(feedback)
const words:Record<Outcome,string>={
 aim:'조준 중',placed:'설치 완료',stop:'명중 · 1초 정지',spin:'적중 · 회전',slow:'적중 · 감속',
 blocked:'상대가 방어',miss:'적중 없음',speed:'가속 발동',shield:'보호 시작',clean:'정화 · 2초 보호',fly:'비행 가속'
}
let lastResult:Bag['result']
function replay(car:Race,personal:boolean){
 const result=car.bag.result
 feedback.hidden=personal||!result?.ttl
 if(!result||feedback.hidden||lastResult?.serial===result.serial)return
 lastResult=result
 const {kind,outcome,driver,count}=result
 feedback.dataset.outcome=outcome
 const miniature=document.createElement('div')
 miniature.className='miniTrack'
 const hasDriver=Number.isInteger(driver)&&!!names[driver]
 if(hasDriver){
  const img=picture('karts/'+String(driver).padStart(2,'0')+'_3.webp')
  img.alt=''
  miniature.append(img)
 }
 const effect=document.createElement('span')
 effect.textContent=outcome==='stop'?'💥':outcome==='blocked'?'🛡️':outcome==='miss'?'×':icons[kind]
 miniature.append(effect)
 const copy=document.createElement('div')
 const label=document.createElement('div')
 label.textContent=icons[kind]+' '+labels[kind]
 const status=document.createElement('strong')
 status.textContent=words[outcome]+(count>1?' ×'+count:'')
 copy.append(label,status)
 if(hasDriver&&['aim','stop','spin','slow','blocked'].includes(outcome)){
 const who=document.createElement('div')
 who.textContent=names[driver]+(count>1?' 외 '+(count-1)+'명':'')
 copy.append(who)
 }
 feedback.replaceChildren(miniature,copy)
}
let previous:Race|undefined,lastEvent=0,alertPhase=0,hit=false
const v=new Vector3()
export function drawItems(car:Race,cam:PerspectiveCamera,hazards:Hazard[],english:boolean,personal:boolean){
 const b=car.bag
 if(previous!==car){lastResult=undefined;previous=car;lastEvent=alertPhase=0;hit=false}
 replay(car,personal)
 tray.hidden=!english&&!b.power&&!b.slots.some(Boolean)
 const pair=fusion(b.slots)
 combine.hidden=!pair
 if(pair){
 combine.disabled=!!b.lock
 if(combine.dataset.kind!==String(pair.result)){
 combine.dataset.kind=String(pair.result)
 combine.textContent='G 합성 '+icons[pair.result]
 combine.title=labels[pair.result]+' · '+descriptions[pair.result]
 }
 }
 const t=car.talent
 special.hidden=!t
 if(t){
 const ready=b.power>=100
 special.disabled=!ready||b.lock>0||car.lesson.zone(car.i,car.lap.number)
 const label=t.name+' · '+t.description+' · '+b.power+'%'
 if(special.title!==label){
 special.title=label
 special.setAttribute('aria-label','F 필살기 '+label)
 special.textContent=ready?t.name:'F '+b.power+'%'
 special.style.background=ready?'#ffe381':'linear-gradient(to top,#6c42c4 '+b.power+'%,#13244a 0)'
 special.style.color=ready?'#132447':'white'
 }
 }
 slots.forEach((button,i)=>{
 const kind=b.slots[i]
 if(button.dataset.kind!==String(kind)){
 button.dataset.kind=String(kind)
 button.title=descriptions[kind]
 button.setAttribute('aria-label',(i+1)+'번 '+(labels[kind]||'빈칸')+' '+descriptions[kind])
 button.innerHTML='<small>'+(i+1)+'</small><b>'+(icons[kind]||'·')+'</b>'+(labels[kind]||'비어 있음')
 }
 button.disabled=!kind||b.lock>0
 })
 const phase=b.incoming?1+Number(b.incoming<=54)+Number(b.incoming<=30)+Number(b.incoming<=14):0
 if(phase&&phase!==alertPhase&&!personal)targetAlert(phase>=3)
 alertPhase=phase
 if(b.impactTime&&!hit&&!personal)kartImpact()
 hit=!!b.impactTime
 if(b.event!==lastEvent){lastEvent=b.event;if(!phase&&!hit)itemCue(!!(b.slow||b.slip))}
 notice.style.background=phase||hit?'#ab1b32f5':''
 notice.style.color=phase||hit?'white':''

 const ground=at(car.i).terrain&&!car.grass&&!car.jump?surface+' · '+surfaces[surface].effect:''
 const text=hit?'💥 별 유도탄 · 정지 '+(b.impactTime/60).toFixed(1)+'초':b.incoming?'⚠ 나를 조준! 유도탄 '+(b.incoming/60).toFixed(1)+'초':b.ttl?b.message:b.safe&&!b.slow&&!b.slip?'보호 '+Math.ceil(b.safe/60)+'초':b.shield?'🛡 보호막 '+Math.ceil(b.shield/60)+'초':ground
 if(notice.textContent!==text)notice.textContent=text
 notice.hidden=personal||!text
 if(effects.width!==innerWidth||effects.height!==innerHeight){effects.width=innerWidth;effects.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight)
 if(personal)return
 if(b.flash&&t){
 const k=1-b.flash/75
 ctx.save()
 ctx.translate(innerWidth/2,innerHeight*.64)
 ctx.globalAlpha=1-k
 ctx.fillStyle=['#ffdb56','#7af5ff','#a5ff94','#ff915c'][car.driver%4]
 ctx.font='bold '+Math.round(14+8*k)+'px sans-serif'
 ctx.textAlign='center'
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6+k*2,r=innerHeight*(.11+.37*k)
 ctx.fillText(['ward','guard','heal'].includes(t.kind)?'✚':t.kind==='blast'?'ϟ':'✦',Math.sin(a)*r,Math.cos(a)*r*.7)
 }
 ctx.restore()
 }
 if(b.shield||b.slow||b.slip||b.incoming||b.safe){
 const color=hit?'#ff7827':b.incoming?'#ff5344':b.shield||b.safe&&!b.slip&&!b.slow?'#55ffee':b.slip?'#ffca00':'#4dafff'
 const gradient=ctx.createRadialGradient(innerWidth/2,innerHeight/2,innerHeight*.25,innerWidth/2,innerHeight/2,Math.hypot(innerWidth,innerHeight)/2)
 gradient.addColorStop(0,color+'00');gradient.addColorStop(1,color+(phase&&b.incoming%15>7?'ff':'aa'))
 ctx.fillStyle=gradient;ctx.fillRect(0,0,innerWidth,innerHeight)
 }
 if(b.impactTime>stopTicks-24){
 const t=Math.max(0,(stopTicks-b.impactTime)/24)
 ctx.save()
 v.copy(car.p);v.y+=car.height+1
 cam.updateMatrixWorld()
 v.project(cam)
 ctx.translate((1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2)
 ctx.globalAlpha=1-t
 const radius=innerHeight*(.045+.125*t)
 const fire=ctx.createRadialGradient(0,0,0,0,0,radius)
 fire.addColorStop(0,'#fff9d6');fire.addColorStop(.45,'#ffbf32');fire.addColorStop(1,'#ff390000')
 ctx.fillStyle=fire;ctx.fillRect(-radius,-radius,radius*2,radius*2)
 ctx.strokeStyle='#ffcf55';ctx.lineWidth=5
 for(let n=0;n<18;n++){
 ctx.rotate(Math.PI/9)
 ctx.beginPath();ctx.moveTo(innerHeight*(.07+t*.21),0)
 ctx.lineTo(innerHeight*(.15+t*.24),0);ctx.stroke()
 }
 ctx.restore()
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
 const radius=Math.min(innerHeight*.48,innerHeight*(h.kind===2?3.3:h.kind===6?2.1:1.12)/d)
 ctx.fillStyle=h.kind===2?'#0ebaff9c':h.kind===6?'#110d20ed':'#ffd33290'
 ctx.strokeStyle=h.kind===2?'#a6faff':h.kind===6?'#cd86ff':'#ffe667'
 ctx.beginPath();ctx.ellipse(x,y,radius,radius*.19,0,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.font=Math.max(18,Math.min(54,innerHeight*1.5/d))+'px sans-serif'
 ctx.textAlign='center';ctx.fillText(icons[h.kind],x,y)
 }
}
