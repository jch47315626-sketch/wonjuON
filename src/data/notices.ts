import type { Notice } from '@/types';

import bundled from './notices.json';
import { useCollection } from './use-collection';

/** sourceId 가 숫자(시청 게시판 글번호)와 글자(당근 글 주소)가 섞여 있어 둘 다 안전하게 비교합니다. */
function numericSourceId(id?: string) {
  return id && /^\d+$/.test(id) ? Number(id) : NaN;
}

function bySourceIdDesc(a: Notice, b: Notice) {
  const an = numericSourceId(a.sourceId);
  const bn = numericSourceId(b.sourceId);
  if (Number.isFinite(an) && Number.isFinite(bn)) return bn - an;
  return (b.sourceId ?? '').localeCompare(a.sourceId ?? '');
}

/** 원주 소식 (시청 게시판 + 당근 모임, 하루 몇 번 수집, Firestore notices 컬렉션). 최근 글 먼저. */
export function useNotices() {
  const { items, fetchedAt, origin } = useCollection<Notice>('notices', bundled);
  const notices = [...items].sort((a, b) => b.date.localeCompare(a.date) || bySourceIdDesc(a, b));
  return { notices, fetchedAt, origin };
}
