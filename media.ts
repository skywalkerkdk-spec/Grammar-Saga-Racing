// Pictures and music come from GitHub Pages (branch gh-pages, filled by .github/workflows/media.yml) so the game
// server only carries the live race. If GitHub is blocked, slow or missing a file, the server's own copy is used.
const host=globalThis.location?.hostname||''
const CDN=/\.(onrender\.com|railway\.app)$/.test(host)?'https://skywalkerkdk-spec.github.io/Grammar-Saga-Racing/':''
let failures=0
const usable=()=>!!CDN&&failures<3
if(CDN){
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),4000)
 fetch(CDN+'ok.txt',{signal:stop.signal,cache:'no-store'}).then(r=>{if(!r.ok)failures=9}).catch(()=>{failures=9}).finally(()=>clearTimeout(timer))
}
// Calls use(url) with the GitHub address; done() ends it, fail() or 8 silent seconds switch to the server copy.
function source(path:string,use:(url:string)=>void,wait=8000){
 const local='./'+path
 if(!usable()){use(local);return {done(){},fail(){}}}
 let over=false
 const fail=()=>{if(over)return;over=true;clearTimeout(timer);failures++;use(local)}
 const timer=setTimeout(fail,wait)
 use(CDN+path)
 return {done(){over=true;clearTimeout(timer)},fail}
}
export function picture(path:string,img=new Image()){
 img.crossOrigin='anonymous'
 const s=source(path,url=>{img.src=url})
 img.addEventListener('load',s.done);img.addEventListener('error',s.fail)
 return img
}
export function song(name:string){
 const a=new Audio();a.crossOrigin='anonymous'
 let wanted=false
 const s=source('music/'+name+'.mp3',url=>{wanted=wanted||!a.paused;a.src=url;if(wanted)a.play().catch(()=>{})})
 a.addEventListener('loadedmetadata',s.done);a.addEventListener('error',s.fail)
 return a
}
export async function json(path:string){
 if(usable())try{const r=await fetch(CDN+path,{signal:AbortSignal.timeout?.(6000)});if(r.ok)return await r.json()}catch{}
 return (await fetch('./'+path)).json()
}
