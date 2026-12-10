import type { Business, BusinessCategory } from '@/types';

import bundled from './good-price.json';

/** 착한가격업소 한 곳 (시·군이 지정한, 값이 착한 동네 가게) */
export type GoodPrice = {
  id: string;
  name: string;
  /** 원래 업종 (한식, 중식, 미용업 …) */
  kind: string;
  category: BusinessCategory;
  dong: string;
  address: string;
  menus: { name: string; price: number }[];
};

type GoodPriceData = { source: string; asOf: string; items: GoodPrice[] };
const data = bundled as GoodPriceData;

/**
 * 원주 착한가격업소 (행정안전부, 분기마다 갱신). 앱에 들어 있는 목록이에요.
 * 새 목록으로 바꾸려면 scripts/good-price.mjs 를 보세요.
 */
export const GOOD_PRICE = data.items;
export const GOOD_PRICE_SOURCE = `${data.source}${data.asOf ? ` (${data.asOf.replace(/-/g, '.')} 기준)` : ''}`;

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** "짜장면 5,000원 · 짬뽕 7,000원" */
export const menuLine = (g: GoodPrice, max = 3) =>
  g.menus
    .slice(0, max)
    .map((m) => `${m.name} ${won(m.price)}`)
    .join(' · ');

/** 보여 줄 업종 이름 ('기타요식업'·'기타비요식업'은 앱 분류로) */
export const kindLabel = (g: GoodPrice) => (/기타/.test(g.kind) ? g.category : g.kind);

/** 업체찾기에서 함께 찾을 수 있게 바꿔요 (메뉴 이름이 키워드가 돼요) */
export function goodPriceToBusiness(g: GoodPrice): Business {
  const menus = g.menus.flatMap((m) =>
    m.name
      .split('/')
      .map((x) => x.replace(/\(.*?\)/g, '').trim())
      .filter(Boolean),
  );
  return {
    id: g.id,
    name: g.name,
    category: g.category,
    keywords: [...new Set(['착한가격', kindLabel(g), ...menus])],
    intro: menuLine(g) || undefined,
    dong: g.dong,
    address: g.address,
    source: GOOD_PRICE_SOURCE,
  };
}

/** 착한가격 식당·카페만 (맛집 화면용) */
export const GOOD_PRICE_FOOD = GOOD_PRICE.filter(
  (g) => g.category === '음식점' || g.category === '카페',
);
