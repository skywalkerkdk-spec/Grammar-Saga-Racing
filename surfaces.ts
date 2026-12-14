type Tip={effect:string,tip:string}
const quick='기본 최고속도 +7.2 km/h'
const slow='기본 최고속도 −10.8 km/h'
const dirt='수호드루이드와 곰드루이드는 감속하지 않습니다. 다른 캐릭터는 부스터로 통과해 보세요.'
export const surfaces:Record<string,Tip>={
 돌길:{effect:quick,tip:'돌길에서는 속도가 올라갑니다. 다음 코너가 보이면 평소보다 조금 일찍 꺾으세요.'},
 물길:{effect:slow,tip:'개구리와 우파루파는 오히려 7.2 km/h 빨라집니다. 물폭탄에도 면역입니다.'},
 빙판:{effect:'미끄러짐',tip:'방향이 늦게 바뀝니다. 진입 전에 감속하고 핸들을 작게 움직이세요. 펭귄은 미끄러지지 않고 7.2 km/h 빨라집니다.'},
 모래:{effect:slow,tip:dirt},
 마력로:{effect:quick,tip:'길 위에서 자연스럽게 가속합니다. 부스터는 이 구간이 끝날 때 쓰면 좋습니다.'},
 용암석:{effect:quick,tip:'붉은 노면을 밟으면 더 빨라집니다. 출구 쪽 커브를 미리 살펴보세요.'},
 흙길:{effect:slow,tip:dirt},
 슬라임:{effect:'진입 시 점프',tip:'시속 36 km 이상으로 도로 중앙에 진입하면 튀어 오릅니다. 도약 전에 착지 방향을 잡으세요.'},
 자갈:{effect:slow,tip:dirt}
}
