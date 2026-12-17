// 영어 발음 조음 탐색기 · 퀴즈배틀 서버. 레이싱과 방·연결을 공유하지 않습니다.
// 방과 이름, 점수는 메모리에만 두며 파일이나 외부로 저장하지 않습니다.
import {readFileSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash,randomInt,randomUUID} from 'node:crypto'
import {WebSocketServer} from 'ws'

const dir=new URL('./',import.meta.url)
const FILES={'/sounds':['index.html','text/html; charset=utf-8'],'/sounds/':['index.html','text/html; charset=utf-8'],
 '/sounds/battle.js':['battle.js','text/javascript; charset=utf-8'],'/sounds/battle.css':['battle.css','text/css; charset=utf-8']}
for(const f of Object.values(FILES))f.push(readFileSync(new URL(f[0],dir)))
// 배포 뒤에도 열려 있던 옛 화면은 방에 들어올 때 새로 고치게 한다
const js=FILES['/sounds/battle.js'],VER=createHash('sha1').update(js[2]).digest('hex').slice(0,8)
// 단어 소리(audio/단어.mp3). 기기의 음성 기능에 기대지 않고 모두 같은 소리를 듣게 한다.
const AUDIO=new Map(readdirSync(new URL('audio/',dir)).filter(f=>f.endsWith('.mp3')).map(f=>['/sounds/audio/'+f,readFileSync(new URL('audio/'+f,dir))]))
const BANK=JSON.parse(readFileSync(new URL('bank.json',dir),'utf8'))
js[2]=Buffer.from(String(js[2]).replace('__VER__',VER).replace('__CLIPS__',[...AUDIO.keys()].map(k=>k.slice(14,-4)).join(' ')).replace('__SIZES__',JSON.stringify(Object.fromEntries(Object.entries(BANK).map(([k,v])=>[k,v.length])))))
const CATS=Object.keys(BANK)
const MAX_ROOMS=30,MAX_PLAYERS=60,IDLE=10*60e3,MAX_AGE=4*3600e3

export function soundsPage(path,req,res){
 const clip=AUDIO.get(path)
 if(clip&&(req.method==='GET'||req.method==='HEAD')){
  // 아이폰 사파리는 나눠 받기(Range)를 지원해야 소리를 낸다
  const r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||''),from=r?+r[1]:0,to=r&&r[2]?Math.min(+r[2],clip.length-1):clip.length-1
  if(from>to){res.writeHead(416,{'Content-Range':'bytes */'+clip.length}).end();return true}
  res.writeHead(r?206:200,{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=2592000','Accept-Ranges':'bytes','Content-Length':to-from+1,...(r?{'Content-Range':`bytes ${from}-${to}/${clip.length}`}:{})}).end(req.method==='HEAD'?undefined:clip.subarray(from,to+1))
  return true
 }
 const f=FILES[path]
 if(!f)return false
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return true}
 f[3]??={gzip:gzipSync(f[2],{level:9}),etag:'"'+createHash('sha1').update(f[2]).digest('hex').slice(0,16)+'"'}
 const head={'Content-Type':f[1],'Cache-Control':'no-cache',ETag:f[3].etag,Vary:'Accept-Encoding'}
 if(req.headers['if-none-match']?.includes(f[3].etag)){res.writeHead(304,head).end();return true}
 const zip=/\bgzip\b/.test(req.headers['accept-encoding']||'')
 if(zip)head['Content-Encoding']='gzip'
 res.writeHead(200,head).end(req.method==='HEAD'?undefined:zip?f[3].gzip:f[2])
 return true
}

const rooms=new Map()
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const send=(ws,o)=>{if(ws?.readyState===1&&ws.bufferedAmount<512e3)ws.send(JSON.stringify(o))}
const cleanName=s=>String(s??'').replace(/[\p{C}<>]/gu,'').replace(/\s+/g,' ').trim().slice(0,12)
const pick=(v,list,d)=>list.includes(v)?v:d

function config(m){
 const cats=Array.isArray(m.cats)?CATS.filter(c=>m.cats.includes(c)):[]
 return {cats:cats.length?cats:CATS.filter(c=>c!=='listen'),count:pick(m.count,[5,10,20,30,40,50,60,70,80,90,100],20),time:pick(m.time,[0,3,5,10,15,20,30],5), // time: 제한 시간(분), 0이면 없음
  teams:pick(m.teams,[0,2,3,4,5,6],0)}
}

