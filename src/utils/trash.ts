import { isHoliday } from '@/utils/holidays';
import { addDaysIso, todayIso } from '@/utils/date';

/**
 * 원주시 생활쓰레기·음식물·재활용 배출 안내.
 * 출처: 원주시청 '폐기물 배출요령'(자원순환과, 2026.03.17 수정) https://www.wonju.go.kr/www/contents.do?key=543
 *       공공데이터포털 전국생활쓰레기배출정보 표준데이터 (원주시)
 *  - 배출 시간: 수거일 전날 해가 진 뒤(저녁 7시쯤) ~ 수거일 새벽 6시, 내 집(상가) 앞
 *  - 내놓으면 안 되는 때: 평일 낮, 토요일 아침 6시 ~ 일요일 해 질 때까지
 *  - 수거하지 않는 날: 일요일, 공휴일 → 그 전날 밤에는 내놓지 않아요
 *  - 재활용은 요일별·품목별로 따로 걷어요 (아래 RECYCLE_DAYS)
 */
export const TRASH_RULE = {
  from: '저녁 7시',
  until: '다음 날 아침 6시',
  place: '집 앞',
  tel: '033-737-3082',
};

/** 우리 집이 어느 수거 구역인지 (재활용 요일이 달라요) */
export type TrashArea = '동지역' | '읍면지역';
export const TRASH_AREAS: readonly TrashArea[] = ['동지역', '읍면지역'];
export const TRASH_AREA_HELP: Record<TrashArea, string> = {
  동지역: '원주 시내 동 지역, 문막읍 시내, 지정면 기업도시 상가',
  읍면지역: '그 밖의 읍·면 (흥업·판부·소초·호저·신림·귀래·부론 등)',
};

/** 재활용 묶음 */
export const RECYCLE_PAPER = '종이류·종이팩·스티로폼';
export const RECYCLE_PLASTIC = '투명페트병·플라스틱·캔·고철·유리병·비닐';
export const RECYCLE_ALL = '재활용 전부';

/**
 * 수거하는 요일(0=일 … 6=토) → 그날 걷는 재활용.
 * 내놓는 건 그 전날 밤이에요. (예: 목요일 수거 → 수요일 밤에 내놓기)
 */
export const RECYCLE_DAYS: Record<TrashArea, Partial<Record<number, string>>> = {
  동지역: { 1: RECYCLE_PAPER, 4: RECYCLE_PAPER, 2: RECYCLE_PLASTIC, 5: RECYCLE_PLASTIC },
  읍면지역: { 3: RECYCLE_ALL, 6: RECYCLE_ALL },
};

/** 종류별 민원 콜센터 (원주시청 안내) */
export const TRASH_CALLS = [
  { label: '종량제(일반) 쓰레기', tel: '1800-9611' },
  { label: '재활용', tel: '1800-9612' },
  { label: '음식물', tel: '1800-9613' },
  { label: '대형폐기물 수거', tel: '1800-9614' },
  { label: '대형 폐가전 무료 수거', tel: '1599-0903' },
];

export const BIG_WASTE_URL = 'https://www.wonju.go.kr/bigclean/';
export const TRASH_GUIDE_URL = 'https://www.wonju.go.kr/www/contents.do?key=543';

const nextDay = (date: Date) => {
  const d = new Date(date);
  d.setDate(d.getDate() + 1);
  return d;
};

/** 그 날 밤에 쓰레기를 내놓아도 되는지 (다음 날 수거가 있는지) */
export function canPutOutTonight(date: Date = new Date()): boolean {
  const tomorrow = nextDay(date);
  return tomorrow.getDay() !== 0 && !isHoliday(todayIso(tomorrow));
}

/** 그 날 밤에 같이 내놓을 수 있는 재활용 (없으면 null) */
export function recycleTonight(area: TrashArea, date: Date = new Date()): string | null {
  if (!canPutOutTonight(date)) return null;
  return RECYCLE_DAYS[area][nextDay(date).getDay()] ?? null;
}

/** 홈 '오늘의 원주'에 쓰는 한 줄 */
export function trashToday(
  now: Date = new Date(),
  area: TrashArea = '동지역',
): { ok: boolean; text: string } {
  if (!canPutOutTonight(now)) {
    const why = nextDay(now).getDay() === 0 ? '내일은 일요일' : '내일은 공휴일';
    return { ok: false, text: `오늘 밤엔 내놓지 마세요 (${why}이라 수거 없음)` };
  }
  const recycle = recycleTonight(area, now);
  return {
    ok: true,
    text: recycle
      ? `오늘 ${TRASH_RULE.from}부터 · 재활용은 ${recycle === RECYCLE_ALL ? '전부' : shortRecycle(recycle)}`
      : `오늘 ${TRASH_RULE.from}부터 · 재활용은 쉬는 날`,
  };
}

/** 한 줄에 들어가게 짧게 */
function shortRecycle(r: string): string {
  return r === RECYCLE_PAPER ? '종이·스티로폼' : '플라스틱·캔·병·비닐';
}

/** 오늘부터 7일 동안, 날마다 밤에 내놓을 수 있는 것 (쓰레기 안내 화면의 '이번 주') */
export function weekPlan(
  area: TrashArea,
  now: Date = new Date(),
): { iso: string; date: Date; ok: boolean; recycle: string | null }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysIso(i, now);
    const date = new Date(`${iso}T12:00:00`);
    return { iso, date, ok: canPutOutTonight(date), recycle: recycleTonight(area, date) };
  });
}

/** 앞으로 n일 중 쓰레기를 내놓을 수 있는 날 "YYYY-MM-DD" (알림 예약용) */
export function nextPutOutDays(n: number, now: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const iso = addDaysIso(i, now);
    if (canPutOutTonight(new Date(`${iso}T12:00:00`))) out.push(iso);
  }
  return out;
}
