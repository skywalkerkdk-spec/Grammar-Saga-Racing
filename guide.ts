import {$,input} from './input'
import {labels,recipes} from './items'
import {icons,descriptions} from './item-view'
import {profiles} from './track'
import {surfaces} from './surfaces'
import {course,courses} from './courses'

const tips=[
 '',
 '앞에 있는 가장 가까운 상대를 노립니다. 1.5초 경고 후 폭발해 1초간 멈춥니다. 보호막으로 막거나 정화로 풀 수 있습니다.',
 '웅덩이에 들어간 상대가 느려집니다. 코너 출구나 좁은 길을 노려 보세요.',
 '한 명이 밟으면 카트가 회전하고 껍질은 사라집니다.',
 '공격 한 번을 막으면 사라집니다. 방패전사는 8초 동안 유지할 수 있습니다.',
 '직선에서 쓰세요. 이미 가속 중이면 끝난 뒤에 다시 누르세요.',
 '여러 명이 밟을 수 있습니다. 펭귄은 기름과 바나나에 미끄러지지 않습니다.',
 '유도탄 경고, 회전, 감속, 정지를 즉시 없앱니다. 공격을 받은 직후에도 쓸 수 있습니다.',
 '앞선 상대가 있어야 발동합니다. 가속 중에도 직접 조향하세요.',
 '카트를 통과하며 달립니다. 급커브와 벽은 직접 피해야 합니다.',
 '선두부터 최대 3명을 노립니다. 문제 구간을 벗어난 뒤 쓰세요.',
 '혼자 달리면 자신을, 팀전에서는 팀원 모두를 보호합니다.',
 '반경 28m 안의 상대를 노립니다. 앞뒤로 카트가 몰릴 때 유리합니다.',
 '부스터 두 개를 한 칸에 모아 오래 달립니다. 긴 직선 전에 준비하세요.'
]
const categories=['','공격','공격','함정','방어','가속','함정','방어','가속','가속','공격','방어','공격','가속']
const tabs=['아이템','합성법','특수 노면']
const notes=[
 '영어 정답을 맞히면 가속하고 빈칸에 아이템을 받습니다. 최대 3개까지 보관합니다. 숫자 1·2·3 또는 화면의 칸을 누르세요. 왼쪽 작은 창에서 적중·방어 결과를 확인하세요. 상대가 없으면 부스터만 나옵니다. 문제를 푸는 카트는 공격받지 않습니다.',
 '같은 아이템 두 개를 모은 뒤 G키나 합성 버튼을 누르세요. 앞쪽 칸에 결과가 생기고 한 칸이 비워집니다. 결과를 눌러 사용법을 확인하세요.',
 '색이 바뀌고 가로 줄무늬가 보이는 구간입니다. 속도 변화는 부스터나 문제 효과가 없는 기본 주행 기준입니다.'
]
export function bindGuide(){
 const dialog=$('guide') as HTMLDialogElement, list=$('guideList')
 const nav=$('guideTabs')
 const buttons=tabs.map((label,i)=>{
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=()=>render(i)
  nav.append(b)
  return b
 })
 function render(tab:number){
  $('guideBack').hidden=true
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)))
  $('guideNote').textContent=notes[tab]
  if(tab===0){
   list.innerHTML=labels.map((_,i)=>i).slice(1).sort((a,b)=>Number(b>6)-Number(a>6)).map(i=>{
    const name=labels[i]
    return `<article id="entry${i}"><div class="badge">${icons[i]}</div><div><span>${i>6?'신규 · ':''}${categories[i]}${i>10?' · 합성 전용':recipes.includes(i)?' · 합성으로도 획득':''}</span><h3>${name}</h3><strong>${descriptions[i]}</strong><p>${tips[i]}</p></div></article>`
   }).join('')
  }else if(tab===1){
   list.innerHTML=recipes.map((result,i)=>result?`<button class="recipe" data-result="${result}"><span>${icons[i]} ${labels[i]} × 2</span><span>→</span><span>${icons[result]} ${labels[result]}</span><strong>${descriptions[result]} ›</strong></button>`:'').join('')
   for(const b of list.querySelectorAll<HTMLButtonElement>('.recipe'))b.onclick=()=>{
    const top=$('guideScroll').scrollTop
    render(0)
    $('guideBack').hidden=false
    $('guideBack').onclick=()=>{
     render(1)
     $('guideScroll').scrollTop=top
     buttons[1].focus()
    }
    const card=$('entry'+b.dataset.result)
    card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'center'})
   }
  }else{
   const order=[course,...profiles.map((_,i)=>i).filter(i=>i!==course)]
   list.innerHTML=order.map(i=>{
    const [name,tint]=profiles[i],info=surfaces[name]
    return `<article><div class="roadSample" style="--road:#${tint.toString(16).padStart(6,'0')}"></div><div><span>${i===course?'현재 코스 · ':''}${courses[i][0]}</span><h3>${name}</h3><strong>${info.effect}</strong><p>${info.tip}</p></div></article>`
   }).join('')
  }
  $('guideScroll').scrollTop=0
 }
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-guide]'))b.onclick=()=>{
  input.clear()
  $('guideLive').hidden=!$('raceMenu').hasAttribute('open')
  render(0)
  dialog.showModal()
 }
 $('guideClose').onclick=()=>dialog.close()
 dialog.onclose=()=>input.clear()
}
