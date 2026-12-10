/**
 * 원주시청 게시판에서 고른 '시청 소식'을 Firestore 에 저장합니다.
 * GitHub Actions 가 하루 2번 실행합니다 (.github/workflows/sync-notices.yml).
 *
 *   npm run sync:notices          Firestore 에 저장 (FIREBASE_SERVICE_ACCOUNT 필요)
 *   npm run fetch:notices         Firestore 없이 src/data/notices.json 으로 저장 (앱 기본 데이터, 미리보기)
 *
 * 저장 구조:
 *   notices/{게시판번호-글번호}   앱의 Notice 와 같은 필드
 *   meta/notices                 { fetchedAt, count }
 * 45일이 지난 시청 소식은 지웁니다. 운영자가 직접 넣은 문서(source 가 다른 값)는 건드리지 않습니다.
 * 같은 컬렉션에 당근 모임 글(scripts/sync-daangn.mjs, source='daangn')도 섞여 있습니다.
 */
import { readFile, writeFile } from 'node:fs/promises';

import { classify, fetchWonjuNotices, SOURCE } from './wonju-notices.mjs';

const KEEP_DAYS = 45;
const NOTICES_FILE = new URL('../src/data/notices.json', import.meta.url);

/** 앱 기본 데이터에 저장합니다. 당근 모임 글(source 가 다른 값)은 그대로 둡니다. */
async function saveFile(items) {
  let existing = { items: [] };
  try {
    existing = JSON.parse(await readFile(NOTICES_FILE, 'utf8'));
  } catch {
    // 파일이 없으면 새로 만듭니다
  }
  const others = (existing.items ?? []).filter((n) => n?.source !== SOURCE);
  const merged = [...others, ...items].sort((a, b) => b.date.localeCompare(a.date));
  await writeFile(
    NOTICES_FILE,
    JSON.stringify({ fetchedAt: new Date().toISOString(), items: merged }, null, 2) + '\n',
  );
  console.log(`notices: ${items.length}건 → src/data/notices.json (다른 출처 ${others.length}건 유지)`);
  for (const n of items) console.log(`- [${n.topic}] ${n.date} ${n.title}`);
}

async function saveFirestore(items) {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다 (서비스 계정 키 JSON 전체).');
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });

  const cutoff = new Date(Date.now() - KEEP_DAYS * 86400_000).toISOString().slice(0, 10);
  // 필드 하나로만 조회해야 Firestore 색인을 따로 만들 필요가 없음
  const old = (await db.collection('notices').where('date', '<', cutoff).get()).docs.filter(
    (d) => d.get('source') === SOURCE,
  );

  // 제외 단어가 늘면, 이미 저장돼 있던 글 중 이제 빠져야 할 것도 지웁니다.
  const saved = (await db.collection('notices').where('source', '==', SOURCE).get()).docs;
  const unwanted = saved.filter(
    (d) => d.get('date') >= cutoff && !classify(String(d.get('title') ?? '')),
  );
  // 분류 규칙이 바뀌면, 이번에 다시 읽지 않은 예전 글의 분류도 고쳐요
  const fresh = new Set(items.map((n) => n.id));
  const retopic = saved
    .filter((d) => d.get('date') >= cutoff && !fresh.has(d.id))
    .map((d) => ({ d, topic: classify(String(d.get('title') ?? '')) }))
    .filter(({ d, topic }) => topic && topic !== d.get('topic'));

  const batch = db.batch();
  // 같은 글은 덮어써서 제목·요약이 바뀌면 따라감. 하루 2번이라 건수가 적어 한 번에 씀(최대 500).
  items.slice(0, 450).forEach((n) => batch.set(db.collection('notices').doc(n.id), n));
  old.slice(0, 40).forEach((d) => batch.delete(d.ref));
  unwanted.slice(0, 40).forEach((d) => batch.delete(d.ref));
  retopic.slice(0, 40).forEach(({ d, topic }) => batch.update(d.ref, { topic }));
  batch.set(db.doc('meta/notices'), { fetchedAt: new Date().toISOString(), count: items.length });
  await batch.commit();
  console.log(
    `notices: ${items.length}건 저장, 오래된 ${Math.min(old.length, 40)}건·관심 없는 ${Math.min(unwanted.length, 40)}건 삭제`,
  );
}

try {
  const items = await fetchWonjuNotices();
  if (process.argv.includes('--file')) await saveFile(items);
  else await saveFirestore(items);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
