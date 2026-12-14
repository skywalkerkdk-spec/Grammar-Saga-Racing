import {chromium} from 'playwright'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['sheet.ts'],bundle:true,write:false,globalName:'demo'})
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const p=await b.newPage()
 await p.setContent('<html lang="ko"><style>*{box-sizing:border-box}</style><body></body></html>')
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 await p.evaluate(()=>{
 const rows=Array.from({length:26},(_,i)=>({
 name:i===0?'선생님':'학생 '+i,team:i?(i-1)%6+1:0,no:i+1,driver:(i*7+2)%44,rank:i<24?i+1:0,status:i<24?'완주':'미완주',ticks:9971+i*131,
 scores:[2,2,1,1,2,1].map((n,j)=>{const d=i<24?n:n-1;return [d-(i*(j+1)+j)%(d+1),d]})
 }))
 demo.showReport({english:true,level:2,code:'062345',ended:true,rows},()=>{})
 document.querySelector('header').textContent+='　·　모의 경기 예시'
 })
 await p.pdf({path:'../shared/Grammar-Saga-Teams.pdf',preferCSSPageSize:true,printBackground:true})
}finally{await b.close()}
