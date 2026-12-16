import {Vector3} from 'three'
import {N,pads,jumps,surface,fork,at,nearest,wrap} from './track.ts'
export class Lap{
 number=1
 total=1
 next=1
 done=false
 cross(from:number,to:number){
 if(to!==wrap(from+1))return
 if(to===0 && this.next===9){if(this.number===this.total)this.done=true;else{this.number++;this.next=1}}
 if(this.next<=8 && to===Math.floor(this.next*N/9))this.next++
 }
}
import {Bag} from './items.ts'
import {Lesson} from './lesson.ts'
import {talents} from './talents.ts'
export class Race{
 driver=-1
 get talent(){return talents[this.driver]}
 equip(id:number){
 this.driver=id
 if(this.talent?.pass==='shield')this.bag.shield=600
 }
 get flight(){return this.talent?.pass==='jump'?62:48}
 get weight(){return this.talent?1+(this.talent.stats[4]-6)*.04+(this.talent.pass==='mass'?.18:0):1}
 bag=new Bag()
 team=0
 offline=false
 rewardDue=false
 lesson=new Lesson()
 // Keep the same lane through contact, including when backing through the fork.
 lane=0
 constrainFork(){
 const q=at(this.i)
 if(!q.split){this.lane=0;return}
 const offset=this.side*q.split
 if(!this.lane)this.lane=offset>3.5?1:-1
 const shift=this.lane>0?Math.max(0,5-offset):Math.min(0,2-offset)
 if(!shift)return
 this.p.addScaledVector(q.r,shift*q.split)
 const lateral=this.velocity.dot(q.r)
 if(lateral*shift*q.split<0)this.velocity.addScaledVector(q.r,-lateral)
 }
 get side(){const q=at(this.i);return this.p.clone().sub(q.p).dot(q.r)}
 lap=new Lap()
 p=at(0).p.clone()
 velocity=new Vector3()
 yaw=at(0).yaw
 speed=0
 bump=0
 kick=0
 impact=0
 steer=0
 i=0
 safe=0
 ticks=0
 stuck=0
 // No real progress for 10 seconds (wedged on a wall, spinning, driving the wrong way): back to the middle of the track
 bestProgress=-Infinity
 noProgress=0
 static STUCK_FRAMES=600
 grass=false
 curb=false
 wrong=false
 drift=0
 driftSign=0
 arc=0
 pending=0
 stable=0
 scraping=false
 lost=0
 mini=false
 get ready(){return this.drift>=30&&this.arc>=.18}
 cancelSlide(){
 this.drift=this.pending=this.stable=this.arc=this.driftSign=0
 }

