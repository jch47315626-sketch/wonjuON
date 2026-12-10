import { useState } from 'react';

import type { News, TopNews } from '@/types';

import bundled from './news.json';
import { useSummaryDoc } from './summary-doc';

type NewsDoc = { fetchedAt: string; top: TopNews | null; items: News[] };

/** '오늘의 뉴스'로 보여 줄 수 있는 시간: 기사가 나온 지 36시간까지 */
const TOP_FRESH_HOURS = 36;

/**
 * 원주 뉴스 (열쇠 없는 RSS, 낮 동안 2시간마다 수집 → Firestore summaries/news).
 * news: 최근 기사 먼저, top: 그날 가장 알아야 할 뉴스 하나 (오래됐으면 null)
 */
export function useNews() {
  const [now] = useState(() => Date.now());
  const doc = useSummaryDoc<NewsDoc>('news', bundled as NewsDoc);
  const news = [...(doc.items ?? [])].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const top =
    doc.top && now - new Date(doc.top.publishedAt).getTime() <= TOP_FRESH_HOURS * 3600_000
      ? doc.top
      : null;
  return { news, top, fetchedAt: doc.fetchedAt };
}
