import bundled from './bus-stops.json';
import { useSummaryDoc } from './summary-doc';

/** 원주 시내버스 정류장 하나 (국토교통부 TAGO) */
export type BusStop = { id: string; name: string; no?: string; lat: number; lng: number };

type BusStops = { fetchedAt: string; source: string; cityCode: string; stops: BusStop[] };

/** 원주 정류장 목록 (매주 수집, Firestore summaries/busStops) */
export function useBusStops() {
  return useSummaryDoc<BusStops>('busStops', bundled as BusStops);
}

/**
 * 버스 도착 정보를 앱에서 바로 물어볼 때 쓰는 공공데이터포털 인증키.
 * 웹 배포 때 GitHub 비밀값 BUS_KEY 를 넣으면 생겨요. 없으면 카카오맵으로 연결해요.
 * (앱 안에 들어가는 값이라 누구나 볼 수 있어요. 그래서 수집용 키와 따로 둬요.)
 */
const BUS_KEY = process.env.EXPO_PUBLIC_BUS_KEY ?? '';
export const hasLiveArrivals = BUS_KEY.length > 0;

/** 정류장에 곧 오는 버스 하나 */
export type Arrival = {
  route: string;
  /** 남은 시간 (초) */
  seconds: number;
  /** 남은 정류장 수 */
  stopsLeft: number;
  /** 저상버스 등 */
  vehicle?: string;
};

const ARRIVAL_API =
  'https://apis.data.go.kr/1613000/ArvlInfoInqireService/getSttnAcctoArvlPrearngeInfoList';

/** 정류장 도착 정보를 지금 물어봐요. 빨리 오는 순서로. */
export async function fetchArrivals(cityCode: string, stopId: string): Promise<Arrival[]> {
  const url = `${ARRIVAL_API}?serviceKey=${BUS_KEY}&cityCode=${cityCode}&nodeId=${encodeURIComponent(stopId)}&numOfRows=50&_type=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const raw = json?.response?.body?.items?.item;
  const items: Record<string, unknown>[] = raw ? (Array.isArray(raw) ? raw : [raw]) : [];
  return items
    .map((x) => ({
      route: String(x.routeno ?? ''),
      seconds: Number(x.arrtime ?? 0),
      stopsLeft: Number(x.arrprevstationcnt ?? 0),
      vehicle: x.vehicletp ? String(x.vehicletp) : undefined,
    }))
    .filter((a) => a.route)
    .sort((a, b) => a.seconds - b.seconds);
}

/** 카카오맵에서 정류장을 찾아요 (도착 시간이 나와요) */
export const kakaoStopUrl = (name: string) =>
  `https://m.map.kakao.com/actions/searchView?q=${encodeURIComponent(`원주 ${name} 정류장`)}`;

/** 원주시 교통정보센터: 시내버스 노선·시간표 */
export const WONJU_BUS_ROUTES_URL = 'http://its.wonju.go.kr/bus/bus01.do';
export const WONJU_BUS_TIMETABLE_URL = 'http://its.wonju.go.kr/bus/bus04.do';
