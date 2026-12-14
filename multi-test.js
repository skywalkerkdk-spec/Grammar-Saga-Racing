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
 if(m.op==='report')user.report=m
 if(m.op==='lobby')user.room=m
 if(m.op==='state'){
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
 const host=await join({create:true,course:3,english:true})
 const code=host.code
 for(let i=1;i<26;i++)await join({code,driver:i,name:'학생'+i})
 await until(()=>host.room.roster.length===26)
 const racers=clients.slice()
 assert.match((await join({code})).error,/26/)
 racers[1].send({op:'start'})
 await until(()=>racers[1].notice)
 for(const r of racers)r.send({op:'ready',value:true})
 await until(()=>host.room.roster.every(x=>x.ready))
 host.send({op:'start'})
 await until(()=>racers.every(r=>r.q))
 assert.equal(new Set(racers.map(r=>r.q.prompt)).size,26)
 for(const r of racers)assert(!('answer'in r.q||'why'in r.q||'solution'in r.q))
 await until(()=>racers.every(r=>r.start))
 const times=racers.map(r=>r.start)
 console.log('start spread ms',Math.max(...times)-Math.min(...times))
 for(const r of racers)r.send({op:'input',seq:4,turn:0})
 await sleep(120)
 host.send({op:'input',seq:4,turn:1});host.send({op:'input',seq:2,turn:-1})
 await until(()=>host.state.ack===4&&host.state.self.ticks>13)
 assert.equal(host.state.cars.length,26)
 assert.equal(host.state.cars[0][12],0)
 assert(host.state.cars[0][7]>0)
 racers[12].ws.close()
 await until(()=>!host.room.roster[12].connected)
 const back=await join({code,token:racers[12].token})
 await until(()=>back.state)
 assert.equal(back.no,racers[12].no)
 assert.equal(back.state.ack,4)
 assert.match((await join({code})).error,/시작/)
 racers[1].send({op:'end'})
 await until(()=>host.report)
 await sleep(200)
 assert.equal(host.report.rows.length,26)
 assert.equal(host.report.rows.find(r=>r.no===back.no).name,'학생12')
 assert.equal(host.room.roster[1].name,'학생1')
 assert(!racers[2].room.roster[1].name)
 assert(!host.state.ended)
 host.send({op:'end'})
 await until(()=>host.report.ended&&back.state.ended)
 assert(host.report.rows.every(r=>r.status==='미완주'))
 assert(clients.every(r=>r===host||!r.report))
 console.log('26 clients, capacity, host, question privacy, input order, reconnect OK')
}finally{for(const c of clients){if(c.ws.readyState===1)c.send({op:'leave'});c.ws.close()}}
