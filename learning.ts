import data from './bank.json' with {type:'json'}
import {fieldSize,type Question} from './lesson.ts'
import {categories,difficulty} from './levels.ts'
export * from './lesson.ts'
const bank:Question[]=data
const pools=[1,2,3].map(grade=>categories.map(type=>bank.filter(q=>q.grade===grade&&q.type===type)))
if(bank.length&&(new Set(bank.map(q=>q.id)).size!==bank.length||bank.some(q=>q.choices.filter(x=>x===q.answer).length!==1)||pools.some(groups=>groups.some(p=>p.length<78))))throw Error('Invalid question bank')
export function dealField(seed:number,size=fieldSize,level=1){
 function shuffle<T>(a:T[]){
 for(let i=a.length-1;i>0;i--){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 const j=Math.floor(seed/4294967296*(i+1))
 ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
 }
 // Gate widths are fixed at three, three and two lanes in each lap.
 const groups=pools[difficulty(level)-1].map(pool=>shuffle([...pool]))
 return Array.from({length:size},()=>{
 const middle=shuffle([1,1,3]),last=shuffle([2,4,4])
 return Array.from({length:9},(_,i)=>{
 const lap=Math.floor(i/3),type=[0,middle[lap],last[lap]][i%3]
 const q=groups[type].pop()
 if(!q)throw Error('Question bank exhausted')
 return {...q,choices:q.type==='ox'?['O','X']:shuffle([...q.choices])}
 })
 })
}
export function deal(seed:number){return dealField(seed,1)[0]}
