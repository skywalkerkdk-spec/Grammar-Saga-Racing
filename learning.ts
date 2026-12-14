import data from './bank.json' with {type:'json'}
import {fieldSize,type Question} from './lesson.ts'
import {difficulty} from './levels.ts'
export * from './lesson.ts'
const bank:Question[]=data
const opposite:Record<string,string>={is:'are',are:'is',was:'were',were:'was',have:'has',has:'have',do:'does',does:'do'}
const past:Record<string,string>={gone:'went',sung:'sang',eaten:'ate',swum:'swam',written:'wrote',drawn:'drew',ridden:'rode',drunk:'drank'}
const patterns=['1형식','2형식','3형식','4형식','5형식']
const structures=['S+V','S+V+C','S+V+O','S+V+IO+DO','S+V+O+OC']
function errorTask(q:Question):Question|undefined{
 const perfect=q.grade===3&&/\b(?:had|have|has) (?:already )?____/.test(q.prompt)
 const wrong=perfect?past[q.answer]:opposite[q.answer.toLowerCase()]
 if(!wrong||!/^_{4}$/.test(q.prompt.match(/_+/)?.[0]||'')||q.prompt.length>86||!perfect&&/\b(if|wish|though|as|could|would|should)\b/i.test(q.prompt))return
 const answer=/^[A-Z]/.test(q.answer)?wrong[0].toUpperCase()+wrong.slice(1):wrong
 const words=q.prompt.match(/[a-z]+(?:'[a-z]+)?/gi)||[]
 const unique=words.filter(w=>w.length>=2&&w.length<=12&&words.filter(x=>x.toLowerCase()===w.toLowerCase()).length===1)
 if(words.length<q.grade+4||unique.length<4||words.some(w=>w.toLowerCase()===wrong))return
 return {...q,type:'edit',prompt:q.prompt.replace('____',answer),answer,choices:unique,solution:answer+' → '+q.answer+' · '+q.solution}
}
const pools=[1,2,3].map(grade=>{
 const rows=bank.filter(q=>q.grade===grade&&q.prompt.split(/\s+/).length>=grade+3)
 const grammar=rows.filter(q=>q.type==='grammar')
 const edits=grammar.map(errorTask).filter((q):q is Question=>!!q&&!/\b(class|family|team|staff|group)\b/i.test(q.prompt))

 const used=new Set(edits.map(q=>q.id))
 const advanced=rows.filter(q=>q.prompt.split(/\s+/).length>=grade*3+1)
 const patterns=advanced.filter(q=>q.type==='pattern')
 return [advanced.filter(q=>q.type==='grammar').filter(q=>!used.has(q.id)&&(grade===1||!opposite[q.answer.toLowerCase()])),
 advanced.filter(q=>q.type==='role'),patterns,advanced.filter(q=>q.type==='vocab'),edits.filter(q=>grade!==3||q.answer.toLowerCase() in opposite),...(grade===3?[edits.filter(q=>!(q.answer.toLowerCase() in opposite))]:[])]
})
if(bank.length&&pools.some(groups=>groups.some(p=>p.length<52)))throw Error('Insufficient questions '+pools.map(g=>g.map(p=>p.length)))
export function dealField(seed:number,size=fieldSize,level=1){
 function shuffle<T>(a:T[]){
 for(let i=a.length-1;i>0;i--){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 const j=Math.floor(seed/4294967296*(i+1))
 ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
 }
 const groups=pools[difficulty(level)-1].map(pool=>shuffle([...pool]))
 const seen=new Set<string>()
 return Array.from({length:size},()=>shuffle([0,0,1,1,2,3,4,level===3?6:4,5]).map(type=>{
 const pool=groups[type===5?2:type===6?5:type]
 let q=pool.pop()
 while(q&&seen.has(q.prompt))q=pool.pop()
 if(!q)throw Error('Question bank exhausted')
 seen.add(q.prompt)
 let choices=[...q.choices]
 if(type===1){
 const specific=['직접목적어','간접목적어','목적격보어']
 const roles=specific.includes(q.answer)?[...specific,'주어','동사','수식어']:['주어','동사','목적어','보어','수식어']
 choices=[q.answer,...shuffle(roles.filter(x=>x!==q!.answer)).slice(0,level===1?3:4)]
 }
 if(type===2)choices=[...patterns]
 if(type===5){
 const answer=structures[patterns.indexOf(q.answer)]
 return {...q,type:'core',answer,choices:shuffle([...structures]),solution:answer+' · '+q.solution}
 }
 if(q.type==='edit'){
 const words=shuffle(choices).slice(0,level===1?3:4)
 const prompt=q.prompt
 const order=prompt.match(/[a-z]+(?:'[a-z]+)?/gi)!
 choices=[...words,q.answer].sort((a,b)=>order.indexOf(a)-order.indexOf(b))
 }
 return {...q,choices:q.type==='edit'?choices:shuffle(choices)}
 }))
}
export function deal(seed:number){return dealField(seed,1)[0]}
