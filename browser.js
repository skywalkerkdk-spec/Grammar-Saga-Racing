import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({deviceScaleFactor:0.6,viewport:{width:1366,height:768}})
page.on('pageerror',e=>console.error(e))
page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
const shot=async name=>page.screenshot({path:name+'.jpg',quality:85,timeout:90000})
if(!process.env.BUILD_ONLY){
await page.goto('http://localhost:5173')
await page.waitForFunction(()=>window.testRide!==undefined,null,{timeout:60000})
await shot('lobby')
await page.evaluate(()=>document.querySelector('#go').click())
for(const [name,n] of [['start',180],['corner',185],['bridge',1400],['finish',12500]]){
 console.log(await page.evaluate(n=>window.testRide(n),n))
 await shot(name)
}
}
await page.route('**/PLAY.html',route=>route.fulfill({path:'PLAY.html',contentType:'text/html'}))
await page.goto('http://localhost:5173/PLAY.html')
await page.waitForSelector('body>canvas',{timeout:60000})
await page.evaluate(()=>document.querySelector('#go').click())
await page.waitForFunction(()=>document.querySelector('#speed').innerText.match(/[1-9]/),null,{timeout:90000})
await page.keyboard.down('ArrowRight')
await page.waitForTimeout(450)
await page.keyboard.up('ArrowRight')
console.log(await page.locator('#stats').innerText(),await page.locator('#speed').innerText())
await page.keyboard.press('Escape')
console.log(await page.locator('h1').innerText())
await page.evaluate(()=>document.querySelector('#go').click())
for(const [width,height] of [[844,390],[390,844]]){
 await page.setViewportSize({width,height})
 await shot('mobile'+width)
}
}finally{await browser.close()}
