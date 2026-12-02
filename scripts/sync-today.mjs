/**
 * 홈 '오늘의 원주' (날씨·미세먼지·응급실 빈 침대)를 Firestore 문서 summaries/today 하나에 저장해요.
 * GitHub Actions 가 아침 6시부터 밤 11시까지 매시간 실행합니다 (.github/workflows/sync-today.yml).
 *
 *   node scripts/sync-today.mjs          Firestore 에 저장 (DATA_GO_KR_KEY 또는 TOURAPI_KEY, FIREBASE_SERVICE_ACCOUNT)
 *   node scripts/sync-today.mjs --file   src/data/today.json 으로 저장 (미리보기)
 */
import { writeFile } from 'node:fs/promises';

import { requireDataKey } from './public-data.mjs';
import { fetchAir, fetchErBeds, fetchWeather } from './today.mjs';

const key = requireDataKey();
const out = { fetchedAt: new Date().toISOString(), weather: null, air: null, er: [] };
const failed = [];

for (const [name, run] of [
  ['weather', () => fetchWeather(key)],
  ['air', () => fetchAir(key)],
  ['er', () => fetchErBeds(key)],
]) {
  try {
    out[name] = await run();
    console.log(`${name}: ${JSON.stringify(out[name]).slice(0, 300)}`);
  } catch (e) {
    failed.push(name);
    console.error(`${name} 실패: ${e.message}`);
  }
}

if (failed.length === 3) process.exit(1);

if (process.argv.includes('--file')) {
  await writeFile(
    new URL('../src/data/today.json', import.meta.url),
    JSON.stringify(out, null, 2) + '\n',
  );
  console.log('→ src/data/today.json');
} else {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });
  // 실패한 항목은 지난번 값을 그대로 둬요
  const keep = Object.fromEntries(Object.entries(out).filter(([k]) => !failed.includes(k)));
  await db.doc('summaries/today').set(keep, { merge: true });
  console.log(`summaries/today 저장 (실패: ${failed.join(', ') || '없음'})`);
}
