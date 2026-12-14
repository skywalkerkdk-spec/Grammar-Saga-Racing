export const $=(id:string)=>document.getElementById(id)!
const keys=new Set<string>()
let drag=0
export const input={
 get turn(){return drag||Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))},
 get slide(){return keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('slide')},
 get fire(){return keys.has('Space')||keys.has('fire')},
 get brake(){return keys.has('ArrowDown')||keys.has('KeyS')||keys.has('brake')},
 get mirror(){return keys.has('KeyC')||keys.has('mirror')},
 clear(){keys.clear();drag=0;$('wheel').style.transform=''}
}
onkeydown=e=>{
 if(e.target instanceof HTMLInputElement||$('guide').hasAttribute('open'))return
 if(e.code==='Space'&&!$('hud').hidden)e.preventDefault()
 keys.add(e.code)
 if(!e.repeat){
 if(e.code==='Escape'&&!document.querySelector('dialog[open]'))$('pause').click()
 if(e.code==='KeyR')$('reset').click()
 }}
onkeyup=e=>keys.delete(e.code)
for(const id of ['wheel','brake','mirror','fire','slide']){
 const el=$(id)
 function move(e:PointerEvent){
 if(id!=='wheel'||!el.hasPointerCapture(e.pointerId))return
 drag=Math.max(-1,Math.min(1,(e.clientX-el.offsetLeft-el.offsetWidth/2)/(el.offsetWidth*.4)))
 el.style.transform='rotate('+drag*65+'deg)'
 }
 el.onpointerdown=e=>{keys.add(id);el.setPointerCapture(e.pointerId);move(e)}
 el.onpointermove=move
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{
 keys.delete(id);if(id==='wheel'){drag=0;el.style.transform=''}
 }
}
