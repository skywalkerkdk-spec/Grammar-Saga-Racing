export const price=(id:number)=>id===0?0:id===4||id===10?100:id<12?150:id<23?250:id<40?300:450
type Wallet={coins:number,owned:number[],receipts:string[]}
const key='gsr-garage-v1'
let current:Wallet={coins:0,owned:[0],receipts:[]}
export let temporary=false
export function wallet(){
 try{
 const data=JSON.parse(localStorage.getItem(key)||'null')
 if(!temporary&&data&&Number.isSafeInteger(data.coins)&&data.coins>=0&&Array.isArray(data.owned)&&data.owned.includes(0)&&Array.isArray(data.receipts))current=data
 }catch{temporary=true}
 return current
}
function save(next:Wallet){
 current=next
 try{localStorage.setItem(key,JSON.stringify(next))}catch{temporary=true}
}
export function buy(id:number){
 const w=wallet(),cost=price(id)
 if(!Number.isInteger(id)||id<1||id>=44||w.owned.includes(id)||cost>w.coins)return false
 save({...w,coins:w.coins-cost,owned:[...w.owned,id]})
 return true
}
export function reward(receipt:string,correct:number){
 const w=wallet()
 if(w.receipts.includes(receipt))return 0
 const earned=50+10*correct
 save({...w,coins:w.coins+earned,receipts:[...w.receipts.slice(-99),receipt]})
 return earned
}
