import type { IconName } from '@/components/icon-paths';
import { createLocalStore } from '@/lib/local-store';

/**
 * 관심사: 처음 앱을 열 때 고르고, 고른 것을 홈 위쪽에 먼저 보여 줘요.
 * 나이·성별은 묻지 않아요. 고른 것은 휴대폰 안에만 저장해요 (서버로 보내지 않음).
 */
export const INTERESTS = [
  { id: 'food', label: '맛집', hint: '오늘의 원주 맛집', icon: 'utensils' },
  { id: 'events', label: '행사·축제', hint: '공연, 축제, 체험', icon: 'calendar-days' },
  { id: 'kids', label: '아이·가족', hint: '육아, 어린이 행사', icon: 'baby' },
  { id: 'jobs', label: '일자리·알바', hint: '마감 가까운 공고', icon: 'briefcase' },
  { id: 'mart', label: '마트 할인', hint: '이번 주 마트, 휴무일', icon: 'shopping-cart' },
  { id: 'health', label: '건강·병원', hint: '지금 문 연 약국·병원', icon: 'heart-pulse' },
  { id: 'support', label: '지원금·혜택', hint: '지원사업, 바우처', icon: 'hand-coins' },
  { id: 'realestate', label: '부동산', hint: '아파트 실거래가', icon: 'building-2' },
  { id: 'news', label: '동네 소식', hint: '원주 이슈, 시청 소식', icon: 'megaphone' },
] as const satisfies readonly { id: string; label: string; hint: string; icon: IconName }[];

export type InterestId = (typeof INTERESTS)[number]['id'];

type State = {
  /** 고르는 화면을 한 번 보여 줬는지 (골랐든 건너뛰었든) */
  asked: boolean;
  /** 고른 관심사, 고른 순서대로 */
  picks: InterestId[];
};

export const interestsStore = createLocalStore<State>('wonjuon.interests', {
  asked: false,
  picks: [],
});

export const useInterests = interestsStore.use;

/** 고른 순서는 지키되, 앱에서 없어진 관심사는 빼요 */
export function validPicks(picks: string[]): InterestId[] {
  const ids = new Set<string>(INTERESTS.map((i) => i.id));
  return picks.filter((p): p is InterestId => ids.has(p));
}

export function savePicks(picks: InterestId[]) {
  interestsStore.set({ asked: true, picks });
}

export function skipInterests() {
  interestsStore.set((s) => ({ ...s, asked: true }));
}

export function interestLabel(id: InterestId): string {
  return INTERESTS.find((i) => i.id === id)?.label ?? id;
}

/** 아이·가족 관심사에 맞는 글인지 (행사·시청 소식 제목으로 골라요) */
const KIDS_WORDS =
  /어린이|아이(?!디|콘|템|폰)|아동|유아|육아|보육|키즈|부모|출산|임신|임산부|신생아|청소년|초등|아이돌봄|가족센터|놀이터/;
export const isKidsText = (text: string) => KIDS_WORDS.test(text);
