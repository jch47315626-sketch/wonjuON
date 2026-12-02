/**
 * 원주 마트 할인·1+1 상품을 모읍니다.
 *
 * 출처: 한국소비자원 '참가격' 생필품 가격 정보 (공공데이터포털 15158701, 공공누리 제1유형: 출처 표시)
 *   - 매주 금요일, 전국 대형마트·슈퍼·하나로마트 등에서 생필품 가격을 조사해요.
 *   - 가격마다 '할인 중'(goodDcYn), '1+1'(plusoneYn) 표시와 할인 기간이 붙어 있어요.
 *   - 키: 공공데이터포털 일반 인증키(DATA_GO_KR_KEY 또는 TOURAPI_KEY) + '한국소비자원_생필품 가격 정보' 활용신청.
 *
 * 마트 전단 사진은 마트 회사의 저작물이라 긁어 오지 않고, 앱에서 공식 홈페이지로 연결만 해요.
 *
 * 주의: 응답 태그 이름(entpId, goodPrice, goodDcYn …)은 참가격 문서 기준이에요.
 * 첫 실행 로그에서 매장 수·상품 수가 0 이면 태그 이름이나 주소를 확인하세요.
 */
import { fetchText, kstNow, requireDataKey } from './public-data.mjs';

/** 새 게이트웨이 주소와 예전 참가격 주소. 앞에서 실패하면 뒤를 써요 */
const BASES = [
  { url: 'https://apis.data.go.kr/B551919/ProductPriceInfoService', suffix: '' },
  { url: 'http://openapi.price.go.kr/openApiImpl/ProductPriceInfoService', suffix: '.do' },
];

export const SOURCE = '한국소비자원 참가격';

/**
 * 응답 XML 에서 key 태그가 든 묶음(상품 하나, 매장 하나)을 { 태그: 값 } 으로.
 * 묶음 태그 이름이 주소마다 달라서(item, iros.openapi.service.vo.goodPriceVO …) key 를 감싼 태그를 찾아 써요.
 */
export function xmlRecords(xml, key) {
  const at = xml.indexOf(`<${key}>`);
  if (at < 0) return [];
  const before = xml.slice(0, at);
  // key 바로 바깥에서 아직 안 닫힌 태그 = 묶음 태그
  let wrapper;
  for (const m of before.matchAll(/<([\w.]+)>/g)) {
    if (!before.slice(m.index).includes(`</${m[1]}>`)) wrapper = m[1];
  }
  if (!wrapper) return [];
  const esc = wrapper.replace(/\./g, '\\.');
  const out = [];
  for (const m of xml.matchAll(new RegExp(`<${esc}>([\\s\\S]*?)</${esc}>`, 'g'))) {
    const rec = {};
    for (const f of m[1].matchAll(/<(\w+)>(?:<!\[CDATA\[)?([^<]*?)(?:\]\]>)?<\/\1>/g))
      rec[f[1]] = decode(f[2].trim());
    if (rec[key] !== undefined) out.push(rec);
  }
  return out;
}

