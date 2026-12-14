export const levels=['','Beginner','Intermediate','Expert']
export const categories=['grammar','role','pattern','vocab','edit','core']
export const categoryNames=['빈칸','성분','형식','어휘','오류','구조']
export const instructions=['빈칸에 알맞은 표현은?','[ ]의 문장 성분은?','이 문장의 형식은?','[ ]의 뜻은?','보기 중 어법상 틀린 단어는?','수식어를 뺀 핵심 구조는?']
export function difficulty(n:unknown){return n===2||n===3?n:1}
