/**
 * 원주 투표 올리기 (Firestore polls + poll_tallies). 앱은 투표를 읽기만 해서, 질문은 여기서만 올려요.
 *
 *   node scripts/post-poll.mjs --seed
 *       scripts/polls.json 의 예약 목록 중 아직 없는 것만 올려요 (이미 있으면 건드리지 않아요)
 *   node scripts/post-poll.mjs --question="질문" --options="가/나/다" [--note="설명"] [--starts=2027-01-11] [--ends=2027-01-17]
 *       새 질문 하나. starts 를 안 주면 오늘, ends 를 안 주면 시작한 주의 일요일까지
 *   node scripts/post-poll.mjs --close=투표id
 *       투표를 내려요 (status: closed, 앱에서 안 보여요)
 *   --dry   올리지 않고 무엇을 올릴지만 보여 줘요
 *
 * 필요한 값: FIREBASE_SERVICE_ACCOUNT  Firebase 서비스 계정 키 JSON
 */
import { readFileSync } from 'node:fs';

import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  }),
);
const dry = !!args.dry;

const AGES = ['10', '20', '30', '40', '50', '60'];
const GENDERS = ['f', 'm'];

/** 'YYYY-MM-DD' 한국 시간 0시 */
const kstStart = (d) => new Date(`${d}T00:00:00+09:00`);
const kstToday = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
/** 그 날짜가 든 주의 일요일 */
function sundayOf(d) {
  const t = kstStart(d);
  const dow = new Date(t.getTime() + 9 * 3600_000).getUTCDay();
  const add = (7 - dow) % 7;
  return new Date(t.getTime() + add * 86400_000 + 9 * 3600_000).toISOString().slice(0, 10);
}

function check(p) {
  if (!p.question || p.question.length > 60) throw new Error(`질문은 1~60자: ${p.question}`);
  if (!Array.isArray(p.options) || p.options.length < 2 || p.options.length > 4)
    throw new Error(`선택지는 2~4개: ${p.options}`);
  if (p.options.some((o) => !o || o.length > 20)) throw new Error('선택지는 1~20자');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.starts) || !/^\d{4}-\d{2}-\d{2}$/.test(p.ends))
    throw new Error('날짜는 YYYY-MM-DD');
  if (p.ends < p.starts) throw new Error('끝나는 날이 시작보다 빨라요');
}

function docs(p) {
  const poll = {
    question: p.question,
    note: p.note ?? '',
    options: p.options,
    status: 'open',
    startsAt: Timestamp.fromDate(kstStart(p.starts)),
    // 끝나는 날 밤 12시(다음 날 0시)까지
    endsAt: Timestamp.fromDate(new Date(kstStart(p.ends).getTime() + 86400_000)),
    createdAt: Timestamp.now(),
  };
  const tally = {};
  p.options.forEach((_, i) => {
    tally[`c${i}`] = 0;
    for (const a of AGES) tally[`a${a}_${i}`] = 0;
    for (const g of GENDERS) tally[`g${g}_${i}`] = 0;
  });
  return { poll, tally };
}

let list = [];
if (args.seed) {
  list = JSON.parse(readFileSync(new URL('./polls.json', import.meta.url), 'utf8')).polls;
} else if (args.question) {
  const starts = typeof args.starts === 'string' && args.starts ? args.starts : kstToday();
  list = [
    {
      id: `${starts}-${Math.random().toString(36).slice(2, 7)}`,
      question: String(args.question).trim(),
      note: typeof args.note === 'string' ? args.note.trim() : '',
      options: String(args.options ?? '')
        .split(/[/\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
      starts,
      ends: typeof args.ends === 'string' && args.ends ? args.ends : sundayOf(starts),
    },
  ];
} else if (!args.close) {
  console.error('--seed, --question=… 또는 --close=… 중 하나를 주세요.');
  process.exit(1);
}
list.forEach(check);

if (dry) {
  for (const p of list) console.log(JSON.stringify({ id: p.id, ...docs(p).poll }, null, 2));
  process.exit(0);
}

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.error('FIREBASE_SERVICE_ACCOUNT 가 없습니다 (서비스 계정 키 JSON 전체).');
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(raw)) });
const db = getFirestore();

if (args.close) {
  await db.collection('polls').doc(String(args.close)).update({ status: 'closed' });
  console.log(`투표 ${args.close} 를 내렸어요.`);
  process.exit(0);
}

for (const p of list) {
  const ref = db.collection('polls').doc(p.id);
  if ((await ref.get()).exists) {
    console.log(`이미 있어요: ${p.id} (${p.question})`);
    continue;
  }
  const { poll, tally } = docs(p);
  const batch = db.batch();
  batch.set(ref, poll);
  batch.set(db.collection('poll_tallies').doc(p.id), tally);
  await batch.commit();
  console.log(`올렸어요: ${p.id} · ${p.question} · ${p.starts} ~ ${p.ends} · ${p.options.join(' / ')}`);
}
