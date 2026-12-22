/**
 * 업체·알바 공고 신고(Firestore reports)를 업체별로 묶어 읽기 쉬운 글로 보여줍니다.
 * 원주 투표 한줄 의견 신고(polls/…/comments/…/flags)도 함께 보여 줘요. 신고된 의견은 앱에서 이미 숨겨져 있어요.
 * 알바 공고(businessId "alba:…")는 신고가 3건 쌓이면 alba_posts 의 status 를 hidden 으로 바꿔 내립니다.
 *
 *   npm run report:summary                 아직 확인 안 한(new) 신고만
 *   npm run report:summary -- --all        모든 신고
 *   npm run report:summary -- --since=2026-12-01   그날 이후 신고만
 *   npm run report:summary -- --json       글 대신 JSON 으로
 *   npm run report:summary -- --mark-seen  보여준 신고를 '확인함'(seen)으로 바꿈
 *   --ids-out=파일   보여준 신고 id 를 파일에 적음 (매일 아침 자동 보고용)
 *   --mark-ids=파일  그 파일의 신고만 '확인함'으로 바꾸고 끝냄 (보고가 올라간 뒤에)
 *
 * 필요한 값: FIREBASE_SERVICE_ACCOUNT  Firebase 서비스 계정 키 JSON (파일 내용 전체, .env.local 또는 환경 변수)
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const args = process.argv.slice(2);
const all = args.includes('--all');
const asJson = args.includes('--json');
const markSeen = args.includes('--mark-seen');
const since = args.find((a) => a.startsWith('--since='))?.slice('--since='.length);

const idsOut = args.find((a) => a.startsWith('--ids-out='))?.slice('--ids-out='.length);
const markIds = args.find((a) => a.startsWith('--mark-ids='))?.slice('--mark-ids='.length);

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.error('FIREBASE_SERVICE_ACCOUNT 가 없습니다 (서비스 계정 키 JSON 전체).');
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

if (markIds) {
  const { readFileSync } = await import('node:fs');
  const ids = readFileSync(markIds, 'utf8').split('\n').filter(Boolean);
  for (let i = 0; i < ids.length; i += 400) {
    const batch = db.batch();
    for (const id of ids.slice(i, i + 400))
      batch.update(
        id.startsWith('flag:') ? db.doc(id.slice('flag:'.length)) : db.collection('reports').doc(id),
        { status: 'seen' },
      );
    await batch.commit();
  }
  console.error(`${ids.length}건을 확인함(seen)으로 바꿨습니다.`);
  process.exit(0);
}

// 동네 알바 공고는 신고가 3번 쌓이면 바로 내려요 (사장님이 직접 올려 아무도 먼저 확인하지 않으니까)
const ALBA_HIDE_AT = 3;
{
  const albaSnap = await db
    .collection('reports')
    .where('businessId', '>=', 'alba:')
    .where('businessId', '<', 'alba;')
    .get();
  const counts = new Map();
  for (const d of albaSnap.docs) {
    const id = d.data().businessId.slice('alba:'.length);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const [id, n] of counts) {
    if (n < ALBA_HIDE_AT) continue;
    const ref = db.collection('alba_posts').doc(id);
    const post = await ref.get();
    if (post.exists && post.data().status === 'open') {
      await ref.update({ status: 'hidden', hiddenReason: `신고 ${n}건` });
      console.error(`알바 공고 ${id} 를 신고 ${n}건으로 내렸습니다.`);
    }
  }
}

let q = db.collection('reports');
if (!all) q = q.where('status', '==', 'new');
const snap = await q.get();

const kst = (d) =>
  new Date(d.getTime() + 9 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ');
const reports = snap.docs
  .map((d) => {
    const x = d.data();
    const at = x.createdAt?.toDate?.() ?? null;
    return { id: d.id, ...x, at, atText: at ? kst(at) : '' };
  })
  .filter((r) => !since || (r.atText && r.atText.slice(0, 10) >= since));

// 원주 투표 한줄 의견 신고 (새것만). 의견마다 묶어요.
const flagSnap = await db.collectionGroup('flags').get();
const flags = flagSnap.docs
  .filter((d) => d.ref.path.startsWith('polls/') && (all || d.data().status === 'new'))
  .map((d) => ({ path: d.ref.path, ...d.data(), at: d.data().createdAt?.toDate?.() ?? null }));
const FLAG_LABELS = {
  abuse: '욕설·비하',
  ad: '광고·도배',
  privacy: '개인정보',
  other: '기타',
};
const byComment = new Map();
for (const f of flags) {
  const commentPath = f.path.split('/').slice(0, 4).join('/');
  const g = byComment.get(commentPath) ?? { commentPath, flags: [] };
  g.flags.push(f);
  byComment.set(commentPath, g);
}
const flagGroups = [];
for (const g of byComment.values()) {
  const [comment, poll] = await Promise.all([
    db.doc(g.commentPath).get(),
    db.doc(g.commentPath.split('/').slice(0, 2).join('/')).get(),
  ]);
  flagGroups.push({ ...g, comment: comment.data() ?? {}, question: poll.data()?.question ?? '' });
}

// 업체별로 묶고, 신고 많은 업체부터
const byBiz = new Map();
for (const r of reports) {
  const g = byBiz.get(r.businessId) ?? {
    businessId: r.businessId,
    businessName: r.businessName,
    keywords: r.keywords ?? [],
    reports: [],
  };
  g.reports.push(r);
  byBiz.set(r.businessId, g);
}
const groups = [...byBiz.values()].sort((a, b) => b.reports.length - a.reports.length);

if (asJson) {
  console.log(
    JSON.stringify(
      groups.map((g) => ({
        ...g,
        reports: g.reports.map(({ at, ...r }) => r),
      })),
      null,
      2,
    ),
  );
} else if (groups.length === 0 && flagGroups.length === 0) {
  console.log(all ? '신고가 없습니다.' : '새 신고가 없습니다.');
} else if (groups.length) {
  console.log(`# 업체 신고 ${reports.length}건 (업체 ${groups.length}곳)\n`);
  for (const g of groups) {
    const reasons = new Map();
    for (const r of g.reports) reasons.set(r.reasonLabel, (reasons.get(r.reasonLabel) ?? 0) + 1);
    console.log(`## ${g.businessName} — ${g.reports.length}건`);
    console.log(`- 업체 id: ${g.businessId}`);
    console.log(`- 사유: ${[...reasons].map(([k, n]) => `${k} ${n}건`).join(', ')}`);
    console.log(`- 등록 키워드: ${g.keywords.map((k) => `#${k}`).join(' ') || '(없음)'}`);
    const queries = [...new Set(g.reports.map((r) => r.query).filter(Boolean))];
    if (queries.length) console.log(`- 신고할 때 검색한 말: ${queries.join(', ')}`);
    for (const r of g.reports) {
      if (r.memo) console.log(`  - ${r.atText} “${r.memo}”`);
    }
    console.log('');
  }
}

if (!asJson && flagGroups.length) {
  console.log(`# 원주 투표 한줄 의견 신고 ${flags.length}건 (의견 ${flagGroups.length}개)\n`);
  console.log('신고된 의견은 앱에서 바로 숨겨졌어요. 문제없는 의견이면 Firebase 콘솔에서 그 문서의 hidden 을 false 로 바꾸면 다시 보여요.\n');
  for (const g of flagGroups) {
    const reasons = new Map();
    for (const f of g.flags) {
      const label = FLAG_LABELS[f.reason] ?? f.reason;
      reasons.set(label, (reasons.get(label) ?? 0) + 1);
    }
    console.log(`## “${g.comment.text ?? '(지워진 의견)'}” — ${g.comment.nickname ?? ''}`);
    console.log(`- 투표: ${g.question}`);
    console.log(`- 사유: ${[...reasons].map(([k, n]) => `${k} ${n}건`).join(', ')}`);
    console.log(`- 문서: ${g.commentPath}`);
    console.log('');
  }
}

if (idsOut) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(
    idsOut,
    [
      ...reports.filter((r) => r.status === 'new').map((r) => r.id),
      ...flags.filter((f) => f.status === 'new').map((f) => `flag:${f.path}`),
    ].join('\n'),
  );
}

if (markSeen && reports.length) {
  const batch = db.batch();
  for (const r of reports.filter((x) => x.status === 'new'))
    batch.update(db.collection('reports').doc(r.id), { status: 'seen' });
  await batch.commit();
  console.error(`${reports.length}건을 확인함(seen)으로 바꿨습니다.`);
}
