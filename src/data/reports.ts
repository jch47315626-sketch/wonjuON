import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Platform } from 'react-native';

import { getDb } from '@/lib/firebase';

/** 신고 사유. code 는 모아 볼 때 묶는 값, label 은 사람이 읽는 글. */
export const REPORT_REASONS = [
  { code: 'keyword_spam', label: '하는 일과 상관없는 키워드가 많아요' },
  { code: 'wrong_info', label: '주소·전화번호가 틀려요' },
  { code: 'closed', label: '문을 닫았어요' },
  { code: 'other', label: '기타' },
] as const;
/** 동네 알바 공고 신고 사유 */
export const ALBA_REPORT_REASONS = [
  { code: 'fake_job', label: '가짜·사기 같은 공고예요' },
  { code: 'bad_pay', label: '최저시급보다 적거나 조건이 이상해요' },
  { code: 'closed', label: '이미 사람을 구했어요' },
  { code: 'other', label: '기타' },
] as const;

/** 동네 마트 전단 신고 사유 */
export const FLYER_REPORT_REASONS = [
  { code: 'not_flyer', label: '전단이 아니거나 엉뚱한 광고예요' },
  { code: 'wrong_info', label: '가격·기간이 실제와 달라요' },
  { code: 'closed', label: '문을 닫은 마트예요' },
  { code: 'other', label: '기타' },
] as const;

export type ReportReason =
  | (typeof REPORT_REASONS)[number]['code']
  | (typeof ALBA_REPORT_REASONS)[number]['code']
  | (typeof FLYER_REPORT_REASONS)[number]['code'];
export type ReportReasonOption = { code: ReportReason; label: string };

/** 신고 대상: 업체, 알바 공고("alba:문서id") 또는 마트 전단("flyer:문서id") */
export type ReportTarget = { id: string; name: string; keywords?: string[] };

/**
 * 업체·알바 공고 신고를 Firestore reports 컬렉션에 남김. 앱은 쓰기만 하고 읽을 수 없음.
 * 운영자는 `npm run report:summary` 로 업체별로 묶어 봄.
 */
export async function submitReport(input: {
  target: ReportTarget;
  reason: ReportReason;
  reasons?: readonly ReportReasonOption[];
  memo: string;
  /** 신고할 때 검색하던 말 (엉뚱한 키워드로 나왔는지 보려고) */
  query: string;
}): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const { target, reason, memo, query, reasons = REPORT_REASONS } = input;
  const label = reasons.find((r) => r.code === reason)?.label ?? reason;
  await addDoc(collection(db, 'reports'), {
    businessId: target.id,
    businessName: target.name.slice(0, 60),
    reason,
    reasonLabel: label,
    memo: memo.trim().slice(0, 200),
    query: query.trim().slice(0, 50),
    keywords: (target.keywords ?? []).slice(0, 20).map((k) => k.slice(0, 30)),
    platform: Platform.OS,
    status: 'new',
    createdAt: serverTimestamp(),
  });
}
