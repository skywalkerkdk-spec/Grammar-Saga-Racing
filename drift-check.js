import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1024,height:640}})
p.on('pageerror',e=>console.error(e))
await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
await p.goto('http://localhost:5173/?course=0&mode=speed')
await p.waitForFunction(()=>window.testRide!==undefined,null,{polling:150,timeout:60000})
const ride=(n,stop)=>p.evaluate(([n,s])=>window.testRide(n,s),[n,stop])
const shot=name=>p.screenshot({path:name+'.jpg',timeout:60000})
await p.evaluate(()=>{for(let i=0;i<11;i++)document.querySelector('#next').click();document.querySelector('#prev').click();document.querySelector('#choices button:nth-child(3)').click()})
await ride(0);await shot('tour')
await p.evaluate(()=>document.querySelector('#go').click())
for(const [stop,name] of [['slide','drift'],['reward','turbo']]){
 console.log(await ride(9000,stop))
 const speed=await p.locator('#speed').innerText()
 console.log(speed)
 assert(speed.includes(stop==='slide'?'탈출 준비':'미니 터보'))
 await shot(name)
}
}finally{await browser.close()}
