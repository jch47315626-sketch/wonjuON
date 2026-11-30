/**
 * 당근 모임 '원주시유익정보방'에서 고른 글을 Firestore 의 notices 컬렉션에 함께 저장합니다.
 * 원주시청 소식과 같은 컬렉션·같은 화면(홈 '원주 소식')에 나옵니다.
 * GitHub Actions 가 하루 몇 번 실행합니다 (.github/workflows/sync-daangn.yml).
 *
 *   npm run sync:daangn     Firestore 에 저장 (FIREBASE_SERVICE_ACCOUNT 필요)
 *   npm run fetch:daangn    Firestore 없이 src/data/notices.json 에 합쳐 저장 (미리보기)
 *
 * 저장 구조:
 *   notices/{daangn-글주소}   앱의 Notice 와 같은 필드
 *   meta/daangn               { fetchedAt, count }
 * 시청 소식이 쓰는 meta/notices 는 건드리지 않습니다.
 * 45일이 지난 당근 글만 지웁니다 (source 가 'daangn' 인 문서).
 */
import { readFile, writeFile } from 'node:fs/promises';

import { fetchDaangnNotices, SOURCE } from './daangn-group.mjs';

const KEEP_DAYS = 45;
const NOTICES_FILE = new URL('../src/data/notices.json', import.meta.url);

/** 앱에 들어가는 기본 데이터에 합칩니다. 시청 소식 등 다른 출처 항목은 그대로 둡니다. */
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
  console.log(`daangn: ${items.length}건 → src/data/notices.json (다른 출처 ${others.length}건 유지)`);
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
  // 필드 하나로만 조회해야 Firestore 색인을 따로 만들 필요가 없음. 당근 글만 지웁니다.
  const old = (await db.collection('notices').where('date', '<', cutoff).get()).docs.filter(
    (d) => d.get('source') === SOURCE,
  );

  const batch = db.batch();
  items.slice(0, 300).forEach((n) => batch.set(db.collection('notices').doc(n.id), n));
  old.slice(0, 150).forEach((d) => batch.delete(d.ref));
  batch.set(db.doc('meta/daangn'), { fetchedAt: new Date().toISOString(), count: items.length });
  await batch.commit();
  console.log(`daangn: ${items.length}건 저장, 오래된 ${Math.min(old.length, 150)}건 삭제`);
}

try {
  const items = await fetchDaangnNotices();
  if (process.argv.includes('--file')) await saveFile(items);
  else await saveFirestore(items);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
