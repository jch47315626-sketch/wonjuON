import type { CoverKind } from '@/components/cover-art';
import type { Notice } from '@/types';
import { formatDay } from '@/utils/date';

/** 홈 '지금 원주 이슈' 카드 한 장 (시청·당근 모임 소식) */
export type Issue = {
  id: string;
  tag: string;
  /** 사진 대신 쓸 분류 그림 */
  cover: CoverKind;
  /** 글에 붙은 사진 (당근 글에서 옴) */
  imageUrl?: string;
  title: string;
  /** 예: "원주시 새소식 · 11월 22일" */
  meta: string;
  url: string;
  date: string;
};

/**
 * 원주시청 게시판·당근 모임 소식 중 최근 것부터 고릅니다.
 * (네이버 뉴스는 쓰지 않기로 함, 2026-12-10)
 */
export function pickIssues(notices: Notice[], limit = 8): Issue[] {
  return notices
    .map((n) => ({
      id: `notice-${n.id}`,
      tag: n.topic,
      cover: n.topic,
      title: n.title,
      imageUrl: n.imageUrl,
      // 당근 모임 글은 board 가 '당근·생활정보' 처럼 출처를 담고 있음
      meta: `${n.source === 'daangn' ? n.board : `원주시 ${n.board}`} · ${formatDay(n.date)}`,
      url: n.url,
      date: n.date,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}
