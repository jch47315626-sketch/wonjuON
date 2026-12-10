/**
 * 건강보험심사평가원(심평원) 자료로 원주 피부과의 '피부과 전문의 수'를 알아내요.
 * 키: 공공데이터포털 인증키 하나, '활용신청' 필요
 *  - 건강보험심사평가원_병원정보서비스 (getHospBasisList)
 *  - 건강보험심사평가원_의료기관별상세정보서비스 (getSpcSbjtSdrInfo2.8: 진료과목별 전문의 수)
 *
 * 왜 전문의 수인가요?
 *  간판에 "OO피부과의원"이라고 쓰려면 피부과 전문의여야 하지만, "OO의원 (진료과목: 피부과)"는
 *  전문의가 아니어도 쓸 수 있어요. 국가 자료의 피부과 전문의 수로 피부 진료를 하는 곳을 가려요.
 */
import { fetchText, xmlItems } from './public-data.mjs';

const BASIS = 'https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList';
const DETAIL = 'https://apis.data.go.kr/B551182/MadmDtlInfoService2.8/getSpcSbjtSdrInfo2.8';
/** 심평원 시도 코드: 강원 */
const SIDO_GANGWON = '320000';
/** 심평원 진료과목 코드: 피부과 */
const DERM = '14';
/** 상세 정보에 쓸 시간 (전체 수집이 Actions 시간 제한에 걸려 통째로 취소되지 않게) */
const DETAIL_BUDGET_MS = 6 * 60_000;

const digits = (s) => String(s ?? '').replace(/\D/g, '');
const normName = (s) => String(s ?? '').replace(/\s|\(.*?\)|의료법인|재단법인/g, '');

/** 원주에서 피부과 진료과목이 있는 곳: [{ ykiho, name, tel, addr, dermSpecialists }] */
export async function fetchWonjuDerm(key) {
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const xml = await fetchText(
      `${BASIS}?serviceKey=${key}&sidoCd=${SIDO_GANGWON}&dgsbjtCd=${DERM}&pageNo=${page}&numOfRows=500`,
    );
    const items = xmlItems(xml);
    if (page === 1 && items[0])
      console.log(`hira: 기본 정보 칸 — ${Object.keys(items[0]).join(', ')}`);
    all.push(...items);
    const total = Number(xml.match(/<totalCount>(\d+)<\/totalCount>/)?.[1] ?? 0);
    if (items.length === 0 || all.length >= total) break;
  }
  const wonju = all.filter((i) => /원주시/.test(i.addr ?? ''));
  console.log(`hira: 강원 피부과 진료 ${all.length}곳 중 원주 ${wonju.length}곳`);
  // 심평원이 가끔 빈 목록을 돌려줘요. 그대로 저장하면 피부과 정보가 다 사라지니 실패로 봐요
  if (wonju.length === 0) throw new Error('심평원 목록이 비어 있어요 (잠깐 오류로 보고 지난번 값을 써요)');

  const out = [];
  let fails = 0;
  // 상세는 병원마다 한 번씩 불러 오래 걸려요. 정해진 시간이 지나면 남은 곳은 지난번 값을 써요
  const until = Date.now() + DETAIL_BUDGET_MS;
  for (const i of wonju) {
    let dermSpecialists = null;
    // 상세 서비스가 막혀 있으면(활용신청 전 등) 계속 부르지 않아요
    if (fails < 3 && Date.now() < until)
      try {
        const items = xmlItems(
          await fetchText(
            `${DETAIL}?serviceKey=${key}&ykiho=${encodeURIComponent(i.ykiho)}&numOfRows=100`,
          ),
        );
        if (out.length === 0 && items[0])
          console.log(`hira: 과목별 정보 칸 — ${Object.keys(items[0]).join(', ')}`);
        // dgsbjtCd 는 "14" 또는 14 로 와요. 전문의 수 칸은 dtlSdrCnt (예전 이름 dgsbjtPrSdrCnt)
        const derm = items.find(
          (x) => Number(x.dgsbjtCd) === Number(DERM) || /피부과/.test(x.dgsbjtCdNm ?? ''),
        );
        dermSpecialists = derm ? Number(derm.dtlSdrCnt ?? derm.dgsbjtPrSdrCnt ?? 0) : 0;
        fails = 0;
      } catch (e) {
        fails++;
        console.warn(`hira: ${i.yadmNm} 상세 실패 — ${e.message.slice(0, 200)}`);
      }
    out.push({ ykiho: i.ykiho, name: i.yadmNm, tel: i.telno, addr: i.addr, dermSpecialists });
  }
  const missing = out.filter((d) => d.dermSpecialists == null).length;
  if (missing) console.warn(`hira: ${missing}곳은 전문의 수를 못 읽어 지난번 값을 써요`);
  return out;
}

/** 심평원 결과를 국립중앙의료원 병원 목록에 붙여요 (전화번호 → 이름 순으로 맞춰 봄) */
export function attachDerm(clinics, derm) {
  const byTel = new Map(clinics.filter((c) => c.tel).map((c) => [digits(c.tel), c]));
  const byName = new Map(clinics.map((c) => [normName(c.name), c]));
  let matched = 0;
  for (const d of derm) {
    const c = byTel.get(digits(d.tel)) ?? byName.get(normName(d.name));
    if (!c) continue;
    matched++;
    if (!c.depts?.includes('피부과')) (c.depts ??= []).push('피부과');
    if (d.dermSpecialists != null) c.dermSpecialists = d.dermSpecialists;
  }
  console.log(`hira: ${derm.length}곳 중 ${matched}곳을 병원 목록과 맞춤`);
}
