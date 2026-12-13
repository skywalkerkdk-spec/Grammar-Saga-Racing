import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1024,height:640}})
p.on('pageerror',e=>console.error(e))
await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
await p.goto('http://localhost:5173/?course=8')
await p.waitForFunction(()=>window.testRide!==undefined,null,{polling:150,timeout:60000})
const ride=(n,stop)=>p.evaluate(([n,s])=>window.testRide(n,s),[n,stop])
const shot=name=>p.screenshot({path:name+'.jpg',timeout:60000})
await p.evaluate(()=>{for(let i=0;i<11;i++)document.querySelector('#next').click();document.querySelector('#prev').click();document.querySelector('#choices button:nth-child(3)').click()})
await ride(0);await shot('tour')
await p.evaluate(()=>document.querySelector('#go').click())
await ride(1);await shot('field25');console.log(await p.locator('#stats').innerText());await ride(206);await shot('drive25');console.log(await ride(1800,'hit'));await shot('bump');console.log(await ride(3000,'gate'))
console.log(await p.locator('#quiz').innerText())
assert.match(await p.locator('#quiz').innerText(),/개인 문제/);await shot('quiz')
console.log(await ride(5000,'tight'));await shot('narrow');console.log(await ride(32000))
console.log(await p.locator('#review').innerText())
assert.match(await p.locator('#review').innerText(),/\/ 9/)
await shot('report')
}finally{await browser.close()}
