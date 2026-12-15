// index.html의 음소·철자 데이터로 퀴즈배틀 문제(bank.json)를 만듭니다.  실행: node sounds/make-bank.mjs
import fs from 'node:fs'
import vm from 'node:vm'
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8')
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('표식을 찾지 못함: '+a);return html.slice(i,j)}
const code=cut('const REST = ','/* ================= 차트')+cut('const TYNAME=','const MAGIC=')
const {C,W,SP,REST}=vm.runInNewContext(code+';({C,W,SP,REST})')
const plain=w=>w.replace(/[\[\]·]/g,'')
const strip=s=>s.replace(/<[^>]+>/g,'')
const bank={vowel:[],cons:[],mouth:[],voice:[],listen:[]}

// 1. 철자 → 소리. 발음이 사람·지역마다 갈리는 단어는 뺀다.
const SKIP=new Set(['dog','with','student','today','upon','Xerox'])
const label=g=>g.join('')
for(const [key,pats] of Object.entries(SP)){
 const cons=key.startsWith('k_')
 for(const p of pats){
  if(p.ipa.length!==1)continue
  if(p.ty==='extra'&&key!=='y')continue
  if(p.ty==='weak'&&!['a','y'].includes(key))continue
  const right=label(p.ipa[0])
  let wrong=[...new Set(pats.flatMap(x=>x.ipa.map(label)))].filter(x=>x!==right)
  if(right==='ɪ'||right==='ʌ')wrong=wrong.filter(x=>x!=='ə')
  if(key==='y'&&right==='i')wrong=wrong.filter(x=>x!=='ɪ')
  const spare=(cons?{k_g:['ʒ','k'],k_th:['s','d'],k_ed:['əl'],k_ph:['p','v'],k_t:['s']}[key]||[]:key==='y'?['ɛ']:[]).filter(x=>x!==right&&x!=='əl')
  for(const s of spare)if(wrong.length<3&&!wrong.includes(s))wrong.push(s)
  if(wrong.length<2)continue
  for(const w of p.words){
   if(SKIP.has(plain(w)))continue
   bank[cons?'cons':'vowel'].push({q:'색칠한 부분은 어떤 소리일까요?',word:w.replace(/·/g,''),right:'/'+right+'/',wrong:wrong.map(x=>'/'+x+'/'),why:p.pat+' — '+strip(p.cond),say:plain(w)})
  }
 }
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

// 3. 유성음 · 무성음
const pairs=[['p','b'],['t','d'],['k','g'],['f','v'],['θ','ð'],['s','z'],['ʃ','ʒ'],['tʃ','dʒ']]
const ex=k=>'/'+k+'/ '+plain(C[k].words[0])
const less=[...pairs.map(p=>p[0]),'h'],more=[...pairs.map(p=>p[1]),'m','n','ŋ','l','ɹ','w','j']
for(const k of more)bank.voice.push({q:'목(성대)이 울리는 자음은?',right:ex(k),wrong:less.map(ex),why:'/'+k+'/는 유성음이라 목에 손을 대면 떨림이 느껴져요.',say:plain(C[k].words[0])})
for(const k of less)bank.voice.push({q:'목(성대)이 울리지 않는 자음은?',right:ex(k),wrong:more.map(ex),why:'/'+k+'/는 무성음이라 바람 소리만 나고 목이 떨리지 않아요.',say:plain(C[k].words[0])})
for(const [a,b] of pairs)for(const [x,y,t] of [[a,b,'울리는'],[b,a,'울리지 않는']])
 bank.voice.push({q:`/${x}/와 입 모양은 같고 목만 ${t} 자음은?`,right:ex(y),wrong:(t==='울리는'?pairs.map(p=>p[1]):pairs.map(p=>p[0])).filter(k=>k!==y).map(ex),why:`/${a}/와 /${b}/는 입 모양이 같은 짝이에요. /${b}/만 목이 울려요.`,say:plain(C[y].words[0])})

// 4. 듣고 고르기 (최소대립쌍). 철자 하나에 발음이 둘이거나, 두 단어 발음이 같거나 지역에 따라 합쳐지는 짝은 뺀다.
const BAD=new Set(['lead','read','live','leave','wood','would','caught','Jew','word','ward','Luke','law','low'])
const link=new Map()
for(const s of [...Object.values(C),...Object.values(W)])for(const [a,b] of s.pairs||[]){
 if(BAD.has(a)||BAD.has(b))continue
 for(const [x,y] of [[a,b],[b,a]]){if(!link.has(x))link.set(x,new Set());link.get(x).add(y)}
}
for(const [w,ns] of link){
 const wrong=new Set(ns)
 for(const n of ns)for(const m of link.get(n))if(m!==w)wrong.add(m)
 bank.listen.push({q:'잘 듣고 들린 단어를 고르세요.',listen:true,right:w,wrong:[...wrong],why:'헷갈리기 쉬운 짝: '+[...ns].map(n=>w+' · '+n).join(', '),say:w})
}
for(const [k,v] of Object.entries(bank))console.log(k,v.length)
fs.writeFileSync(new URL('./bank.json',import.meta.url),JSON.stringify(bank))
if(process.argv.includes('-v'))for(const k in bank)for(const q of bank[k])console.log(k,q.word||'',q.q.slice(0,20),'→',q.right,'|',q.wrong.join(' '))
