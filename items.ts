import type {Race} from './race.ts'
import {at,wrap} from './track.ts'
export const labels=['','별 유도탄','물폭탄','바나나','보호막','부스터','기름']
export type Hazard={kind:number,x:number,y:number,z:number,ttl:number,owner:number}
export class Bag{
 power=0
 phase=0
 drafting=false
 gain(points:number){this.power=Math.min(100,this.power+points)}
 slots=[0,0,0]
 shield=0
 incoming=0
 impactTime=0
 slow=0
 slip=0
 safe=0
 lock=0
 message=''
 ttl=0
 event=0
 say(message:string){
 this.message=message;this.ttl=95;this.event++
 }
}
function protectedZone(r:Race){return r.lesson.zone(r.i,r.lap.number)}
function rivals(a:Race,b:Race){
 return a!==b&&(!a.team||a.team!==b.team)&&!b.lap.done&&!b.offline
}
export class ItemRace{
 hazards:Hazard[]=[]
 cars:Race[]
 constructor(cars:Race[]){this.cars=cars}
 ultimate(r:Race){
 const b=r.bag,t=r.talent
 if(!t||r.offline||r.lap.done||b.power<100||protectedZone(r)||b.lock)return
 const {kind,ticks}=t
 const team=this.cars.filter(x=>x===r||r.team&&r.team===x.team&&!x.offline&&!x.lap.done)
 const ahead=this.cars.filter(x=>rivals(r,x)&&!protectedZone(x)&&!x.bag.safe)
 const boost=(x:Race)=>{x.boost=Math.max(x.boost,ticks);x.cancelSlide()}
 if(kind==='steal'){
 const slot=b.slots.indexOf(0)
 const target=ahead.filter(x=>x.progress>r.progress&&x.bag.slots.some(Boolean)&&!x.bag.shield).sort((a,b)=>a.progress-b.progress)[0]
 if(slot<0||!target){b.say(slot<0?'빈칸이 필요해요':'훔칠 대상 없음');return}
 const i=target.bag.slots.findIndex(Boolean)
 b.slots[slot]=target.bag.slots[i];target.bag.slots[i]=0
 target.bag.safe=120;target.bag.say('도적이 아이템을 가져갔어요')
 }else if(kind==='loot'){
 if(!b.slots.includes(0)){b.say('빈칸이 필요해요');return}
 while(b.slots.includes(0))this.reward(r)
 }else if(kind==='blast'){
 const targets=ahead.filter(x=>x.p.distanceTo(r.p)<24)
 if(!targets.length){b.say('24m 안에 상대 없음');return}
 for(const x of targets){
 if(x.bag.shield)x.bag.shield=0
 else {x.bag.slow=Math.max(x.bag.slow,x.talent?.pass==='clean'?Math.round(ticks*.6):ticks);x.bag.say(t.name+' · 감속')}
 x.bag.safe=120
 }
 }else if(kind==='phase')b.phase=b.safe=ticks
 else if(kind==='guard')b.safe=ticks
 else if(kind==='ward')for(const x of team)x.bag.safe=Math.max(x.bag.safe,ticks)
 else if(kind==='rally'||kind==='heal'){
 for(const x of team){
 if(kind==='heal')x.bag.slow=x.bag.slip=x.bag.incoming=x.bag.impactTime=0
 boost(x)
 }
 }else{
 if(kind==='rush')b.safe=ticks
 if(kind==='leap')r.jump=r.flight
 boost(r)
 if(kind==='chase'&&ahead.some(x=>x.progress>r.progress&&x.progress-r.progress<45))r.boost+=90
 }
 b.power=0;b.lock=15;b.say(t.name+' · '+t.description)
 }
 reward(r:Race){
 const b=r.bag,i=b.slots.indexOf(0)
 if(i<0){b.say('3칸 가득 · 정답 가속만 적용');return}
 const opponents=this.cars.filter(x=>rivals(r,x))
 const pool=!opponents.length?[5]:opponents.some(x=>x.progress>r.progress)?[1,1,2,3,4,5,6]:[3,4,5,6]
 const item=pool[Math.floor(Math.random()*pool.length)]
 b.slots[i]=item;b.say(labels[item]+' 획득 · '+(i+1)+'번')
 }
 use(r:Race,index:number){
 const b=r.bag
 if(!Number.isInteger(index)||index<0||index>2||r.lap.done||r.offline||b.lock)return
 const kind=b.slots[index]
 if(!kind)return
 if(kind===1){
 const target=this.cars.filter(x=>rivals(r,x)&&x.progress>r.progress&&!protectedZone(x)&&!x.bag.safe&&!x.bag.incoming).sort((a,b)=>a.progress-b.progress)[0]
 if(!target){b.say('앞에 대상 없음 · 아이템 유지');return}
 target.bag.incoming=90;target.bag.say('별 유도탄 접근! 보호막 사용')
 }else if(kind===2||kind===3||kind===6){
 const q=at(wrap(r.i+(kind===2?30:-3)))
 const pos=q.p.clone().addScaledVector(q.r,Math.max(-q.w,Math.min(q.w,r.side)))
 this.hazards.push({kind,x:pos.x,y:pos.y,z:pos.z,ttl:kind===2?225:720,owner:this.cars.indexOf(r)})
 }else if(kind===4){
 if(b.shield){b.say('이미 보호 중');return}
 b.shield=r.talent?.pass==='shell'?480:360
 }else{
 if(r.boost){b.say('가속 종료 후 사용 가능');return}
 r.boost=r.talent?.pass==='boost'?180:150;r.turbo=0;r.cancelSlide()
 }
 b.slots[index]=0;b.lock=15;b.say(labels[kind]+(kind===2?' · 30m 앞':kind===3||kind===6?' · 뒤에 설치':' 사용'))
 }
 hit(r:Race,kind:number){
 const b=r.bag
 if(b.safe||r.lap.done||r.offline||protectedZone(r))return
 const pass=r.talent?.pass
 if(kind===2&&pass==='water'||kind===3&&pass==='trap'||(kind===3||kind===6)&&pass==='ice'){
 b.safe=60;b.say('특성으로 방어!');return
 }
 b.safe=120
 if(b.shield){b.shield=0;b.say('보호막으로 방어!');return}
 r.cancelSlide()
 if(kind===3||kind===6)b.slip=pass==='slip'?36:72
 else if(kind===1){
 b.impactTime=b.slow=72
 r.turbo=r.boost=0
 r.speed=Math.max(-4,Math.min(5,r.speed*.35))
 r.velocity.multiplyScalar(.35).clampLength(0,5)
 }
 else b.slow=48
 if(pass==='clean')b.slow=Math.round(b.slow*.6)
 b.say(labels[kind]+(b.slip?' · 회전!':' · 감속'))
 }
 tick(){
 for(const r of this.cars){
 const b=r.bag
 const t=r.talent
 if(b.phase)b.phase--
 if(t?.pass==='draft')b.drafting=this.cars.some(x=>rivals(r,x)&&x.progress>r.progress&&x.progress-r.progress<12&&Math.abs(x.side-r.side)<2)
 if(b.shield)b.shield--
 if(b.safe)b.safe--
 if(b.lock)b.lock--
 if(b.ttl)b.ttl--
 if(b.slip)b.slip--
 if(b.slow)b.slow--
 if(b.impactTime)b.impactTime--
 if(protectedZone(r))b.impactTime=b.incoming=b.slip=b.slow=0
 if(b.incoming&&!--b.incoming)this.hit(r,1)
 if(r.rewardDue){
 r.rewardDue=false
 const log=r.lesson.log
 let streak=0
 for(let i=log.length-1;i>=0&&log[i].ok;i--)streak++
 b.gain(20+(t?t.stats[5]-6:0)+(t?.pass==='magic'?4:0)+(streak&&streak%3===0?(t?.pass==='streak'?25:15):0))
 if(t?.pass==='luck')r.charge=Math.min(100,r.charge+10)
 this.reward(r)
 }
 }
 this.hazards=this.hazards.filter(h=>{
 if(--h.ttl<=0)return false
 for(const r of this.cars){
 if(!rivals(this.cars[h.owner],r)||r.jump||r.bag.safe||protectedZone(r))continue
 if((r.p.x-h.x)**2+(r.p.y-h.y)**2+(r.p.z-h.z)**2>(h.kind===2?20:h.kind===6?8:2.56))continue
 this.hit(r,h.kind)
 if(h.kind===3)return false
 }
 return true
 })
 }
}
