import type { MartChain } from './mart';

/**
 * 원주 큰 마트 안내 (마트 탭 맨 위, 홈 '이번 주 마트').
 *
 * 쉬는 날: 원주시는 2015년부터 대형마트 의무휴업일을 매달 둘째·넷째 '수요일'로 정해 두었어요
 * (G1 2018-10-18 '현행대로 유지' 보도, 원주시 고시 2026-44 설 대체 지정). 명절이 든 달에는
 * 시청 고시로 하루씩 옮겨질 때가 있어 SWAPS 에 적어 주세요 (해마다 1월·9월 원주시 고시 확인).
 * 하나로마트는 매장마다 달라요 (원예농협 하나로마트는 둘째·넷째 일요일).
 */
export type MartGuide = {
  chain: MartChain;
  name: string;
  /** 둘째·넷째 수요일 의무휴업이면 true */
  holidayRule: boolean;
  /** 쉬는 날 대신 보여 줄 말 */
  note?: string;
};

export const MART_GUIDE: MartGuide[] = [
  { chain: '이마트', name: '이마트 원주점', holidayRule: true },
  { chain: '롯데마트', name: '롯데마트 원주점', holidayRule: true },
  { chain: '홈플러스', name: '홈플러스 원주점', holidayRule: true },
  {
    chain: '하나로마트',
    name: '원주 하나로마트',
    holidayRule: false,
    note: '쉬는 날이 매장마다 달라요 (매장 공지 확인)',
  },
];

/** 시청 고시로 옮겨진 쉬는 날: { 원래 날: 바뀐 날 } (YYYY-MM-DD) */
const SWAPS: Record<string, string> = {};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 그날이 둘째·넷째 수요일인가요 */
function isSecondOrFourthWednesday(d: Date): boolean {
  if (d.getDay() !== 3) return false;
  const nth = Math.ceil(d.getDate() / 7);
  return nth === 2 || nth === 4;
}

/** 대형마트 의무휴업일인가요 (고시로 옮긴 날 반영) */
export function isMartHoliday(d: Date): boolean {
  const day = iso(d);
  if (Object.values(SWAPS).includes(day)) return true;
  if (SWAPS[day]) return false;
  return isSecondOrFourthWednesday(d);
}

/** from 날부터(그날 포함) 가장 가까운 의무휴업일 */
export function nextMartHoliday(from: Date): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < 70; i++) {
    if (isMartHoliday(d)) return d;
    d.setDate(d.getDate() + 1);
  }
  return d;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** "12월 13일(일)" */
export const dayLabel = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAYS[d.getDay()]})`;

/** 오늘로부터 며칠 뒤인지 (0 = 오늘) */
export const daysFrom = (from: Date, to: Date) =>
  Math.round(
    (new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime() -
      new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()) /
      86_400_000,
  );

/** 마트 한 곳의 오늘 상태와 다음 쉬는 날 */
export function martStatus(g: MartGuide, today: Date) {
  if (!g.holidayRule) return { closedToday: false, next: null as Date | null };
  const next = nextMartHoliday(today);
  return { closedToday: daysFrom(today, next) === 0, next };
}

/** 카카오맵에서 매장 찾기 (위치·전화·영업시간은 지도에서 봐요) */
export const mapUrl = (name: string) =>
  `https://map.kakao.com/link/search/${encodeURIComponent(name)}`;
