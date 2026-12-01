/**
 * 원주체 (assets/fonts, SIL Open Font License 1.1). 로고 '원주ON' 에만 써요.
 * 본문은 휴대폰 기본 글꼴(iOS 애플 SD 산돌고딕, 안드로이드 본고딕)이 더 잘 읽혀서 그대로 둬요.
 * 이름은 src/app/_layout.tsx 의 useFonts 에 등록한 이름과 같아야 합니다.
 */
export const AppFont = {
  bold: 'Wonju-Bold',
} as const;

export const appFontFiles = {
  [AppFont.bold]: require('@/assets/fonts/Wonju-Bold.ttf'),
};
