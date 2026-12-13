import data from './bank.json' with {type:'json'}
import {gates} from './track.ts'
export type Question=typeof data[number]
export const fieldSize=25
const types=['grammar','vocab','ox']
if(data.length&&(new Set(data.map(q=>q.id)).size!==data.length||data.some(q=>q.choices.filter(x=>x===q.answer).length!==1)||types.some(t=>data.filter(q=>q.type===t).length<12)))throw Error('Invalid question set')
export function dealField(seed:number,size=fieldSize){
 function shuffle<T>(a:T[]){
 for(let i=a.length-1;i>0;i--){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 const j=Math.floor(seed/4294967296*(i+1))
 ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
 }
 // Every racer sees all three grades in each lap, once per type over the race.
 const grades=[1,2,3]
 const pools=grades.map(grade=>types.map(t=>shuffle(data.filter(q=>q.grade===grade&&q.type===t))))
 const used=new Set<string>()
 return Array.from({length:size},()=>{
 const order=shuffle([...grades])
 return Array.from({length:9},(_,i)=>{
 const grade=order[(i%3+Math.floor(i/3))%3]
 const pool=pools[grade-1][i%3]
 let q=pool.pop()
 while(q&&used.has(q.id.split('-')[0]))q=pool.pop()
 if(!q)throw Error('Question bank exhausted')
 used.add(q.id.split('-')[0])
 return {...q,choices:q.type==='ox'?['O','X']:shuffle([...q.choices])}
 })
 })
}
export function deal(seed:number){return dealField(seed)[0]}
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
