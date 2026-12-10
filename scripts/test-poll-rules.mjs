// 원주 투표 Firestore 규칙 시험. 실행: 빈 폴더에서 npm i firebase-tools @firebase/rules-unit-testing firebase --legacy-peer-deps 후
// firestore.rules 와 {"firestore":{"rules":"firestore.rules"}} firebase.json 을 두고
// npx firebase emulators:exec --only firestore --project demo-test "node test-poll-rules.mjs"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, setDoc, getDoc, writeBatch, serverTimestamp, increment, Timestamp, collection, query, where, getDocs, updateDoc, deleteDoc } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
let pass = 0, fail = 0;
async function t(name, p, ok = true) {
  try { await (ok ? assertSucceeds(p) : assertFails(p)); pass++; console.log('ok  ', name); }
  catch (e) { fail++; console.log('FAIL', name, e.message?.slice(0, 200)); }
}
const db = (uid) => env.authenticatedContext(uid).firestore();
const anon = env.unauthenticatedContext().firestore();
function nick(d, uid, name, age = '', gender = '') {
  const b = writeBatch(d);
  b.set(doc(d, 'nicknames', name.toLowerCase()), { uid, createdAt: serverTimestamp() });
  b.set(doc(d, 'users', uid), { nickname: name, nickKey: name.toLowerCase(), age, gender, createdAt: serverTimestamp() });
  return b.commit();
}
await t('nick A', nick(db('A'), 'A', '만두사랑', '30', 'f'));
await t('nick B same name (case)', nick(db('B'), 'B', '만두사랑'), false);
await t('nick B bad word', nick(db('B'), 'B', '개새끼야'), false);
await t('nick B spaced bad', nick(db('B'), 'B', '씨1발'), false);
await t('nick B ok', nick(db('B'), 'B', 'Danggu'));
await t('nick C ok', nick(db('C'), 'C', '무실동'));
await t('nick A again (second)', nick(db('A'), 'A', '다른이름'), false);
await t('read own user', getDoc(doc(db('A'), 'users', 'A')));
await t('read other user', getDoc(doc(db('B'), 'users', 'A')), false);
await t('update age', updateDoc(doc(db('B'), 'users', 'B'), { age: '20', gender: 'm' }));
await t('update nickname', updateDoc(doc(db('B'), 'users', 'B'), { nickname: 'xx' }), false);

await env.withSecurityRulesDisabled(async (c) => {
  const d = c.firestore();
  const z = {}; for (let i = 0; i < 3; i++) { z['c'+i]=0; for (const a of ['10','20','30','40','50','60']) z[`a${a}_${i}`]=0; for (const g of ['f','m']) z[`g${g}_${i}`]=0; }
  await setDoc(doc(d, 'polls', 'p1'), { question: 'q', options: ['a','b','c'], status: 'open', startsAt: Timestamp.fromMillis(Date.now()-3600e3), endsAt: Timestamp.fromMillis(Date.now()+3600e3) });
  await setDoc(doc(d, 'poll_tallies', 'p1'), z);
  await setDoc(doc(d, 'polls', 'p2'), { question: 'q', options: ['a','b'], status: 'open', startsAt: Timestamp.fromMillis(Date.now()+3600e3), endsAt: Timestamp.fromMillis(Date.now()+7200e3) });
  await setDoc(doc(d, 'poll_tallies', 'p2'), { c0: 0, c1: 0 });
});
function vote(d, uid, choice, age, gender, keys, pid = 'p1') {
  const b = writeBatch(d);
  b.set(doc(d, 'polls', pid, 'votes', uid), { choice, age, gender, createdAt: serverTimestamp() });
  b.update(doc(d, 'poll_tallies', pid), Object.fromEntries(keys.map((k) => [k, increment(1)])));
  return b.commit();
}
await t('anon vote', vote(anon, 'X', 0, '', '', ['c0']), false);
await t('no-nick vote', vote(db('Z'), 'Z', 0, '', '', ['c0']), false);
await t('A vote missing age key', vote(db('A'), 'A', 1, '30', 'f', ['c1', 'gf_1']), false);
await t('A vote extra key', vote(db('A'), 'A', 1, '30', 'f', ['c1', 'a30_1', 'gf_1', 'c2']), false);
await t('A vote wrong choice key', vote(db('A'), 'A', 1, '30', 'f', ['c0', 'a30_1', 'gf_1']), false);
await t('A vote only vote doc', setDoc(doc(db('A'), 'polls', 'p1', 'votes', 'A'), { choice: 1, age: '30', gender: 'f', createdAt: serverTimestamp() }), false);
await t('A vote only tally', updateDoc(doc(db('A'), 'poll_tallies', 'p1'), { c1: increment(1) }), false);
await t('A vote ok', vote(db('A'), 'A', 1, '30', 'f', ['c1', 'a30_1', 'gf_1']));
await t('A vote twice', vote(db('A'), 'A', 0, '30', 'f', ['c0', 'a30_0', 'gf_0']), false);
await t('B vote no age/gender', vote(db('B'), 'B', 2, '', '', ['c2']));
await t('C vote out of range', vote(db('C'), 'C', 3, '', '', ['c3']), false);
await t('C vote future poll', vote(db('C'), 'C', 0, '', '', ['c0'], 'p2'), false);
await t('read own vote', getDoc(doc(db('A'), 'polls', 'p1', 'votes', 'A')));
await t('read other vote', getDoc(doc(db('B'), 'polls', 'p1', 'votes', 'A')), false);
await t('read tally anon', getDoc(doc(anon, 'poll_tallies', 'p1')));

