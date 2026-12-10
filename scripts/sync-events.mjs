/**
 * 원주 행사를 세 곳에서 모아 하나로 합친 뒤 Firestore 문서 summaries/events 에 저장합니다.
 *   1) 한국관광공사 TourAPI (사진·설명이 좋아 기준으로 씀)
 *   2) 원주시청 '주요 문화행사' 달력
 *   3) 원주문화재단 '공연·전시·행사'
 * 같은 행사는 이름·기간으로 찾아 한 번만 남깁니다. 한 곳이 실패해도 나머지는 저장합니다.
 * 지난 행사는 최근 180일 것까지 남겨 '지난 행사'로 보여 줍니다.
 *
 *   node scripts/sync-events.mjs          Firestore 에 저장 (TOURAPI_KEY, FIREBASE_SERVICE_ACCOUNT 필요)
 *   node scripts/sync-events.mjs --dry    저장하지 않고 출처별 건수만 보여 줌
 *   node scripts/sync-events.mjs --file   src/data/events.json (앱 기본 데이터) 에 저장
 */
import { Buffer } from 'node:buffer';
import { writeFile } from 'node:fs/promises';

import {
  CITY_SOURCE,
  fetchCityEvents,
  fetchWcfEvents,
  kstDay,
  mergeEvents,
  WCF_SOURCE,
} from './events-extra.mjs';
import { fetchWonjuEvents, SOURCE as TOUR_SOURCE } from './tourapi.mjs';

const KEEP_PAST_DAYS = 180;
const dry = process.argv.includes('--dry');
const toFile = process.argv.includes('--file');

async function attempt(name, fn) {
  try {
    return { name, items: await fn() };
  } catch (e) {
    console.error(`${name} 실패: ${e.message}`);
    return { name, items: [], error: e.message };
  }
}

/**
 * prevItems: 지난번 저장한 행사. 한 출처가 실패하면 그 출처 행사를 지난번 것으로 채워요
 * (원주시청 홈페이지가 가끔 연결을 끊어서, 그날만 시청 행사가 통째로 사라지는 걸 막아요).
 */
export async function collectEvents({ prevItems = [] } = {}) {
  const key = process.env.TOURAPI_KEY;
  const from = kstDay(-KEEP_PAST_DAYS);
  const results = [
    await attempt(TOUR_SOURCE, () =>
      key ? fetchWonjuEvents(key) : Promise.reject(new Error('TOURAPI_KEY 없음')),
    ),
    await attempt(CITY_SOURCE, () => fetchCityEvents({ from })),
    await attempt(WCF_SOURCE, () => fetchWcfEvents({ from })),
  ];
  for (const r of results) {
    if (!r.error) continue;
    r.items = prevItems
      .filter((e) => e.source === r.name)
      .map((e) => ({ ...e, alsoFrom: undefined }));
    if (r.items.length) console.log(`${r.name}: 실패해서 지난번 행사 ${r.items.length}건을 그대로 써요`);
  }
  const { events, merged } = mergeEvents(...results.map((r) => r.items));
  // 문서 하나 크기(1MB)를 넘지 않게 설명은 앞부분만
  const kept = events
    .filter((e) => e.endDate >= from)
    .map((e) => (e.overview && e.overview.length > 500 ? { ...e, overview: `${e.overview.slice(0, 500)}…` } : e));
  const today = kstDay(0);
  const counts = Object.fromEntries(results.map((r) => [r.name, r.error ? `실패: ${r.error}` : r.items.length]));
  console.log('출처별 건수:', counts);
  console.log(
    `합친 뒤 ${kept.length}건 (겹친 것 ${merged}건 합침) · 진행 중·예정 ${kept.filter((e) => e.endDate >= today).length}건 · 지난 행사 ${kept.filter((e) => e.endDate < today).length}건`,
  );
  const byCat = {};
  for (const e of kept) byCat[e.category] = (byCat[e.category] ?? 0) + 1;
  console.log('분류별:', byCat);
  return { events: kept, counts, failed: results.every((r) => r.error && !r.items.length) };
}

async function openDb() {
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다 (서비스 계정 키 JSON 전체).');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });
  return db;
}

async function main() {
  const db = dry || toFile ? null : await openDb();
  const prevItems = db ? ((await db.doc('summaries/events').get()).data()?.items ?? []) : [];
  const { events, counts, failed } = await collectEvents({ prevItems });
  if (failed) throw new Error('모든 출처가 실패해서 저장하지 않았어요.');
  const fetchedAt = new Date().toISOString();

  if (dry) {
    console.log(`문서 크기 약 ${Math.round(Buffer.byteLength(JSON.stringify(events)) / 1024)}KB`);
    for (const e of events.slice(-15)) console.log(`  ${e.startDate}~${e.endDate} [${e.category}] ${e.title} (${e.source})`);
    return;
  }
  if (toFile) {
    const out = { fetchedAt, items: events };
    await writeFile(new URL('../src/data/events.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
    console.log(`src/data/events.json 에 ${events.length}건 저장`);
    return;
  }

  // 문서 하나(최대 1MB)에 담아 앱이 한 번에 읽게 함
  const size = Buffer.byteLength(JSON.stringify(events));
  console.log(`문서 크기 약 ${Math.round(size / 1024)}KB`);
  await db.doc('summaries/events').set({ fetchedAt, counts, items: events });
  console.log(`summaries/events: ${events.length}건 저장 (${fetchedAt})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
