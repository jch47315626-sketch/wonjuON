/**
 * 국토교통부 '아파트 매매 실거래가 자료' API로 원주시 최근 거래를 가져옵니다.
 * 키: 공공데이터포털(data.go.kr) 일반 인증키. TourAPI 와 같은 계정이면 같은 키를 쓰고,
 *     '국토교통부_아파트 매매 실거래가 자료' 활용신청만 따로 하면 됩니다.
 * 환경변수: DATA_GO_KR_KEY (없으면 TOURAPI_KEY 를 씀)
 */
import { fetchRetrying } from './public-data.mjs';

const API = 'https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade';
/** 원주시 법정동 시군구 코드. 강원특별자치도 출범 뒤 51130, 그 전 42130 */
const LAWD_CODES = ['51130', '42130'];
const MONTHS = 3;
export const SOURCE = '국토교통부 실거래가';

export function requireDataKey() {
  const key = process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY;
  if (!key) throw new Error('DATA_GO_KR_KEY(또는 TOURAPI_KEY) 가 없습니다.');
  return key;
}

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim() : '';
};

/** 응답 XML <item> 하나 → AptTrade. 해제된 거래는 null */
export function parseItem(xml) {
  if (tag(xml, 'cdealType') === 'O') return null; // 계약 해제
  const y = tag(xml, 'dealYear');
  const mo = tag(xml, 'dealMonth').padStart(2, '0');
  const d = tag(xml, 'dealDay').padStart(2, '0');
  const apt = tag(xml, 'aptNm');
  const price = Number(tag(xml, 'dealAmount').replace(/[^0-9]/g, ''));
  const area = Number(tag(xml, 'excluUseAr'));
  if (!apt || !price || !y) return null;
  const floor = Number(tag(xml, 'floor')) || 0;
  const dong = tag(xml, 'umdNm');
  const date = `${y}-${mo}-${d}`;
  return {
    id: [date, dong, apt, area, floor, price].join('|').replace(/[\s/]/g, ''),
    apt,
    dong,
    area,
    floor,
    price,
    date,
    buildYear: Number(tag(xml, 'buildYear')) || undefined,
  };
}

async function fetchMonth(key, lawd, ymd) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const url = `${API}?serviceKey=${key}&LAWD_CD=${lawd}&DEAL_YMD=${ymd}&pageNo=${page}&numOfRows=1000`;
    const res = await fetchRetrying(url);
    const xml = await res.text();
    const code = tag(xml, 'resultCode');
    if (!res.ok || (code && !['00', '000', '0000'].includes(code))) {
      throw new Error(
        `실거래가 API 오류 ${res.status} ${code} ${tag(xml, 'resultMsg') || xml.slice(0, 200)}`,
      );
    }
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    for (const it of items) {
      const t = parseItem(it);
      if (t) out.push(t);
    }
    const total = Number(tag(xml, 'totalCount')) || 0;
    if (page * 1000 >= total) break;
  }
  return out;
}

/** 이번 달 포함 최근 MONTHS 달의 원주 아파트 매매. 최근 계약 먼저. */
export async function fetchWonjuAptTrades(key = requireDataKey()) {
  const now = new Date(Date.now() + 9 * 3600_000); // 서울 시간
  const months = Array.from({ length: MONTHS }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
  for (const lawd of LAWD_CODES) {
    const all = [];
    for (const ym of months) all.push(...(await fetchMonth(key, lawd, ym)));
    if (all.length > 0) {
      const seen = new Set();
      return all
        .filter((t) => (seen.has(t.id) ? false : seen.add(t.id)))
        .sort((a, b) => b.date.localeCompare(a.date) || b.price - a.price);
    }
  }
  return [];
}
