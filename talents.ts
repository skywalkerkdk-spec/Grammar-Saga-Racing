// Same budget for every build. Speed, acceleration, handling, drift, mass, magic.
const builds = [
 [6,6,6,6,6,6], [5,5,5,5,10,6], [5,6,7,6,4,8],
 [8,6,5,6,6,5], [5,7,8,8,4,4], [5,9,6,6,5,5]
]
export const effects = {
 dash:'가속', guard:'방어', rally:'팀 가속', ward:'팀 방어', heal:'팀 정화·가속',
 blast:'주변 상대 감속', steal:'앞차 아이템 훔치기', loot:'빈칸 채우기',
 rush:'무적 질주', phase:'충돌·함정 통과', leap:'도약·가속', chase:'앞차 추격'
}
const passives = {
 start:'출발 4초 가속력 강화', recovery:'저속 가속력 강화', grip:'잔디 감속 절반',
 mass:'충돌 충격 감소', shield:'출발 보호막', clean:'감속 시간 단축', drift:'드리프트 충전 강화',
 pad:'발판 충전 +10', straight:'직선 최고속도 상승', turn:'고속 조향 강화',
 luck:'정답 시 부스터 +10', magic:'정답 시 필살기 +4', boost:'부스터 지속 시간 증가',
 jump:'점프 높이·체공 시간 증가', land:'착지 순간 가속', slip:'회전 시간 절반',
 water:'물폭탄 면역', ice:'기름·바나나 면역', draft:'앞차 근접 시 가속',
 trap:'바나나 면역', shell:'보호막 지속 시간 증가', streak:'3연속 정답 보너스 강화'
}
function kit(build:number,pass:keyof typeof passives,name:string,kind:keyof typeof effects,seconds:number){
 return {stats:builds[build],pass,passive:passives[pass],name,kind,ticks:seconds*60,
 description:effects[kind]+(seconds?' '+seconds+'초':'')}
}
export const talents=[
 kit(0,'start','쌍검 돌진','rush',2),
 kit(1,'shield','신성한 결계','ward',4),
 kit(2,'grip','자연의 보호','phase',6),
 kit(1,'mass','거대화','rush',2.2),
 kit(1,'shell','철벽 방어','guard',6),
 kit(2,'clean','대정화','heal',2),
 kit(4,'drift','그림자 손길','steal',0),
 kit(3,'recovery','기사단 돌격','dash',4),
 kit(2,'magic','혼돈의 주문','blast',1.2),
 kit(0,'luck','황금 상자','loot',0),
 kit(3,'straight','관통 돌진','rush',2),
 kit(1,'mass','대지진','blast',1.5),
 kit(0,'clean','신성 폭발','blast',1.4),
 kit(1,'shell','성벽','ward',5),
 kit(1,'pad','천둥의 망치','blast',1.5),
 kit(2,'streak','기도의 축복','rally',2.5),
 kit(2,'shield','천사 강림','rush',2),
 kit(3,'boost','심판의 빛','blast',1.3),
 kit(4,'drift','가시덩굴','blast',1.4),
 kit(2,'boost','숲의 축복','rally',2.6),
 kit(1,'grip','거대 곰','rush',2.4),
 kit(4,'turn','백호 질주','dash',4),
 kit(2,'land','영혼 사슴','phase',6),
 kit(5,'start','매력 발산','blast',1.3),
 kit(4,'recovery','발톱 난무','blast',1.5),
 kit(5,'draft','맹추격','chase',3),
 kit(2,'trap','야간 비행','leap',3),
 kit(0,'slip','탄성 점프','leap',3),
 kit(3,'boost','화염 질주','dash',4),
 kit(5,'recovery','쳇바퀴','dash',4.2),
 kit(5,'clean','병아리 떼','blast',1.4),
 kit(5,'jump','슈퍼 점프','leap',3.2),
 kit(4,'water','개구리 도약','leap',3.2),
 kit(1,'luck','황금 돼지','loot',0),
 kit(1,'clean','등껍질','guard',6),
 kit(4,'ice','얼음 활주','dash',4),
 kit(3,'mass','가시 공','rush',2),
 kit(4,'drift','여우 그림자','phase',5),
 kit(2,'water','물결 소환','blast',1.5),
 kit(1,'recovery','구르기','rush',2.3),
 kit(2,'trap','유령화','phase',7),
 kit(1,'mass','바위 장벽','guard',7),
 kit(2,'streak','무지개 질주','rally',2.7),
 kit(3,'land','불사조의 부활','heal',2.5)
]
