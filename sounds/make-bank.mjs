// index.html의 음소·철자 데이터로 퀴즈배틀 문제(bank.json)를 만듭니다.  실행: node sounds/make-bank.mjs
import fs from 'node:fs'
import vm from 'node:vm'
import {WORDS,DESC,PAIRS} from './extra.mjs'
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8')
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('표식을 찾지 못함: '+a);return html.slice(i,j)}
const code=cut('const REST = ','/* ================= 차트')+cut('const TYNAME=','const MAGIC=')
const {C,W,SP,REST}=vm.runInNewContext(code+';({C,W,SP,REST})')
const plain=w=>w.replace(/[\[\]·]/g,'')
const strip=s=>s.replace(/<[^>]+>/g,'')
const bank={vowel:[],cons:[],odd:[],same:[],mouth:[],voice:[],listen:[]}
const all=[] // 발음 비교 문제에 쓸 {w:표시, g:철자, s:소리, v:모음 여부}
// 실행할 때마다 같은 문제가 나오도록 고정된 난수를 쓴다
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return Math.floor(seed/2147483648*n)}
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}

// 1. 철자 → 소리. 발음이 사람·지역마다 갈리는 단어는 뺀다.
const SKIP=new Set(['dog','with','student','today','upon','Xerox'])
const label=g=>g.join('')
const seen=new Set()
const note=(key,word,right)=>{const w=word.replace(/·/g,'').replace(/\[e\]$/,m=>/\[.+\].*\[e\]$/.test(word)?'e':m),g=w.match(/\[(.+?)\]/g);if(g.length===1&&!/ɝ$|ə.$/.test(right.slice(1)))all.push({w,g:g[0].slice(1,-1).toLowerCase(),s:right,v:!key.startsWith('k_')&&right!=='j'})}
const spell=(key,cons,w,right,wrong,why)=>{
 if(SKIP.has(plain(w))||seen.has(w.replace(/·/g,'')))return
 seen.add(w.replace(/·/g,''));note(key,w,right)
 bank[cons?'cons':'vowel'].push({q:'색칠한 부분은 어떤 소리일까요?',word:w.replace(/·/g,''),right:'/'+right+'/',wrong:wrong.map(x=>'/'+x+'/'),why,say:plain(w)})
}
const others=(key,right)=>{
 const pats=SP[key],cons=key.startsWith('k_')
 let wrong=[...new Set(pats.flatMap(x=>x.ipa.map(label)))].filter(x=>x!==right)
 if(right==='ɪ'||right==='ʌ')wrong=wrong.filter(x=>x!=='ə')
 if(right==='ə')wrong=wrong.filter(x=>x!=='ʌ'&&x!=='ɪ')
 if(key==='y'&&right==='i')wrong=wrong.filter(x=>x!=='ɪ')
 const spare=cons?{k_c:['tʃ'],k_g:['ʒ','k'],k_th:['s','d'],k_ph:['p','v'],k_t:['s'],k_ch:['s'],k_sil:['k']}[key]||[]:key==='y'?['ɛ']:[]
 for(const s of spare)if(wrong.length<3&&!wrong.includes(s)&&s!==right)wrong.push(s)
 return wrong
}
for(const [key,pats] of Object.entries(SP)){
 const cons=key.startsWith('k_')
 for(const p of pats){
  if(p.ipa.length!==1)continue
  if(p.ty==='extra'&&key!=='y')continue
  if(p.ty==='weak'&&!['a','y'].includes(key))continue
  const right=label(p.ipa[0])
  const wrong=others(key,right)
  if(wrong.length<2)continue
  for(const w of p.words)spell(key,cons,w,right,wrong,p.pat+' — '+strip(p.cond))
 }
}
for(const [key,right,why,words] of WORDS)for(const w of words)spell(key,key.startsWith('k_'),w,right,others(key,right),why)

