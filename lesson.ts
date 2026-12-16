import {quizGates,QUIZ_APPROACH} from './track.ts'
export const PER_LAP=6
export const QUALIFY_COUNT=8,QUALIFY_MS=25000
export type Question={id:string,grade:number,type:string,prompt:string,choices:string[],answer:string,solution:string,why:string,say?:string}
export const fieldSize=25
export function lane(x:number,count:number){
 if(Math.abs(x)>11||count===2&&Math.abs(x)<=.5)return -1
 return Math.min(count-1,Math.floor((x+11)*count/22))
}
export class Lesson{
 deck:Question[]=[]
 log:{q:Question,pick:string,ok:boolean}[]=[]
 effect=0
 get active(){return this.deck[this.log.length]}
 get gate(){return quizGates[this.log.length%PER_LAP]}
 zone(i:number,lap:number,ahead=0){
 return !!this.active&&lap===1+Math.floor(this.log.length/PER_LAP)&&i>=this.gate-QUIZ_APPROACH-ahead&&i<=this.gate
 }
 // A booster question needs a clear run before the next lane question
 static QUICK_CLEARANCE=170
 nearZone(i:number,lap:number){return this.zone(i,lap,Lesson.QUICK_CLEARANCE)}
 // ---- Autopilot booster: a short question while the kart drives itself; a right answer fires a boost ----
 short:Question[]=[]
 quickLog:{q:Question,pick:string,ok:boolean}[]=[]
 qualLog:{q:Question,pick:string,ok:boolean}[]=[]
 quick:{q:Question,left:number}|null=null
 cancelled=0
 static QUICK_FRAMES=270
 canQuick(i:number,lap:number){return !this.quick&&this.quickLog.length<this.short.length-QUALIFY_COUNT&&!this.nearZone(i,lap)}
 startQuick(){
  const q=this.short[this.quickLog.length]
  this.quick={q,left:q.choices.length>2?Lesson.QUICK_FRAMES*5/3:Lesson.QUICK_FRAMES}
  return q
 }
 answerQuick(pick:string){
  if(!this.quick)return null
  const q=this.quick.q,ok=pick===q.answer
  this.quickLog.push({q,pick,ok});this.quick=null
  return {ok,answer:q.answer}
 }
 tickQuick(i:number,lap:number){
  if(!this.quick)return
  // A lane question coming up cancels the booster question without counting it wrong; it comes back next time
  if(this.zone(i,lap)){this.quick=null;this.cancelled++;return}
  if(--this.quick.left<=0)this.answerQuick('미선택')
 }
 // Qualifier questions come from the far end of the short deck so they never meet the booster ones.
 get qualifier(){return this.short.slice(-QUALIFY_COUNT).reverse()}
 grade(x:number){
 const q=this.active
 const pick=q.choices[lane(x,q.choices.length)]??'미선택'
 this.log.push({q,pick,ok:pick===q.answer})
 this.effect=pick===q.answer?120:-120
 }
}
