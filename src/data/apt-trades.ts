import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { getDb } from '@/lib/firebase';
import type { AptTrade } from '@/types';

import bundled from './apt-trades.json';

type State = { items: AptTrade[]; fetchedAt: string };

/**
 * 원주 아파트 매매 실거래가 (매일 수집, Firestore 문서 summaries/aptTrades 하나).
 * 거래가 많아 문서 하나에 묶어 두었고, 앱은 그 문서만 읽어요. 최근 계약 먼저.
 */
export function useAptTrades() {
  const [state, setState] = useState<State>({
    items: bundled.items as AptTrade[],
    fetchedAt: bundled.fetchedAt,
  });

  useEffect(() => {
    const db = getDb();
    if (!db) return;
    let cancelled = false;
    getDoc(doc(db, 'summaries', 'aptTrades'))
      .then((snap) => {
        const data = snap.data() as State | undefined;
        if (!cancelled && data?.items?.length) setState(data);
      })
      .catch((e) => console.warn('Firestore 에서 실거래가를 읽지 못했어요.', e));
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

/** 32500(만원) → "3억 2,500" */
export function formatPrice(manwon: number): string {
  const eok = Math.floor(manwon / 10000);
  const rest = manwon % 10000;
  if (eok === 0) return `${rest.toLocaleString('ko-KR')}만`;
  return rest === 0 ? `${eok}억` : `${eok}억 ${rest.toLocaleString('ko-KR')}`;
}

/** 전용면적 ㎡ → 평 (반올림) */
export const toPyeong = (m2: number) => Math.round(m2 / 3.3058);
