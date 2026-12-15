// 영어 발음 조음 탐색기 · 퀴즈배틀 서버. 레이싱과 방·연결을 공유하지 않습니다.
// 방과 이름, 점수는 메모리에만 두며 파일이나 외부로 저장하지 않습니다.
import {readFileSync} from 'node:fs'
import {randomInt,randomUUID} from 'node:crypto'
import {WebSocketServer} from 'ws'

const dir=new URL('./',import.meta.url)
const FILES={'/sounds':['index.html','text/html; charset=utf-8'],'/sounds/':['index.html','text/html; charset=utf-8'],
 '/sounds/battle.js':['battle.js','text/javascript; charset=utf-8'],'/sounds/battle.css':['battle.css','text/css; charset=utf-8']}
for(const f of Object.values(FILES))f.push(readFileSync(new URL(f[0],dir)))
const BANK=JSON.parse(readFileSync(new URL('bank.json',dir),'utf8'))
const CATS=Object.keys(BANK)
const MAX_ROOMS=30,MAX_PLAYERS=60,IDLE=10*60e3,MAX_AGE=4*3600e3,GRACE=500

export function soundsPage(path,req,res){
 const f=FILES[path]
 if(!f)return false
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return true}
 res.writeHead(200,{'Content-Type':f[1],'Cache-Control':'no-cache'}).end(req.method==='HEAD'?undefined:f[2])
 return true
}

const rooms=new Map()
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const send=(ws,o)=>{if(ws?.readyState===1&&ws.bufferedAmount<512e3)ws.send(JSON.stringify(o))}
const cleanName=s=>String(s??'').replace(/[\p{C}<>]/gu,'').replace(/\s+/g,' ').trim().slice(0,12)
const pick=(v,list,d)=>list.includes(v)?v:d

function config(m){
 const cats=Array.isArray(m.cats)?CATS.filter(c=>m.cats.includes(c)):[]
 return {cats:cats.length?cats:CATS.filter(c=>c!=='listen'),count:pick(m.count,[5,10,15,20],10),time:pick(m.time,[10,15,20,30],15),
  teams:pick(m.teams,[0,2,3,4,5,6],0),auto:m.auto!==false}
}

