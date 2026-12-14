import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {outputFiles:[bundle]}=await build({
 entryPoints:['main.ts'],bundle:true,write:false,format:'iife',define:{'import.meta.env.DEV':'false'},
 plugins:[{name:'item-fixture',setup(b){b.onLoad({filter:/main\.ts$/},()=>({loader:'ts',contents:readFileSync('main.ts','utf8')+`
 import questions from "./bank.json"
 Object.assign(window,{fixture:()=>{
 state='run';car.bag.slots=[4,0,0]
 car.lesson.grade(-7)
 car.lesson.deck[1]=questions.find(q=>q.grade===2&&q.type==='role'&&q.answer==='목적어'&&q.prompt.length<46)!
 car.i=car.lesson.gate-23;car.p.copy(at(car.i).p);heading=car.yaw=at(car.i).yaw;car.ticks=3500;car.speed=24
 draw()
 },bag:()=>car.bag})
 `}))}}]
})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1180,height:680}})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.setContent(readFileSync('index.html','utf8').split('<script type="module"')[0])
await p.evaluate(()=>{window.requestAnimationFrame=()=>1})
await p.addScriptTag({content:bundle.text})
await p.click('#go',{timeout:40000})
await p.evaluate(()=>window.fixture())
assert.match(await p.innerText('#quiz'),/Intermediate · .*문장 성분/)
assert.equal(await p.locator('#quiz span').count(),3)
await p.screenshot({path:'../shared/role-question.jpg',timeout:60000})
assert.deepEqual(errors,[])
}finally{await b.close()}
