# Grammar Saga Racing · 2D 카트 그림 요청 (나머지 41종)

시범 3종(`out/pilot.png`)이 게임에 잘 들어갔습니다. **나머지 41종을 똑같은 방식으로** 그려 주세요. 이 문서 하나만 보고 바로 그릴 수 있게 정리했습니다.

## 가장 중요한 기준

- **`out/pilot.png`와 완전히 같은 방식**으로 그립니다: 같은 화풍, 같은 카트 모양, 같은 카메라 각도 5개, 같은 크기, 같은 바닥선.
- 캐릭터 모습은 각 배치 참고 그림(`batches/batchNN_ref.png`)의 원본·탑승 뒷모습·탑승 앞모습과 똑같이 맞춥니다.
- 카트는 4가지 색 중 하나입니다: 파랑(BLUE)·흰색(WHITE)·갈색(BROWN)·주황(ORANGE). 모양은 pilot.png와 같고 색만 다릅니다. 금색 테두리·금색 휠은 모든 카트 공통입니다.

## 한 장의 구성 (배치마다 1장)

- 칸 하나 512 × 512 px, **가로 5칸**, 세로는 그 배치의 캐릭터 수만큼(대부분 3줄, 마지막 배치만 2줄)
- 줄: 배치 표에 적힌 캐릭터 순서대로 위에서부터
- 칸: 왼쪽부터 ① 뒤 ② 뒤 대각선(카트 앞이 오른쪽 위) ③ 옆(카트 앞이 왼쪽) ④ 앞 대각선 ⑤ 앞 — pilot.png와 같은 방향
- 배경: **단색 마젠타 #FF00FF**, 그림자·바닥·글자·테두리·구분선 없음

## 공통 지시문 (그대로 사용, 배치마다 맨 아래 한 줄만 바꿔 넣기)

```
Pixel-art chibi racing game sprite sheet. Each cell is 512x512; 5 columns; one row per character.
Draw it EXACTLY like the attached pilot sheet (pilot.png): same art style, same go-kart model, same five camera angles,
same camera height (slightly above, about 20 degrees down), same kart size and the same ground line in every cell.
Columns left to right: 1 = straight behind, 2 = behind-diagonal (kart nose pointing up-right), 3 = side view (kart nose pointing LEFT),
4 = front-diagonal, 5 = straight front.
Each cell: ONE character sitting in ONE small open go-kart, whole kart and rider visible, both hands on the steering wheel.
Kart: low open go-kart, chunky black tires with gold rims, gold trim stripe, small rear wing, twin exhaust pipes at the back, red tail lights.
Kart body color per row is given below (BLUE / WHITE / BROWN / ORANGE); everything else on the kart stays the same as the pilot.
Characters must match the reference sheet exactly (original art, seated back view, seated front view): same outfit, hair, colors, accessories.
Animals and pets sit in the seat with front paws on the wheel; keep wings, tails, staffs and shields compact and close to the body.
Kart and rider centered, filling about 80% of the cell width.
Background: perfectly flat solid magenta #FF00FF in every cell. No shadows, no ground, no gradient, no text, no borders, no grid lines.
Rows (top to bottom): <배치 표의 캐릭터와 카트 색을 여기에 영어로: 예) row 1 = character 02 from the reference in a BROWN kart, row 2 = character 04 in a BLUE kart, row 3 = character 05 in a WHITE kart>
```

## 배치별 캐릭터 (14장)

| 배치 | 참고 그림 | 캐릭터 (위 → 아래, 카트 색) | 크기 |
|---|---|---|---|
| 1 | batches/batch01_ref.png | 02 수호드루이드(갈색), 04 방패전사(파랑), 05 사제(흰색) | 2560 × 1536 |
| 2 | batches/batch02_ref.png | 06 도적·궁수(갈색), 07 기사(주황), 08 주술사(파랑) | 2560 × 1536 |
| 3 | batches/batch03_ref.png | 09 상인(흰색), 10 장창전사(갈색), 11 도끼전사(주황) | 2560 × 1536 |
| 4 | batches/batch04_ref.png | 12 신성기사(파랑), 13 방패성기사(흰색), 14 망치성기사(갈색) | 2560 × 1536 |
| 5 | batches/batch05_ref.png | 15 기도성기사(주황), 16 소환성기사(파랑), 17 공격성기사(흰색) | 2560 × 1536 |
| 6 | batches/batch06_ref.png | 18 공격드루이드(갈색), 19 버프드루이드(주황), 20 곰드루이드(파랑) | 2560 × 1536 |
| 7 | batches/batch07_ref.png | 21 백호드루이드(흰색), 22 소환드루이드(갈색), 23 큐티펫(주황) | 2560 × 1536 |
| 8 | batches/batch08_ref.png | 24 발톱펫(파랑), 25 강아지(흰색), 26 부엉이(갈색) | 2560 × 1536 |
| 9 | batches/batch09_ref.png | 27 슬라임(주황), 28 드래곤(파랑), 29 햄스터(흰색) | 2560 × 1536 |
| 10 | batches/batch10_ref.png | 30 병아리(갈색), 31 토끼(주황), 32 개구리(파랑) | 2560 × 1536 |
| 11 | batches/batch11_ref.png | 33 돼지(흰색), 34 거북이(갈색), 35 펭귄(주황) | 2560 × 1536 |
| 12 | batches/batch12_ref.png | 36 고슴도치(파랑), 37 여우(흰색), 38 우파루파(갈색) | 2560 × 1536 |
| 13 | batches/batch13_ref.png | 39 판다(주황), 40 유령(파랑), 41 골렘(흰색) | 2560 × 1536 |
| 14 | batches/batch14_ref.png | 42 유니콘(갈색), 43 불사조(주황) | 2560 × 1024 |

배치 목록은 `batches.json`에도 같은 내용이 있습니다.

## 결과 올리는 곳

- `art_requests/karts/out/batch01.png` ~ `batch14.png` 이름으로 올려 주세요.
- 일부만 먼저 올려도 됩니다. 올라온 배치부터 Claude가 잘라서 게임에 적용합니다.
