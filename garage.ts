export const price=(id:number)=>id===0?0:id===4||id===10?100:id<12?150:id<23?250:id<40?300:450
import {mastery} from "./mastery.ts"
type Wallet={xp?:Record<number,number>,coins:number,owned:number[],receipts:string[],solo?:{day:string,coins:number}}
const key='gsr-garage-v1'
let current:Wallet={coins:0,owned:[0],receipts:[]}
export let temporary=false
// ---- Developer mode (name "Zx" in the login box, as in Grammar Saga): everything owned, coins unlimited, nothing saved ----
export let dev=false
try{dev=localStorage.getItem('gsr-dev')==='1'}catch{}
const allKarts=()=>({coins:99999,owned:Array.from({length:44},(_,i)=>i),receipts:[] as string[]})
let devWallet:Wallet=allKarts()
export function setDev(on:boolean){
 dev=on;devWallet=allKarts()
 try{on?localStorage.setItem('gsr-dev','1'):localStorage.removeItem('gsr-dev')}catch{}
 notify()
}
export function wallet(){
 if(dev)return devWallet
 try{
 const data=JSON.parse(localStorage.getItem(key)||'null')
 if(!temporary&&data&&Number.isSafeInteger(data.coins)&&data.coins>=0&&Array.isArray(data.owned)&&data.owned.includes(0)&&Array.isArray(data.receipts))current=data
 }catch{temporary=true}
 return current
}
function save(next:Wallet){
 if(dev){devWallet={...next,coins:99999};return}
 current=next
 try{localStorage.setItem(key,JSON.stringify(next))}catch{temporary=true}
 if(account)queueSync()
}