class Room{
 constructor(code,cfg){
  Object.assign(this,{code,cfg,token:randomUUID(),host:null,players:new Map(),phase:'lobby',n:0,deck:[],used:new Set(),teamScore:[],born:Date.now(),seen:Date.now(),nextId:1,timer:null,log:[]})
 }
 later(fn,ms){clearTimeout(this.timer);this.timer=setTimeout(()=>{try{fn()}catch(e){console.error('quiz',e)}},ms)}
 all(o){send(this.host,o);for(const p of this.players.values())send(p.ws,o)}
 smallest(){
  const c=Array(this.cfg.teams).fill(0)
  for(const p of this.players.values())if(p.team)c[p.team-1]++
  return c.indexOf(Math.min(...c))+1
 }
 assign(){
  const list=shuffle([...this.players.values()])
  list.forEach((p,i)=>p.team=this.cfg.teams?i%this.cfg.teams+1:0)
 }
 // 시험 모드: 가상 학생 8명과 선생님이 함께 푼다. 학생이 없어도 시작할 수 있다.
 purge(){for(const [k,p] of this.players)if(p.bot)this.players.delete(k)}
 test(){
  if(!['lobby','end'].includes(this.phase))return
  if([...this.players.values()].some(p=>p.ws&&!p.bot))return send(this.host,{op:'notice',text:'학생이 들어와 있습니다. 퀴즈 시작을 눌러 주세요.'})
  this.purge()
  for(const name of ['선생님','가상 1','가상 2','가상 3','가상 4','가상 5','가상 6','가상 7','가상 8']){
   const id=this.nextId++
   this.players.set(id,{id,name,bot:true,me:name==='선생님',team:this.cfg.teams?this.smallest():0,ws:{readyState:0,close(){}}})
  }
  this.start(true)
 }
 lobby(){
  const msg={op:'lobby',phase:this.phase,cfg:this.cfg,players:[...this.players.values()].filter(p=>!p.bot).map(p=>({id:p.id,name:p.name,team:p.team,on:!!p.ws}))}
  send(this.host,msg)
  for(const p of this.players.values())send(p.ws,{op:'me',phase:this.phase,name:p.name,team:p.team,teams:this.cfg.teams,count:this.players.size})
 }
 start(test=false){
  if(!['lobby','end'].includes(this.phase))return
  this.testing=test;if(!test)this.purge()
  if(![...this.players.values()].some(p=>p.ws))return send(this.host,{op:'notice',text:'아직 참가한 학생이 없습니다.'})
  for(const [k,p] of this.players)if(!p.ws)this.players.delete(k) // 나간 학생 정리
  if(this.phase==='end'||[...this.players.values()].some(p=>!!p.team!==!!this.cfg.teams||p.team>this.cfg.teams))this.assign()
  for(const p of this.players.values())Object.assign(p,{score:0,right:0,streak:0,last:null,rank:0,ans:null})
  this.teamScore=Array(this.cfg.teams).fill(0);this.log=[]
  this.deck=this.deal();this.n=0;this.phase='count'
  this.lobby();this.all({op:'count',ms:3500,test})
  this.later(()=>this.ask(),3500)
 }
 deal(){
  const deck=[]
  const piles=this.cfg.cats.map(c=>{
   const fresh=BANK[c].map((q,i)=>({...q,cat:c,key:c+i})).filter(q=>!this.used.has(q.key))
   if(fresh.length<this.cfg.count)for(const k of [...this.used])if(k.startsWith(c))this.used.delete(k)
   return shuffle(fresh.length<this.cfg.count?BANK[c].map((q,i)=>({...q,cat:c,key:c+i})):fresh)
  })
  // 한 판 안에서 정답 단어가 겹치지 않게 고루 뽑는다
  const said=new Set()
  for(let i=0;deck.length<this.cfg.count;i++){
   const pile=piles[i%piles.length]
   if(!pile.length){if(piles.every(p=>!p.length))break;continue}
   const q=pile.pop()
   if(said.has(q.say)&&piles.some(p=>p.length>this.cfg.count))continue
   said.add(q.say);this.used.add(q.key)
   const opts=shuffle([q.right,...shuffle([...q.wrong]).slice(0,3)])
   deck.push({cat:q.cat,q:q.q,word:q.word,pose:q.pose,listen:q.listen,say:q.say,why:q.why,opts,a:opts.indexOf(q.right)})
  }
  return shuffle(deck)
 }
 question(left){
  const q=this.deck[this.n]
  return {op:'q',n:this.n,total:this.deck.length,cat:q.cat,q:q.q,word:q.word,pose:q.pose,opts:q.opts,ms:this.cfg.time*1000,left,test:this.testing,...(q.listen?{say:q.say}:{})}
 }
 ask(){
  this.phase='q';this.t0=Date.now()
  for(const p of this.players.values()){p.ans=null;p.here=!!p.ws}
  this.all(this.question(this.cfg.time*1000));this.progress()
  this.later(()=>this.reveal(),this.cfg.time*1000+GRACE)
  const n=this.n,q=this.deck[n]
  for(const p of this.players.values())if(p.bot&&!p.me)setTimeout(()=>this.answer(p,{n,i:randomInt(100)<60?q.a:randomInt(q.opts.length)}),1500+randomInt(this.cfg.time*600))
 }
 progress(){
  const on=[...this.players.values()].filter(p=>p.ws)
  send(this.host,{op:'progress',done:on.filter(p=>p.ans).length,of:on.length})
 }
 answer(p,m){
  if(this.phase!=='q'||m.n!==this.n||p.ans||!Number.isInteger(m.i)||m.i<0||m.i>=this.deck[this.n].opts.length)return
  const t=Date.now()-this.t0
  if(t>this.cfg.time*1000+GRACE)return
  p.ans={i:m.i,t:Math.min(t,this.cfg.time*1000)};p.here=true
  send(p.me?this.host:p.ws,{op:'got',n:this.n,i:m.i});this.progress();this.maybeDone()
 }
 maybeDone(){
  if(this.phase!=='q')return
  const on=[...this.players.values()].filter(p=>p.ws)
  if(on.length&&on.every(p=>p.ans))this.later(()=>this.reveal(),350)
 }
 rank(){
  const list=[...this.players.values()].sort((a,b)=>b.score-a.score)
  list.forEach((p,i)=>p.rank=i&&list[i-1].score===p.score?list[i-1].rank:i+1)
  return list
 }
 teams(){return this.teamScore.map((s,i)=>({team:i+1,score:Math.round(s),size:[...this.players.values()].filter(p=>p.team===i+1).length}))}
 reveal(){
  if(this.phase!=='q')return
  this.phase='reveal'
  const q=this.deck[this.n],full=this.cfg.time*1000,dist=q.opts.map(()=>0)
  let right=0,answered=0
  for(const p of this.players.values()){
   const ok=p.ans?.i===q.a;let gain=0
   if(p.ans){dist[p.ans.i]++;answered++}
   if(ok){p.streak++;p.right++;right++;gain=500+Math.round(500*(1-p.ans.t/full))+Math.min(p.streak-1,4)*50}else p.streak=0
   p.score+=gain;p.last={ok,gain,i:p.ans?.i??-1}
  }
  // 팀 점수: 그 문제에 있던 팀원의 평균. 인원이 달라도, 중간에 들어와도 공평하다.
  this.teamScore=this.teamScore.map((s,i)=>{
   const m=[...this.players.values()].filter(p=>p.team===i+1&&p.here)
   return s+(m.length?m.reduce((x,p)=>x+p.last.gain,0)/m.length:0)
  })
  this.log.push({cat:q.cat,q:q.q,word:q.word||'',ans:q.opts[q.a],right,answered})
  const list=this.rank(),teams=this.teams()
  this.deadline=this.cfg.auto?Date.now()+8000:0
  this.base={op:'reveal',n:this.n,total:this.deck.length,a:q.a,why:q.why,say:q.say,dist,teams,auto:this.cfg.auto?8000:0,
   top:list.slice(0,5).map(p=>({name:p.name,score:p.score,team:p.team,gain:p.last.gain}))}
  send(this.host,this.base)
  for(const p of list)send(p.ws,this.mine(p))
  if(this.cfg.auto)this.later(()=>this.next(),8000);else clearTimeout(this.timer)
 }
 mine(p){return {...this.base,me:{...p.last,score:p.score,rank:p.rank,of:this.players.size,streak:p.streak}}}
 next(){
  if(this.phase==='q')return this.reveal()
  if(this.phase!=='reveal')return
  if(++this.n>=this.deck.length)return this.finish()
  this.ask()
 }
 final(p){
  const list=this.rank()
  const o={op:'end',test:this.testing,teams:this.teams(),total:this.deck.length,top:list.slice(0,p?5:MAX_PLAYERS).map(x=>({name:x.name,score:x.score,right:x.right,team:x.team,rank:x.rank}))}
  if(p)o.me={score:p.score,right:p.right,rank:p.rank,of:list.length,team:p.team}
  else o.hard=this.log.filter(l=>l.answered&&l.right<l.answered).sort((a,b)=>a.right/a.answered-b.right/b.answered).slice(0,5)
  return o
 }
 finish(){
  clearTimeout(this.timer);this.phase='end'
  send(this.host,this.final());for(const p of this.players.values())send(p.ws,this.final(p))
 }
 // 새로 들어오거나 다시 연결된 사람에게 지금 화면을 보낸다
 sync(ws,p){
  if(this.phase==='q'){
   send(ws,this.question(Math.max(0,this.cfg.time*1000-(Date.now()-this.t0))))
   if(p?.ans)send(ws,{op:'got',n:this.n,i:p.ans.i})
   if(!p)this.progress()
  }else if(this.phase==='reveal')send(ws,{...(p?(p.last?this.mine(p):{op:'wait'}):this.base),auto:this.deadline?Math.max(0,this.deadline-Date.now()):0})
  else if(this.phase==='end')send(ws,p&&!p.rank?{op:'wait'}:this.final(p))
 }
 close(text){
  clearTimeout(this.timer);rooms.delete(this.code)
  this.all({op:'closed',text})
  for(const p of this.players.values())p.ws?.close(4000)
  this.host?.close(4000)
 }
}

