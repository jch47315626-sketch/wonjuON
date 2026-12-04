/**
 * 원주 마트 할인·1+1 상품을 Firestore 문서 summaries/mart 하나에 저장해요.
 * GitHub Actions 가 매일 아침 6시에 실행합니다 (.github/workflows/sync-mart.yml).
 * 참가격은 매주 금요일 조사분이 며칠 뒤에 올라와서, 매일 확인해 새 주가 보이면 바꿔요.
 *
 *   npm run sync:mart    Firestore 에 저장 (DATA_GO_KR_KEY 또는 TOURAPI_KEY, FIREBASE_SERVICE_ACCOUNT)
 *   npm run fetch:mart   Firestore 없이 src/data/mart.json 으로 저장 (미리보기)
 */
import { writeFile } from 'node:fs/promises';

import { fetchWonjuMartDeals, SOURCE } from './mart.mjs';

/** 문서 크기(1MB) 안에 넉넉히 */
const MAX_DEALS = 1500;

try {
  const { inspectDay, stores, deals } = await fetchWonjuMartDeals();
  const out = {
    fetchedAt: new Date().toISOString(),
    source: SOURCE,
    inspectDay,
    stores,
    deals: deals.slice(0, MAX_DEALS),
  };
  console.log(`${inspectDay} 조사 · 매장 ${stores.length}곳 · 할인·1+1 ${out.deals.length}건`);
  for (const d of out.deals.slice(0, 5))
    console.log(`- [${d.kind}] ${d.name} ${d.price}원 (다른 마트 최저 ${d.others ?? '-'}원)`);
  if (process.argv.includes('--file')) {
    await writeFile(new URL('../src/data/mart.json', import.meta.url), JSON.stringify(out) + '\n');
    console.log('→ src/data/mart.json');
  } else {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
    const { cert, initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    initializeApp({ credential: cert(JSON.parse(raw)) });
    const db = getFirestore();
    db.settings({ ignoreUndefinedProperties: true });
    await db.doc('summaries/mart').set(out);
    console.log('summaries/mart 저장');
  }
} catch (e) {
  // 실패하면 지난번 할인 목록을 그대로 두고 빨간불로 알려요
  console.error(e.message);
  process.exit(1);
}
