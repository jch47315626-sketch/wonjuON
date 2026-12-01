import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Platform } from 'react-native';

import { getDb } from '@/lib/firebase';
import type { Business } from '@/types';

/** 신고 사유. code 는 모아 볼 때 묶는 값, label 은 사람이 읽는 글. */
export const REPORT_REASONS = [
  { code: 'keyword_spam', label: '하는 일과 상관없는 키워드가 많아요' },
  { code: 'wrong_info', label: '주소·전화번호가 틀려요' },
  { code: 'closed', label: '문을 닫았어요' },
  { code: 'other', label: '기타' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['code'];

/**
 * 업체 신고를 Firestore reports 컬렉션에 남김. 앱은 쓰기만 하고 읽을 수 없음.
 * 운영자는 `npm run report:summary` 로 업체별로 묶어 봄.
 */
export async function submitReport(input: {
  business: Business;
  reason: ReportReason;
  memo: string;
  /** 신고할 때 검색하던 말 (엉뚱한 키워드로 나왔는지 보려고) */
  query: string;
}): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const { business, reason, memo, query } = input;
  const label = REPORT_REASONS.find((r) => r.code === reason)?.label ?? reason;
  await addDoc(collection(db, 'reports'), {
    businessId: business.id,
    businessName: business.name.slice(0, 60),
    reason,
    reasonLabel: label,
    memo: memo.trim().slice(0, 200),
    query: query.trim().slice(0, 50),
    keywords: business.keywords.slice(0, 20).map((k) => k.slice(0, 30)),
    platform: Platform.OS,
    status: 'new',
    createdAt: serverTimestamp(),
  });
}
