import type { CoverKind } from '@/components/cover-art';
import type { News, Notice } from '@/types';
import { formatDay } from '@/utils/date';

/** 홈 '지금 원주 이슈' 카드 한 장 (뉴스나 시청 소식) */
export type Issue = {
  id: string;
  tag: string;
  /** 사진 대신 쓸 분류 그림 */
  cover: CoverKind;
  /** 글에 붙은 사진 (당근 글에서 옴) */
  imageUrl?: string;
  title: string;
  /** 예: "강원일보 · 11월 22일" */
  meta: string;
  url: string;
  date: string;
};

/**
 * 뉴스와 시청 소식을 섞어 최근 것부터 고릅니다.
 * 한쪽이 다 차지하지 않도록 뉴스는 최대 6건, 시청 소식은 최대 3건까지.
 */
export function pickIssues(news: News[], notices: Notice[], limit = 8): Issue[] {
  const fromNews: Issue[] = news.slice(0, 6).map((n) => ({
    id: `news-${n.id}`,
    tag: '뉴스',
    cover: '뉴스',
    title: n.title,
    meta: `${n.press} · ${formatDay(n.date)}`,
    url: n.url,
    date: n.date,
  }));
  const fromNotices: Issue[] = notices.slice(0, 3).map((n) => ({
    id: `notice-${n.id}`,
    tag: n.topic,
    cover: n.topic,
    title: n.title,
    imageUrl: n.imageUrl,
    // 당근 모임 글은 board 가 '당근·생활정보' 처럼 출처를 담고 있음
    meta: `${n.source === 'daangn' ? n.board : `원주시 ${n.board}`} · ${formatDay(n.date)}`,
    url: n.url,
    date: n.date,
  }));
  // 같은 날이면 순서를 지키는 안정 정렬이라 뉴스가 먼저 나옴
  return [...fromNews, ...fromNotices].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}
