import {talents} from './talents'
import {showKart} from './showroom'
import {rankFor,buy,price,wallet,temporary,account,dev} from './garage'
import portraits,{names} from './portraits'
import {itemCue} from './sound'
import {$} from './input'

export function openShop(current:number,choose:(id:number)=>void){
 const dialog=$('shop') as HTMLDialogElement
 const list=$('catalog'),filters=$('shopTabs'),action=$('shopAction') as HTMLButtonElement
 let focus=current,filter=0,confirming=false
 function detail(){
 const w=wallet(),cost=price(focus),owned=w.owned.includes(focus)
 $('shopCoins').textContent='🪙 '+w.coins+' C'
 $('shopName').textContent=names[focus]
 showKart(focus,names[focus])
 $('shopPrice').textContent=owned?focus===current?'현재 탑승 중':'보유 캐릭터':confirming?'구매 후 잔액 '+(w.coins-cost)+' C':'가격 '+cost+' C'
 action.disabled=focus===current||(!owned&&cost>w.coins)
 action.textContent=owned?focus===current?'탑승 중':'탑승하기':cost>w.coins?(cost-w.coins)+' C 부족':confirming?cost+' C 구매 확정':'구매하기'
 $('shopCancel').hidden=!confirming
 const t=talents[focus]
 const rank=rankFor(focus,w)
 $('shopTalent').textContent='Lv.'+rank.level+' '+rank.title+' · '+rank.progress+'\n'+t.stats.map((v,i)=>['속도','가속','조향','드리프트','무게','마력'][i]+' '+v).join(' · ')+'\n'+t.passive+'  /  F '+t.name+' · '+t.description
 $('shopHelp').textContent='완주 50 C · 40 XP  /  정답당 10 C · 10 XP  ·  '+(dev?'🛠️ 개발자 모드 · 저장 안 함':account?'☁ '+account.n+' 계정에 저장':temporary?'임시 저장 중':'이 브라우저에 저장 · 로비에서 계정 로그인')
 for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.id)===focus))
 }
 function render(){
 const w=wallet()
 filters.replaceChildren()
 const conditions=[(i:number)=>true,(i:number)=>i<23,(i:number)=>i>=23,(i:number)=>w.owned.includes(i),(i:number)=>!w.owned.includes(i)&&price(i)<=w.coins]
 ;['전체 44','직업','펫','보유 '+w.owned.length,'구매 가능'].forEach((label,i)=>{
 const tab=document.createElement('button')
 tab.textContent=label;tab.setAttribute('aria-pressed',String(filter===i))
 tab.onclick=()=>{filter=i;confirming=false;render()}
 filters.append(tab)
 })
 const ids=names.map((_,i)=>i).filter(conditions[filter])
 if(!ids.includes(focus))focus=ids[0]??current
 list.replaceChildren()
 for(const i of ids){
 const card=document.createElement('button')
 card.dataset.id=String(i)
 const owned=w.owned.includes(i)
 card.innerHTML='<img alt="" src="'+portraits[i]+'"><span>'+names[i]+'</span><strong>'+(owned?i===current?'✓ 탑승 중':'✓ 보유':price(i)+' C')+'</strong>'
 if(owned)card.className='owned'
 card.onclick=()=>{focus=i;confirming=false;detail()}
 list.append(card)
 }
 if(!ids.length)list.innerHTML='<p>구매 가능한 캐릭터가 없습니다. '+(w.owned.length===names.length?'모두 보유하고 있습니다.':'완주하고 코인을 모아 보세요!')+'</p>'
 list.scrollTop=0
 detail()
 list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 $('shopExit').onclick=()=>dialog.close()
 $('shopCancel').onclick=()=>{confirming=false;detail()}
 action.onclick=()=>{
 if(!wallet().owned.includes(focus)){
 if(!confirming){confirming=true;detail();return}
 if(!buy(focus)){confirming=false;render();return}
 itemCue(false)
 }
 choose(focus)
 dialog.close()
 }
 dialog.showModal()
 render()
}
