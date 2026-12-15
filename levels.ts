export const levels=['','Beginner','Intermediate','Expert','발음']
export const categories=['grammar','role','pattern','vocab','edit','core','ox','sound','same','odd','voice','listen']
export const categoryNames=['빈칸','성분','형식','어휘','오류','구조','OX','소리','같은 소리','다른 소리','울림','듣기']
export const instructions=['빈칸에 알맞은 표현은?','[ ]의 문장 성분은?','이 문장의 형식은?','[ ]의 뜻은?','보기 중 어법상 틀린 단어는?','수식어를 뺀 핵심 구조는?','맞으면 O, 틀리면 X','색칠한 부분은 어떤 소리?','색칠한 부분과 소리가 같은 것은?','밑줄 소리가 다른 하나는?','목(성대) 울림','잘 듣고 고르기']
export function difficulty(n:unknown){return n===2||n===3||n===4?n:1}
