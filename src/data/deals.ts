import type { News, Notice } from '@/types';

/** 할인·혜택 소식으로 볼 낱말 (뉴스 제목 기준) */
const DEAL_WORDS = [
  '할인',
  '무료',
  '지원금',
  '쿠폰',
  '상품권',
  '페이백',
  '환급',
  '감면',
  '바우처',
  '혜택',
  '반값',
  '특가',
  '세일',
];

/**
 * 낱말이 걸려도 할인·혜택이 아닌 글 (사업자 모집·면접, 검사 안내, 기부 소식 등).
 * 2026-12-10 시민 눈 평가에서 'HIV 익명검사', '바우처택시 사업자 면접'이 할인에 섞여 나와서 넣었어요.
 */
const NOT_DEALS = [
  '사업자',
  '면접',
  '응시',
  '검사',
  '기부',
  '원 전달',
  '모금',
  '공모',
  '강사',
  '채용',
];
const isDeal = (title: string) =>
  DEAL_WORDS.some((w) => title.includes(w)) && !NOT_DEALS.some((w) => title.includes(w));

export type DealNews = {
  id: string;
  kind: '시청' | '뉴스';
  title: string;
  meta: string;
  /** 당근 모임 글에서 온 소식이면 'daangn' */
  source?: string;
  /** 글에 붙은 사진 (당근 글에서 옴) */
  imageUrl?: string;
  url: string;
  date: string;
};

/**
 * 제목에 할인·무료 같은 낱말이 있는 시청 소식과 뉴스를 날짜순으로 합쳐요.
 * (시청의 지원사업 공고는 '지원사업' 탭에 따로 모아요.)
 */
export function pickDeals(notices: Notice[], news: News[]): DealNews[] {
  const fromNotices: DealNews[] = notices
    .filter((n) => isDeal(n.title))
    .map((n) => ({
      id: `notice-${n.id}`,
      kind: '시청',
      title: n.title,
      // 당근 모임 글은 board 가 '당근·생활정보' 처럼 출처를 담고 있음
      meta: n.source === 'daangn' ? n.board : (n.dept ?? `원주시 ${n.board}`),
      source: n.source,
      imageUrl: n.imageUrl,
      url: n.url,
      date: n.date,
    }));
  const fromNews: DealNews[] = news
    .filter((n) => isDeal(n.title))
    .map((n) => ({
      id: `news-${n.id}`,
      kind: '뉴스',
      title: n.title,
      meta: n.press,
      url: n.url,
      date: n.date,
    }));
  return [...fromNotices, ...fromNews].sort((a, b) => b.date.localeCompare(a.date));
}
