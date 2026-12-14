export const milestones=[
 [3,'전용 칭호'],[5,'부스터 불꽃'],[7,'오로라 도색'],[10,'황금 테두리'],
 [15,'우승 세리머니'],[20,'전설 도색']
] as const
export function mastery(xp:unknown){
 const points=typeof xp==='number'&&Number.isSafeInteger(xp)?Math.min(1900,Math.max(0,xp)):0
 const level=1+Math.floor(points/100)
 const next=milestones.find(([limit])=>limit>level)
 const title=level>=20?'전설':level>=15?'챔피언':level>=10?'황금 기사':level>=3?'에이스':''
 const progress=next?(points%100)+'/100 XP · Lv.'+next[0]+' '+next[1]:'MAX · 전설 도색'
 return {level,points,title,progress}
}
