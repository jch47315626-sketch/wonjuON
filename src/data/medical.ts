import { isHoliday } from '@/utils/holidays';
import { todayIso } from '@/utils/date';

import bundled from './medical.json';
import { useSummaryDoc } from './summary-doc';

export type MedicalKind = '약국' | '병원' | '응급실';

/** 약국·병의원·응급실 한 곳 (국립중앙의료원) */
export type MedicalPlace = {
  id: string;
  name: string;
  kind: MedicalKind;
  /** 의원, 병원, 종합병원, 한의원, 치과의원 … */
  type?: string;
  addr: string;
  tel?: string;
  erTel?: string;
  lat?: number;
  lng?: number;
  /** 0=월 … 6=일, 7=공휴일. "0900-1830", 쉬는 날은 "" */
  hours: string[];
  /** 진료과목 (병의원만). 예: ["내과", "가정의학과"] */
  depts?: string[];
  /** 피부과 전문의 수 (건강보험심사평가원). 정보가 없으면 undefined */
  dermSpecialists?: number;
};

/**
 * 화면의 진료과목 고르기 순서. 치과·한의원은 병원 종류(type)로 골라요.
 * '비만·체중 관리'는 병원이 직접 신청한 것(clinic_programs)으로 골라서 화면에서 따로 걸러요.
 * 수집 쪽 과목 이름(scripts/medical.mjs DEPTS)과 같아야 해요.
 */
export const DEPT_CHOICES = [
  '비만·체중 관리',
  '전체',
  '내과',
  '소아청소년과',
  '이비인후과',
  '피부과',
  '피부미용',
  '정형외과',
  '외과',
  '산부인과',
  '안과',
  '가정의학과',
  '비뇨의학과',
  '신경과',
  '정신건강의학과',
  '재활의학과',
  '마취통증의학과',
  '신경외과',
  '성형외과',
  '치과',
  '한의원',
] as const;
export type DeptChoice = (typeof DEPT_CHOICES)[number];

/** 이 병원이 고른 과목을 보는지 */
export function hasDept(p: MedicalPlace, d: DeptChoice): boolean {
  if (d === '전체' || d === '비만·체중 관리') return true;
  if (d === '치과') return /치과/.test(p.type ?? '');
  if (d === '한의원') return /한방|한의/.test(p.type ?? '');
  const derm = !!p.depts?.includes('피부과');
  // 피부과 = 피부과 전문의가 있는 곳 (전문의 정보가 아직 없으면 피부과 진료과목이 있는 곳 모두)
  if (d === '피부과') return derm && (p.dermSpecialists == null || p.dermSpecialists > 0);
  // 피부미용 = 진료과목엔 피부과가 있지만 피부과 전문의가 없는 곳 (시술 위주일 가능성이 큼)
  if (d === '피부미용') return derm && p.dermSpecialists === 0;
  return !!p.depts?.includes(d);
}

type Medical = {
  fetchedAt: string;
  pharmacies: MedicalPlace[];
  clinics: MedicalPlace[];
  ers: MedicalPlace[];
};

/** 원주 약국·병의원·응급실 (매일 새벽 수집, Firestore summaries/medical) */
export function useMedical(): Medical {
  return useSummaryDoc<Medical>('medical', bundled as Medical);
}

/** 오늘 쓰는 진료시간 칸: 공휴일이면 7, 아니면 월=0 … 일=6 */
function dayIndex(now: Date) {
  if (isHoliday(todayIso(now))) return 7;
  return (now.getDay() + 6) % 7;
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(2, 4));

/** "0900-1830" → "9:00~18:30" (24시 넘으면 다음 날 새벽) */
export function formatHours(range: string): string {
  if (!range) return '쉬는 날';
  const f = (h: string) => {
    const m = toMin(h);
    const hh = Math.floor(m / 60);
    const label = `${hh >= 24 ? `새벽 ${hh - 24}` : hh}:${String(m % 60).padStart(2, '0')}`;
    return label;
  };
  const [s, c] = range.split('-');
  return `${f(s)}~${f(c)}`;
}

/** 오늘 진료시간 문자열 ("" = 오늘 쉼) */
export function todayHours(p: MedicalPlace, now: Date = new Date()): string {
  return p.hours[dayIndex(now)] ?? '';
}

/**
 * 지금 문을 열었는지. 응급실은 늘 열려 있어요.
 * 마감이 시작보다 이르거나 24시를 넘으면 다음 날 새벽까지로 봐요. 전날 밤부터 이어지는 시간도 봐요.
 */
export function isOpenNow(p: MedicalPlace, now: Date = new Date()): boolean {
  if (p.kind === '응급실') return true;
  const cur = now.getHours() * 60 + now.getMinutes();
  const within = (range: string, offset: number) => {
    if (!range) return false;
    const [s, c] = range.split('-').map(toMin);
    const end = c <= s ? c + 1440 : c;
    const t = cur + offset;
    return t >= s && t < end;
  };
  const yesterday = new Date(now.getTime() - 86_400_000);
  return (
    within(p.hours[dayIndex(now)] ?? '', 0) || within(p.hours[dayIndex(yesterday)] ?? '', 1440)
  );
}

/** 문 닫기 1시간 안이면 "곧 닫아요" */
export function closingSoon(p: MedicalPlace, now: Date = new Date()): boolean {
  if (p.kind === '응급실' || !isOpenNow(p, now)) return false;
  return !isOpenNow(p, new Date(now.getTime() + 60 * 60_000));
}
