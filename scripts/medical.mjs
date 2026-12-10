/**
 * 원주 약국·병의원·응급실 목록과 요일별 진료시간을 모읍니다 (국립중앙의료원).
 * 키: 공공데이터포털 인증키 하나, '활용신청' 필요
 *  - 국립중앙의료원_전국 약국 정보 조회 서비스
 *  - 국립중앙의료원_전국 병·의원 찾기 서비스
 *  - 국립중앙의료원_전국 응급의료기관 정보 조회 서비스
 */
import { attachDerm, fetchWonjuDerm } from './hira.mjs';
import { fetchText, GANGWON_NAMES, requireDataKey, xmlItems } from './public-data.mjs';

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

async function fetchList(url, kind, extra = '') {
  for (const q0 of GANGWON_NAMES) {
    const all = [];
    for (let page = 1; page <= 5; page++) {
      const xml = await fetchText(
        `${url}?serviceKey=${process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY}&Q0=${encodeURIComponent(q0)}&Q1=${encodeURIComponent('원주시')}&pageNo=${page}&numOfRows=500${extra}`,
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

/**
 * 진료과목 (국립중앙의료원 병·의원 찾기 QD 코드). 과목마다 한 번씩 물어 병원에 과목 이름을 붙여요.
 * 치과·한의원은 병원 종류(dutyDivNam)로 고를 수 있어 여기 없어요.
 */
export const DEPTS = [
  ['내과', 'D001'],
  ['소아청소년과', 'D002'],
  ['신경과', 'D003'],
  ['정신건강의학과', 'D004'],
  ['피부과', 'D005'],
  ['외과', 'D006'],
  ['정형외과', 'D008'],
  ['신경외과', 'D009'],
  ['성형외과', 'D010'],
  ['산부인과', 'D011'],
  ['안과', 'D012'],
  ['이비인후과', 'D013'],
  ['비뇨의학과', 'D014'],
  ['재활의학과', 'D016'],
  ['마취통증의학과', 'D017'],
  ['가정의학과', 'D022'],
];

/** clinics 에 depts(진료과목 이름 목록)를 붙여요. 한 과목이 실패하거나 이상하면 그 과목만 건너뛰어요. */
async function addDepartments(clinics) {
  const byId = new Map(clinics.map((c) => [c.id, c]));
  for (const c of clinics) c.depts = [];
  let ok = 0;
  for (const [name, code] of DEPTS) {
    try {
      const list = await fetchList(ENDPOINTS.clinics, `과목 ${name}`, `&QD=${code}`);
      // 과목 조건이 안 먹으면 전체가 돌아와요 → 그 과목은 믿지 않아요
      if (list.length >= clinics.length * 0.9) {
        console.warn(
          `과목 ${name}: ${list.length}곳 = 거의 전체라 건너뜀 (코드 ${code} 확인 필요)`,
        );
        continue;
      }
      for (const p of list) byId.get(p.id)?.depts.push(name);
      ok++;
    } catch (e) {
      console.warn(`과목 ${name} 실패: ${e.message}`);
    }
  }
  console.log(`진료과목: ${ok}/${DEPTS.length}개 과목 붙임`);
}

/**
 * 이번에 전문의 수를 못 읽은 병원(dermSpecialists 없음)에 지난번 값을 붙여요. 붙인 곳 수를 돌려줘요.
 * 심평원이 잠깐 안 될 때 앱에서 '피부과 전문의' 표시가 사라지지 않게 해요.
 */
export function carryOverDerm(clinics = [], prevClinics = []) {
  const prev = new Map(prevClinics.filter((c) => c.dermSpecialists != null).map((c) => [c.id, c]));
  let n = 0;
  for (const c of clinics) {
    const p = prev.get(c.id);
    if (!p || c.dermSpecialists != null) continue;
    c.dermSpecialists = p.dermSpecialists;
    if (!c.depts?.includes('피부과')) (c.depts ??= []).push('피부과');
    n++;
  }
  return n;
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
      if (name === 'clinics' && out.clinics.length) await addDepartments(out.clinics);
    } catch (e) {
      failed.push(name);
      console.error(`${name} 실패: ${e.message}`);
    }
  }
  // 피부과 전문의 수 (심평원). 활용신청 전이거나 실패해도 나머지는 그대로 저장해요.
  if (out.clinics.length) {
    try {
      attachDerm(out.clinics, await fetchWonjuDerm(requireDataKey()));
    } catch (e) {
      console.warn(`피부과 전문의(심평원) 실패: ${e.message}`);
    }
  }
  return { out, failed };
}