// ---- Grammar Saga account: coins and karts live in the same Google Sheet save, under `racing` ----
const CLOUD_URL='https://script.google.com/macros/s/AKfycbzGyf6xjlJ7UDBUfWcFglQ3z2R3951is295ebYP-VFI5jCJC4AT3aPtDU2wfo5H-Zs9/exec'
const accountKey='gsr-account-v1'
export let account:{n:string,h:string}|null=null
try{account=JSON.parse(localStorage.getItem(accountKey)||'null')}catch{}
// Same hash as Grammar Saga's pwHash, so one name + password works in both games.
async function pwHash(n:string,p:string){
 const s='sagaPW|'+n+'|'+p
 try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')}
 catch{let h=7,g=11;for(let i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))>>>0;g=(g*37+s.charCodeAt(i)*(i+1))>>>0}return 'f'+h.toString(36)+g.toString(36)}
}
async function cpost(o:object){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),15000)
 try{const r=await fetch(CLOUD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),redirect:'follow',signal:ac.signal});return await r.json()}
 finally{clearTimeout(timer)}
}
const valid=(w:any):w is Wallet=>w&&Number.isSafeInteger(w.coins)&&w.coins>=0&&Array.isArray(w.owned)&&w.owned.includes(0)&&Array.isArray(w.receipts)
export let syncState:'off'|'ok'|'saving'|'error'='off'
export var listeners:(()=>void)[]=[]
function notify(){listeners.forEach(f=>f())}
export async function login(name:string,password:string):Promise<string>{
 const n=name.trim()
 if(n==='Zx'){setDev(true);return ''}
 if(!n||password.length<3)return '이름과 비밀번호(3글자 이상)를 입력하세요.'
 const h=await pwHash(n,password)
 let r:any
 try{r=await cpost({a:'load',n,p:h})}catch{return '인터넷에 연결되지 않았어요. 잠시 뒤 다시 시도하세요.'}
 if(r?.err==='pw')return '비밀번호가 달라요.'
 if(r?.err==='none')return '「'+n+'」 계정이 아직 없어요. 처음이면 아래 [새 계정 만들기]를 누르세요.'
 if(!r?.ok)return '서버 응답 오류예요. 잠시 뒤 다시 시도하세요.'
 account={n,h}
 try{localStorage.setItem(accountKey,JSON.stringify(account))}catch{}
 const remote=r.s?.racing
 // First racing login on this account: keep what this browser already earned.
 if(valid(remote)){current={xp:remote.xp,coins:remote.coins,owned:remote.owned,receipts:remote.receipts,solo:remote.solo};try{localStorage.setItem(key,JSON.stringify(current))}catch{}}
 else queueSync()
 syncState='ok';notify()
 return ''
}
// New account, created exactly the way Grammar Saga does (same sheet, same hash), so it works in both games.
const freshSaga=()=>({cry:0,rg:0,skin:'base',skins:['base'],gear:{sword:'s0',armor:'a0',shield:'h0'},gearOwned:['s0','a0','h0'],rcleared:[],mode:'learn',owned:[],pets:['cat'],pet:'cat',eq:{head:null,face:null,back:null,neck:null,mouth:null},cleared:[],rhero:null,cskin:{}})
export async function register(name:string,password:string):Promise<string>{
 const n=name.trim()
 if(!n||n.length>24)return '이름을 입력하세요.'
 if(password.length<3)return '비밀번호는 3글자 이상으로 정하세요.'
 const h=await pwHash(n,password)
 const s={...freshSaga(),racing:{coins:current.coins,owned:current.owned,receipts:current.receipts.slice(-100)},ts:Date.now()}
 let r:any
 try{r=await cpost({a:'register',n,p:h,m:{lv:'',cry:0,cl:0},s})}catch{return '인터넷에 연결되지 않았어요. 잠시 뒤 다시 시도하세요.'}
 if(r?.err==='exists')return '「'+n+'」 이름은 이미 있어요. 본인 계정이면 비밀번호를 확인해 로그인하세요.'
 if(!r?.ok)return '계정을 만들지 못했어요. 잠시 뒤 다시 시도하세요.'
 account={n,h}
 try{localStorage.setItem(accountKey,JSON.stringify(account))}catch{}
 syncState='ok';notify()
 return ''
}
export function logout(){
 account=null;syncState='off'
 current={coins:0,owned:[0],receipts:[]}
 try{localStorage.removeItem(accountKey);localStorage.setItem(key,JSON.stringify(current))}catch{}
 notify()
}
// Refresh from the sheet when the page opens, so coins follow the student between devices.
export async function refresh(){
 if(!account)return
 try{
  const r=await cpost({a:'load',n:account.n,p:account.h})
  if(r?.err==='pw'){logout();return}
  if(r?.ok&&valid(r.s?.racing)){current=r.s.racing;try{localStorage.setItem(key,JSON.stringify(current))}catch{};syncState='ok'}
 }catch{syncState='error'}
 notify()
}
let timer:ReturnType<typeof setTimeout>|undefined,busy=false,again=false
function queueSync(){clearTimeout(timer);timer=setTimeout(push,800)}
async function push(){
 if(!account)return
 if(busy){again=true;return}
 busy=true;syncState='saving';notify()
 try{
  // Read the latest Grammar Saga save, change only the racing part, write it back.
  const r=await cpost({a:'load',n:account.n,p:account.h})
  if(!r?.ok||!r.s)throw 0
  const s={...r.s,racing:{xp:current.xp,coins:current.coins,owned:current.owned,receipts:current.receipts.slice(-100),solo:current.solo},ts:Date.now()}
  const m={lv:s.level||'',cry:s.cry||0,cl:(s.cleared||[]).length}
  const w=await cpost({a:'save',n:account.n,p:account.h,m,s})
  syncState=w?.ok?'ok':'error'
 }catch{syncState='error'}
 busy=false;notify()
 if(again){again=false;push()}
}
export function buy(id:number){
 const w=wallet(),cost=price(id)
 if(!Number.isInteger(id)||id<1||id>=44||w.owned.includes(id)||cost>w.coins)return false
 save({...w,coins:w.coins-cost,owned:[...w.owned,id]})
 return true
}
export function rankFor(id:number,w=wallet()){return mastery(w.xp?.[id])}
// Online races the teacher runs pay 50 C plus 10 C per correct answer. Single-player races pay
// 1 C per correct answer, at most SOLO_DAILY coins a day, so coins come mainly from class races.
export const SOLO_DAILY=30
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
// A racer who does not finish in time gets half of what finishing would pay (coins and XP).
export function reward(receipt:string,correct:number,id=0,online=true,finished=true){
 const w=wallet()
 if(w.receipts.includes(receipt))return null
 const day=today(),before=w.solo?.day===day?w.solo.coins:0,share=finished?1:.5
 const earned=online?Math.floor((50+10*correct)*share):Math.max(0,Math.min(Math.floor(correct*share),SOLO_DAILY-before))
 const xp={...w.xp,[id]:Math.min(1900,rankFor(id,w).points+Math.floor((40+correct*10)*share))}
 save({...w,xp,coins:w.coins+earned,receipts:[...w.receipts.slice(-99),receipt],...online?{}:{solo:{day,coins:before+earned}}})
 return {earned,soloToday:online?undefined:before+earned}
}
