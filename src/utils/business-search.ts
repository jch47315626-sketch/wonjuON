import type { Business, Restaurant } from '@/types';

/** 주민들이 부르는 동네 이름 → 실제 읍·면·동 */
const AREA_ALIASES: Record<string, string[]> = {
  혁신도시: ['반곡동'],
  기업도시: ['지정면'],
  구도심: ['중앙동', '일산동', '학성동', '원인동', '개운동', '명륜동'],
  시내: ['중앙동', '일산동', '학성동', '원인동'],
};

/** 띄어쓰기·대소문자·기호를 없애서 "세탁기청소"와 "세탁기 청소"를 같게 봄 */
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[\s·.,/()\-_'"]+/g, '');
}

function haystack(b: Business): string {
  return normalize(
    [b.name, b.category, ...b.keywords, b.dong, b.address, b.intro ?? ''].join(' '),
  );
}

/**
 * 검색어의 모든 단어가 업체 정보(이름·업종·키워드·동네·주소·소개)에 들어 있으면 찾은 것.
 * 순위 점수는 매기지 않음: 찾은 업체는 모두 같은 자격이고, 순서는 사용자가 고른 정렬로만 정함.
 */
export function matchesQuery(b: Business, query: string): boolean {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  if (words.length === 0) return true;
  const text = haystack(b);
  const whole = normalize(query);
  // 붙여 쓴 검색어가 키워드 하나와 통째로 맞아도 찾은 것 ("세탁기청소" ↔ "세탁기 청소")
  if (b.keywords.some((k) => normalize(k).includes(whole))) return true;
  return words.every((w) => {
    if (text.includes(w)) return true;
    const areas = AREA_ALIASES[w];
    return areas ? areas.some((a) => b.dong === a || b.address.includes(a)) : false;
  });
}

/** 검색어와 맞는 키워드 (카드에서 진하게 보여줌) */
export function matchedKeywords(b: Business, query: string): Set<string> {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  const whole = normalize(query);
  return new Set(
    b.keywords.filter((k) => {
      const nk = normalize(k);
      return (whole && nk.includes(whole)) || words.some((w) => nk.includes(w));
    }),
  );
}

export type SortKey = '가까운 순' | '리뷰 많은 순' | '새로 생긴 곳';
export const SORT_KEYS: readonly SortKey[] = ['가까운 순', '리뷰 많은 순', '새로 생긴 곳'];

export type LatLng = { lat: number; lng: number };

/** 두 지점 사이 거리(km) */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** 업체 id 와 날짜로 정하는 "오늘의 순서" 값. 날마다 바뀌고, 같은 날엔 누구에게나 같음. */
function dailyRank(id: string, day: number): number {
  let h = 2166136261 ^ day;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function dayNumber(now: Date = new Date()): number {
  // 서울 시간 기준 날짜
  return Math.floor((now.getTime() + 9 * 3_600_000) / 86_400_000);
}

/**
 * 고른 정렬로 줄 세우기. 고정 순위·광고 순위는 없음.
 * 같은 값끼리(또는 위치를 모를 때)는 "오늘의 순서"로 매일 섞어 특정 업체가 늘 위에 있지 않게 함.
 */
export function sortBusinesses(
  list: Business[],
  key: SortKey,
  here: LatLng | null,
  now: Date = new Date(),
): Business[] {
  const day = dayNumber(now);
  const shuffle = (a: Business, b: Business) => dailyRank(a.id, day) - dailyRank(b.id, day);
  const dist = (b: Business) =>
    here && b.lat != null && b.lng != null ? distanceKm(here, { lat: b.lat, lng: b.lng }) : Infinity;

  const cmp: (a: Business, b: Business) => number =
    key === '가까운 순'
      ? here
        ? (a, b) => dist(a) - dist(b) || shuffle(a, b)
        : shuffle
      : key === '리뷰 많은 순'
        ? (a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || shuffle(a, b)
        : (a, b) => (b.registeredAt ?? '').localeCompare(a.registeredAt ?? '') || shuffle(a, b);

  return [...list].sort(cmp);
}

/** 맛집 정보를 업체 검색에서 함께 찾을 수 있게 바꿈 (메뉴가 키워드가 됨) */
export function restaurantToBusiness(r: Restaurant): Business {
  const menus = (r.menus ?? '')
    .split(/[/,]/)
    .map((m) => m.replace(/\s*등$/, '').trim())
    .filter(Boolean);
  const keywords = [r.category, r.mainMenu, ...menus].filter((k): k is string => !!k);
  return {
    id: r.id,
    name: r.name,
    category: r.category === '카페·찻집' ? '카페' : '음식점',
    keywords: [...new Set(keywords)],
    dong: r.dong,
    address: r.address,
    phone: r.phone,
    hours: r.hours,
    imageUrl: r.imageUrl,
    lat: r.lat,
    lng: r.lng,
    source: r.source,
  };
}
