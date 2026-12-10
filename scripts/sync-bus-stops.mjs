/**
 * 원주 시내버스 정류장 목록을 Firestore 문서 하나(summaries/busStops)에 저장합니다.
 * 출처: 국토교통부 (TAGO) 버스정류소정보 (공공데이터포털 15098534, 활용신청 필요).
 * 앱은 이 목록으로 '내 근처 정류장'을 보여 주고, 정류장을 누르면 도착 정보를 물어봐요.
 * GitHub Actions 가 매주 한 번 실행합니다 (.github/workflows/sync-bus-stops.yml).
 *
 *   node scripts/sync-bus-stops.mjs          Firestore 에 저장 (DATA_GO_KR_KEY, FIREBASE_SERVICE_ACCOUNT)
 *   node scripts/sync-bus-stops.mjs --file   src/data/bus-stops.json 으로 저장 (미리보기)
 */
import { writeFile } from 'node:fs/promises';

import { fetchJson, requireDataKey } from './public-data.mjs';

const BASE = 'https://apis.data.go.kr/1613000/BusSttnInfoInqireService';
const SOURCE = '국토교통부 TAGO 버스정류소정보';
const ROWS = 1000;

/** 응답 item 이 하나면 객체, 여러 개면 배열로 와요 */
const list = (json) => {
  const items = json?.response?.body?.items?.item;
  return items ? (Array.isArray(items) ? items : [items]) : [];
};

async function wonjuCityCode(key) {
  const json = await fetchJson(`${BASE}/getCtyCodeList?serviceKey=${key}&_type=json`);
  const city = list(json).find((c) => String(c.cityname).includes('원주'));
  if (!city)
    throw new Error('도시코드 목록에 원주가 없어요 (TAGO 에 원주 버스 정보가 없을 수 있어요).');
  return String(city.citycode);
}

async function fetchStops(key, cityCode) {
  const out = new Map();
  for (let page = 1; page <= 20; page++) {
    const json = await fetchJson(
      `${BASE}/getSttnNoList?serviceKey=${key}&cityCode=${cityCode}&numOfRows=${ROWS}&pageNo=${page}&_type=json`,
    );
    const items = list(json);
    for (const s of items) {
      const lat = Number(s.gpslati);
      const lng = Number(s.gpslong);
      if (!s.nodeid || !s.nodenm || !lat || !lng) continue;
      out.set(String(s.nodeid), {
        id: String(s.nodeid),
        name: String(s.nodenm).trim(),
        no: s.nodeno != null ? String(s.nodeno) : undefined,
        // 소수 5자리(약 1m)면 충분해요. 문서 크기를 줄이려고 잘라요
        lat: Math.round(lat * 1e5) / 1e5,
        lng: Math.round(lng * 1e5) / 1e5,
      });
    }
    const total = Number(json?.response?.body?.totalCount ?? 0);
    if (items.length < ROWS || page * ROWS >= total) break;
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
}

try {
  const key = requireDataKey();
  const cityCode = await wonjuCityCode(key);
  const stops = await fetchStops(key, cityCode);
  if (stops.length === 0) throw new Error('원주 정류장을 하나도 못 받았어요.');
  const out = { fetchedAt: new Date().toISOString(), source: SOURCE, cityCode, stops };
  if (process.argv.includes('--file')) {
    await writeFile(
      new URL('../src/data/bus-stops.json', import.meta.url),
      JSON.stringify(out) + '\n',
    );
  } else {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
    const { cert, initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    initializeApp({ credential: cert(JSON.parse(raw)) });
    const db = getFirestore();
    db.settings({ ignoreUndefinedProperties: true });
    await db.doc('summaries/busStops').set(out);
  }
  console.log(`bus-stops: 원주(도시코드 ${cityCode}) 정류장 ${stops.length}곳 저장`);
  for (const s of stops.slice(0, 5)) console.log(`- ${s.name} (${s.no ?? '-'}) ${s.id}`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