const cm = (d, uid, text, choice, extra = {}) => setDoc(doc(d, 'polls', 'p1', 'comments', uid), { nickname: extra.nickname ?? (uid === 'A' ? '만두사랑' : 'Danggu'), text, choice, hidden: false, reports: 0, createdAt: serverTimestamp() });
await t('C comment without vote', setDoc(doc(db('C'), 'polls', 'p1', 'comments', 'C'), { nickname: '무실동', text: 'hi', choice: 0, hidden: false, reports: 0, createdAt: serverTimestamp() }), false);
await t('A comment wrong choice', cm(db('A'), 'A', '좋아요', 0), false);
await t('A comment fake nickname', cm(db('A'), 'A', '좋아요', 1, { nickname: 'Danggu' }), false);
await t('A comment bad word', cm(db('A'), 'A', '이건 좀 ㅅ ㅂ 별로', 1), false);
await t('A comment too long', cm(db('A'), 'A', '가'.repeat(51), 1), false);
await t('A comment ok', cm(db('A'), 'A', '줄 서는 시간만 줄여 주세요', 1));
await t('B comment ok', cm(db('B'), 'B', '그만해도 돼요', 2));
await t('list visible anon', getDocs(query(collection(anon, 'polls', 'p1', 'comments'), where('hidden', '==', false))));
await t('list all anon', getDocs(collection(anon, 'polls', 'p1', 'comments')), false);
function report(d, me, target) {
  const b = writeBatch(d);
  const ref = doc(d, 'polls', 'p1', 'comments', target);
  b.update(ref, { hidden: true, reports: increment(1) });
  b.set(doc(ref, 'flags', me), { reason: 'abuse', status: 'new', createdAt: serverTimestamp() });
  return b.commit();
}
await t('A report own', report(db('A'), 'A', 'A'), false);
await t('anon report', report(anon, 'X', 'B'), false);
await t('hide without flag', updateDoc(doc(db('A'), 'polls', 'p1', 'comments', 'B'), { hidden: true, reports: 1 }), false);
await t('A report B', report(db('A'), 'A', 'B'));
await t('A report B again', report(db('A'), 'A', 'B'), false);
await t('B delete hidden', deleteDoc(doc(db('B'), 'polls', 'p1', 'comments', 'B')), false);
await t('A delete own', deleteDoc(doc(db('A'), 'polls', 'p1', 'comments', 'A')));
await t('A delete B', deleteDoc(doc(db('A'), 'polls', 'p1', 'comments', 'B')), false);
await t('anon read poll', getDoc(doc(anon, 'polls', 'p1')));
await t('A write poll', updateDoc(doc(db('A'), 'polls', 'p1'), { status: 'x' }), false);
await t('nick get anon', getDoc(doc(anon, 'nicknames', '만두사랑')));
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
