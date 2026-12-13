"""Run with the Grammar-saga-test index.html path. Only parse the JSON POOL."""
import json,re,sys,random,collections
src=open(sys.argv[1],encoding='utf8').read()
pools=json.JSONDecoder().raw_decode(src.split('const POOL=',1)[1].lstrip())[0]
rng=random.Random(358)
out=[]
used=set()
roles=dict(S='주어',V='동사',O='목적어',C='보어',M='수식어',IO='간접목적어',DO='직접목적어',OC='목적격보어')
def add(key,t,p,options,ans,sol,why):
 if p in used or len(set(options))!=len(options) or options.count(ans)!=1:return
 used.add(p)
 out.append(dict(id=str(grade)+key,grade=grade,type=t,prompt=p,choices=options,answer=ans,solution=sol,why=why))
for grade,level in enumerate(['beginner','intermediate','expert'],1):
 pool=pools[level]
 vocab={}
 for unit,sets in pool.items():
  for i,row in enumerate(sets.get('C',[])):
   o=[x.replace('(아무것도 필요 없음)','생략') for x in row['o']]
   if len(o)!=3 or max(map(len,o))>12 or len(row['s'])>55:continue
   add(unit+'C'+str(i),'grammar',row['s'],o,o[row['a']],' '.join(x[0] for x in row['c'])+'.',row['tr']+' '+re.sub('<[^>]+>','',row.get('n','')))
  for i,row in enumerate(sets['B']):
   c=row['c'];sent=' '.join(x[0] for x in c)+'.'
   if len(sent)>53:continue
   for word,role,meaning in c:
    if role=='V' and re.fullmatch('[a-z]+',word) and re.fullmatch('[가-힣 ]{2,7}',meaning) and word not in ('went','were','told','is','was','am','are','be','has','had','have','did','do','does','left','made','makes','got','turned','found','kept','look','looks','became','grew','call','calls'):
     vocab.setdefault(word,(unit+'B'+str(i),sent,meaning,row['tr']))
   if i%2==0:continue
   j=rng.randrange(len(c));word,role,_=c[j]
   if role not in roles:continue
   label=roles[role]
   shown=label if rng.randrange(2) else rng.choice([roles[k] for k in ['S','V','O','M'] if k!=role])
   p=' '.join(('['+x[0]+']') if h==j else x[0] for h,x in enumerate(c))+' → '+shown+'?'
   add(unit+'B'+str(i)+'-ox','ox',p,['O','X'],'O' if label==shown else 'X',word+' = '+label,row['tr']+' ('+unit[1]+'형식)')
 for word,(key,sent,meaning,tr) in vocab.items():
  if not re.search(r' '+word+r'( |\.)',sent):continue
  wrong=rng.sample([a for a in ['노래한다','방문했다','요리한다','도착했다','잔다','선출했다','가르친다','보냈다','달린다','웃었다'] if a[:1]!=meaning[:1] and a not in tr],2)
  add(key+'-v','vocab',sent.replace(' '+word+' ',' ['+word+'] ').replace(' '+word+'.',' ['+word+'].'),[meaning,*wrong],meaning,word+' = '+meaning,tr)
assert all(not re.search('[<>]',str(q)) for q in out)
print(collections.Counter((q['grade'],q['type']) for q in out))
json.dump(out,open('bank.json','w'),ensure_ascii=False,indent=1)
