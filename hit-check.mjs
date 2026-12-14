import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {outputFiles:[bundle]}=await build({
 entryPoints:['main.ts'],bundle:true,write:false,format:'iife',define:{'import.meta.env.DEV':'false'},
 plugins:[{name:'item-fixture',setup(b){b.onLoad({filter:/main\.ts$/},()=>({loader:'ts',contents:readFileSync('main.ts','utf8')+`
 Object.assign(window,{feedback:(kind:number,outcome:any)=>{car.bag.report(kind,outcome,bots[0]);draw()},fixture:(i:number,air:number)=>{car.i=i;car.p.copy(at(i).p);car.yaw=heading=at(i).yaw;car.jump=0;car.bag.impactTime=air;car.speed=air?0:27;car.ticks=500;car.bag.power=84;
 state='run';car.equip(0);car.bag.slots=[5,5,4];car.lesson.deck=[]
 draw()
 },refresh:draw,bag:()=>car.bag})
 `}))}}]
})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1180,height:680}})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.route('http://game.test/**',route=>{
 const path=new URL(route.request().url()).pathname
 if(path==='/')return route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8').split('<script type="module"')[0]})
 if(/^\/(karts|riders)\/\w+\.webp$/.test(path))return route.fulfill({path:'public'+path})
 return route.abort()
})
await p.goto('http://game.test/?course=2')
await p.evaluate(()=>window.requestAnimationFrame=()=>1)
await p.addScriptTag({content:bundle.text})
await p.click('#go')
for(const [width,height,kind,result] of [[1180,700,1,'stop'],[844,390,3,'spin'],[390,844,6,'spin'],[1180,700,1,'blocked']]){
 await p.setViewportSize({width,height})
 await p.evaluate(()=>window.fixture(660,0))
 await p.evaluate(([k,r])=>window.feedback(k,r),[kind,result])
 await p.waitForTimeout(380)
 await p.evaluate(()=>window.refresh())
 assert(await p.isVisible('#itemReplay'))
 assert(await p.evaluate(()=>{const a=document.getElementById('itemReplay').getBoundingClientRect();return ['pause','wheel','speed','itemTray'].every(id=>{const b=document.getElementById(id).getBoundingClientRect();return a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom})}))
 assert(await p.locator('#itemReplay img').evaluate(img=>img.naturalWidth>0))
 await p.screenshot({path:'../shared/impact-'+kind+'-'+result+'.jpg'})
}
await p.evaluate(()=>{window.bag().result=undefined;window.fixture(660,51)})
await p.screenshot({path:'../shared/explosion.jpg'})
assert.deepEqual(errors,[])
}finally{await b.close()}
