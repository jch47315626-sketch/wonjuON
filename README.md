# 원주ON

원주 주민을 위한 생활정보 앱입니다. 첫 버전은 **맛집**과 **행사** 두 가지를 담아 안드로이드와 iOS에 함께 출시합니다.

- 앱: Expo (React Native), Expo Router
- 백엔드(예정): Firebase
- 빌드·출시: EAS Build / EAS Submit (맥 없이 iOS 빌드)

## 화면

하단 탭 4개: 홈 · 맛집 · 행사 · 저장.

- **행사**: 한국관광공사 TourAPI에서 받은 실제 원주 행사 (`src/data/events.json`)
- **맛집**: 한국관광공사 TourAPI 원주 음식점 (`src/data/restaurants.json`)
- 앱은 위 파일을 먼저 보여주고, Firestore(매일 새벽 3시 GitHub Actions가 갱신)에서 최신 데이터를 받으면 바꿔 보여줍니다.

```
src/app/          화면 (파일 하나 = 화면 하나)
  index.tsx       홈: 다가오는 행사, 주민 추천 맛집
  restaurants.tsx 맛집 목록
  events.tsx      행사 목록 (진행 중·예정 / 지난 행사)
  saved.tsx       저장
src/components/   카드, 탭, 공통 화면 틀
src/data/         앱 기본 데이터(TourAPI 행사·음식점), Firestore 읽기
scripts/          데이터 수집 스크립트
src/types.ts      맛집·행사 데이터 형태
```

## 실행해 보기

Node.js 22.9 이상이 필요합니다.

```bash
npm install
npx expo start
```

- 휴대폰: **Expo Go** 앱을 설치하고 터미널에 뜨는 QR 코드를 찍습니다 (안드로이드·iOS 모두).
- PC 브라우저: 터미널에서 `w`를 누릅니다.

## 행사·맛집 데이터 새로 받기

1. [공공데이터포털](https://www.data.go.kr)에서 **한국관광공사_국문 관광정보 서비스_GW** 활용 신청 후 인증키를 받습니다.
2. `.env.example`을 `.env.local`로 복사하고 `TOURAPI_KEY=` 뒤에 키를 넣습니다. `.env.local`은 git에 올라가지 않습니다.
3. 실행:

```bash
npm run fetch:data
```

원주시는 법정동 코드(강원 51, 원주 130)로 조회합니다. 옛 지역코드(areaCode 32, sigunguCode 9)로는 결과가 0건입니다.
사진은 공공누리 제3유형(출처표시, 변경금지)이라 자르기·보정 없이 출처와 함께 씁니다.

## 원주 소식 (시청 게시판 + 당근 모임)

홈의 **원주 소식**은 두 곳에서 모읍니다.

- **원주시청** 홈페이지 게시판 — `scripts/sync-notices.mjs`, 하루 2번, 최근 45일
- **당근 모임 '원주시유익정보방'** — `scripts/sync-daangn.mjs`, 하루 4번
  - 게시판 5개만 봄: 생활정보 · 할인정보 · 공연정보 · 맛집공유 · 까페공유
  - 가입인사 · 오늘의 일상 · 자유 게시판은 뺍니다
  - 모임원만 보는 글(groupOnly)과 내용이 빈 글도 뺍니다
  - 당근은 공개 API 가 없어 모임 페이지의 `window.__remixContext`(Remix 서버 데이터)를 읽습니다

두 출처 모두 Firestore `notices` 컬렉션에 함께 쌓이고(당근 글은 `daangn-글주소`), 앱은 `src/data/notices.json`을 먼저 보여준 뒤 최신 데이터로 바꿉니다. 글에 사진이 있으면 카드에 작은 미리보기로 나옵니다.

```bash
npm run fetch:notices   # 시청 소식만 갱신 (당근 글은 그대로 둠)
npm run fetch:daangn    # 당근 글만 갱신 (시청 소식은 그대로 둠)
```

## 확인 명령

```bash
npm run typecheck   # 타입 검사
npm run lint        # 린트
```
