import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
for(const touch of process.env.LITE_ONLY?[true]:[true,false]){
 const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:540},hasTouch:touch})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(touch)await page.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:orig.call(this,t,...a)}})
 await page.route('**/game.html',route=>route.fulfill({path:'PLAY.html',contentType:'text/html; charset=utf-8'}))
 await page.goto('http://localhost/game.html')
 await page.click('#prev')
 assert.match(await page.locator('#selection').innerText(),/44종/)
 await page.locator('#choices button').nth(touch?2:3).click()
 await page.screenshot({path:touch?'touch.jpg':'select.jpg',timeout:90000})
 const press=()=>touch?page.tap('#go'):page.click('#go')
 await press()
 console.log('click',touch,await page.locator('#panel').isVisible(),errors)
 await page.screenshot({path:touch?'lite.jpg':'grid.jpg',timeout:90000})
 await page.waitForFunction(()=>document.querySelector('#speed').innerText.match(/[1-9]/),null,{timeout:60000})
 console.log(await page.locator('#speed').innerText())
 await page.click('#audio')
 assert.equal(await page.locator('#audio').innerText(),'소리 끔')
 await page.click('#audio')
 await page.click('#pause')
 await press()
 assert(await page.locator('#panel').isHidden())
 assert.deepEqual(errors,[])
 await page.close()
}
}finally{await browser.close()}
