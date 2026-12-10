/**
 * 원주 뉴스(열쇠 없는 RSS)를 모아 Firestore 문서 summaries/news 하나에 저장해요.
 * 홈 맨 위 '오늘의 원주 뉴스'(top)와 '지금 원주 이슈'에 나옵니다.
 * GitHub Actions 가 낮 동안 2시간마다 실행합니다 (.github/workflows/sync-news.yml).
 *
 *   node scripts/sync-news.mjs          Firestore 에 저장 (FIREBASE_SERVICE_ACCOUNT 필요)
 *   node scripts/sync-news.mjs --dry    저장하지 않고 결과만 보여 줌
 *   node scripts/sync-news.mjs --file   src/data/news.json (앱 기본 데이터) 으로 저장
 */
import { writeFile } from 'node:fs/promises';

import { fetchWonjuNews, SOURCE } from './news.mjs';

/** 문서 크기를 작게: 최근 120건까지 */
const MAX_ITEMS = 120;

try {
  const { items: all, sources, top } = await fetchWonjuNews();
  for (const s of sources) console.log(`- ${s.name}: ${s.count}건${s.error ? ` (실패: ${s.error})` : ''}`);
  if (sources.every((s) => s.error)) throw new Error('모든 뉴스 출처가 실패했어요. 지난번 뉴스는 그대로 둬요.');
  const items = all.slice(0, MAX_ITEMS);
  console.log(`뉴스 ${items.length}건`);
  console.log(
    top
      ? `오늘의 뉴스: [${top.press}] ${top.title} (점수 ${top.score}, ${top.reason}, 관련 기사 ${top.related}건)`
      : '오늘의 뉴스: 최근 24시간 기사가 없어요',
  );
  for (const n of items.slice(0, 15)) console.log(`  ${n.publishedAt.slice(5, 16)} [${n.press}] ${n.title}`);

  const out = {
    fetchedAt: new Date().toISOString(),
    source: SOURCE,
    sources: sources.map(({ name, count }) => ({ name, count })),
    top,
    items,
  };
  if (process.argv.includes('--dry')) process.exit(0);
  if (process.argv.includes('--file')) {
    await writeFile(new URL('../src/data/news.json', import.meta.url), JSON.stringify(out) + '\n');
    console.log('→ src/data/news.json');
  } else {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
    const { cert, initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    initializeApp({ credential: cert(JSON.parse(raw)) });
    const db = getFirestore();
    db.settings({ ignoreUndefinedProperties: true });
    // 새벽처럼 24시간 안 기사가 없으면 36시간 안의 지난 '오늘의 뉴스'를 그대로 둬요
    if (!out.top) {
      const prev = (await db.doc('summaries/news').get()).data()?.top;
      if (prev && Date.now() - new Date(prev.publishedAt).getTime() <= 36 * 3600_000) out.top = prev;
    }
    await db.doc('summaries/news').set(out);
    console.log(`summaries/news 저장 (${items.length}건)`);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
