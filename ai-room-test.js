import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
const clients=[]
const sleep=t=>new Promise(r=>setTimeout(r,t))
async function until(fn){for(let i=0;i<240;i++){if(fn())return;await sleep(50)}throw Error('timeout '+fn)}
async function join(options){
 const ws=new WebSocket('ws://127.0.0.1:'+(process.env.PORT||3000)+'/race')
 const user={ws,send:m=>ws.send(JSON.stringify(m))}
 clients.push(user)
 ws.on('message',raw=>{
 const m=JSON.parse(raw)
 if(m.error)user.error=m.error
 if(m.notice)user.notice=m.notice
 if(m.op==='joined')Object.assign(user,m)
 if(m.op==='podium')user.scores=m.scores
 if(m.op==='report')user.report=m
 if(m.op==='lobby')user.room=m
 if(m.op==='qualify'&&m.questions)m.questions.forEach((q,k)=>ws.send(JSON.stringify({op:'qa',k,pick:q.choices[0]}))) // finish the qualifier at once
 if(m.op==='state'){
 m.bag??=user.state?.bag // the server sends the item bag only when it changes
 m.hazards??=[]
 user.state=m
 if(m.question)user.q=m.question
 if(!m.remaining&&!user.start)user.start=Date.now()
 }
 })
 ws.on('open',()=>user.send({op:'join',...options}))
 await until(()=>user.no||user.error)
 return user
}
try{
 const host=await join({create:true,course:0,aiCount:24,aiSkill:3,english:true,level:3})
 host.send({op:'watch',value:false}) // the teacher spectates by default; this test races with them
 const code=host.code
 const student=await join({code,name:'김지호'})
 await until(()=>host.room.roster.length===26)
 assert.equal(host.room.roster.filter(x=>x.bot).length,24)
 assert.equal(student.aiSkill,3)
 assert.match((await join({code,name:'박지호'})).error,/26/)
 for(const r of [host,student])r.send({op:'ready',value:true})
 await until(()=>host.room.roster.every(x=>x.ready))
 host.send({op:'start'})
 await until(()=>host.state?.cars.filter(c=>c[0]<0&&c[7]>2&&!c[11]).length===24)
 await until(()=>host.report)
 assert.equal(host.report.rows.length,2)
 host.send({op:'end'})
 await until(()=>host.report.ended)
 console.log('24 active AI + 2 humans, capacity and report OK')
}finally{clients.forEach(c=>c.ws.close())}
