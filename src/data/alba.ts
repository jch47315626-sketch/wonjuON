import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { getDb } from '@/lib/firebase';
import type { AlbaPost } from '@/types';
import { todayIso } from '@/utils/date';

import bundled from './alba.json';

/** 2026년 최저시급 (원). 해마다 1월에 바꿔 주세요. */
export const MIN_WAGE = 10_320;
/** 마감일은 오늘부터 이 날짜 안에서만 고를 수 있어요 (오래된 공고가 쌓이지 않게) */
export const MAX_DAYS_OPEN = 30;

/**
 * 동네 알바 공고 (Firestore alba_posts 에서 status 가 open 인 것). 마감이 지난 건 빼고 최근 올린 순.
 * 앱에 들어 있는 예시 공고(sample)는 개발 중 화면 확인용이라 실제 앱에서는 숨김.
 */
export function useAlbaPosts() {
  const [items, setItems] = useState<AlbaPost[]>(
    (bundled.items as AlbaPost[]).filter((p) => !p.sample || __DEV__),
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const db = getDb();
    if (!db) return;
    let cancelled = false;
    getDocs(query(collection(db, 'alba_posts'), where('status', '==', 'open')))
      .then((snap) => {
        if (cancelled) return;
        const live = snap.docs.map((d) => {
          const x = d.data();
          const at = (x.createdAt as Timestamp | undefined)?.toDate?.();
          return { ...(x as AlbaPost), id: d.id, createdAt: at?.toISOString() };
        });
        setItems((prev) => [...live, ...prev.filter((p) => p.sample)]);
      })
      .catch((e) => console.warn('Firestore 에서 알바 공고를 읽지 못했어요.', e))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const today = todayIso();
  const posts = items
    .filter((p) => p.deadline >= today)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return { posts, loading: loading && !!getDb() };
}

export type AlbaInput = Omit<AlbaPost, 'id' | 'createdAt' | 'sample'>;

/** 올리기 전에 고칠 점. 없으면 null */
export function checkAlba(p: AlbaInput, today: string = todayIso()): string | null {
  if (!p.title.trim()) return '어떤 일인지 제목을 적어 주세요.';
  if (!p.store.trim()) return '가게 이름을 적어 주세요.';
  if (!p.dong.trim()) return '동네를 골라 주세요.';
  if (!p.pay || p.pay <= 0) return '급여를 숫자로 적어 주세요.';
  if (p.payType === '시급' && p.pay < MIN_WAGE)
    return `시급은 최저시급 ${MIN_WAGE.toLocaleString('ko-KR')}원 이상이어야 해요.`;
  if (!p.days.trim()) return '일하는 요일을 골라 주세요.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.deadline) || p.deadline < today) return '마감일을 골라 주세요.';
  if (!/^[\d-]{9,13}$/.test(p.phone.replace(/\s/g, ''))) return '연락받을 전화번호를 적어 주세요.';
  return null;
}

/** 사업자등록증에 적힌 정보. 국세청 진위확인에만 쓰고, 확인이 끝나면 지워요. */
export type BizInput = {
  /** 사업자등록번호 숫자 10자리 */
  bizNo: string;
  /** 대표자 성명 */
  owner: string;
  /** 개업연월일 YYYYMMDD */
  startDate: string;
};

/** 사업자등록번호 끝자리 검증 (국세청 규칙). "123-45-67890" 처럼 하이픈이 있어도 돼요 */
export function isValidBizNo(raw: string): boolean {
  const d = raw.replace(/[^0-9]/g, '');
  if (d.length !== 10) return false;
  const n = d.split('').map(Number);
  const w = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = w.reduce((acc, x, i) => acc + x * n[i], 0);
  sum += Math.floor((n[8] * 5) / 10);
  return (10 - (sum % 10)) % 10 === n[9];
}

/** 사업자 정보에서 고칠 점. 없으면 null */
export function checkBiz(b: BizInput, today: string = todayIso()): string | null {
  if (!isValidBizNo(b.bizNo)) return '사업자등록번호 10자리를 다시 확인해 주세요.';
  if (!b.owner.trim()) return '대표자 이름을 적어 주세요.';
  const s = b.startDate.replace(/[^0-9]/g, '');
  if (s.length !== 8 || s > today.replace(/-/g, '') || s < '19000101')
    return '개업일을 8자리 숫자로 적어 주세요. 예: 20200315';
  return null;
}

/**
 * 알바 공고 올리기. 처음엔 '확인 중'(pending)으로 저장되고,
 * 한 시간마다 도는 확인 작업(scripts/verify-alba.mjs)이 국세청 진위확인을 통과하면 목록에 올려요.
 * 사업자 정보는 공고와 따로(alba_biz) 저장해서 다른 사람에게 보이지 않아요.
 */
export async function submitAlbaPost(p: AlbaInput, biz: BizInput): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const post = doc(collection(db, 'alba_posts'));
  const batch = writeBatch(db);
  batch.set(post, {
    title: p.title.trim().slice(0, 40),
    store: p.store.trim().slice(0, 30),
    dong: p.dong.trim().slice(0, 10),
    payType: p.payType,
    pay: Math.round(p.pay),
    days: p.days.trim().slice(0, 30),
    hours: p.hours.trim().slice(0, 30),
    deadline: p.deadline,
    phone: p.phone.replace(/\s/g, '').slice(0, 20),
    intro: p.intro.trim().slice(0, 300),
    status: 'pending',
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'alba_biz', post.id), {
    bizNo: biz.bizNo.replace(/[^0-9]/g, ''),
    owner: biz.owner.trim().slice(0, 20),
    startDate: biz.startDate.replace(/[^0-9]/g, ''),
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}

/** 12000 → "12,000원" */
export const formatPay = (p: Pick<AlbaPost, 'payType' | 'pay'>) =>
  `${p.payType} ${p.pay.toLocaleString('ko-KR')}원`;

/** ISO 시각 → "방금 전", "3시간 전", "2일 전" */
export function timeAgo(iso?: string, now: number = Date.now()): string {
  if (!iso) return '';
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 60 / 24)}일 전`;
}

/** 올리기 화면에서 고르는 원주 읍·면·동 (사람 많은 곳 먼저) */
export const ALBA_DONGS = [
  '무실동',
  '단계동',
  '반곡동',
  '명륜동',
  '단구동',
  '우산동',
  '태장동',
  '일산동',
  '학성동',
  '중앙동',
  '원인동',
  '개운동',
  '행구동',
  '관설동',
  '봉산동',
  '가현동',
  '평원동',
  '문막읍',
  '지정면',
  '흥업면',
  '소초면',
  '호저면',
  '판부면',
  '부론면',
  '귀래면',
  '신림면',
] as const;
