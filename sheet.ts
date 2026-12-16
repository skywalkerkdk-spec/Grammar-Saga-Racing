import {categoryNames,levels} from './levels'
import {standings,teamColors} from './student'
import {names} from './portraits'
import {title} from './courses'

type Row={team:number,name?:string,no:number,driver:number,rank:number,place?:number,status:string,ticks:number,scores:number[][],qual?:number[],quick?:number[]}
type Report={level:number,code:string,ended:boolean,english:boolean,rows:Row[]}
let sheet:HTMLDialogElement,final=false
const rate=(n:number,d:number)=>d?Math.round(100*n/d)+'%':'—'
const clock=(ticks:number)=>new Date(Math.round(ticks*1000/60)).toISOString().slice(14,23)
export function showReport(data:Report,end:()=>void){
 if(!sheet){
 const style=document.createElement('style')
 style.textContent=`
 body.racing #openSheet{display:none}
 #openSheet{position:fixed;z-index:50;top:calc(136px + min(18vw,24vh,170px));right:12px;background:#ffdd62;color:#142545;padding:0 13px;font-size:14px;min-height:36px}
 #sheet{width:min(920px,96vw);max-height:90vh;border:0;border-radius:18px;padding:20px;color:#132950;background:white;font:14px Arial,sans-serif}
 #sheet::backdrop{background:#061533aa}
 #sheet,#sheet *{touch-action:auto;user-select:text}
 #sheet header{color:#1259c5;font-weight:bold;letter-spacing:1px}
 #sheet h2{font-size:24px;margin:8px 0}
 #sheet p{font-weight:bold;background:#eaf3ff;padding:12px}
 #sheet table{width:100%;font:14px Arial,sans-serif;border-collapse:collapse;text-align:center;white-space:nowrap}
 #sheet th,#sheet td{padding:7px;border-bottom:1px solid #dde6ef}
 #sheet th{background:#142950;color:white}
 #sheet tbody tr:nth-child(even){background:#f5f8fc}
 #sheet td:first-child{font-weight:bold;color:#1259c5}
 #sheet td:nth-child(3),#sheet td:nth-child(6){white-space:normal;overflow-wrap:anywhere;max-width:9em}
 #sheet footer{position:static;display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
 #sheet button{font-size:14px;padding:0 12px;min-height:38px;border-radius:9px}
 #endRace{background:#af3243}
 #closeSheet{position:sticky;top:0;float:right;z-index:3;width:44px;min-height:44px!important;padding:0!important;border-radius:50%!important;font-size:22px!important;background:#142950;color:#fff;margin:-6px -6px 0 0}
 #sheet .teamHead td{background:var(--c);color:#132950;font-weight:bold;text-align:left;padding:9px 12px;font-size:15px}
 #sheet .teams{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
 #sheet .teams span{border-radius:10px;padding:6px 10px;color:#132950;font-weight:bold}
 @media print{#closeSheet{display:none}}
 @page{size:A4 portrait;margin:12mm}
 @media print{
 body:has(#sheet[open])>*:not(#sheet){display:none!important}
 body:has(#sheet[open]){overflow:visible;background:white}
 #sheet[open]{position:static;width:100%;max-width:none;max-height:none;height:auto;overflow:visible;padding:0;margin:0;print-color-adjust:exact}
 #sheet::backdrop,#sheet footer{display:none}
 #sheet table{font-size:10px} #sheet td{white-space:normal;overflow-wrap:anywhere}
 #sheet th,#sheet td{padding:4px 2px}
 }`
 sheet=document.createElement('dialog')
 sheet.id='sheet'
 sheet.innerHTML='<button id="closeSheet" aria-label="결과지 닫기">✕</button><header>GRAMMAR SAGA RACING</header><h2></h2><div></div><p></p><section style="overflow:auto"><table></table></section><footer><button id="saveSheet">CSV 저장</button><button id="printSheet">인쇄 · PDF</button><button id="endRace">경기 종료</button><button id="dismiss">닫기</button></footer>'
 const button=document.createElement('button')
 button.id='openSheet';button.textContent='결과지'
 button.onclick=()=>sheet.showModal()
 document.body.append(style,button,sheet)
 document.getElementById('dismiss')!.onclick=document.getElementById('closeSheet')!.onclick=()=>sheet.close()
 document.getElementById('printSheet')!.onclick=()=>window.print()
 document.getElementById('endRace')!.onclick=()=>{if(confirm('전원의 경기를 종료할까요? 달리는 참가자는 미완주로 기록됩니다.'))end()}
 }
 const {code,ended,english}=data
 // Finishers by place, then the rest by number
 const pos=(r:Row)=>r.place||r.rank||999
 const rows=[...data.rows].sort((a,b)=>pos(a)-pos(b)||a.no-b.no)
 let correct=0,total=0
 const scores=standings(rows.map(r=>({team:r.team,rank:r.place||r.rank})))
 const used=categoryNames.map((_,i)=>rows.some(r=>r.scores[i]?.[1])),shown=categoryNames.filter((_,i)=>used[i])
 const cols=['순위','번호','이름','캐릭터','상태','완주 기록',...english?[...shown,'예선','부스터','전체 정답/응답','정답률']:[]]
 const body=rows.map(r=>{
 const [n,d]=[...r.scores,r.qual??[0,0],r.quick??[0,0]].reduce(([a,b],[x,y])=>[a+x,b+y],[0,0])
 correct+=n;total+=d
 const team=scores.find(x=>x.team===r.team)
 return [r.place||r.rank||'—',r.no+'번',r.name||'—',names[r.driver],r.status,r.rank?clock(r.ticks):'—',...english?[...r.scores.filter((_,i)=>used[i]).map(([x,y])=>y?x+' / '+y:'—'),...[r.qual,r.quick].map(s=>s?.[1]?s[0]+' / '+s[1]:'—'),n+' / '+d,rate(n,d)]:[]]
 })
 const heading=title+(english?' · '+levels[data.level]:'')+' · 방 '+code+' · '+(ended?'최종':'진행 중')
 sheet.querySelector('h2')!.textContent=(english?'영어 그랑프리':'스피드전')+' 결과지'
 sheet.querySelector('div')!.innerHTML=heading+(scores.length?'<div class="teams">'+scores.map(t=>'<span style="background:'+teamColors[t.team]+'">'+t.place+'위 '+t.team+'팀 '+t.score.toFixed(2)+'</span>').join('')+'</div>':'')
 sheet.querySelector('p')!.textContent='참가 '+rows.length+'명　 완주 '+rows.filter(r=>r.rank).length+'명'+(english?'　 전체 정답률 '+rate(correct,total)+' ('+correct+' / '+total+'문항)':'')
 const line=(row:any[])=>'<tr><td>'+row.join('</td><td>')+'</td></tr>'
 let tbody=''
 if(scores.length){
  // Team race: one block per team, best team first; anyone without a team (the teacher) last
  const medal=['🥇','🥈','🥉']
  for(const t of scores){
   const members=body.filter((_,k)=>rows[k].team===t.team)
   tbody+='<tr class="teamHead" style="--c:'+teamColors[t.team]+'"><td colspan="'+cols.length+'">'+(medal[t.place-1]||t.place+'위')+' '+t.place+'위 · '+t.team+'팀 · 평균 '+t.score.toFixed(2)+'점 · '+t.count+'명</td></tr>'+members.map(line).join('')
  }
  const rest=body.filter((_,k)=>!rows[k].team)
  if(rest.length)tbody+='<tr class="teamHead" style="--c:#7b869c"><td colspan="'+cols.length+'">팀 없음</td></tr>'+rest.map(line).join('')
 }else tbody=body.map(line).join('')
 sheet.querySelector('table')!.innerHTML='<thead><tr><th>'+cols.join('</th><th>')+'</th></tr></thead><tbody>'+tbody+'</tbody>'
 document.getElementById('endRace')!.hidden=ended
 document.getElementById('saveSheet')!.onclick=()=>{
 const csv=[['경기',...cols],...body.map(r=>[heading,...r])].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
 a.download='Grammar-Saga-'+code+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 if(ended&&!final&&!sheet.open)sheet.showModal()
 final=ended
}
