# 영어 발음 조음 탐색기 · 퀴즈배틀
- 주소: /sounds (퀴즈방 QR은 /sounds?room=번호)
- index.html 탐색기, battle.js·battle.css 대결 화면, quiz.js 대결 서버, bank.json 문제
- 탐색기의 단어나 음소를 고친 뒤 `node sounds/make-bank.mjs`로 문제를 다시 만듭니다.
- extra.mjs 퀴즈에만 쓰는 추가 단어, 최소대립쌍, 조음 설명
- 시험: 서버를 켜고 `node sounds/quiz-test.js`
- 이름과 점수는 서버 메모리에만 있고 저장하지 않습니다. 서버가 다시 시작되면 방이 사라집니다.
- audio/: 단어 소리(Kokoro 음성 합성, Apache-2.0, 발음 사전 기준으로 제작). 새 단어에 파일이 없으면 기기의 음성 기능으로 읽습니다.
