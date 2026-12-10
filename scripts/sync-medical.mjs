/**
 * 원주 약국·병의원·응급실 목록을 Firestore 문서 summaries/medical 하나에 저장해요.
 * GitHub Actions 가 매일 새벽 5시에 실행합니다 (.github/workflows/sync-medical.yml).
 *
 *   node scripts/sync-medical.mjs          Firestore 에 저장 (DATA_GO_KR_KEY 또는 TOURAPI_KEY, FIREBASE_SERVICE_ACCOUNT)
 *   node scripts/sync-medical.mjs --file   src/data/medical.json 으로 저장 (미리보기)
 */
import { writeFile } from 'node:fs/promises';

import { carryOverDerm, fetchWonjuMedical, SOURCE } from './medical.mjs';
import { requireDataKey } from './public-data.mjs';

requireDataKey();
const { out, failed } = await fetchWonjuMedical();
if (failed.length === 3) process.exit(1);

const doc = { fetchedAt: new Date().toISOString(), source: SOURCE, ...out };
console.log(
  `약국 ${out.pharmacies.length}, 병의원 ${out.clinics.length}, 응급실 ${out.ers.length} (크기 ${Math.round(JSON.stringify(doc).length / 1024)}KB)`,
);

if (process.argv.includes('--file')) {
  await writeFile(new URL('../src/data/medical.json', import.meta.url), JSON.stringify(doc) + '\n');
  console.log('→ src/data/medical.json');
} else {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });
  // 피부과 전문의 수(심평원)를 이번에 못 읽은 병원은 지난번 값을 그대로 써요
  const prev = (await db.doc('summaries/medical').get()).data();
  const carried = carryOverDerm(doc.clinics, prev?.clinics);
  if (carried) console.log(`피부과 전문의 수: ${carried}곳은 지난번 값 사용`);
  // 실패한 목록은 지난번 것을 그대로 둬요
  const keep = Object.fromEntries(Object.entries(doc).filter(([k]) => !failed.includes(k)));
  await db.doc('summaries/medical').set(keep, { merge: true });
  console.log(`summaries/medical 저장 (실패: ${failed.join(', ') || '없음'})`);
}
