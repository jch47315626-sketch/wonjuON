/**
 * 원주 약국·병의원·응급실 목록과 요일별 진료시간을 모읍니다 (국립중앙의료원).
 * 키: 공공데이터포털 인증키 하나, '활용신청' 필요
 *  - 국립중앙의료원_전국 약국 정보 조회 서비스
 *  - 국립중앙의료원_전국 병·의원 찾기 서비스
 *  - 국립중앙의료원_전국 응급의료기관 정보 조회 서비스
 */
import { fetchText, GANGWON_NAMES, xmlItems } from './public-data.mjs';

const BASE = 'https://apis.data.go.kr/B552657';
const ENDPOINTS = {
  pharmacies: `${BASE}/ErmctInsttInfoInqireService/getParmacyListInfoInqire`,
  clinics: `${BASE}/HsptlAsembySearchService/getHsptlMdcncListInfoInqire`,
  ers: `${BASE}/ErmctInfoInqireService/getEgytListInfoInqire`,
};
export const SOURCE = '국립중앙의료원';

/** "900" → "0900" */
const hhmm = (v) => (v ? String(v).padStart(4, '0') : '');

/** 요일별 진료시간: 0=월 … 6=일, 7=공휴일. 값은 "0900-1830", 쉬는 날은 "" */
function hoursOf(i) {
  return Array.from({ length: 8 }, (_, d) => {
    const s = hhmm(i[`dutyTime${d + 1}s`]);
    const c = hhmm(i[`dutyTime${d + 1}c`]);
    return s && c ? `${s}-${c}` : '';
  });
}

function toPlace(i, kind) {
  const lat = Number(i.wgs84Lat);
  const lng = Number(i.wgs84Lon);
  return {
    id: i.hpid,
    name: i.dutyName,
    kind,
    /** 의원, 병원, 종합병원, 한의원, 치과의원 … (약국은 없음) */
    type: i.dutyDivNam || undefined,
    addr: i.dutyAddr,
    tel: i.dutyTel1 || undefined,
    /** 응급실 직통 */
    erTel: i.dutyTel3 || undefined,
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
    hours: hoursOf(i),
  };
}

async function fetchList(url, kind) {
  for (const q0 of GANGWON_NAMES) {
    const all = [];
    for (let page = 1; page <= 5; page++) {
      const xml = await fetchText(
        `${url}?serviceKey=${process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY}&Q0=${encodeURIComponent(q0)}&Q1=${encodeURIComponent('원주시')}&pageNo=${page}&numOfRows=500`,
      );
      const items = xmlItems(xml);
      all.push(...items);
      const total = Number(xml.match(/<totalCount>(\d+)<\/totalCount>/)?.[1] ?? 0);
      if (items.length === 0 || all.length >= total) break;
    }
    if (all.length > 0) {
      console.log(`${kind}: ${q0} 원주시 ${all.length}곳`);
      return all.filter((i) => i.hpid && i.dutyName).map((i) => toPlace(i, kind));
    }
  }
  console.warn(`${kind}: 0곳 (지역 이름을 확인해 주세요)`);
  return [];
}

export async function fetchWonjuMedical() {
  const out = { pharmacies: [], clinics: [], ers: [] };
  const failed = [];
  for (const [name, kind] of [
    ['pharmacies', '약국'],
    ['clinics', '병원'],
    ['ers', '응급실'],
  ]) {
    try {
      out[name] = await fetchList(ENDPOINTS[name], kind);
    } catch (e) {
      failed.push(name);
      console.error(`${name} 실패: ${e.message}`);
    }
  }
  return { out, failed };
}
