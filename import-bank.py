"""Import skywalkerkdk-spec/Grammar-saga-test index.html as data only.
Tested at abbf7b2a0fc6a7195347b7081c695fb43bbc7d57.
"""
import ast, collections, json, random, re, sys
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding='utf8')
def block(name):
 return json.JSONDecoder().raw_decode(src.split('const '+name+'=',1)[1].lstrip())[0]
# Mirror the source's grammar collections and its correction/deletion pass.
literal=src.split('const GQH=',1)[1].split('};',1)[0]+'}'
grammar=ast.literal_eval(re.sub(r'^(\w+):',r"'\1':",literal,flags=re.M))
extra=block('GQG')
section=src.split('const GQG=',1)[1].split('const __G4=',1)[0]
for m in re.finditer(r'GQG\.(\w+)(=|\.push\()',section,re.M):
 key,op=m.groups()
 text=section[m.end():]
 if op=='=':extra[key]=ast.literal_eval(text.split('];',1)[0]+']')
 else:extra[key].extend(ast.literal_eval('['+text.split('\n);',1)[0]+']'))
for key,rows in block('__G4').items():extra.setdefault(key,[]).extend(rows)
for key in ('pn','ot'):extra[key].extend(json.JSONDecoder().raw_decode(src.split('GQG.'+key+'=(GQG.'+key+'||[]).concat(',1)[1])[0])
for key,rows in extra.items():grammar.setdefault(key,[]).extend(rows)
fix=json.JSONDecoder().raw_decode(src.split('const GQD={}',1)[1].split('const F=',1)[1])[0]
for key,replacements in fix['patch'].items():
 if key in grammar:
  for i,row in replacements.items():grammar[key][int(i)]=row
for key,indices in fix['dele'].items():
 if key in grammar:grammar[key]=[row for i,row in enumerate(grammar[key]) if i not in indices]
rng=random.Random(358)
out=[]; seen=set()
roles=dict(S='주어',V='동사',O='목적어',C='보어',M='수식어',IO='간접목적어',DO='직접목적어',OC='목적격보어')
def clean(t):return re.sub('<[^>]+>','',t).strip()
def add(g,key,t,p,options,ans,sol,why):
 if g not in (1,2,3) or p in seen or len(set(options))!=len(options) or options.count(ans)!=1:return
 if len(p)>78 or max(map(len,options))>16 or min(map(len,options))==0:return
 row=dict(id=key,grade=g,type=t,prompt=p,choices=options,answer=ans,solution=sol,why=clean(why))
 if re.search('[<>]',str(row)):return
 seen.add(p);out.append(row)
def blank(g,key,s,o,tr,note):
 if len(o)!=3 or s.count('____')!=1 or ' / ' in o[0]:return
 add(g,key,'grammar',s,o,o[0],s.replace('____','' if o[0]=='×' else o[0]),tr+' '+note)
def component(g,key,row,ox=False):
 c=row['c']
 eligible=[i for i,x in enumerate(c) if x[1] in roles]
 if not eligible:return
 j=rng.choice(eligible)
 word,role=c[j][:2]
 label=roles[role]
 p=' '.join('['+x[0]+']' if i==j else x[0] for i,x in enumerate(c))
 others=[roles[k] for k in ['S','V','O','C','M'] if k!=role]
 sol=word+' = '+label
 if ox:
  shown=label if rng.randrange(2) else rng.choice(others)
  add(g,key,'ox',p+' → '+shown+'?',['O','X'],'O' if shown==label else 'X',sol,row['tr'])
 else:add(g,key,'role',p,[label,*rng.sample(others,2)],label,sol,row['tr'])
pool=block('POOL')
for g,lvl in enumerate(['beginner','intermediate','expert'],1):
 for unit,sets in pool[lvl].items():
  for kind,rows in sets.items():
   for i,row in enumerate(rows):
    key=f'{g}{unit}{kind}{i}'
    if kind in ('C','BC'):
     o=[x.replace('(아무것도 필요 없음)','생략') for x in row['o']]
     ans=o.pop(row['a'])
     if len(o)==2:add(g,key,'grammar',row['s'],[ans,*o],ans,' '.join(x[0] for x in row['c']),row['tr']+' '+row.get('n',''))
    elif kind=='P':
     label=unit[1]+'형식'
     p=' '.join(x[0] for x in row['c'])
     add(g,key,'pattern',p,[label,rng.choice([str(k)+'형식' for k in range(1,6) if str(k)!=unit[1]])],label,label+' · '+' + '.join(x[1] for x in row['c']),row['tr'])
    else:component(g,key,row,kind in ('B','BB') and i%2==1)
for unit,rows in grammar.items():
 for i,(g,s,o,tr,note) in enumerate(rows):blank(g,f'GQD{unit}_{i}',s,o,tr,note)
for source in ['NEWS','EVG']:
 docs=block(source)
 for g in [1,2,3]:
  meanings=sorted({v[1] for doc in docs for v in doc['v'+str(g)] if 1<=len(v[1])<=12})
  for i,doc in enumerate(docs):
   sentences=doc['s' if g==1 else 's'+str(g)]
   for j,row in enumerate(sentences):
    component(g,f'{source}{g}_{i}s{j}',row,j%3==0)
   for j,(word,meaning,form) in enumerate(doc['v'+str(g)]):
    # Keep the original vocabulary in its article context.
    for row in sentences:
     sent=' '.join(x[0] for x in row['c'])
     p=re.sub(r'(?<!\w)'+re.escape(form)+r'(?!\w)',lambda m:'['+m[0]+']',sent,count=1,flags=re.I)
     if p==sent or len(p)>78:continue
     wrong=[a for a in meanings if a.endswith('다')==meaning.endswith('다') and a[:1]!=meaning[:1] and a[:2] not in row['tr'] and meaning not in a and a not in meaning]
     add(g,f'{source}{g}_{i}v{j}','vocab',p,[meaning,*rng.sample(wrong,2)],meaning,word+' = '+meaning,row['tr'])
     break
print('GQD',sum(map(len,grammar.values())),'articles',len(block('NEWS'))+len(block('EVG')))
print(len(out),collections.Counter((q['grade'],q['type']) for q in out))
assert len(out)==len(set(q['id'] for q in out))
Path('bank.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf8')
