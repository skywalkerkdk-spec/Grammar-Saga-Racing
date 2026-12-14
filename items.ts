import type {Race} from './race.ts'
import {at,wrap} from './track.ts'
export const labels=['','별 유도탄','물폭탄','바나나','보호막','부스터','기름','정화','자석','날개','번개','결계','충격파','초가속']
export const recipes=[0,10,12,12,11,13,10,11,9,11]
export function fusion(slots:number[]){
 for(let i=0;i<slots.length;i++){
 const result=recipes[slots[i]],j=slots.indexOf(slots[i],i+1)
 if(result&&j>=0)return {i,j,result}
 }
}
export type Hazard={kind:number,x:number,y:number,z:number,ttl:number,owner:number}
export const stopTicks=60
export type Outcome='aim'|'placed'|'stop'|'spin'|'slow'|'blocked'|'miss'|'speed'|'shield'|'clean'|'fly'
export class Bag{
 result?:{kind:number,outcome:Outcome,driver:number,serial:number,ttl:number,count:number}
 report(kind:number,outcome:Outcome,target?:Race,count=1){
 this.result={kind,outcome,driver:target?.driver??-1,serial:(this.result?.serial??0)+1,ttl:145,count}
 }
 flash=0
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
 private shots=new Map<Race,Race>()
 private traps=new WeakMap<Hazard,Set<Race>>()
 hazards:Hazard[]=[]
 cars:Race[]
 constructor(cars:Race[]){this.cars=cars}
 combine(r:Race){
 const b=r.bag,pair=fusion(b.slots)
 if(!pair||b.lock||r.lap.done||r.offline)return
 b.slots[pair.i]=pair.result;b.slots[pair.j]=0
 b.lock=12;b.say(labels[pair.result]+' 합성 완료 · '+(pair.i+1)+'번')
 }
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
 b.flash=75;b.power=0;b.lock=15;b.say(t.name+' · '+t.description)
 }
 reward(r:Race){
 const b=r.bag,i=b.slots.indexOf(0)
 if(i<0){b.say('3칸 가득 · 정답 가속만 적용');return}
 const opponents=this.cars.filter(x=>rivals(r,x))
 const ahead=opponents.filter(x=>x.progress>r.progress).length
 const pool=!opponents.length?[5]:!ahead?[3,4,4,5,6,7]:ahead/opponents.length>=.65?
 [1,2,4,5,5,7,8,8,9,10]:[1,1,2,3,4,5,6,7,8,9]
 const item=pool[Math.floor(Math.random()*pool.length)]
 b.slots[i]=item;b.say(labels[item]+' 획득 · '+(i+1)+'번')
 }
 use(r:Race,index:number){
 const b=r.bag
 if(!Number.isInteger(index)||index<0||index>2||r.lap.done||r.offline||b.lock)return
 const kind=b.slots[index]
 if(!kind)return
 if(kind===7){
 b.incoming=b.slip=b.slow=b.impactTime=0;b.safe=Math.max(b.safe,120)
 }else if(kind===8){
 const target=this.cars.some(x=>rivals(r,x)&&!protectedZone(x)&&x.progress>r.progress)
 if(!target){b.say('앞에 대상 없음 · 자석 유지');return}
 r.boost=Math.max(r.boost,210);r.cancelSlide()
 }else if(kind===9){
 b.phase=Math.max(b.phase,180);b.safe=Math.max(b.safe,180)
 r.boost=Math.max(r.boost,180);r.cancelSlide()
 }else if(kind===10||kind===12){
 if(protectedZone(r)){b.say('문제 구간 이후 사용 가능');return}
 const targets=this.cars.filter(x=>rivals(r,x)&&!protectedZone(x)&&!x.bag.safe&&
 (kind===10?x.progress>r.progress:x.p.distanceTo(r.p)<28)).sort((a,b)=>b.progress-a.progress).slice(0,3)
 if(!targets.length){b.say('대상 없음 · 아이템 유지');return}
 let hits=0,first:Race|undefined
 for(const x of targets){
 x.bag.safe=120
 if(x.bag.shield){x.bag.shield=0;x.bag.say('보호막으로 방어!');continue}
 hits++;first??=x
 x.bag.slow=x.talent?.pass==='clean'?30:48
 x.bag.say(labels[kind]+' · 감속')
 }
 b.report(kind,hits?'slow':'blocked',first??targets[0],hits)
 }else if(kind===11){
 for(const x of this.cars)if(x===r||r.team&&x.team===r.team&&!x.offline&&!x.lap.done){
 x.bag.safe=Math.max(x.bag.safe,240);x.bag.say('결계 · 4초 보호')
 }
 }else if(kind===1){
 const target=this.cars.filter(x=>rivals(r,x)&&x.progress>r.progress&&!protectedZone(x)&&!x.bag.safe&&!x.bag.incoming).sort((a,b)=>a.progress-b.progress)[0]
 if(!target){b.say('앞에 대상 없음 · 아이템 유지');return}
 this.shots.set(target,r);b.report(kind,'aim',target)
 target.bag.incoming=90;target.bag.say('별 유도탄 접근! 보호막 사용')
 }else if(kind===2||kind===3||kind===6){
 const q=at(wrap(r.i+(kind===2?30:-3)))
 const pos=q.p.clone().addScaledVector(q.r,Math.max(-q.w,Math.min(q.w,r.side)))
 b.report(kind,'placed')
 this.hazards.push({kind,x:pos.x,y:pos.y,z:pos.z,ttl:kind===2?225:720,owner:this.cars.indexOf(r)})
 }else if(kind===4){
 if(b.shield){b.say('이미 보호 중');return}
 b.shield=r.talent?.pass==='shell'?480:360
 }else{
 if(r.boost){b.say('가속 종료 후 사용 가능');return}
 r.boost=kind===13?300:r.talent?.pass==='boost'?180:150;r.turbo=0;r.cancelSlide()
 }
 if(kind===4||kind===11)b.report(kind,'shield',r)
 if(kind===5||kind===8||kind===13)b.report(kind,'speed',r)
 if(kind===7)b.report(kind,'clean',r)
 if(kind===9)b.report(kind,'fly',r)
 b.slots[index]=0;b.lock=15;b.say(labels[kind]+(kind===2?' · 30m 앞':kind===3||kind===6?' · 뒤에 설치':' 사용'))
 }
 hit(r:Race,kind:number):Outcome{
 const b=r.bag
 if(r.lap.done||r.offline||protectedZone(r))return 'miss'
 if(b.safe)return 'blocked'
 const pass=r.talent?.pass
 if(kind===2&&pass==='water'||kind===3&&pass==='trap'||(kind===3||kind===6)&&pass==='ice'){
 b.safe=60;b.say('특성으로 방어!');return 'blocked'
 }
 b.safe=120
 if(b.shield){b.shield=0;b.say('보호막으로 방어!');return 'blocked'}
 r.cancelSlide()
 if(kind===3||kind===6)b.slip=pass==='slip'?36:72
 else if(kind===1){
 b.impactTime=stopTicks
 b.slow=b.slip=0
 r.turbo=r.boost=r.speed=r.steer=r.stuck=0
 r.velocity.setScalar(0)
 b.say('별 유도탄 · 1초 정지')
 b.ttl=stopTicks
 return 'stop'
 }
 else b.slow=48
 if(pass==='clean')b.slow=Math.round(b.slow*.6)
 b.say(labels[kind]+(b.slip?' · 회전!':' · 감속'))
 return b.slip?'spin':'slow'
 }
 tick(){
 for(const r of this.cars){
 const b=r.bag
 const t=r.talent
 if(b.flash)b.flash--
 if(b.phase)b.phase--
 if(t?.pass==='draft')b.drafting=this.cars.some(x=>rivals(r,x)&&x.progress>r.progress&&x.progress-r.progress<12&&Math.abs(x.side-r.side)<2)
 if(b.shield)b.shield--
 if(b.safe)b.safe--
 if(b.lock)b.lock--
 if(b.ttl)b.ttl--
 if(b.result?.ttl)b.result.ttl--
 if(b.slip)b.slip--
 if(b.slow)b.slow--
 if(b.impactTime)b.impactTime--
 if(protectedZone(r))b.impactTime=b.incoming=b.slip=b.slow=0
 const source=this.shots.get(r)
 if(source&&!b.incoming){
 source.bag.report(1,protectedZone(r)?'miss':'blocked',r)
 this.shots.delete(r)
 }else if(b.incoming&&!--b.incoming){
 const outcome=this.hit(r,1)
 source?.bag.report(1,outcome,r)
 this.shots.delete(r)
 }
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
 const owner=this.cars[h.owner]
 let touched=this.traps.get(h)
 if(!touched){touched=new Set();this.traps.set(h,touched)}
 if(--h.ttl<=0){
 if(!touched.size)owner.bag.report(h.kind,'miss')
 return false
 }
 for(const r of this.cars){
 if(!rivals(this.cars[h.owner],r)||r.jump||r.bag.safe||protectedZone(r))continue
 if((r.p.x-h.x)**2+(r.p.y-h.y)**2+(r.p.z-h.z)**2>(h.kind===2?20:h.kind===6?8:2.56))continue
 const outcome=this.hit(r,h.kind)
 touched.add(r)
 owner.bag.report(h.kind,outcome,r)
 if(h.kind===3)return false
 }
 return true
 })
 }
}
