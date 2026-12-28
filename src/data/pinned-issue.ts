import { useState } from 'react';

/** 홈 맨 위에 정해진 기간 동안 크게 걸어 두는 영상 하나 */
export type PinnedIssue = {
  /** 큰 글씨라 줄을 나눌 곳에 \n 을 넣어요 */
  title: string;
  /** 만든 곳. 예: "YTN 여기잇슈" */
  press: string;
  /** 올라온 날 "YYYY-MM-DD" */
  date: string;
  /** 영상 길이. 예: "6분 23초" */
  length: string;
  url: string;
  /** 영상 대표 사진. 없거나 못 불러오면 글만 크게 보여요. */
  imageUrl?: string;
  /** 보여 주는 첫날과 마지막 날 (한국 날짜, 마지막 날까지 보임) */
  from: string;
  until: string;
};

/**
 * 직접 고른 메인 이슈. 바꾸려면 여기만 고치면 되고, until 이 지나면 저절로 사라져요.
 * 뉴스 수집(summaries/news)이 덮어쓰지 않도록 앱 안에 따로 둬요.
 * 제목은 만든 곳의 원래 제목만 쓰고, 영상 속 사람에 대한 설명은 덧붙이지 않아요.
 */
const PINNED: PinnedIssue | null = {
  title: '지금 주차가 문제가\n아닙니다 3편',
  press: 'YTN 여기잇슈',
  date: '2026-12-28',
  length: '6분 23초',
  url: 'https://www.youtube.com/watch?v=8wOqkBCzTEI',
  imageUrl: 'https://i.ytimg.com/vi/8wOqkBCzTEI/maxresdefault.jpg',
  from: '2026-12-28',
  until: '2027-01-28',
};

/** 기기 시간대와 상관없이 한국 날짜 "YYYY-MM-DD" */
function koreaDay(ms: number): string {
  return new Date(ms + 9 * 3600_000).toISOString().slice(0, 10);
}

/** 지금 보여 줄 메인 이슈 (기간이 아니면 null) */
export function usePinnedIssue(): PinnedIssue | null {
  const [today] = useState(() => koreaDay(Date.now()));
  return PINNED && PINNED.from <= today && today <= PINNED.until ? PINNED : null;
}
