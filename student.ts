export function studentName(value:unknown){
 if(typeof value!=='string')return ''
 const name=value.normalize('NFC').trim().replace(/ +/g,' ')
 return /^(?=.{2,24}$)\p{L}[\p{L}\p{M}]*(?:[ ·'’-][\p{L}\p{M}]+)*$/u.test(name)&&!['선생님','학생','관리자','익명','테스트'].includes(name)?name:''
}
export const teamColors=['#ffffff','#ff808a','#71c6ff','#65efb0','#ffdc56','#c897ff','#ffa564']
export function standings(field:{team:number,rank:number}[]){
 const students=field.filter(x=>x.team)
 const scores=Array.from({length:6},(_,i)=>{
 const members=students.filter(x=>x.team===i+1)
 const sum=members.reduce((s,p)=>s+(p.rank?students.length-students.filter(q=>q.rank&&q.rank<p.rank).length:0),0)
 return {team:i+1,count:members.length,score:sum/(members.length||1)}
 }).filter(x=>x.count).sort((a,b)=>b.score-a.score)
 return scores.map(x=>({...x,place:1+scores.filter(y=>y.score>x.score).length}))
}
