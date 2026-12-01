/**
 * 원주 아파트 매매 실거래가를 Firestore 문서 하나(summaries/aptTrades)에 저장합니다.
 * 거래가 수백 건이라 문서 하나에 묶어 두면 앱이 한 번만 읽으면 돼요.
 * GitHub Actions 가 매일 실행합니다 (.github/workflows/sync-apt-trades.yml).
 *
 *   npm run sync:apt     Firestore 에 저장 (DATA_GO_KR_KEY 또는 TOURAPI_KEY, FIREBASE_SERVICE_ACCOUNT)
 *   npm run fetch:apt    Firestore 없이 src/data/apt-trades.json 으로 저장 (미리보기)
 */
import { writeFile } from 'node:fs/promises';

import { fetchWonjuAptTrades, SOURCE } from './apt-trades.mjs';

/** 문서 크기(1MB) 안에 넉넉히 들어가도록 최근 거래만 */
const MAX_ITEMS = 2000;

try {
  const items = (await fetchWonjuAptTrades()).slice(0, MAX_ITEMS);
  const out = { fetchedAt: new Date().toISOString(), source: SOURCE, items };
  if (process.argv.includes('--file')) {
    await writeFile(
      new URL('../src/data/apt-trades.json', import.meta.url),
      JSON.stringify(out) + '\n',
    );
    console.log(`apt-trades: ${items.length}건 → src/data/apt-trades.json`);
  } else {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
    const { cert, initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    initializeApp({ credential: cert(JSON.parse(raw)) });
    const db = getFirestore();
    db.settings({ ignoreUndefinedProperties: true });
    await db.doc('summaries/aptTrades').set(out);
    console.log(`apt-trades: ${items.length}건 저장`);
  }
  for (const t of items.slice(0, 5))
    console.log(`- ${t.date} ${t.dong} ${t.apt} ${t.area}㎡ ${t.price}만원`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
