// Pronunciation questions for the race, taken from the pronunciation explorer's bank (sounds/bank.json).
// Lane gates: which sound, same sound, odd one out, voicing. Qualifier and autopilot booster: two-choice
// sound, voicing and listening questions. The mouth-shape questions need the explorer's drawing and are left out.
import data from './sounds/bank.json' with {type:'json'}
import type {Question} from './lesson.ts'

type Row={q:string,word?:string,right:string,wrong:string[],why:string,say?:string,listen?:boolean}
// The online page is built without question banks (answers stay on the server), so every list may be missing.
const raw=data as unknown as Record<string,Row[]|undefined>,list=(k:string)=>raw[k]||[]
export const PRONUNCIATION=4

function make(type:string,row:Row,i:number,prompt:string):Question{
 return {id:type+i,grade:PRONUNCIATION,type,prompt,choices:[row.right,...row.wrong],answer:row.right,solution:row.why,why:'',say:row.say}
}
const sound=[...list('vowel'),...list('cons')].map((r,i)=>make('sound',r,i,r.word!))
const same=list('same').map((r,i)=>make('same',r,i,r.word!))
const odd=list('odd').map((r,i)=>make('odd',r,i,[r.right,...r.wrong].sort().join(' · ')))
// '나머지와 다른 하나' voicing questions need all four choices, so only the two-choice kinds are used.
const voice=list('voice').map((r,i)=>make('voice',r,i,r.q)).filter(q=>!q.prompt.includes('나머지'))
const listen=list('listen').map((r,i)=>make('listen',r,i,'🔊 들린 단어는? (누르면 다시 듣기)'))
// Questions with the same rule or the same answer sound count as one idea; a deck avoids repeating an idea.
const idea=(q:Question)=>q.type==='sound'?q.solution:q.type==='voice'?q.prompt.replace(/\/[^/]+\//,'/·/'):q.type+':'+q.answer.replace(/\[|\]/g,'')

type Shuffle=<T>(a:T[])=>T[]
function picker(shuffle:Shuffle){
 const pools:Record<string,Question[]>={sound:shuffle([...sound]),same:shuffle([...same]),odd:shuffle([...odd]),voice:shuffle([...voice]),listen:shuffle([...listen])}
 return (type:string,used:Set<string>,seen:Set<string>)=>{
  const pool=pools[type],skipped:Question[]=[]
  let q:Question|undefined
  while(pool.length&&!q){
   const c=pool.pop()!
   if(seen.has(c.id))continue
   if(used.has(idea(c))){skipped.push(c);continue}
   q=c
  }
  pool.unshift(...skipped)
  if(!q)q=pool.pop()
  if(!q)throw Error('Pronunciation bank exhausted')
  seen.add(q.id);used.add(idea(q))
  return q
 }
}
const options=(q:Question,n:number,shuffle:Shuffle)=>({...q,choices:shuffle([q.answer,...shuffle(q.choices.filter(c=>c!==q.answer)).slice(0,n-1)])})

// 18 lane questions per racer, all different across the field where the bank allows.
export function phonicsField(size:number,shuffle:Shuffle){
 const pick=picker(shuffle),seen=new Set<string>()
 const mix=['odd','odd','odd','odd','odd','odd','sound','sound','sound','sound','sound','sound','sound','same','same','same','same','voice']
 return Array.from({length:size},()=>{
  const used=new Set<string>()
  return shuffle([...mix]).map(type=>{
   const q=pick(type,used,seen)
   return type==='odd'?options(q,4,shuffle):type==='voice'?options(q,2,shuffle):options(q,3,shuffle)
  })
 })
}
// A few pronunciation questions mixed into the English decks: two odd-one-out and one which-sound per racer.
export function phonicsExtra(size:number,shuffle:Shuffle){
 const pick=picker(shuffle),seen=new Set<string>()
 return Array.from({length:size},()=>{
  const used=new Set<string>()
  return [options(pick('odd',used,seen),4,shuffle),options(pick('odd',used,seen),4,shuffle),options(pick('sound',used,seen),3,shuffle)]
 })
}
// Qualifier and booster: odd one out (four words) alternating with two-choice sound and voicing questions.
// Listening is left out: engine noise and music make it hard to hear a word while racing.
export function phonicsShort(count:number,shuffle:Shuffle){
 const pick=picker(shuffle),seen=new Set<string>(),used=new Set<string>()
 const kinds=['odd','sound','odd','voice']
 return Array.from({length:count},(_,k)=>{
  if(k%10===0)used.clear()
  const type=kinds[k%kinds.length]
  return options(pick(type,used,seen),type==='odd'?4:2,shuffle)
 })
}