setInterval(()=>{
 const now=Date.now()
 for(const r of rooms.values()){
  if(r.host||[...r.players.values()].some(p=>p.ws&&!p.bot))r.seen=now
  if(now-r.seen>IDLE||now-r.born>MAX_AGE)r.close('퀴즈방 시간이 다 되어 닫혔습니다.')
 }
},30e3).unref()

const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
export function soundsUpgrade(req,socket,head){
 const o=req.headers.origin
 if(o&&!['https://'+req.headers.host,'http://'+req.headers.host,process.env.RENDER_EXTERNAL_URL].includes(o)||wss.clients.size>=600)return socket.destroy()
 wss.handleUpgrade(req,socket,head,ws=>connect(ws))
}

function connect(ws){
 let room=null,player=null,isHost=false,budget=60,last=Date.now(),alive=true
 const beat=setInterval(()=>{if(!alive||!room)return ws.terminate();alive=false;ws.ping()},20e3)
 ws.on('pong',()=>alive=true)
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
  clearInterval(beat)
  if(!room)return
  if(isHost&&room.host===ws)room.host=null
  if(player&&player.ws===ws){player.ws=null;if(room.phase==='lobby'||room.phase==='end')room.lobby();else{room.progress();room.maybeDone()}}
 })
 const fail=text=>{send(ws,{op:'fail',text});ws.close(4001)}
 ws.on('message',raw=>{
  const now=Date.now();budget=Math.min(60,budget+(now-last)*.01)-1;last=now
  if(budget<0)return ws.close(1008)
  let m;try{m=JSON.parse(raw)}catch{return}
  if(!m||typeof m!=='object')return
  alive=true
  try{handle(m)}catch(e){console.error('quiz',e)}
 })
 function handle(m){
  if(!room){
   if(m.op==='host'){
    const old=rooms.get(m.code)
    if(m.token){ // 선생님 화면 새로 고침·재연결
     if(!old||old.token!==m.token)return fail('퀴즈방이 닫혔습니다. 새로 만들어 주세요.')
     room=old;old.host?.close(4002)
    }else{
     if(rooms.size>=MAX_ROOMS)return fail('지금은 방을 더 만들 수 없습니다. 잠시 뒤 다시 해 주세요.')
     let code;do code=String(randomInt(1000,10000));while(rooms.has(code))
     room=new Room(code,config(m));rooms.set(code,room)
    }
    isHost=true;room.host=ws
    send(ws,{op:'hosted',code:room.code,token:room.token,cfg:room.cfg});room.lobby();room.sync(ws)
   }else if(m.op==='join'){
    const r=rooms.get(String(m.code))
    if(!r)return fail('그 번호의 퀴즈방이 없습니다. 번호를 확인해 주세요.')
    let p=m.token&&[...r.players.values()].find(x=>x.token===m.token)
    if(m.token&&!p&&!cleanName(m.name))return fail('퀴즈방에서 나왔습니다.')
    if(!p){
     const name=cleanName(m.name)
     if(!name)return fail('이름을 적어 주세요.')
     p=[...r.players.values()].find(x=>x.name===name)
     if(p?.ws)return fail('이미 같은 이름이 있습니다. 번호를 붙여 주세요.')
     if(!p){
      if(r.players.size>=MAX_PLAYERS)return fail('방이 가득 찼습니다.')
      const id=r.nextId++
      p={id,name,team:r.cfg.teams?r.smallest():0,score:0,right:0,streak:0,last:null,rank:0,ans:null,ws:null}
      r.players.set(id,p)
     }
     p.token=randomUUID()
    }
    room=r;player=p;const old=p.ws;p.ws=ws;old?.close(4002)
    send(ws,{op:'joined',code:r.code,id:p.id,name:p.name,token:p.token});r.lobby();r.sync(ws,p)
   }
   return
  }
  if(player){
   if(m.op==='answer')room.answer(player,m)
   else if(m.op==='leave'){room.players.delete(player.id);player.ws=null;player=null;if(['lobby','end'].includes(room.phase))room.lobby();else{room.progress();room.maybeDone()}ws.close(4000)}
   return
  }
  if(!isHost||room.host!==ws)return
  if(m.op==='start')room.start()
  else if(m.op==='test')room.test()
  else if(m.op==='answer'){const p=[...room.players.values()].find(p=>p.me);if(p)room.answer(p,m)}
  else if(m.op==='next')room.next()
  else if(m.op==='auto'){room.cfg.auto=m.on===true;if(room.phase==='reveal'){if(room.cfg.auto)room.later(()=>room.next(),3000);else{clearTimeout(room.timer);room.deadline=0}}}
  else if(m.op==='stop'&&room.phase!=='lobby'){clearTimeout(room.timer);room.log.length?room.finish():(room.phase='lobby',room.purge(),room.all({op:'back'}),room.lobby())}
  else if(m.op==='lobby'&&room.phase==='end'){room.phase='lobby';room.purge();room.all({op:'back'});room.lobby()}
  else if(m.op==='config'&&['lobby','end'].includes(room.phase)){
   room.purge();const t=room.cfg.teams;room.cfg=config(m);if(room.cfg.teams!==t)room.assign();room.lobby()
  }
  else if(m.op==='shuffle'&&room.phase==='lobby'){room.assign();room.lobby()}
  else if(m.op==='kick'){const p=room.players.get(m.id);if(p){room.players.delete(m.id);send(p.ws,{op:'closed',text:'선생님이 퀴즈방에서 내보냈습니다.'});p.ws?.close(4000);room.lobby();room.maybeDone()}}
  else if(m.op==='close')room.close('선생님이 퀴즈방을 닫았습니다.')
 }
}
