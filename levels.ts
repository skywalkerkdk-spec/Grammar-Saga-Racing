export const levels=['','Beginner','Intermediate','Expert']
export const categories=['grammar','role','pattern','vocab','ox']
export const categoryNames=['빈칸','성분','형식','어휘','OX']
export const instructions=['빈칸에 알맞은 표현은?','[ ]의 문장 성분은?','이 문장의 형식은?','[ ]의 뜻은?','[ ]의 문장 성분이 맞나요?']
export function difficulty(n:unknown){return n===2||n===3?n:1}
