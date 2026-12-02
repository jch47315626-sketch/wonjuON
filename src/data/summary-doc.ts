import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { getDb } from '@/lib/firebase';

/**
 * Firestore summaries/{name} 문서 하나를 읽어요. 처음엔 앱에 들어 있는 값(bundled)을 보여 주고,
 * 문서를 받으면 바꿔요. 인터넷이 안 되면 bundled 를 그대로 써요.
 */
export function useSummaryDoc<T extends { fetchedAt: string }>(name: string, bundled: T): T {
  const [state, setState] = useState<T>(bundled);
  useEffect(() => {
    const db = getDb();
    if (!db) return;
    let cancelled = false;
    getDoc(doc(db, 'summaries', name))
      .then((snap) => {
        const data = snap.data() as T | undefined;
        if (!cancelled && data?.fetchedAt) setState({ ...bundled, ...data });
      })
      .catch((e) => console.warn(`Firestore 에서 summaries/${name} 을(를) 읽지 못했어요.`, e));
    return () => {
      cancelled = true;
    };
  }, [name, bundled]);
  return state;
}
