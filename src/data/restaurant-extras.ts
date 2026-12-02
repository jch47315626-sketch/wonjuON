import { addDoc, collection, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useEffect, useState } from 'react';

import { getDb, getPhotoStorage } from '@/lib/firebase';

/**
 * 사장님이 직접 올린 맛집 사진·메뉴·영상 (Firestore restaurant_extras).
 * 올리면 pending 으로 들어가고, 운영자가 가게 전화번호로 확인한 뒤 콘솔에서 status 를 open 으로 바꾸면 보여요.
 */
export type RestaurantExtra = {
  id: string;
  /** 맛집 id (예: tour-123456) */
  restaurantId: string;
  /** 사진 주소 (최대 5장) */
  photos: string[];
  /** 메뉴와 가격 (자유롭게 쓴 글) */
  menus?: string;
  /** 유튜브 영상 주소 */
  video?: string;
};

export const MAX_OWNER_PHOTOS = 5;

let cache: Promise<RestaurantExtra[]> | null = null;

function loadExtras(): Promise<RestaurantExtra[]> {
  const db = getDb();
  if (!db) return Promise.resolve([]);
  cache ??= getDocs(query(collection(db, 'restaurant_extras'), where('status', '==', 'open')))
    .then((snap) =>
      snap.docs.map((d) => ({ ...(d.data() as Omit<RestaurantExtra, 'id'>), id: d.id })),
    )
    .catch((e) => {
      console.warn('사장님이 올린 맛집 정보를 읽지 못했어요.', e);
      cache = null;
      return [];
    });
  return cache;
}

/** 운영자가 확인한 사장님 정보. 같은 가게에 여러 번 올렸으면 모두 합쳐요 (나중 것 우선). */
export function useRestaurantExtra(restaurantId: string): RestaurantExtra | undefined {
  const [extras, setExtras] = useState<RestaurantExtra[]>([]);
  useEffect(() => {
    let alive = true;
    loadExtras().then((x) => alive && setExtras(x));
    return () => {
      alive = false;
    };
  }, []);
  const mine = extras.filter((e) => e.restaurantId === restaurantId);
  if (mine.length === 0) return undefined;
  return mine.reduce((acc, e) => ({
    ...acc,
    photos: [...e.photos, ...acc.photos].slice(0, MAX_OWNER_PHOTOS * 2),
    menus: e.menus ?? acc.menus,
    video: e.video ?? acc.video,
  }));
}

/** 유튜브 주소만 받아요 (다른 사이트 주소는 막음) */
export function isYoutubeUrl(s: string) {
  return /^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[\w-]+/.test(
    s.trim(),
  );
}

export type RestaurantExtraRequest = {
  restaurantId: string;
  /** 가게 이름 (운영자가 알아보기 쉽게) */
  name: string;
  /** 줄인 사진 파일 주소들 (앱 안의 임시 파일) */
  photoUris: string[];
  menus?: string;
  video?: string;
  /** 확인 전화 받을 연락처 (앱에 보이지 않음) */
  contact: string;
};

/** 사진을 저장소에 올리고, 확인 대기(pending)로 신청해요. */
export async function submitRestaurantExtra(req: RestaurantExtraRequest): Promise<void> {
  const db = getDb();
  const storage = getPhotoStorage();
  if (!db || !storage) throw new Error('Firebase 설정이 없어요.');
  const photos: string[] = [];
  for (const uri of req.photoUris.slice(0, MAX_OWNER_PHOTOS)) {
    const blob = await (await fetch(uri)).blob();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
    const file = ref(storage, `restaurant_uploads/${req.restaurantId}/${name}`);
    await uploadBytes(file, blob, { contentType: 'image/jpeg' });
    photos.push(await getDownloadURL(file));
  }
  await addDoc(collection(db, 'restaurant_extras'), {
    restaurantId: req.restaurantId,
    name: req.name,
    photos,
    ...(req.menus ? { menus: req.menus } : {}),
    ...(req.video ? { video: req.video.trim() } : {}),
    contact: req.contact,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
}
