# Grammar Saga Racing · 2D 카트 그림 요청 (시범 3종)

이 문서 하나만 보고 바로 그릴 수 있게 정리했습니다. 이번에는 **시범으로 3종, 그림 1장**만 만듭니다. 결과가 좋으면 나머지 41종을 같은 방식으로 요청합니다.

## 무엇을 만드나

레이싱 게임에서 지금은 3D 카트 위에 2D 캐릭터 그림을 앉혀 두었는데, 화풍이 섞여 어색합니다. 그래서 **캐릭터가 카트에 탄 모습 전체를 한 장의 2D 픽셀 아트**로 그리려고 합니다. 카트가 화면에서 도는 각도에 맞춰 게임이 5방향 그림 중 하나를 골라 보여 줍니다. 반대쪽 방향은 게임이 좌우 반전해서 채웁니다.

## 참고 그림

- `pilot_ref.png`: 한 줄에 캐릭터 1종
  - 첫 칸: 원본 캐릭터
  - 둘째 칸: 이미 받은 '탑승 뒷모습' 그림(이 화풍과 그대로 맞춰 주세요)
  - 나머지 5칸: 지금 게임의 3D 카트를 같은 5방향에서 찍은 사진. **카메라 구도와 카트 방향을 정확히 이대로** 따라 주세요. 카트 색(파랑·흰색·주황)과 금색 테두리도 이대로 유지합니다.
- 개별 파일: `ref/00_back.png` 등 (00 쌍검전사, 01 수호성기사, 03 덩치펫)

## 한 장의 구성

- 크기: **2560 × 1536 px**, 가로 5칸 × 세로 3줄, 칸 하나는 512 × 512 px
- 줄: 위에서부터 00 쌍검전사(파란 카트) → 01 수호성기사(흰 카트) → 03 덩치펫(주황 카트)
- 칸: 왼쪽부터 ① 뒤 ② 뒤 대각선 ③ 옆 ④ 앞 대각선 ⑤ 앞. 참고 사진의 방향과 똑같이 그립니다(③ 옆은 카트 앞이 화면 왼쪽을 향함).
- 배경: **단색 마젠타 #FF00FF** (그림자·바닥·그라데이션 없이 완전히 평평하게)
- 칸 사이 구분선, 글자, 번호, 테두리 넣지 않기

## 공통 지시문 (그대로 사용)

```
Pixel-art chibi racing game sprite sheet, 2560x1536, 5 columns x 3 rows, each cell 512x512.
Each cell shows ONE character sitting in ONE small go-kart, the whole kart and rider visible.
Rows (top to bottom): row 1 = blonde twin-sword warrior in a BLUE kart, row 2 = blue-plumed guardian paladin in a WHITE kart, row 3 = chubby orange cat pet in an ORANGE kart.
Match the characters EXACTLY to the reference: same art style, outfit, hair, colors and the rider back-view art already provided.
Match the kart design to the reference 3D kart photos: low open go-kart, chunky black tires with gold rims, gold trim stripe, small rear wing, twin exhaust pipes at the back, red tail lights.
Columns (left to right) are camera angles, matching the reference photos exactly:
1 = straight behind, 2 = behind-diagonal (kart nose pointing up-right), 3 = side view (kart nose pointing LEFT), 4 = front-diagonal, 5 = straight front.
Same camera height (slightly above, about 20 degrees down), same kart size and same ground line in every cell, so the frames line up when switched.
Both hands on the steering wheel. Keep weapons, shields and tails compact and close to the body.
Kart and rider centered, filling about 80% of the cell width.
Background: perfectly flat solid magenta #FF00FF in every cell. No shadows, no ground, no gradient, no text, no borders, no grid lines.
```

## 결과 올리는 곳

- 이 저장소의 `art_requests/karts/out/pilot.png`로 올려 주세요.
- 올라오면 Claude가 잘라서 배경을 지우고, 3종만 2D 카트로 바꾼 시험판을 만들어 비교해 볼 수 있게 합니다.
- 확인할 점: 5방향이 같은 카트·같은 크기로 이어져 보이는지, 돌 때 튀지 않는지.
