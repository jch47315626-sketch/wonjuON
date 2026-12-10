import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useMemo } from 'react';

import { getDb } from '@/lib/firebase';
import type { Business, BusinessCategory } from '@/types';
import { restaurantToBusiness } from '@/utils/business-search';

import bundled from './businesses.json';
import { GOOD_PRICE, goodPriceToBusiness } from './good-price';
import { useRestaurants } from './restaurants';
import { useCollection } from './use-collection';

/**
 * 검색할 수 있는 원주 업체 전부: 업체가 직접 등록한 곳(Firestore businesses) + 맛집 + 착한가격업소.
 * 앱에 들어 있는 예시 업체(sample)는 개발 중 화면 확인용이라 실제 앱에서는 숨김.
 */
export function useBusinesses() {
  const { items } = useCollection<Business>('businesses', bundled);
  const { restaurants } = useRestaurants();
  return useMemo(() => {
    const registered = items.filter((b) => !b.sample || __DEV__);
    return [
      ...registered,
      ...restaurants.map(restaurantToBusiness),
      ...GOOD_PRICE.map(goodPriceToBusiness),
    ];
  }, [items, restaurants]);
}

export type BusinessRequest = {
  name: string;
  category: BusinessCategory;
  keywords: string[];
  intro: string;
  dong: string;
  address: string;
  phone: string;
};

/**
 * 업체 등록 신청을 Firestore business_requests 에 남김.
 * 운영자가 확인한 뒤 businesses 에 올려야 검색에 나옴 (아무나 바로 올라가지 않게).
 */
export async function submitBusinessRequest(req: BusinessRequest): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  await addDoc(collection(db, 'business_requests'), {
    ...req,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
}
