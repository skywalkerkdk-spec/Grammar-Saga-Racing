// 서버를 켠 상태에서: node sounds/quiz-test.js — 학생 30명, 재접속, 팀 점수, 정답 유출 여부를 확인
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
const url='ws://127.0.0.1:'+(process.env.PORT||3000)+'/sounds/quiz',sleep=t=>new Promise(r=>setTimeout(r,t))
const until=async(f,n=400)=>{for(;n--;){if(f())return;await sleep(50)}throw Error('timeout '+f)}
function open(first,onq){const u={got:{},log:[]};u.ws=new WebSocket(url);u.tx=o=>u.ws.send(JSON.stringify(o));u.ws.on('open',()=>u.tx(first));u.ws.on('error',()=>{});u.ws.on('close',()=>u.closed=true)
 u.ws.on('message',r=>{const m=JSON.parse(r);u.got[m.op]=m;u.log.push(m);if(m.op==='q')onq?.(u,m)});return u}
const host=open({op:'host',cats:['vowel','cons','mouth','voice','listen'],count:5,time:10,teams:4,auto:true})
await until(()=>host.got.hosted);const {code,token}=host.got.hosted
const ans=(i)=>(u,m)=>{assert(!('a' in m)&&!('why' in m));if(m.cat!=='listen')assert(!m.say);if(i!==7)setTimeout(()=>u.ws.readyState===1&&u.tx({op:'answer',n:m.n,i:(i+m.n)%m.opts.length}),50+i*20)}
const kids=[];for(let i=0;i<30;i++){kids.push(open({op:'join',code,name:i+1+' 학생'},ans(i)))}
await until(()=>host.got.lobby?.players.length===30)
const sizes=[1,2,3,4].map(t=>host.got.lobby.players.filter(p=>p.team===t).length);assert(Math.max(...sizes)-Math.min(...sizes)<=1,sizes)
const dup=open({op:'join',code,name:'1 학생'});await until(()=>dup.got.fail);assert.match(dup.got.fail.text,/같은 이름/)
const bad=open({op:'join',code:'0000',name:'x'});await until(()=>bad.got.fail)
kids[0].tx({op:'start'});await sleep(200);assert(!host.got.count,'학생은 시작할 수 없다')
host.tx({op:'start'});await until(()=>host.got.q)
assert.equal(host.got.q.n,0)
const tk=kids[3].got.joined.token;kids[3].ws.terminate();await sleep(300)
kids[3]=open({op:'join',code,token:tk,name:'4 학생'},ans(3));await until(()=>kids[3].got.q)
host.ws.terminate();await sleep(200)
const h2=open({op:'host',code,token});await until(()=>h2.got.q);const spy=open({op:'host',code,token:'x'});await until(()=>spy.got.fail)
const late=open({op:'join',code,name:'늦은 학생'},ans(1));await until(()=>late.got.joined)
await until(()=>h2.got.reveal)
const r=h2.got.reveal;assert.equal(r.dist.reduce((a,b)=>a+b),30);assert.equal(kids[5].got.reveal.me.ok,kids[5].got.reveal.me.i===r.a)
h2.tx({op:'next'});await until(()=>h2.got.q.n===1)
while(!h2.got.end){if(h2.got.reveal.n===h2.got.q.n)h2.tx({op:'next'});await sleep(200)}
const e=h2.got.end;assert.equal(e.top.length,31);assert.equal(e.teams.length,4);assert(kids[9].got.end.me.rank>0)
assert(e.top.every((p,i)=>!i||e.top[i-1].score>=p.score))
console.log('팀',e.teams,'1위',e.top[0],'많이 틀린 문제',e.hard.length)
h2.tx({op:'start'});await until(()=>h2.log.filter(m=>m.op==='count').length===1);await sleep(100);h2.tx({op:'stop'});await until(()=>kids[2].got.back)
h2.tx({op:'kick',id:kids[0].got.joined.id});await until(()=>kids[0].got.closed);h2.tx({op:'close'});await until(()=>kids[20].closed&&late.closed)
console.log('통과');process.exit()
