/**
 * 원주 일자리 공고를 Firestore 문서 하나(summaries/jobs)에 저장합니다.
 * GitHub Actions 가 하루 두 번 실행합니다 (.github/workflows/sync-jobs.yml).
 *
 *   npm run sync:jobs    Firestore 에 저장 (DATA_GO_KR_KEY 또는 TOURAPI_KEY, FIREBASE_SERVICE_ACCOUNT)
 *   npm run fetch:jobs   Firestore 없이 src/data/jobs.json 으로 저장 (미리보기)
 */
import { writeFile } from 'node:fs/promises';

import { carryOverJobs, fetchWonjuJobs } from './jobs.mjs';

/** 문서 크기(1MB) 안에 넉넉히 */
const MAX_ITEMS = 1500;

try {
  const { items: fresh, sources } = await fetchWonjuJobs();
  for (const s of sources)
    console.log(
      `- ${s.name}: ${s.count}건${s.partial ? ' (중간에 멈춤)' : ''}${s.error ? ` (실패: ${s.error})` : ''}`,
    );
  const toFile = process.argv.includes('--file');
  let db;
  let prevItems = [];
  if (!toFile) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
    const { cert, initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    initializeApp({ credential: cert(JSON.parse(raw)) });
    db = getFirestore();
    db.settings({ ignoreUndefinedProperties: true });
    if (sources.some((s) => s.error || s.partial))
      prevItems = (await db.doc('summaries/jobs').get()).data()?.items ?? [];
  }
  const { items: kept, carried } = carryOverJobs(fresh, sources, prevItems);
  if (carried) console.log(`실패·중간에 멈춘 출처는 지난번 공고 ${carried}건을 그대로 남겨요`);
  const items = kept.slice(0, MAX_ITEMS);
  if (items.length === 0) {
    // 모든 출처가 실패하면 예전 공고를 지우지 않고 빨간불로 알려요
    throw new Error('원주 일자리 공고를 하나도 못 가져왔어요. 위 실패 이유를 확인하세요.');
  }
  const out = {
    fetchedAt: new Date().toISOString(),
    sources: sources.map(({ name, count }) => ({ name, count })),
    items,
  };
  if (toFile) {
    await writeFile(new URL('../src/data/jobs.json', import.meta.url), JSON.stringify(out) + '\n');
    console.log(`jobs: ${items.length}건 → src/data/jobs.json`);
  } else {
    await db.doc('summaries/jobs').set(out);
    console.log(`jobs: ${items.length}건 저장`);
  }
  for (const j of items.slice(0, 5))
    console.log(
      `- [${j.kind}] ${j.company} · ${j.title} (~${j.deadline ?? j.deadlineText ?? '?'})`,
    );
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
