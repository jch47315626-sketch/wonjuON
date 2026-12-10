import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useEffect, useState } from 'react';

import { getDb, getPhotoStorage } from '@/lib/firebase';
import { addDaysIso, todayIso } from '@/utils/date';

/**
 * 동네 마트 사장님이 직접 올린 전단 (Firestore mart_flyers, 사진은 Storage mart_flyers/{id}/).
 * 올리면 바로 보이고(status open), 끝나는 날이 지나면 앱에서 자동으로 숨겨요.
 * 엉뚱한 글은 이용자가 신고하고, 신고가 3번 쌓이면 매일 아침 정리 작업(scripts/report-summary.mjs)이 내려요.
 * 대형마트 전단은 회사 저작물이라 긁어 오지 않아요 (마트 탭 '전단 찾아보기' 링크만).
 */
export type MartFlyer = {
  id: string;
  /** 마트 이름 (예: 무실 행복마트) */
  store: string;
  /** 읍·면·동 */
  dong: string;
  /** 마트 전화번호 (앱에 보이고, 누르면 전화) */
  phone: string;
  /** 할인 시작·끝 날 YYYY-MM-DD (끝나는 날까지 보여요) */
  start: string;
  end: string;
  /** 주요 할인 품목, 한 줄에 하나 (예: "계란 30구 5,980원") */
  items: string[];
  /** 전단 사진 주소 (1~4장) */
  photos: string[];
  createdAt?: string;
  /** 개발 중 화면 확인용 예시 (실제 앱에서는 숨김) */
  sample?: boolean;
};

export const MAX_FLYER_PHOTOS = 4;
export const MAX_FLYER_ITEMS = 10;
/** 할인 기간은 최대 이만큼 (오래된 전단이 남지 않게) */
export const MAX_FLYER_DAYS = 14;
/** 신고가 이만큼 쌓이면 내려요 (scripts/report-summary.mjs 와 같은 값) */
export const FLYER_HIDE_AT = 3;

/** 개발 중에만 보이는 예시 전단 */
const SAMPLES: MartFlyer[] = [
  {
    id: 'sample-1',
    store: '무실 행복마트',
    dong: '무실동',
    phone: '033-000-0000',
    start: addDaysIso(-1),
    end: addDaysIso(5),
    items: ['계란 30구 5,980원', '삼겹살 100g 1,690원', '서울우유 1L 2,280원', '신라면 5입 3,480원'],
    photos: [],
    sample: true,
  },
  {
    id: 'sample-2',
    store: '단계 싱싱마트',
    dong: '단계동',
    phone: '033-000-0001',
    start: addDaysIso(0),
    end: addDaysIso(2),
    items: ['딸기 500g 6,900원', '대파 한 단 1,980원'],
    photos: [],
    sample: true,
  },
];

let cache: Promise<MartFlyer[]> | null = null;

function loadFlyers(): Promise<MartFlyer[]> {
  const db = getDb();
  if (!db) return Promise.resolve([]);
  cache ??= getDocs(query(collection(db, 'mart_flyers'), where('status', '==', 'open')))
    .then((snap) =>
      snap.docs.map((d) => {
        const x = d.data();
        const at = (x.createdAt as Timestamp | undefined)?.toDate?.();
        return {
          id: d.id,
          store: String(x.store ?? ''),
          dong: String(x.dong ?? ''),
          phone: String(x.phone ?? ''),
          start: String(x.start ?? ''),
          end: String(x.end ?? ''),
          items: Array.isArray(x.items) ? x.items.map(String) : [],
          photos: Array.isArray(x.photos) ? x.photos.map(String) : [],
          createdAt: at?.toISOString(),
        } satisfies MartFlyer;
      }),
    )
    .catch((e) => {
      console.warn('마트 전단을 읽지 못했어요.', e);
      cache = null;
      return [];
    });
  return cache;
}

