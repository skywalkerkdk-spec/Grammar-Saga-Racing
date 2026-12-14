# Grammar Saga Racing · 카트 탑승 캐릭터 그림 요청

이 문서 하나만 보고 바로 그릴 수 있게 정리했습니다. 그림 11장(배치 1~11)을 만들어 주세요.

## 무엇을 만드나

레이싱 게임에서 카트에 탄 캐릭터가 상점 그림과 너무 달라 보입니다. 지금은 도형으로 만든 3D 운전자를 쓰고 있는데, 이것을 **원본 캐릭터 그림과 똑같은 화풍의 2D 그림**으로 바꾸려고 합니다. 게임이 이 그림을 카트 좌석 위에 세워서 보여 줍니다(카트는 게임이 따로 그립니다).

- 캐릭터 44종, 4종씩 묶어 **배치 11개**입니다.
- 각 배치의 원본 그림: `batches/batchNN_ref.png` (예: `batches/batch01_ref.png`)
- 캐릭터 개별 원본: `ref/00.webp` ~ `ref/43.webp` (번호는 아래 목록과 같음)

## 한 장의 구성 (배치마다 1장)

- 크기: **2048 × 1024 px**, 가로 4칸 × 세로 2줄, 칸 하나는 512 × 512 px
- 칸 순서: 왼쪽부터 배치 원본 그림의 캐릭터 순서 그대로
- **윗줄 = 뒷모습**: 카트에 앉아 운전하는 모습을 뒤에서 약간 위에서 본 모습 (경주 화면용)
- **아랫줄 = 앞모습**: 같은 자세를 앞에서 약간 위에서 본 모습 (상점·로비용)
- 배경: **단색 마젠타 #FF00FF** (투명 처리용, 그림자·그라데이션·바닥 없이 완전히 평평하게)
- 칸 사이 구분선, 글자, 번호, 테두리 넣지 않기

## 공통 지시문 (그대로 사용)

```
Pixel-art chibi game sprite sheet, 2048x1024, 4 columns x 2 rows, each cell 512x512.
Use EXACTLY the same art style, colors, outfit, hair, armor and accessories as the reference characters (left to right, same order).
Each character is SEATED in a small go-kart driving pose, shown from the waist up only (cut off at the waist, no legs).
Both hands reach forward and slightly down as if holding a steering wheel, but do NOT draw the steering wheel or the kart.
Top row: view from BEHIND and slightly above (back of the head, shoulders, cape/back details clearly visible).
Bottom row: view from the FRONT and slightly above (face clearly visible, cheerful racing expression).
Keep signature items small and tucked close to the body (weapons on the back or at the side, staffs and shields smaller than the head) so the silhouette stays compact.
Animals/pets: same seated pose, front paws forward, body cut at the waist, ears and tail visible.
Character centered in each cell, filling about 80% of the cell height, same scale in every cell.
Background: perfectly flat solid magenta #FF00FF in every cell. No shadows, no floor, no gradient, no text, no borders, no grid lines.
```

## 배치별 캐릭터

| 배치 | 원본 그림 | 캐릭터 (왼쪽 → 오른쪽) |
|---|---|---|
| 1 | batches/batch01_ref.png | 00 쌍검전사, 01 수호성기사, 02 수호드루이드, 03 덩치펫 |
| 2 | batches/batch02_ref.png | 04 방패전사, 05 사제, 06 도적·궁수, 07 기사 |
| 3 | batches/batch03_ref.png | 08 주술사, 09 상인, 10 장창전사, 11 도끼전사 |
| 4 | batches/batch04_ref.png | 12 신성기사, 13 방패성기사, 14 망치성기사, 15 기도성기사 |
| 5 | batches/batch05_ref.png | 16 소환성기사, 17 공격성기사, 18 공격드루이드, 19 버프드루이드 |
| 6 | batches/batch06_ref.png | 20 곰드루이드, 21 백호드루이드, 22 소환드루이드, 23 큐티펫 |
| 7 | batches/batch07_ref.png | 24 발톱펫, 25 강아지, 26 부엉이, 27 슬라임 |
| 8 | batches/batch08_ref.png | 28 드래곤, 29 햄스터, 30 병아리, 31 토끼 |
| 9 | batches/batch09_ref.png | 32 개구리, 33 돼지, 34 거북이, 35 펭귄 |
| 10 | batches/batch10_ref.png | 36 고슴도치, 37 여우, 38 우파루파, 39 판다 |
| 11 | batches/batch11_ref.png | 40 유령, 41 골렘, 42 유니콘, 43 불사조 |

## 결과 올리는 곳

- 이 저장소의 `art_requests/riders/out/` 폴더에 `batch01.png` ~ `batch11.png` 이름으로 올려 주세요.
- 일부 배치만 먼저 올려도 됩니다. 올라온 배치부터 게임에 적용합니다(잘라 내기·배경 제거는 Claude가 합니다).
- 먼저 **배치 1 한 장**만 만들어 올리면, 게임에 넣어 보고 크기·자세를 확인한 뒤 나머지를 진행하는 것을 추천합니다.