class Room{
 constructor(code,cfg){
  Object.assign(this,{code,cfg,token:randomUUID(),host:null,players:new Map(),phase:'lobby',deck:[],used:new Set(),tally:[],endAt:0,endT:null,boardT:null,born:Date.now(),seen:Date.now(),nextId:1,timer:null,})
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
  this.deck=this.deal();this.tally=this.deck.map(()=>({right:0,answered:0}));this.phase='count';this.endAt=0
  for(const p of this.players.values())this.fresh(p)
  this.lobby();this.all({op:'count',ms:3500,test})
  this.later(()=>this.play(),3500)
 }
 deal(){
  const deck=[]
  // 이 방에서 아직 안 나온 문제를 먼저 쓰고, 모자라면 나왔던 문제로 채운다
  const piles=this.cfg.cats.map(c=>{
   const all=BANK[c].map((q,i)=>({...q,cat:c,key:c+i})),fresh=all.filter(q=>!this.used.has(q.key))
   if(!fresh.length)for(const q of all)this.used.delete(q.key)
   return [...shuffle(all.filter(q=>!fresh.includes(q))),...shuffle(fresh)]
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
 // 문제는 모두 같고, 푸는 순서와 보기 위치만 학생마다 다르다
 fresh(p){Object.assign(p,{n:0,right:0,miss:[],rank:0,order:shuffle(this.deck.map((_,i)=>i)),perm:this.deck.map(q=>shuffle(q.opts.map((_,i)=>i)))})}
 to(p,o){send(p.me?this.host:p.ws,o)}
 left(){return this.endAt?Math.max(0,this.endAt-Date.now()):0}
 play(){
  this.phase='play';this.endAt=this.cfg.time?Date.now()+this.cfg.time*60e3:0
  this.board(true)
  for(const p of this.players.values()){this.ask(p);if(p.bot&&!p.me)this.robot(p)}
  if(this.cfg.time)this.later(()=>this.finish(),this.cfg.time*60e3)
 }
 ask(p){
  if(p.n>=this.deck.length)return this.to(p,{op:'done',right:p.right,total:this.deck.length,miss:p.miss,left:this.left()})
  const k=p.order[p.n],q=this.deck[k]
  this.to(p,{op:'q',n:p.n,total:this.deck.length,right:p.right,cat:q.cat,q:q.q,word:q.word,pose:q.pose,opts:p.perm[k].map(i=>q.opts[i]),left:this.left(),test:this.testing,...(q.listen?{say:q.say}:{})})
 }
 answer(p,m){
  if(this.phase!=='play'||m.n!==p.n||p.n>=this.deck.length)return
  const k=p.order[p.n],q=this.deck[k],perm=p.perm[k]
  if(!Number.isInteger(m.i)||m.i<0||m.i>=perm.length)return
  const ok=perm[m.i]===q.a
  this.tally[k].answered++
  if(ok){p.right++;this.tally[k].right++}else p.miss.push({q:q.q,word:q.word||'',ans:q.opts[q.a],mine:q.opts[perm[m.i]],why:q.why,say:q.say})
  p.n++;this.rank()
  this.to(p,{op:'result',n:m.n,i:m.i,a:perm.indexOf(q.a),ok,why:q.why,say:q.say,right:p.right,rank:p.rank,of:this.players.size,last:p.n>=this.deck.length})
  this.board();this.maybeDone()
 }
 robot(p){
  const deck=this.deck
  setTimeout(()=>{
   if(this.phase!=='play'||this.deck!==deck||!this.players.has(p.id)||p.n>=deck.length)return
   const k=p.order[p.n],perm=p.perm[k]
   this.answer(p,{n:p.n,i:randomInt(100)<60?perm.indexOf(deck[k].a):randomInt(perm.length)});this.robot(p)
  },2000+randomInt(5000))
 }
 // 접속한 학생이 모두 풀면 끝. 잠깐 끊긴 학생이 있으면 15초 기다린다.
 maybeDone(){
  clearTimeout(this.endT)
  if(this.phase!=='play')return
  const all=[...this.players.values()],open=p=>p.n<this.deck.length
  if(!all.some(p=>p.ws)||all.some(p=>p.ws&&open(p)))return
  this.endT=setTimeout(()=>this.finish(),all.some(open)?15e3:2500)
 }
 rank(){
  const list=[...this.players.values()].sort((a,b)=>b.right-a.right||a.id-b.id)
  list.forEach((p,i)=>p.rank=i&&list[i-1].right===p.right?list[i-1].rank:i+1)
  return list
 }
 // 팀 점수: 팀원 정답률의 평균(100점 만점). 한 문제도 안 풀고 나간 학생은 뺀다.
 teams(){
  return Array.from({length:this.cfg.teams},(_,i)=>{
   const m=[...this.players.values()].filter(p=>p.team===i+1&&(p.ws||p.n))
   return {team:i+1,size:m.length,score:m.length?Math.round(m.reduce((x,p)=>x+p.right,0)/m.length/this.deck.length*1000)/10:0}
  })
 }
 // 상위 절반만 공개한다. 경계에서 맞힌 개수가 같으면 함께 보이고, 0개는 보이지 않는다.
 // 나머지 학생의 이름과 개수는 선생님 화면으로도 보내지 않는다.
 upper(){const list=this.rank(),cut=list[Math.ceil(list.length/2)-1]?.right??0;return list.filter(p=>p.right>0&&p.right>=cut)}
 board(now){
  if(now){clearTimeout(this.boardT);this.boardT=null
   return send(this.host,{op:'board',total:this.deck.length,left:this.left(),test:this.testing,teams:this.teams(),all:this.players.size,done:[...this.players.values()].filter(p=>p.n>=this.deck.length).length,players:this.upper().map(p=>({name:p.name,team:p.team,on:!!p.ws,n:p.n,right:p.right,rank:p.rank}))})}
  this.boardT??=setTimeout(()=>{this.boardT=null;if(this.phase==='play')this.board(true)},400)
 }
 final(p){
  const list=this.rank()
  const o={op:'end',test:this.testing,teams:this.teams(),total:this.deck.length,all:list.length,top:this.upper().slice(0,p?5:MAX_PLAYERS).map(x=>({name:x.name,right:x.right,n:x.n,team:x.team,rank:x.rank}))}
  if(p)Object.assign(o,{me:{right:p.right,n:p.n,rank:p.rank,of:list.length},miss:p.miss})
  else o.hard=this.deck.map((q,i)=>({q:q.q,word:q.word||'',ans:q.opts[q.a],...this.tally[i]})).filter(l=>l.right<l.answered).sort((a,b)=>a.right/a.answered-b.right/b.answered).slice(0,5)
  return o
 }
 finish(){
  if(this.phase!=='play')return
  clearTimeout(this.timer);clearTimeout(this.endT);clearTimeout(this.boardT);this.boardT=null;this.phase='end'
  send(this.host,this.final());for(const p of this.players.values())send(p.ws,this.final(p))
 }
 // 새로 들어오거나 다시 연결된 사람에게 지금 화면을 보낸다
 sync(ws,p){
  if(this.phase==='play'){
   if(p){if(!p.order)this.fresh(p);this.ask(p);this.board();this.maybeDone()}
   else{this.board(true);const me=[...this.players.values()].find(x=>x.me);if(me)this.ask(me)}
  }else if(this.phase==='count'){if(p&&!p.order)this.fresh(p)}
  else if(this.phase==='end'&&(!p||p.order))send(ws,this.final(p))
 }
 close(text){
  clearTimeout(this.timer);clearTimeout(this.endT);clearTimeout(this.boardT);this.phase='closed';rooms.delete(this.code)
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
  if(player&&player.ws===ws){player.ws=null;if(room.phase==='lobby'||room.phase==='end')room.lobby();else{room.board();room.maybeDone()}}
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
    send(ws,{op:'hosted',v:VER,code:room.code,token:room.token,cfg:room.cfg});room.lobby();room.sync(ws)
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
      p={id,name,team:r.cfg.teams?r.smallest():0,n:0,right:0,miss:[],rank:0,order:null,ws:null}
      r.players.set(id,p)
     }
     p.token=randomUUID()
    }
    room=r;player=p;const old=p.ws;p.ws=ws;old?.close(4002)
    send(ws,{op:'joined',v:VER,code:r.code,id:p.id,name:p.name,token:p.token});r.lobby();r.sync(ws,p)
   }
   return
  }
  if(player){
   if(m.op==='answer')room.answer(player,m)
   else if(m.op==='next'){if(room.phase==='play')room.ask(player)}
   else if(m.op==='leave'){room.players.delete(player.id);player.ws=null;player=null;if(['lobby','end'].includes(room.phase))room.lobby();else{room.board();room.maybeDone()}ws.close(4000)}
   return
  }
  if(!isHost||room.host!==ws)return
  if(m.op==='start')room.start()
  else if(m.op==='test')room.test()
  else if(m.op==='answer'){const p=[...room.players.values()].find(p=>p.me);if(p)room.answer(p,m)}
  else if(m.op==='next'){const p=[...room.players.values()].find(p=>p.me);if(p&&room.phase==='play')room.ask(p)}
  else if(m.op==='stop'){
   if(room.phase==='play')room.finish()
   else if(room.phase==='count'){clearTimeout(room.timer);room.phase='lobby';room.purge();room.all({op:'back'});room.lobby()}
  }
  else if(m.op==='lobby'&&room.phase==='end'){room.phase='lobby';room.purge();room.all({op:'back'});room.lobby()}
  else if(m.op==='config'&&['lobby','end'].includes(room.phase)){
   room.purge();const t=room.cfg.teams;room.cfg=config(m);if(room.cfg.teams!==t)room.assign();room.lobby()
  }
  else if(m.op==='shuffle'&&room.phase==='lobby'){room.assign();room.lobby()}
  else if(m.op==='kick'){const p=room.players.get(m.id);if(p){room.players.delete(m.id);send(p.ws,{op:'closed',text:'선생님이 퀴즈방에서 내보냈습니다.'});p.ws?.close(4000);room.lobby();room.maybeDone()}}
  else if(m.op==='close')room.close('선생님이 퀴즈방을 닫았습니다.')
 }
}