// 1-1. 철자는 같은데 발음이 다른 하나 / 1-2. 같은 소리 찾기
const near2=(a,b)=>a===b||[['ə','ʌ','ɪ'],['ʃ','ʃən']].some(g=>g.includes(a)&&g.includes(b))
const by={};for(const x of all)(by[x.g]??=[]).push(x)
for(const [g,list] of Object.entries(by)){
 let n=0
 for(const x of mix(list)){
  const pool=[...new Set(list.map(y=>y.s))].filter(s=>!near2(s,x.s)&&list.filter(y=>y.s===s).length>=3)
  if(!pool.length||n>=(g.length===1?16:9))continue
  const s=pool[rnd(pool.length)],rest=mix(list.filter(y=>y.s===s)).slice(0,3)
  bank.odd.push({q:'밑줄 친 부분의 발음이 나머지와 다른 하나는?',right:x.w,wrong:rest.map(y=>y.w),why:`${plain(x.w)}의 밑줄은 /${x.s}/, 나머지(${rest.map(y=>plain(y.w)).join(', ')})는 /${s}/ 소리예요.`,say:plain(x.w)});n++
 }
}
const count={}
for(const x of mix(all)){
 if((count[x.s]=(count[x.s]||0)+1)>5)continue
 const same=mix(all.filter(y=>y.s===x.s&&y.g!==x.g&&plain(y.w)!==plain(x.w))),diff=mix(all.filter(y=>y.v===x.v&&!near2(y.s,x.s)))
 if(!same.length)continue
 const wrong=[],used=new Set() // 철자가 같아서 헷갈리는 단어를 먼저 보기로
 for(const y of [...diff.filter(y=>y.g===x.g),...diff.filter(y=>y.g[0]===x.g[0]),...diff.filter(y=>y.g===same[0].g),...diff])if(wrong.length<3&&!used.has(y.w)){used.add(y.w);wrong.push(y)}
 bank.same.push({q:'밑줄 친 부분과 소리가 같은 것은?',word:x.w,right:same[0].w,wrong:wrong.map(y=>y.w),why:`두 단어(${plain(x.w)}, ${plain(same[0].w)}) 모두 /${x.s}/ 소리예요. 나머지는 ${wrong.map(y=>plain(y.w)+' /'+y.s+'/').join(', ')}`,say:plain(x.w)+'. '+plain(same[0].w)})
}

// 2. 입 모양 → 소리. 그림만으로 가려낼 수 있는 소리끼리만 보기로 묶는다.
const pose=k=>(C[k]||W[k]).stages.map(s=>({...REST,...s[2]}))
const near=[['p','b'],['t','d','l','n','s','z'],['k','g','ŋ'],['f','v'],['θ','ð'],['s','z','ʃ','ʒ'],['ʃ','ʒ','tʃ','dʒ'],['t','d','tʃ','dʒ'],['ɹ','ʃ','ʒ','tʃ','dʒ','l'],['m','p','b']]
const clash=(a,b)=>near.some(g=>g.includes(a)&&g.includes(b))
const consSet=['p','b','t','d','k','g','f','v','θ','ð','s','z','ʃ','tʃ','dʒ','m','n','ŋ','l','ɹ','w']
for(const k of consSet){
 const wrong=consSet.filter(x=>x!==k&&!clash(x,k)&&x!=='b'&&x!=='d'&&x!=='g')
 const ex=x=>'/'+x+'/ '+plain(C[x].words[0])
 bank.mouth.push({q:'이 입 모양으로 내는 소리는?',pose:pose(k),right:ex(k),wrong:wrong.map(ex),why:C[k].name+' — '+strip(C[k].stages[0][1]),say:plain(C[k].words[0])})
}
for(const k of ['i','æ','ɑ','u','ɝ']){
 const ex=x=>'/'+x+'/ '+plain(W[x].words[0])
 bank.mouth.push({q:'이 입 모양으로 내는 모음은?',pose:pose(k),right:ex(k),wrong:['i','æ','ɑ','u','ɝ'].filter(x=>x!==k).map(ex),why:W[k].name+' — '+strip(W[k].stages[0][1]),say:plain(W[k].words[0])})
}