/** 지금 볼 수 있는 동네 마트 전단: 끝나는 날이 지난 건 빼고, 진행 중인 것 먼저 · 최근 올린 순 */
export function useMartFlyers() {
  const [live, setLive] = useState<MartFlyer[]>([]);
  const [loading, setLoading] = useState(!!getDb());
  useEffect(() => {
    let alive = true;
    loadFlyers().then((x) => {
      if (!alive) return;
      setLive(x);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);
  const today = todayIso();
  const flyers = visibleFlyers([...live, ...(__DEV__ ? SAMPLES : [])], today);
  return { flyers, loading };
}

/** 끝난 전단은 숨기고, 이미 시작한 것 먼저, 그다음 최근 올린 순 */
export function visibleFlyers(list: MartFlyer[], today: string = todayIso()): MartFlyer[] {
  return list
    .filter((f) => f.end >= today)
    .sort(
      (a, b) =>
        Number(b.start <= today) - Number(a.start <= today) ||
        (b.createdAt ?? b.start).localeCompare(a.createdAt ?? a.start),
    );
}

/** "12월 10일 ~ 12월 15일" 대신 짧게: 진행 중이면 "12월 15일까지", 시작 전이면 "12월 12일부터" */
export function flyerPeriodShort(f: Pick<MartFlyer, 'start' | 'end'>, today: string = todayIso()) {
  const md = (iso: string) => {
    const [, m, d] = iso.split('-').map(Number);
    return `${m}월 ${d}일`;
  };
  if (f.start > today) return `${md(f.start)}부터`;
  if (f.end === today) return '오늘까지';
  return `${md(f.end)}까지`;
}

export type FlyerInput = {
  store: string;
  dong: string;
  phone: string;
  start: string;
  end: string;
  /** 줄바꿈으로 나눈 품목 글 */
  itemsText: string;
  /** 줄인 사진 파일 주소들 (앱 안의 임시 파일) */
  photoUris: string[];
};

/** 품목 글을 한 줄씩 나눠요 (빈 줄 빼고 최대 10개, 한 줄 40자) */
export function splitItems(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim().replace(/^[-·•*]\s*/, ''))
    .filter(Boolean)
    .slice(0, MAX_FLYER_ITEMS)
    .map((s) => s.slice(0, 40));
}

/** 올리기 전에 고칠 점. 없으면 null */
export function checkFlyer(f: FlyerInput, today: string = todayIso()): string | null {
  if (f.photoUris.length === 0) return '전단 사진을 한 장 이상 골라 주세요.';
  if (!f.store.trim()) return '마트 이름을 적어 주세요.';
  if (!f.dong.trim()) return '동네를 골라 주세요.';
  if (!/^[\d-]{9,13}$/.test(f.phone.replace(/\s/g, ''))) return '마트 전화번호를 적어 주세요.';
  if (f.start < today) return '시작하는 날을 골라 주세요.';
  if (f.end < f.start) return '끝나는 날을 골라 주세요.';
  if (f.end > addDaysIso(MAX_FLYER_DAYS + 7)) return `할인 기간은 ${MAX_FLYER_DAYS}일까지예요.`;
  if (splitItems(f.itemsText).length === 0) return '주요 할인 품목을 한 개 이상 적어 주세요.';
  return null;
}

/** 사진을 저장소에 올리고 전단을 바로 보이게(open) 저장해요. 새 문서 id 를 돌려줘요. */
export async function submitMartFlyer(f: FlyerInput): Promise<string> {
  const db = getDb();
  const storage = getPhotoStorage();
  if (!db || !storage) throw new Error('Firebase 설정이 없어요.');
  const flyer = doc(collection(db, 'mart_flyers'));
  const photos: string[] = [];
  for (const uri of f.photoUris.slice(0, MAX_FLYER_PHOTOS)) {
    const blob = await (await fetch(uri)).blob();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
    const file = ref(storage, `mart_flyers/${flyer.id}/${name}`);
    await uploadBytes(file, blob, { contentType: 'image/jpeg' });
    photos.push(await getDownloadURL(file));
  }
  await setDoc(flyer, {
    store: f.store.trim().slice(0, 30),
    dong: f.dong.trim().slice(0, 10),
    phone: f.phone.replace(/\s/g, '').slice(0, 20),
    start: f.start,
    end: f.end,
    items: splitItems(f.itemsText),
    photos,
    status: 'open',
    createdAt: serverTimestamp(),
  });
  cache = null;
  return flyer.id;
}
