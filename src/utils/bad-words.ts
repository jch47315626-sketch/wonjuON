/**
 * 욕설 걸러내기 (닉네임·한줄 의견). 띄어쓰기·점·숫자를 끼워 넣어도 잡히도록 한글·영어 글자만 남기고 봐요.
 * 같은 목록이 firestore.rules 의 noBadWords() 에도 있어요. 고칠 때 둘 다 고쳐 주세요.
 * 다 막을 수는 없어서, 빠져나간 글은 이용자 신고로 숨겨요.
 */
export const BAD_WORDS = [
  '씨발', '시발', '씨바', '시바알', 'ㅅㅂ', 'ㅆㅂ', 'ㅆㅃ', '쓰발', '씹', '좆', '존나', 'ㅈㄴ',
  '병신', 'ㅂㅅ', '븅신', '빙신', '개새', '개색', '새끼', 'ㅅㄲ', '미친년', '미친놈', '미친새',
  '썅', '염병', '지랄', 'ㅈㄹ', '꺼져', '닥쳐', '엠창', '느금', '니애미', '니미', '애미', '애비',
  '한남충', '김치녀', '틀딱', '맘충', '급식충', '섹스',
  'fuck', 'shit', 'bitch', 'sex',
];

/** 비교하기 전에 한글·영어 글자만 남기고(띄어쓰기·숫자·기호 지움) 영어는 소문자로 */
export function squash(text: string): string {
  return text.toLowerCase().replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-z]/g, '');
}

export function hasBadWord(text: string): boolean {
  const t = squash(text);
  return BAD_WORDS.some((w) => t.includes(w));
}
