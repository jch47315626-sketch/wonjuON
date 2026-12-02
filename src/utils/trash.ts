import { isHoliday } from '@/utils/holidays';
import { addDaysIso, todayIso } from '@/utils/date';

/**
 * 원주시 생활쓰레기·음식물·재활용 배출 안내 (동지역·읍면지역 같음).
 * 출처: 공공데이터포털 전국생활쓰레기배출정보 표준데이터 (원주시 자원순환과 033-737-3082)
 *  - 배출 시간: 저녁 7시 ~ 다음 날 아침 6시, 집 앞
 *  - 수거하지 않는 날: 일요일, 공휴일 → 그 전날 밤에는 내놓지 않아요
 */
export const TRASH_RULE = {
  from: '저녁 7시',
  until: '다음 날 아침 6시',
  place: '집 앞',
  tel: '033-737-3082',
};

/** 그 날 밤에 쓰레기를 내놓아도 되는지 (다음 날 수거가 있는지) */
export function canPutOutTonight(date: Date = new Date()): boolean {
  const tomorrow = new Date(date);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.getDay() !== 0 && !isHoliday(todayIso(tomorrow));
}

/** 홈 '오늘의 원주'에 쓰는 한 줄 */
export function trashToday(now: Date = new Date()): { ok: boolean; text: string } {
  if (!canPutOutTonight(now)) {
    const why =
      new Date(now.getTime() + 86_400_000).getDay() === 0 ? '내일은 일요일' : '내일은 공휴일';
    return { ok: false, text: `오늘 밤엔 내놓지 마세요 (${why}이라 수거 없음)` };
  }
  return { ok: true, text: `오늘 ${TRASH_RULE.from}부터 내놓을 수 있어요` };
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
