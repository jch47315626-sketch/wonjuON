/**
 * 다음 주 '원주 투표' 질문 후보를 뽑아요: 지난 7일 원주 뉴스(여러 언론사가 다룬 일 먼저)와 시청·당근 소식.
 * 글로 보여 주면 GitHub 이슈(라벨 '투표후보')로 남기고, 운영자(또는 Claude)가 골라 질문으로 다듬어
 * '원주 투표 올리기' 작업으로 올려요.
 *
 *   node scripts/poll-candidates.mjs           후보 글 (진행 중인 투표가 4일 넘게 남았으면 '건너뜀')
 *   node scripts/poll-candidates.mjs --force   남은 기간과 상관없이
 *
 * FIREBASE_SERVICE_ACCOUNT 가 있으면 시청 소식과 진행 중인 투표도 봐요 (없으면 뉴스만).
 */
import { cluster, fetchWonjuNews, scoreGroup } from './news.mjs';

const force = process.argv.includes('--force');
const DAYS = 7;
const now = new Date();
const since = now.getTime() - DAYS * 86400_000;

let db = null;
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (raw) {
  const { cert, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({ credential: cert(JSON.parse(raw)) });
  db = getFirestore();
}

// 아직 다음 질문이 필요 없으면 건너뛰어요 (진행 중이거나 예약된 투표가 4일 넘게 남음)
if (db && !force) {
  const open = await db.collection('polls').where('status', '==', 'open').get();
  const lastEnd = Math.max(0, ...open.docs.map((d) => d.data().endsAt?.toMillis?.() ?? 0));
  if (lastEnd - now.getTime() > 4 * 86400_000) {
    const kst = new Date(lastEnd - 1 + 9 * 3600_000).toISOString().slice(0, 10);
    console.error(`건너뜀: 지금 투표가 ${kst} 까지라 아직 새 질문이 필요 없어요.`);
    process.exit(0);
  }
}

const { items } = await fetchWonjuNews(now, DAYS * 24);
const week = items.filter((n) => new Date(n.publishedAt).getTime() >= since);
const groups = cluster(week)
  .map((g) => ({ g, ...scoreGroup(g, now) }))
  // 지난 일주일 전체라 '최근' 점수 대신 기사 수·언론사 수를 봐요
  .sort((a, b) => b.presses - a.presses || b.g.length - a.g.length || b.score - a.score)
  .slice(0, 8);

let notices = [];
if (db) {
  const from = new Date(since + 9 * 3600_000).toISOString().slice(0, 10);
  const snap = await db.collection('notices').where('date', '>=', from).get();
  notices = snap.docs
    .map((d) => d.data())
    .filter((n) => n.topic !== '모집·채용')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
}

const kstDate = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
const out = [];
out.push(`# 다음 원주 투표 후보 (${kstDate})\n`);
out.push('지난 7일 동안 원주에서 많이 이야기된 일이에요. 하나 골라 Claude 에게 "투표 후보 N번으로 올려줘"라고 하면 질문과 선택지로 다듬어 올려 드려요.\n');
out.push('## 뉴스 (여러 언론사가 다룬 일 먼저)\n');
groups.forEach(({ g, presses }, i) => {
  const lead = [...g].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
  out.push(`${i + 1}. ${lead.title} — 기사 ${g.length}건 · 언론사 ${presses}곳 · [원문](${lead.url})`);
});
if (!groups.length) out.push('(지난 7일 뉴스를 못 모았어요)');
if (notices.length) {
  out.push('\n## 시청·동네 소식\n');
  notices.forEach((n, i) => out.push(`${groups.length + i + 1}. ${n.title} — ${n.board} · ${n.date} · [원문](${n.url})`));
}
out.push('\n---\n질문 만드는 요령: 찬반이 갈리거나 생활에 닿는 일, 선택지 2~4개, 누구를 탓하는 질문은 피하기.');
console.log(out.join('\n'));
