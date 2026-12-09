# 5×5 공감 빙고 (empathy-bingo)

앱팩(AppPack) 스낵 시리즈 — 술버릇·연애 흑역사·직장인 생존 세 테마의 5×5 공감 빙고판 웹앱입니다.

- 배포: https://empathy-bingo.pages.dev (Cloudflare Pages, 앱팩 공용 계정)
- 포탈: https://apppack.pages.dev
- 자매 앱: https://snack-speed-quiz.pages.dev · https://office-debate.pages.dev

## 기능
- 테마 3종 탭: 술버릇 빙고 / 연애 흑역사 빙고 / 직장인 생존 빙고 (각 25칸, 총 75문장)
- 25칸 터치 체크, 다시 누르면 해제
- 가로 5 + 세로 5 + 대각선 2 = 12줄 자동 계산, 빙고 줄·달성 칸 실시간 표시
- 빙고에 포함된 칸 테두리 강조, 테마별 등급 코멘트
- 테마별 초기화(두 번 눌러 확인)
- 결과 카드: `document.fonts.load` → `canvas.toBlob` PNG → `navigator.canShare({files})`/`navigator.share`
  모바일 공유 시트, PC는 `<a download>` + 클립보드 복사 fallback
- 테마별 체크 상태 분리 저장 (`localStorage` 키 `ap_empathy_bingo_v1`)

## 구조
```
index.html        화면 + SEO 메타 + JSON-LD + 애드센스 슬롯
styles.css        스타일(라이트/다크 자동, 테마별 강조색)
app.js            빙고 엔진(줄 계산·등급·결과 카드)
data.js           생성 파일 — tools/content.py 원본에서 build.py가 생성
privacy/ terms/   개인정보처리방침 / 이용약관
tools/content.py  테마별 25문장 + 등급 문구
tools/build.py    data.js 생성 + index.html의 전체 문장 목록/개수 갱신
robots.txt sitemap.xml ads.txt
```

## 수정 방법
```bash
python3 tools/build.py     # 문장 수정 후 실행 → data.js, 전체 문장 목록 갱신
```

## 수익화·검색
- Google AdSense 게시자 ID `ca-pub-4000901278017603` (앱팩 공용)
- `ads.txt`, `robots.txt`, `sitemap.xml`, Open Graph, canonical, JSON-LD(WebApplication·BreadcrumbList·FAQPage)

## 콘텐츠 기준
테마마다 정확히 25칸을 실제로 공감 가는 문장으로 채웠고, 가운데 칸도 비우지 않았습니다.
문장은 특정 개인·단체를 겨냥하지 않은 일반적인 경험입니다.
