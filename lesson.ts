import {gates} from './track.ts'
export type Question={id:string,grade:number,type:string,prompt:string,choices:string[],answer:string,solution:string,why:string}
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
 get gate(){return gates[this.log.length%3]}
 zone(i:number,lap:number){
 return !!this.active&&lap===1+Math.floor(this.log.length/3)&&i>=this.gate-220&&i<=this.gate
 }
 grade(x:number){
 const q=this.active
 const pick=q.choices[lane(x,q.choices.length)]??'미선택'
 this.log.push({q,pick,ok:pick===q.answer})
 this.effect=pick===q.answer?120:-120
 }
}