for(const k in DESC){const ex=x=>'/'+x+'/ '+plain(C[x].words[0]);bank.mouth.push({q:DESC[k]+'는?',right:ex(k),wrong:Object.keys(DESC).filter(x=>x!==k).map(ex),why:C[k].name+' — '+strip(C[k].stages[0][1]),say:plain(C[k].words[0])})}

// 3. 유성음 · 무성음
const pairs=[['p','b'],['t','d'],['k','g'],['f','v'],['θ','ð'],['s','z'],['ʃ','ʒ'],['tʃ','dʒ']]
const ex=k=>'/'+k+'/ '+plain(C[k].words[0])
const less=[...pairs.map(p=>p[0]),'h'],more=[...pairs.map(p=>p[1]),'m','n','ŋ','l','ɹ','w','j']
for(const k of more)bank.voice.push({q:'목(성대)이 울리는 자음은?',right:ex(k),wrong:less.map(ex),why:'/'+k+'/는 유성음이라 목에 손을 대면 떨림이 느껴져요.',say:plain(C[k].words[0])})
for(const k of less)bank.voice.push({q:'목(성대)이 울리지 않는 자음은?',right:ex(k),wrong:more.map(ex),why:'/'+k+'/는 무성음이라 바람 소리만 나고 목이 떨리지 않아요.',say:plain(C[k].words[0])})
const ex2=k=>'/'+k+'/ '+plain(C[k].words[1])
for(const [set,other,t] of [[more,less,'울리는'],[less,more,'울리지 않는']])for(const k of set)bank.voice.push({q:'목(성대) 울림이 나머지와 다른 하나는?',right:ex2(k),wrong:mix(other).slice(0,3).map(ex2),why:`/${k}/만 목이 ${t} 소리예요.`,say:plain(C[k].words[1])})
for(const [a,b] of pairs)for(const [x,y,t] of [[a,b,'울리는'],[b,a,'울리지 않는']])
 bank.voice.push({q:`/${x}/와 입 모양은 같고 목만 ${t} 자음은?`,right:ex(y),wrong:(t==='울리는'?pairs.map(p=>p[1]):pairs.map(p=>p[0])).filter(k=>k!==y).map(ex),why:`/${a}/와 /${b}/는 입 모양이 같은 짝이에요. /${b}/만 목이 울려요.`,say:plain(C[y].words[0])})

// 4. 듣고 고르기 (최소대립쌍). 철자 하나에 발음이 둘이거나, 두 단어 발음이 같거나 지역에 따라 합쳐지는 짝은 뺀다.
const BAD=new Set(['lead','read','live','leave','wood','would','caught','Jew','word','ward','Luke','law','low'])
const link=new Map()
for(const [a,b] of [...[...Object.values(C),...Object.values(W)].flatMap(s=>s.pairs||[]),...PAIRS]){
 if(BAD.has(a)||BAD.has(b))continue
 for(const [x,y] of [[a,b],[b,a]]){if(!link.has(x))link.set(x,new Set());link.get(x).add(y)}
}
const UNCLEAR=new Set(['hall','hut','vat']) // 녹음이 또렷하지 않아 정답으로는 쓰지 않는다
for(const [w,ns] of link){
 if(UNCLEAR.has(w))continue
 const wrong=new Set(mix(ns))
 for(const n of ns)for(const m of link.get(n))if(m!==w&&wrong.size<3)wrong.add(m)
 bank.listen.push({q:'잘 듣고 들린 단어를 고르세요.',listen:true,right:w,wrong:[...wrong],why:'헷갈리기 쉬운 짝: '+[...ns].slice(0,3).map(n=>w+' · '+n).join(', '),say:w})
}
for(const [k,v] of Object.entries(bank))console.log(k,v.length)
fs.writeFileSync(new URL('./bank.json',import.meta.url),JSON.stringify(bank))
if(process.argv.includes('-v'))for(const k in bank)for(const q of bank[k])console.log(k,q.word||'',q.q.slice(0,20),'→',q.right,'|',q.wrong.join(' '))
