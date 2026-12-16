import {pickTrack} from './playlist.ts'
import {studentName,standings} from './student.ts'
import {parentPort as port,workerData} from 'node:worker_threads'
import {randomUUID} from 'node:crypto'
import {categories} from './levels.ts'
const {code,english,level,decks,shorts=[],aiCount,aiSkill,hostKey=null,classroom=false}=workerData
globalThis.location={search:'?course='+code[0]}
const {ItemRace}=await import('./items.ts')
let items
const {Race}=await import('./race.ts')
const {at}=await import('./track.ts')
const {contacts}=await import('./contact.ts')
const {QUALIFY_COUNT,QUALIFY_MS}=await import('./lesson.ts')
let qualifying=false,qualifyStart=0,qualifyEnd=0,rematching=false
const {driveBot,skillFor,aiLabels}=await import('./ai.ts')
const players=new Map()
const bots=Array.from({length:aiCount},(_,i)=>({
 bot:true,index:i,no:-1-i,name:'AI '+(i+1)+' · '+aiLabels[skillFor(aiSkill,i)],team:0,driver:(i*17+5)%44,ready:true,rank:0
}))
const racers=()=>[...[...players.values()].filter(p=>!p.watch),...bots]
const music=pickTrack(Number(code[0])).id
const teams=Number(code[1])>=6
let ended=false,nextReport=0
let host,started=0,frame=0,serial=0,expires=Date.now()+1200000,place=0
const list=()=>Array.from(players.values())
function send(id,msg){if(id)port.postMessage({id,body:JSON.stringify(msg)})}
function lobby(){
 const field=[...players.values(),...bots],roster=field.map(p=>({team:p.team,no:p.no,driver:p.driver,ready:p.ready||!!p.watch,bot:p.bot,watch:!!p.watch,connected:!!p.id||!!p.bot}))
 for(const p of players.values())send(p.id,{op:'lobby',code,english,host,roster:roster.map((row,i)=>({...row,name:field[i].name}))})
}
function join(id,m){
 let p=players.get(m.token)
 if(p?.withdrawn&&(!started||ended))return send(id,{error:"참가 시간이 만료되었습니다."})
 if(p?.withdrawn)p.withdrawn=false
 // Same token while the old connection still looks alive (a sleeping Chromebook, a reloaded tab): the new one wins
 if(p&&p.id){port.postMessage({close:p.id});p.id=null}
 if(!p&&started&&!ended&&!m.create&&!m.hostKey){
  // Dropped out and lost the session: find the kart by name (team only breaks a tie)
  const name=studentName(m.name)
  const same=list().filter(x=>x.name===name&&!x.teacher&&(!x.id||Date.now()-x.last>3000))
  p=same.find(x=>!x.id&&(!teams||x.team===m.team))||same.find(x=>!x.id)||same.find(x=>!teams||x.team===m.team)||same[0]
  if(p){if(p.id){port.postMessage({close:p.id});p.id=null}p.withdrawn=false}
 }
 if(!p){
 if(m.token)return send(id,{error:'재접속 시간이 만료되었습니다.'})
 if(started&&ended)return send(id,{error:'이미 끝난 경기입니다.'})
 if(players.size+aiCount>=26)return send(id,{error:'정원 26대가 모두 찼습니다. AI '+aiCount+'대 포함'})
 const driver=Number.isInteger(m.driver)&&m.driver>=0&&m.driver<44?m.driver:0
 const asHost=m.create||(hostKey&&m.hostKey===hostKey)
 const name=asHost?'선생님':studentName(m.name)
 if(!name)return send(id,{error:'본인 이름을 입력해 주세요.'})
 const team=teams&&!asHost?m.team:0
 if(teams&&!asHost&&(!Number.isInteger(team)||team<1||team>6))return send(id,{error:'1~6팀 중 소속 팀을 선택하세요.'})
 p={team,name,no:++serial,token:randomUUID(),receipt:randomUUID(),driver,ready:false,seq:0,rank:0,teacher:!!asHost,watch:!!asHost}
 players.set(p.token,p)
 if(!host&&(!hostKey||asHost))host=p.no
 if(started&&!p.watch)lateJoin(p)
 }
 if(!list().some(x=>x.id)&&(!hostKey||host))host=p.no;nextReport=0;p.sentFinish=false;p.id=id;p.last=0;p.input={};p.answered=-1
 send(id,{op:'joined',level,aiCount,aiSkill,music,code,token:p.token,team:p.team,teams,name:p.name,no:p.no,seq:p.seq,english,teacher:p.teacher,classroom})
 lobby()
 // Came back during the qualifier: show the remaining questions and time instead of a blank screen
 if(qualifying){
  const until=Math.max(0,qualifyEnd-performance.now())
  if(p.watch||!p.qual)send(id,{op:'qualify',watch:true,until})
  else send(id,{op:'qualify',until,from:p.qual.k,score:p.qual.ok,questions:p.car.lesson.qualifier.map(q=>({type:q.type,prompt:q.prompt,choices:q.choices,say:q.say}))})
 }
}
// A student who was not there at the start joins from the start line with their own questions
let dealt=0
function lateJoin(p){
 const r=p.car=new Race(3)
 r.equip(p.driver);r.team=p.team
 placeOnGrid(r,0,1)
 const k=dealt++
 if(decks.length)r.lesson.deck=decks[k%decks.length]
 if(shorts.length)r.lesson.short=shorts[k%shorts.length]
 items.cars.push(r)
 if(qualifying)p.qual={k:0,ok:0,t:QUALIFY_MS}
}
function start(){
 const field=racers()
 field.forEach((p,i)=>{
 const r=p.car=new Race(3)
 r.equip(p.driver)
 r.team=p.team
 placeOnGrid(r,i,field.length)
 r.lesson.deck=decks[i]??[]
 r.lesson.short=shorts[i]??[]
 })
 items=new ItemRace(field.map(p=>p.car))
 dealt=field.length
 lobby()
 expires=Date.now()+1200000
 if(english&&shorts.length){
  // Qualifier: everyone answers short questions; the score decides the starting grid
  qualifying=true;qualifyStart=performance.now();qualifyEnd=qualifyStart+QUALIFY_MS
  started=qualifyEnd+3000
  for(const p of list()){
   if(p.watch){send(p.id,{op:'qualify',watch:true,until:QUALIFY_MS});continue}
   p.qual={k:0,ok:0,t:QUALIFY_MS}
   send(p.id,{op:'qualify',until:QUALIFY_MS,questions:p.car.lesson.qualifier.map(q=>({type:q.type,prompt:q.prompt,choices:q.choices,say:q.say}))})
  }
 }else started=performance.now()+3000
 snapshot()
}
function placeOnGrid(r,i,count){
 const cols=Math.min(5,count),row=Math.floor(i/cols)
 r.i=r.safe=2+row*3
 const q=at(r.i)
 r.yaw=q.yaw
 r.p.copy(q.p).addScaledVector(q.r,2.4*(i%cols-(Math.min(cols,count-row*cols)-1)/2))
}
function finishQualify(){
 qualifying=false
 const field=racers()
 for(const b of bots){
  const skill=skillFor(aiSkill,b.index),rate=[0,.45,.65,.85][skill]
  let ok=0;for(let k=0;k<QUALIFY_COUNT;k++)if(((b.index*31+k*17+frame)%100)/100<rate)ok++
  b.qual={ok,t:QUALIFY_MS*(.55+((b.index*13)%40)/100)}
 }
 const order=[...field].sort((a,b)=>(b.qual?.ok??0)-(a.qual?.ok??0)||(a.qual?.t??QUALIFY_MS)-(b.qual?.t??QUALIFY_MS))
 order.forEach((p,i)=>{placeOnGrid(p.car,i,order.length);p.gridPlace=i+1})
 started=performance.now()+3000
 const places=order.map((p,i)=>({no:p.no,place:i+1,ok:p.qual?.ok??0}))
 for(const p of list())send(p.id,{op:'grid',places,of:QUALIFY_COUNT})
}
function depart(p){
 p.id=null;p.until=Date.now()+(started?300000:45000)
 if(!started)p.ready=false
 if(host===p.no)host=list().find(x=>x.id)?.no||host
 lobby()
}
port.on('message',({id,m})=>{
 if(m.op==='moved'&&id===null){
  rematching=false
  if(m.error){const h=list().find(x=>x.no===host);if(h)send(h.id,{notice:m.error});return}
  for(const p of list())send(p.id,{op:'move',code:m.code,...p.no===host?{hostKey:m.hostKey,watch:!!p.watch}:{}})
  return
 }
 if(m.op==='join')return join(id,m)
 const p=list().find(x=>x.id===id)
 if(!p)return
 if(m.op==='drop'||m.op==='leave'){
 if(m.op==='leave'){if(!started)players.delete(p.token);else p.withdrawn=true}
 depart(p);return
 }
 if(started&&m.op==='end'&&p.teacher&&!ended)return finish()
 if(m.op==='rematch'&&ended&&p.no===host&&!rematching&&Number.isInteger(m.course)&&m.course>=0&&m.course<=9){rematching=true;port.postMessage({rematch:m.course});return}
 if(m.op==='rematch')return send(id,{notice:p.no!==host?'방장만 맵을 바꿀 수 있습니다.':'경기가 모두 끝난 뒤에 맵을 바꿀 수 있습니다.'})
 if(ended)return
 // The teacher can switch between racing and watching during the race
 if(started&&m.op==='watch'&&(p.teacher||p.no===host)&&!qualifying){
  const value=!!m.value
  if(value===!!p.watch||p.rank)return
  if(value){p.watch=true;if(p.car)p.car.offline=true}
  else{
   if(!p.car){
    // Joins from the start line, after the others
    const r=p.car=new Race(3)
    r.equip(p.driver);r.team=p.team
    placeOnGrid(r,0,1)
    items.cars.push(r)
   }
   p.watch=false;p.car.offline=false;p.input={};p.last=0
  }
  lobby();return
 }
 if(started&&p.watch&&m.op!=='end')return // spectators only watch (the host may still end the race)
 if(m.op==='item'&&started&&frame>0&&!p.rank){
 if(m.index===4)items.combine(p.car)
 else if(m.index===3)items.ultimate(p.car)
 else items.use(p.car,m.index)
 return
 }
 if(!started){
 if(m.op==='ready'){p.ready=!!m.value;lobby()}
 if(m.op==='watch'&&p.no===host){p.watch=!!m.value;p.ready=false;lobby()}
 if(m.op==='start'){
 if(p.no!==host)return send(id,{notice:'방장만 시작할 수 있습니다.'})
  if(m.force){for(const x of list())if(!x.id&&x!==p)players.delete(x.token)}
  else if(!list().every(x=>x.watch||(x.ready&&x.id)))return send(id,{notice:'전원이 준비해야 방장이 시작할 수 있습니다.'})
  if(racers().length<2)return send(id,{notice:'참가자가 2명 이상이어야 합니다. (AI 포함)'})
 if(teams&&new Set(list().filter(x=>x.team).map(x=>x.team)).size<2)return send(id,{notice:'서로 다른 두 팀 이상이 필요합니다.'})
 start()
 }
 }else if(m.op==='input'&&Number.isSafeInteger(m.seq)&&m.seq>p.seq&&Number.isFinite(m.turn)){
 p.seq=m.seq;p.last=Date.now()
 p.input={turn:Math.min(1,Math.max(-1,m.turn)),reverse:!!m.reverse,brake:!!m.brake,fire:!!m.fire,slide:!!m.slide}
 }else if(m.op==='qa'&&qualifying&&p.qual&&m.k===p.qual.k&&p.qual.k<QUALIFY_COUNT){
  const q=p.car.lesson.qualifier[p.qual.k],ok=m.pick===q.answer
  p.qual.k++;if(ok)p.qual.ok++
  p.qual.t=performance.now()-qualifyStart
  p.car.lesson.qualLog=(p.car.lesson.qualLog||[]).concat({q,pick:String(m.pick),ok})
  send(id,{op:'qres',k:m.k,ok,answer:q.answer,score:p.qual.ok})
 }else if(m.op==='quick'&&frame>0&&!p.rank&&p.car.lesson.canQuick(p.car.i,p.car.lap.number)){
  const q=p.car.lesson.startQuick()
  send(id,{op:'quick',q:{type:q.type,prompt:q.prompt,choices:q.choices,say:q.say},frames:p.car.lesson.quick.left})
 }else if(m.op==='quickAnswer'&&p.car.lesson.quick){
  const r=p.car.answerQuick(String(m.pick))
  send(id,{op:'quickRes',ok:r.ok,answer:r.answer,count:p.car.lesson.quickLog.filter(x=>x.ok).length})
 }else if(m.op==='recover'&&frame>0&&!p.rank&&frame-(p.recovered??-180)>120){
 p.car.recover();p.recovered=frame
 }
})
function step(){
 frame++
 const playing=[]
 for(const p of players.values()){
 if(p.watch)continue
 p.car.offline=!p.id||!!p.withdrawn
 if(p.rank||p.withdrawn)continue
 const r=p.car
 if(!p.id){r.ticks++;continue}
 const asked=r.lesson.quickLog.length,cancelled=r.lesson.cancelled
 if(r.lesson.quick)driveBot(r,p.no,3)
 else{
 const u=Date.now()-p.last<400?p.input:{brake:true}
 r.step(u.turn||0,u.brake,u.slide,u.fire,u.reverse)
 }
 if(r.lesson.cancelled>cancelled)send(p.id,{op:'quickRes',cancel:true})
 if(r.lesson.quickLog.length>asked&&!r.lesson.quick&&r.lesson.quickLog.at(-1).pick==='미선택')send(p.id,{op:'quickRes',ok:false,answer:r.lesson.quickLog.at(-1).q.answer,timeout:true,count:r.lesson.quickLog.filter(x=>x.ok).length})
 playing.push(r)
 if(r.lap.done)p.rank=++place
 }
 for(const p of bots){
 if(p.rank)continue
 driveBot(p.car,p.index,aiSkill,items)
 playing.push(p.car)
 if(p.car.lap.done)p.rank=++place
 }
 contacts(playing)
 items.tick()
 for(const p of players.values())if(p.car)p.peak=Math.max(p.peak||0,p.car.impact)
}
function finish(){
 ended=true
 expires=Date.now()+1200000
 nextReport=0
 snapshot()
}
function report(field){
 const teacher=list().find(p=>p.teacher)
 if(!teacher?.id||Date.now()<nextReport)return
 nextReport=ended?Infinity:Date.now()+2000
 // Current race position for everyone, so a race the teacher ends early still has a full order
 const order=[...racers()].sort((a,b)=>(a.rank||99)-(b.rank||99)||Number(!!a.withdrawn)-Number(!!b.withdrawn)||b.car.progress-a.car.progress)
 const placeOf=new Map(order.map((p,i)=>[p,i+1]))
 const rows=field.map(p=>{
 const log=p.car.lesson.log
 const scores=categories.map(type=>{
 const answers=log.filter(x=>x.q.type===type)
 return [answers.filter(x=>x.ok).length,answers.length]
 })
 const l=p.car.lesson,count=(xs)=>[xs.filter(x=>x.ok).length,xs.length]
 return {team:p.team,name:p.name,no:p.no,driver:p.driver,rank:p.rank,place:placeOf.get(p)||0,ticks:p.car.ticks,scores,qual:count(l.qualLog||[]),quick:count(l.quickLog.filter(x=>x.pick!=='미선택')),
 status:p.rank?'완주':p.withdrawn?'퇴장':ended?'미완주':p.id?'주행 중':'연결 끊김'}
 })
 send(teacher.id,{op:'report',level,code,ended,english,rows})
}
// One state message per player at 15 Hz. Car rows are written to JSON once per snapshot and shared by every
// player (only rows hidden by a quiz section differ), numbers are rounded to what the screen needs, trailing
// zero fields are dropped, and the item bag is sent only when it changes.
const round=(v,d)=>Math.round(v*d)/d
function row(a){let n=a.length;while(n>14&&!a[n-1])n--;return JSON.stringify(n<a.length?a.slice(0,n):a)}
function snapshot(){
 const field=racers(),remaining=Math.max(0,Math.ceil((started-performance.now())*60/1000))
 const ordered=[...field].sort((a,b)=>(a.rank||99)-(b.rank||99)||Number(!!a.withdrawn)-Number(!!b.withdrawn)||b.car.progress-a.car.progress)
 const place=new Map(ordered.map((p,i)=>[p,i+1]))
 const cars=field.map(p=>{
 const r=p.car
 return [p.no,round(r.p.x,100),round(r.p.y,100),round(r.p.z,100),round(r.yaw,1000),r.i,r.lap.number,round(r.speed,10),r.drift,r.jump,r.lap.done?1:0,(!p.id&&!p.bot)||r.lesson.zone(r.i,r.lap.number)?1:0,round(r.steer,100),place.get(p),r.bag.slip,r.bag.impactTime,r.bag.flash]
 })
 const full=cars.map(row)
 const hidden=cars.map(a=>JSON.stringify([a[0],0,0,0,0,0,a[6],0,0,0,a[10],1,0,a[13]]))
 const common=',"ended":'+ended+',"remaining":'+remaining
 const watchers=list().filter(p=>p.watch&&p.id)
 if(watchers.length){
  const body='{"op":"state","watch":true'+common+',"ticks":'+frame+',"hazards":'+JSON.stringify(items.hazards)+',"cars":['+full.join(',')+']}'
  for(const p of watchers)port.postMessage({id:p.id,body})
 }
 for(const p of field){
 if(!p.id||p.sentFinish)continue
 const r=p.car,l=r.lesson,q=l.active,inZone=l.zone(r.i,r.lap.number)
 const self={ticks:r.ticks,boost:r.boost,turbo:r.turbo,charge:round(r.charge,10),grass:r.grass,curb:r.curb,wrong:r.wrong,mini:r.mini,arc:round(r.arc,1000),pending:r.pending,lost:r.lost,kick:round(r.kick,1000),bump:r.bump,impact:round(p.peak||0,100),effect:l.effect}
 const rows=cars.map((a,k)=>a[0]!==p.no&&(a[11]||inZone)?hidden[k]:full[k])
 const hazards=items.hazards.filter(h=>(h.x-r.p.x)**2+(h.z-r.p.z)**2<120**2)
 const bag=JSON.stringify(r.bag)
 let body='{"op":"state"'+common+',"cars":['+rows.join(',')+'],"self":'+JSON.stringify(self)+',"ack":'+p.seq
 if(bag!==p.sentBag||frame-(p.bagFrame??-999)>60){body+=',"bag":'+bag;p.sentBag=bag;p.bagFrame=frame}
 if(hazards.length)body+=',"hazards":'+JSON.stringify(hazards)
 if(p.rank)body+=',"receipt":'+JSON.stringify(p.receipt)
 if(p.answered!==l.log.length||p.rank||ended){
 body+=',"log":'+JSON.stringify(l.log)
 if(q)body+=',"question":'+JSON.stringify({type:q.type,prompt:q.prompt,grade:q.grade,choices:q.choices})
 p.answered=l.log.length
 }
 port.postMessage({id:p.id,body:body+'}'})
 p.peak=0
 if(p.rank||ended)p.sentFinish=true
 }
 if(teams&&ended)for(const p of field)send(p.id,{op:'podium',scores:standings(field)})
 report(ordered.filter(p=>!p.bot))
}
setInterval(()=>{
 const now=Date.now()
 for(const p of players.values())if(!p.id&&now>p.until&&!p.withdrawn){
 if(started)p.withdrawn=true
 else players.delete(p.token)
 if(host===p.no)host=list().find(x=>x.id)?.no
 lobby()
 }
 // Ends when every racing student is done; with only spectators and AI, when the AI are done
 const humans=list().filter(p=>!p.watch)
 if(started&&!ended&&!qualifying&&(now>expires||(humans.length?humans.every(p=>p.rank||p.withdrawn):bots.every(b=>b.rank))))return finish()
 if(now>expires||(serial&&!list().some(p=>!p.withdrawn)))process.exit()
 if(!started)return
 if(qualifying){
  if(performance.now()>=qualifyEnd||list().filter(p=>!p.watch&&p.id).every(p=>p.qual&&p.qual.k>=QUALIFY_COUNT))finishQualify()
  return
 }
 if(ended){if(nextReport===0)snapshot();return}
 const target=Math.floor((performance.now()-started)*60/1000)
 for(let i=0;i<12&&frame<target;i++)step()
 snapshot()
},1000/15)
