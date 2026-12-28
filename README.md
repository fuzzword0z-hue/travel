# 가족여행

우리 가족 여행 일정·동선·예산·준비물을 모아 보는 웹사이트예요.
GitHub Pages 주소: https://fuzzword0z-hue.github.io/travel/

## 구조

```
index.html          가족여행 첫 화면 (여행편 카드 목록 · 여행 리포트 모아보기)
common.css, common.js  공용 디자인과 기능 (색·글자·탭·사진 크게 보기)
fukuoka/index.html  여행편 #1 · 후쿠오카 (2026.12.26–12.29)
fukuoka/report.js   실제 여행 기록 (여행편과 첫 화면 '여행 리포트'가 함께 사용)
fukuoka/photos/     사진 · 같은 이름의 640px 썸네일은 photos/t/
sw.js               오프라인 지원 (여행편 폴더 목록 TRIPS)
manifest.webmanifest, icon.svg, icon-*.png, og-image.jpg   공용 (홈 화면 아이콘, 메신저 미리보기)
```

## 새 여행편 추가하기

1. `fukuoka/` 폴더를 복사해서 새 폴더를 만들어요 (예: `jeju/`).
2. 새 폴더의 `index.html`에서 제목·날짜·일정·예산 데이터를 바꿔요.
   - 브라우저 저장 키 접두어(`fuk26:`)도 새 여행용으로 바꿔요 (예: `jeju27:`).
3. 첫 화면 `index.html`의 `TRIPS` 목록에 카드 한 줄을 추가해요.
4. 새 폴더 `report.js`의 `'fukuoka/'`를 새 폴더 이름으로 바꾸고, 첫 화면 `index.html`에 `<script src="새폴더/report.js"></script>`를 추가해요. 새 폴더 `index.html`의 `TRIP_REPORTS` 이름도 같이 바꿔요.
5. `sw.js`의 `TRIPS`에 폴더 이름을 넣고 `CACHE` 버전을 올려요.

날짜가 지나면 첫 화면에서 자동으로 ‘다녀온 여행’으로 옮겨져요.

## 디자인 원칙

- 이모지는 쓰지 않아요. 아이콘은 아래 메뉴 5개에만 있어요.
- 남색은 선택된 탭과 버튼에, 빨강은 ‘지금·다음·부족’처럼 꼭 봐야 할 것에만 써요.
- 상자 대신 여백과 얇은 선으로 나누고, 자세한 내용은 접어 둬요.
- 화면마다 가장 크게 보이는 것은 하나만 둬요 (홈: 다음 일정, 리포트: 사진, 예산: 쓴 돈).
- 누르는 곳은 높이 44px 이상으로 해요.
- `common.css`나 `common.js`를 고치면 각 페이지와 `sw.js`의 `?v=` 숫자를 함께 올려요.
