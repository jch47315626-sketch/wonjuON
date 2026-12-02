import bundled from './today.json';
import { useSummaryDoc } from './summary-doc';

export type Weather = {
  temp: number | null;
  min: number | null;
  max: number | null;
  /** 맑음, 구름많음, 흐림, 비, 눈 … */
  sky: string;
  /** 오늘 남은 시간 중 가장 높은 강수확률 % */
  pop: number | null;
};

export type Air = {
  pm10: number | null;
  pm25: number | null;
  /** 좋음·보통·나쁨·매우나쁨 (미세먼지·초미세먼지 중 나쁜 쪽) */
  grade: string | null;
  forecast: string | null;
  time: string | null;
};

export type ErBeds = { id: string; name: string; tel?: string; beds: number | null; at?: string };

export type Today = {
  fetchedAt: string;
  weather: Weather | null;
  air: Air | null;
  er: ErBeds[];
};

/** 홈 '오늘의 원주': 날씨·미세먼지·응급실 빈 침대 (매시간 수집, Firestore summaries/today) */
export function useToday(): Today {
  return useSummaryDoc<Today>('today', bundled as Today);
}

/** 수집한 지 3시간이 넘은 값은 보여 주지 않아요 (오래된 날씨가 '지금'처럼 보이지 않게) */
export function isFresh(fetchedAt: string, hours = 3) {
  return !!fetchedAt && Date.now() - Date.parse(fetchedAt) < hours * 3600_000;
}