function decode(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

let workingBase;

/** 참가격 API 한 번 부르기 (두 주소 중 되는 곳) */
async function call(op, params) {
  const key = requireDataKey();
  const bases = workingBase ? [workingBase] : BASES;
  let lastError;
  for (const b of bases) {
    const qs = new URLSearchParams(params);
    // 공공데이터포털 키는 이미 인코딩된 채로 받는 경우가 많아 그대로 붙여요
    const url = `${b.url}/${op}${b.suffix}?ServiceKey=${key}&serviceKey=${key}&${qs}`;
    try {
      const text = await fetchText(url, 3, 60_000);
      if (/<resultCode>(?!00|0<)[^<]+<\/resultCode>/.test(text) && !/<(goodId|entpId)>/.test(text)) {
        const msg = text.match(/<resultMsg>([^<]*)<\/resultMsg>/)?.[1] ?? text.slice(0, 200);
        throw new Error(`${op}: ${msg}`);
      }
      workingBase = b;
      return text;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

/** 이름으로 마트 묶음 나누기 (앱 필터 칩과 같음) */
export function chainOf(name = '') {
  if (/이마트/.test(name) && !/이마트\s*24/.test(name)) return '이마트';
  if (/홈플러스/.test(name)) return '홈플러스';
  if (/롯데/.test(name)) return '롯데마트';
  if (/하나로|농협/.test(name)) return '하나로마트';
  return '동네마트';
}

/** 오늘(한국 시간) 기준으로 지난 금요일들 'YYYYMMDD' (가까운 것부터) */
export function recentFridays(count = 4) {
  const { iso } = kstNow();
  const today = new Date(`${iso}T00:00:00Z`);
  const back = (today.getUTCDay() + 2) % 7; // 금요일=5 → 0
  const out = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(today.getTime() - (back + 7 * i) * 86_400_000);
    out.push(d.toISOString().slice(0, 10).replace(/-/g, ''));
  }
  return out;
}

const ymd = (s = '') => {
  const m = String(s).match(/(20\d{2})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
};

/** 원주 매장 목록 */
async function fetchWonjuStores() {
  const xml = await call('getStoreInfoSvc', {});
  const all = xmlRecords(xml, 'entpId');
  return all
    .map((s) => ({
      id: s.entpId,
      name: (s.entpName ?? '').trim(),
      addr: (s.roadAddrBasic || s.plmkAddrBasic || '').trim(),
      chain: chainOf(s.entpName),
    }))
    .filter((s) => s.id && /원주/.test(s.addr));
}

/** 상품 id → 이름 */
async function fetchGoods() {
  const xml = await call('getProductInfoSvc', {});
  const map = new Map();
  for (const g of xmlRecords(xml, 'goodId')) if (g.goodName) map.set(g.goodId, g.goodName.trim());
  return map;
}

/** 한 매장의 그 주 가격 */
async function fetchPrices(day, entpId) {
  const xml = await call('getProductPriceInfoSvc', { goodInspectDay: day, entpId });
  return xmlRecords(xml, 'goodPrice').map((p) => ({
    goodId: p.goodId,
    price: Number(String(p.goodPrice).replace(/[^0-9]/g, '')) || 0,
    dc: p.goodDcYn === 'Y',
    plusOne: p.plusoneYn === 'Y',
    start: ymd(p.goodDcStartDay),
    end: ymd(p.goodDcEndDay),
  }));
}

/**
 * 원주 매장의 가장 최근 조사 주 가격에서 할인·1+1 상품만 골라요.
 * 같은 상품의 다른 원주 매장 최저가(others)도 붙여서 얼마나 싼지 보여 줘요.
 */
export async function fetchWonjuMartDeals() {
  const stores = await fetchWonjuStores();
  console.log(`원주 매장 ${stores.length}곳: ${stores.map((s) => s.name).join(', ')}`);
  if (stores.length === 0) throw new Error('원주 매장을 하나도 못 찾았어요 (주소 태그 이름 확인).');
  const goods = await fetchGoods();
  console.log(`상품 이름 ${goods.size}개`);

  for (const day of recentFridays()) {
    const byStore = new Map();
    let total = 0;
    for (const s of stores) {
      try {
        const rows = (await fetchPrices(day, s.id)).filter((r) => r.goodId && r.price > 0);
        byStore.set(s.id, rows);
        total += rows.length;
      } catch (e) {
        console.warn(`- ${s.name} ${day}: ${e.message}`);
      }
    }
    console.log(`${day} 조사: 가격 ${total}건`);
    if (total === 0) continue; // 아직 안 올라온 주면 한 주 전으로

    // 상품별 원주 매장 가격들
    const prices = new Map();
    for (const [storeId, rows] of byStore)
      for (const r of rows) {
        if (!prices.has(r.goodId)) prices.set(r.goodId, []);
        prices.get(r.goodId).push({ storeId, price: r.price });
      }

    const deals = [];
    for (const [storeId, rows] of byStore)
      for (const r of rows) {
        if (!r.dc && !r.plusOne) continue;
        const name = goods.get(r.goodId);
        if (!name) continue;
        const elsewhere = prices
          .get(r.goodId)
          .filter((p) => p.storeId !== storeId)
          .map((p) => p.price);
        deals.push({
          id: `${storeId}-${r.goodId}`,
          storeId,
          name,
          price: r.price,
          kind: r.plusOne ? '1+1' : '할인',
          start: r.start,
          end: r.end,
          others: elsewhere.length ? Math.min(...elsewhere) : undefined,
        });
      }
    // 다른 마트보다 많이 싼 것부터
    deals.sort((a, b) => saving(b) - saving(a) || a.name.localeCompare(b.name, 'ko'));
    return { inspectDay: ymd(day), stores, deals };
  }
  throw new Error('최근 4주 동안 원주 매장 가격이 하나도 없어요.');
}

/** 다른 매장 최저가보다 싼 비율 (1+1 은 반값으로 쳐요) */
export function saving(d) {
  const unit = d.kind === '1+1' ? d.price / 2 : d.price;
  if (!d.others) return d.kind === '1+1' ? 0.5 : 0;
  return (d.others - unit) / d.others;
}
