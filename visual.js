import {chromium} from 'playwright'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1120,height:680}})
 p.on('pageerror',e=>console.error(e))
 await p.goto('http://127.0.0.1:3110/online.html')
 await p.waitForSelector('#newRoom')
 await p.waitForTimeout(1300)
 await p.screenshot({path:'/tmp/new-kart.jpg',timeout:90000})
}finally{await b.close()}
