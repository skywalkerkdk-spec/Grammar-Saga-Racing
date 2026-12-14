import type {Race} from './race.ts'
import {at,wrap} from './track.ts'
export const labels=['','별 유도탄','물폭탄','바나나','보호막','부스터','기름']
export type Hazard={kind:number,x:number,y:number,z:number,ttl:number,owner:number}
export class Bag{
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
 if(protectedZone(r)){b.say('문제 통과 후 사용 가능');return}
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
 b.shield=360
 }else{
 if(r.boost){b.say('가속 종료 후 사용 가능');return}
 r.boost=150;r.turbo=0;r.cancelSlide()
 }
 b.slots[index]=0;b.lock=15;b.say(labels[kind]+(kind===2?' · 30m 앞':kind===3||kind===6?' · 뒤에 설치':' 사용'))
 }
 hit(r:Race,kind:number){
 const b=r.bag
 if(b.safe||r.lap.done||r.offline||protectedZone(r))return
 b.safe=120
 if(b.shield){b.shield=0;b.say('보호막으로 방어!');return}
 r.cancelSlide()
 if(kind===3||kind===6)b.slip=72
 else if(kind===1){
 b.impactTime=b.slow=72
 r.turbo=r.boost=0
 r.speed=Math.max(-4,Math.min(5,r.speed*.35))
 r.velocity.multiplyScalar(.35).clampLength(0,5)
 }
 else b.slow=48
 b.say(labels[kind]+(b.slip?' · 회전!':' · 감속'))
 }
 tick(){
 for(const r of this.cars){
 const b=r.bag
 if(b.shield)b.shield--
 if(b.safe)b.safe--
 if(b.lock)b.lock--
 if(b.ttl)b.ttl--
 if(b.slip)b.slip--
 if(b.slow)b.slow--
 if(b.impactTime)b.impactTime--
 if(protectedZone(r))b.impactTime=b.incoming=b.slip=b.slow=0
 if(b.incoming&&!--b.incoming)this.hit(r,1)
 if(r.rewardDue){r.rewardDue=false;this.reward(r)}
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
