import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {outputFiles:[bundle]}=await build({
 entryPoints:['main.ts'],bundle:true,write:false,format:'iife',define:{'import.meta.env.DEV':'false'},
 plugins:[{name:'item-fixture',setup(b){b.onLoad({filter:/main\.ts$/},()=>({loader:'ts',contents:readFileSync('main.ts','utf8')+`
 Object.assign(window,{fixture:()=>{
 state='run';car.bag.slots=[1,2,4];car.lesson.deck=[{} as any]
 draw()
 },refresh:draw,bag:()=>car.bag})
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
await p.screenshot({path:'../shared/item-preview.jpg',timeout:60000})
await p.keyboard.press('Digit2')
assert.deepEqual(await p.evaluate(()=>window.bag().slots),[1,0,4])
await p.evaluate(()=>{window.bag().lock=0})
await p.locator('#itemTray button').nth(2).click()
assert(await p.evaluate(()=>window.bag().shield>0))
await p.evaluate(()=>{window.bag().incoming=75;window.refresh()})
assert.match(await p.locator("#itemNotice").innerText(),/조준/)
await p.evaluate(()=>{window.bag().incoming=0;window.bag().impactTime=65;window.refresh()})
assert.match(await p.locator("#itemNotice").innerText(),/급감속/)
assert.deepEqual(errors,[])
console.log('Item buttons + keyboard OK')
}finally{await b.close()}
