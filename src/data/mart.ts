import { todayIso } from '@/utils/date';

import bundled from './mart.json';
import { useSummaryDoc } from './summary-doc';

/** 필터 칩과 같은 마트 묶음 (scripts/mart.mjs chainOf 와 같게) */
export const MART_CHAINS = ['이마트', '홈플러스', '롯데마트', '하나로마트', '동네마트'] as const;
export type MartChain = (typeof MART_CHAINS)[number];

export type MartStore = { id: string; name: string; addr: string; chain: MartChain };

/** 원주 매장 한 곳의 할인·1+1 상품 하나 (한국소비자원 참가격) */
export type MartDeal = {
  id: string;
  storeId: string;
  name: string;
  /** 조사한 판매 가격 (원) */
  price: number;
  kind: '할인' | '1+1';
  /** 할인 기간 YYYY-MM-DD (없을 수 있음) */
  start?: string;
  end?: string;
  /** 같은 상품의 다른 원주 매장 최저가 */
  others?: number;
};

type Mart = {
  fetchedAt: string;
  source: string;
  /** 참가격 조사일 (금요일) YYYY-MM-DD */
  inspectDay: string;
  stores: MartStore[];
  deals: MartDeal[];
  /** 앱에 들어 있는 화면 확인용 예시 (개발 중에만 보임) */
  sample?: boolean;
};

const empty: Mart = { fetchedAt: '', source: '', inspectDay: '', stores: [], deals: [] };
const start = (bundled as Mart).sample && !__DEV__ ? empty : (bundled as Mart);

/** 원주 마트 할인·1+1 (매일 아침 확인, Firestore summaries/mart). 할인 기간이 지난 건 빼요. */
export function useMart() {
  const mart = useSummaryDoc<Mart>('mart', start);
  const today = todayIso();
  const stores = new Map(mart.stores.map((s) => [s.id, s]));
  const deals = mart.deals.filter((d) => !d.end || d.end >= today);
  return { ...mart, deals, storeOf: (d: MartDeal) => stores.get(d.storeId) };
}

/**
 * 할인 가격이 하나라도 있는지. 없으면 '마트할인' 대신 '마트'(쉬는 날·전단·지도)로 보여 줘서
 * 빈 '할인 정보 준비 중' 화면을 내세우지 않아요. 가격이 들어오면 저절로 '마트할인'으로 돌아와요.
 */
export function useMartLabel(): { hasDeals: boolean; label: '마트할인' | '마트' } {
  const hasDeals = useMart().deals.length > 0;
  return { hasDeals, label: hasDeals ? '마트할인' : '마트' };
}

/** 1+1 은 한 개 값으로 쳐서 다른 마트 최저가보다 몇 % 싼지. 비교할 게 없으면 null */
export function percentOff(d: MartDeal): number | null {
  if (!d.others) return null;
  const unit = d.kind === '1+1' ? d.price / 2 : d.price;
  const p = Math.round(((d.others - unit) / d.others) * 100);
  return p > 0 ? p : null;
}

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/**
 * 마트 전단은 마트 회사의 저작물이고 사이트가 자동 수집을 막고 있어서, 가져오지 않고 찾아보기로 연결해요.
 * 네이버 검색 결과 맨 위에 각 매장의 공식 소식·전단이 나와요.
 */
export const FLYER_LINKS: { chain: MartChain; label: string; url: string }[] = [
  ['이마트', '이마트 원주점'],
  ['홈플러스', '홈플러스 원주점'],
  ['롯데마트', '롯데마트 원주점'],
  ['하나로마트', '원주 하나로마트'],
].map(([chain, label]) => ({
  chain: chain as MartChain,
  label,
  url: `https://m.search.naver.com/search.naver?query=${encodeURIComponent(`${label} 전단`)}`,
}));

/** 마트 검색창 아래 눌러 보는 예시 품목 */
export const MART_SUGGESTIONS = ['우유', '계란', '라면', '두부', '참치'];

/** 띄어쓰기·대소문자를 없애서 "서울 우유"와 "서울우유"를 같게 봄 */
const flat = (s: string) => s.toLowerCase().replace(/[\s·.,/()\-_'"]+/g, '');

/** 검색어의 모든 단어가 상품 이름이나 마트 이름에 들어 있으면 찾은 것 ("우유", "이마트 라면") */
export function matchesDeal(d: MartDeal, store: string, query: string): boolean {
  const words = query.split(/\s+/).map(flat).filter(Boolean);
  if (words.length === 0) return true;
  const hay = flat(`${d.name} ${store}`);
  return words.every((w) => hay.includes(w));
}