 turbo=0
 boost=0
 charge=0
 jump=0
 used=new Set<number>()
 constructor(laps=1){this.lap.total=laps}
 get progress(){return (this.lap.number-1)*N+(this.lap.next===1&&this.i>N/2?this.i-N:this.i)}
 get height(){return this.jump?(this.flight===62?3:2)*Math.sin(Math.PI*this.jump/this.flight):0}
 recover(){
 if(this.bag.impactTime)return
 this.cancelSlide();this.turbo=this.boost=this.jump=this.lost=0;this.scraping=this.mini=false
 this.lane=0;this.i=this.safe
 this.p.copy(at(this.i).p)
 this.yaw=at(this.i).yaw
 this.velocity.setScalar(0)
 this.speed=this.steer=this.stuck=0
 }
 answerQuick(pick:string){
 const r=this.lesson.answerQuick(pick)
 if(r?.ok){this.boost=Math.max(this.boost,150);this.turbo=0;this.bag.say('정답! 부스터 발사')}
 return r
 }
 step(turn:number,brake=false,slide=false,fire=false,reverse=false){
 if(this.lap.done)return
 this.ticks++
 if(this.bump>0)this.bump--
 this.impact=0
 if(this.bag.impactTime){
 if(this.jump)this.jump--
 if(this.lesson.effect)this.lesson.effect-=Math.sign(this.lesson.effect)
 return
 }
 this.steer+=Math.max(-1/9,Math.min(1/9,turn-this.steer))
 const l=this.lesson,zone=l.zone(this.i,this.lap.number)
 l.tickQuick(this.i,this.lap.number)
 const held=zone||!!l.effect
 if(!held&&this.turbo)this.turbo--
 if(!held&&this.boost)this.boost--
 const pass=this.talent?.pass,stats=this.talent?.stats
 if(this.jump&&!--this.jump&&pass==='land')this.turbo=60
 if(!held&&fire&&this.charge>=100&&!this.boost){this.charge=0;this.boost=pass==='boost'?180:150;this.turbo=0}
 if(this.lost)this.lost--
 const eligible=!this.bag.slip&&!l.effect&&!this.grass&&!this.jump&&!this.wrong&&this.speed>=12
 if(!eligible)this.cancelSlide()
 if(eligible&&slide&&Math.abs(turn)>.08){
 if(this.driftSign!==Math.sign(turn))this.cancelSlide()
 this.driftSign=Math.sign(turn)
 this.drift++
 if(this.arc>.025)this.charge=Math.min(100,this.charge+25/60*(1+((stats?.[3]??6)-6)*.04)*(pass==='drift'?1.2:1)+1e-10)
 }else if(this.drift){
 this.pending=this.ready&&!this.boost&&!this.turbo?39:0
 this.drift=this.driftSign=this.arc=0
 }
 const ground=!this.jump&&!zone&&!this.grass&&at(this.i).terrain?surface:''
 const ice=ground==='빙판'&&pass!=='ice'
 const drag=ground==='물길'&&pass!=='water'||(ground==='모래'||ground==='흙길'||ground==='자갈')&&pass!=='grip'
 const fast=ground==='마력로'||ground==='용암석'||ground==='돌길'||ground==='물길'&&pass==='water'||ground==='빙판'&&pass==='ice'
 const bonus=pass==='straight'&&Math.abs(this.steer)<.08?1:this.bag.drafting?1.5:0
 const cruise=28+((stats?.[0]??6)-6)*.25+bonus+(fast?2:drag?-3:0)
 const cap=zone?19:this.bag.slow?10:this.bag.slip?15:l.effect>0?36:l.effect<0?18:this.boost?36:this.turbo?32:cruise
 // Replace auto-throttle with drag during the slide. Prolonged slides lose more grip.
 const loss=.12+.18*Math.min(1,Math.max(0,(this.drift-60)/90))
 const accel=7+((stats?.[1]??6)-6)*.25+((pass==='start'&&this.ticks<240)||(pass==='recovery'&&this.speed<14)?2:0)
 const drive=brake?0:this.drift?this.speed*(Math.pow(1-loss,1/60)-1)*60:cap>=32?18:accel
 const backing=reverse&&brake&&!this.jump
 const wasReverse=this.speed<0
 this.speed=Math.min(cap,Math.max(backing||(!brake&&wasReverse)?-8:0,this.speed+(drive-(brake?(this.speed>0?14:8):wasReverse?-9:0)-(this.grass?this.speed*(pass==='grip'?.46:.92):0))/60))
 if(this.bag.slip&&!zone)this.steer=0
 const handling=1+((stats?.[2]??6)-6)*.025+(pass==='turn'&&this.speed>20?.06:0)
 this.yaw+=handling*(this.drift?1.32:1)*this.steer*Math.min(this.speed/9,1)*(1.95-.033*this.speed)/60
 const dir=new Vector3(Math.sin(this.yaw),0,-Math.cos(this.yaw))
 if(this.speed<0||wasReverse)this.velocity.copy(dir).multiplyScalar(this.speed)
 else this.velocity.normalize().lerp(dir,ice?.055:this.drift?.065:.24).normalize().multiplyScalar(this.speed)
 if(l.effect)l.effect-=Math.sign(l.effect)
 if(zone){
 const q=at(l.gate),distance=this.p.clone().sub(q.p).dot(q.t)
 const motion=this.velocity.dot(q.t)/60
 if(distance<0&&distance+motion>=0){
 const cross=this.p.clone().addScaledVector(this.velocity,-distance/(60*motion))
 l.grade(cross.sub(q.p).dot(q.r))
 this.rewardDue=l.effect>0
 }
 }
 this.p.addScaledVector(this.velocity,1/60)
 const prev=this.i
 this.i=nearest(this.p,prev)
 const advance=wrap(this.i-prev)
 if(advance<=12)for(let k=0;k<advance;k++)this.lap.cross(wrap(prev+k),wrap(prev+k+1))
 this.constrainFork()
 const {p,t,r,w}=at(this.i),delta=this.p.clone().sub(p)
 const side=delta.dot(r),along=delta.dot(t)
 this.p.y=p.y+along*(at(this.i+1).p.y-at(this.i-1).p.y)/2
 this.grass=Math.abs(side)>w
 this.curb=Math.abs(side)<=w+.8
 if(this.drift&&advance<=12){
 const deltaYaw=at(this.i).yaw-at(prev).yaw
 this.arc=Math.max(0,this.arc+this.driftSign*Math.atan2(Math.sin(deltaYaw),Math.cos(deltaYaw)))
 }
 if(this.i===wrap(prev+1)&&!this.grass){
 const id=this.lap.number*N+this.i
 if(this.lane===1&&this.i===fork.center&&!this.used.has(id)&&t.dot(dir)>.5){
 this.used.add(id);this.boost=Math.max(180,this.boost);this.bag.say('지름길 · 3초 가속')
 }
 if(!held&&pads.includes(this.i)&&Math.abs(side)<5&&!this.used.has(id)){
 this.used.add(id);this.charge=Math.min(100,this.charge+(pass==='pad'?25:15))
 if(!this.boost){this.mini=false;this.turbo=45}
 }
 const launch=jumps.includes(this.i)||(surface==='슬라임'&&at(this.i).terrain&&!at(prev).terrain)
 if(!held&&!this.jump&&launch&&this.speed>=10&&Math.abs(side)<Math.min(5,w)&&!this.used.has(id)){
 this.used.add(id);this.jump=this.flight
 this.bag.gain(5)
 }
 }
 this.wrong=t.dot(dir)<-.2
 if(this.grass||this.wrong||this.jump||this.speed<12)this.cancelSlide()
 const wall=Math.abs(side)>at(this.i).limit
 if(wall){
 if(!this.scraping&&this.charge>0){
 this.charge=Math.max(0,this.charge-10)
 this.lost=42
 }
 this.scraping=true
 this.cancelSlide();this.turbo=this.boost=0
 this.p.addScaledVector(r,Math.sign(side)*(at(this.i).limit)-side)
 const out=this.velocity.dot(r)
 if(out*side>0)this.impact=Math.abs(out)
 if(out*side>0)this.velocity.addScaledVector(r,-out)
 this.speed=(this.speed<0?-1:1)*this.velocity.length()
 }
 if(Math.abs(side)<at(this.i).limit-.45)this.scraping=false
 if(this.pending){
 const aligned=t.dot(dir)>.96&&this.velocity.dot(t)>.96*this.speed
 const exiting=at(this.i+12).t.dot(t)>.965
 this.stable=aligned&&exiting&&Math.abs(this.steer)<.38&&!brake?this.stable+1:0
 if(this.boost||this.turbo||held)this.cancelSlide()
 else if(this.stable>=5){
 this.bag.gain(3);this.turbo=45;this.mini=true;this.cancelSlide()
 }else if(--this.pending===0)this.stable=0
 }
 if(!at(this.i).split&&!this.grass && t.dot(dir)>.75 && this.speed>5)this.safe=this.i
 this.stuck=!brake&&this.speed<2?this.stuck+1:0
 if(this.stuck>=180)this.recover()
 const progress=this.progress
 if(progress>this.bestProgress+15){this.bestProgress=progress;this.noProgress=0}
 else if(++this.noProgress>=Race.STUCK_FRAMES){
  this.bag.impactTime=0;this.recover()
  this.bestProgress=this.progress;this.noProgress=0
  this.bag.say('트랙 가운데로 돌려보냈어요')
 }
 }
}
