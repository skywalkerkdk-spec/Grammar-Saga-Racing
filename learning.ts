import data from './bank.json' with {type:'json'}
import {fieldSize,type Question} from './lesson.ts'
import {difficulty} from './levels.ts'
import {PRONUNCIATION,phonicsField,phonicsShort,phonicsExtra} from './phonics.ts'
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
// Short questions (OX, 2-choice vocab and grammar) for the qualifier and the autopilot booster.
const shortPools=[1,2,3].map(grade=>{
 const ox=bank.filter(q=>q.grade===grade&&q.type==='ox')
 const vocab=bank.filter(q=>q.grade===grade&&q.type==='vocab'&&q.choices.length>=2)
 const grammar=bank.filter(q=>q.grade===grade&&q.type==='grammar'&&q.choices.length>=2&&q.prompt.split(/\s+/).length<=10&&/_{3,}/.test(q.prompt))
 return {ox,vocab,grammar}
})
const topic=(q:Question)=>q.id.replace(/\d+$/,'')
function rng(seed:number){
 return {
  shuffle<T>(a:T[]){
   for(let i=a.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const j=Math.floor(seed/4294967296*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
   }
   return a
  }
 }
}
// Lane questions per racer: 6 per lap x 3 laps. Grammar is spread over different grammar points and
// error-correction items over different wrong words, so one race does not repeat the same idea.
export const deckSize=18
export function dealField(seed:number,size=fieldSize,level=1){
 const {shuffle}=rng(seed)
 if(level===PRONUNCIATION)return phonicsField(size,shuffle)
 const grade=difficulty(level)
 const groups=pools[grade-1].map(pool=>shuffle([...pool]))
 const oxPool=shuffle([...shortPools[grade-1].ox])
 const topics=new Map<string,Question[]>()
 for(const q of groups[0]){const k=topic(q);if(!topics.has(k))topics.set(k,[]);topics.get(k)!.push(q)}
 const topicOrder=shuffle([...topics.keys()])
 let topicAt=0
 const seen=new Set<string>()
 // 15 English questions plus 3 pronunciation questions (two odd-one-out, one which-sound) per racer.
 const mix=[0,0,0,0,1,1,2,3,3,3,4,4,5,7,level===3?6:4]
 const sounds=phonicsExtra(size,shuffle)
 return Array.from({length:size},(_,racer)=>{
  const usedTopics=new Set<string>(),usedWrong=new Set<string>()
  return shuffle([...shuffle([...mix]).map(type=>{
   let q:Question|undefined
   if(type===0){
    for(let tries=0;tries<topicOrder.length*2&&!q;tries++){
     const k=topicOrder[topicAt++%topicOrder.length],list=topics.get(k)!
     if(usedTopics.has(k)&&tries<topicOrder.length)continue
     while(list.length&&!q){const c=list.pop()!;if(!seen.has(c.prompt))q=c}
     if(q)usedTopics.add(k)
    }
   }else if(type===7){
    while(oxPool.length&&!q){const c=oxPool.pop()!;if(!seen.has(c.prompt))q=c}
   }else{
    const pool=groups[type===5?2:type===6?5:type]
    const skipped:Question[]=[]
    while(pool.length&&!q){
     const c=pool.pop()!
     if(seen.has(c.prompt))continue
     if(c.type==='edit'&&usedWrong.has(c.answer.toLowerCase())){skipped.push(c);continue}
     q=c
    }
    pool.push(...skipped)
    if(q?.type==='edit')usedWrong.add(q.answer.toLowerCase())
   }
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
    const order=q.prompt.match(/[a-z]+(?:'[a-z]+)?/gi)!
    choices=[...words,q.answer].sort((a,b)=>order.indexOf(a)-order.indexOf(b))
   }
   return {...q,choices:q.type==='edit'||q.type==='ox'?choices:shuffle(choices)}
  }),...sounds[racer]])
 })
}
// A racer's short questions: OX, vocab and grammar in rotation, grammar points varied, two choices each.
export function dealShort(seed:number,level=1,count=60):Question[]{
 const {shuffle}=rng(seed^0x5bd1e995)
 if(level===PRONUNCIATION)return phonicsShort(count,shuffle)
 const p=shortPools[difficulty(level)-1]
 const ox=shuffle([...p.ox]),vocab=shuffle([...p.vocab]),grammar=shuffle([...p.grammar])
 const out:Question[]=[],seen=new Set<string>(),recent:string[]=[]
 const two=(q:Question)=>{const wrong=shuffle(q.choices.filter(c=>c!==q.answer))[0];return {...q,choices:shuffle([q.answer,wrong])}}
 for(let k=0;out.length<count&&k<count*4;k++){
  const kind=k%3,list=kind===0?ox:kind===1?vocab:grammar
  let q:Question|undefined
  const skipped:Question[]=[]
  while(list.length&&!q){
   const c=list.pop()!
   if(seen.has(c.prompt))continue
   if(kind===2&&recent.includes(topic(c))&&list.length>10){skipped.push(c);continue}
   q=c
  }
  list.unshift(...skipped)
  if(!q)continue
  seen.add(q.prompt)
  if(kind===2){recent.push(topic(q));if(recent.length>4)recent.shift()}
  out.push(kind===0?q:two(q))
 }
 return out
}
export function deal(seed:number){return dealField(seed,1)[0]}
