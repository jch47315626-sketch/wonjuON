import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { getDb } from '@/lib/firebase';
import type { AgeGroup, Gender, Profile } from '@/data/profile';

/**
 * 이번 주 원주 투표 (Firestore polls). 질문은 운영자가 GitHub Actions 'post-poll' 로 올려요.
 * - polls/{id}: 질문·선택지·시작·마감 (앱은 읽기만)
 * - poll_tallies/{id}: 표 수 c0~c3, 연령대별 a20_0, 성별별 gf_0 (투표하면서 1씩 올림, 규칙이 지켜봐요)
 * - polls/{id}/votes/{uid}: 내 표 (나만 볼 수 있어요, 한 사람 한 표)
 * - polls/{id}/comments/{uid}: 한줄 의견 (한 사람 하나, 50자, 신고되면 숨김)
 * - polls/{id}/comments/{uid}/flags/{신고한 uid}: 신고 기록 (매일 아침 정리)
 */
export type Poll = {
  id: string;
  question: string;
  options: string[];
  /** 질문 아래 짧은 설명 (없어도 돼요) */
  note?: string;
  startsAt: Date;
  endsAt: Date;
};
export type Tally = Record<string, number>;
export type MyVote = { choice: number } | null;
export type PollComment = {
  uid: string;
  nickname: string;
  text: string;
  /** 이 사람이 고른 선택지 */
  choice: number;
  createdAt: Date | null;
};

export const COMMENT_MAX = 50;
/** 연령대·성별 결과는 그 무리에서 이만큼 투표해야 보여 줘요 (누가 뭘 골랐는지 짐작 못 하게) */
export const GROUP_MIN = 5;

export const COMMENT_REPORT_REASONS = [
  { code: 'abuse', label: '욕설·비하가 있어요' },
  { code: 'ad', label: '광고·도배예요' },
  { code: 'privacy', label: '남의 개인정보가 있어요' },
  { code: 'other', label: '기타' },
] as const;
export type CommentReportReason = (typeof COMMENT_REPORT_REASONS)[number]['code'];

const toDate = (v: unknown): Date | null =>
  v && typeof (v as Timestamp).toDate === 'function' ? (v as Timestamp).toDate() : null;

export function isOpen(p: Poll, now = Date.now()) {
  return p.startsAt.getTime() <= now && now < p.endsAt.getTime();
}

/** 지금 진행 중인 투표. 없으면 가장 최근에 시작한(끝난) 투표를 결과로 보여 줘요. */
export function pickCurrent(polls: Poll[], now = Date.now()): Poll | null {
  const started = polls
    .filter((p) => p.startsAt.getTime() <= now)
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());
  return started.find((p) => isOpen(p, now)) ?? started[0] ?? null;
}

/** 마감 글: '12월 31일(목)까지' */
export function endsText(p: Poll): string {
  const d = new Date(p.endsAt.getTime() - 1 + 9 * 3600_000);
  const w = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${w})까지`;
}

export function totalVotes(p: Poll, t: Tally): number {
  return p.options.reduce((s, _, i) => s + (t[`c${i}`] ?? 0), 0);
}

/** 무리(연령대 'a20', 성별 'gf')의 선택지별 표 수 */
export function groupCounts(p: Poll, t: Tally, group: string): number[] {
  return p.options.map((_, i) => t[`${group}_${i}`] ?? 0);
}

// ---------- 화면 미리보기(개발용) ----------
// Firestore 에 투표가 없을 때 개발 중에만 첫 투표를 예시로 보여 줘요. 실제 앱에서는 안 보여요.
const DEMO: Poll = {
  id: 'demo',
  question: '원주만두축제, 계속 해야 할까?',
  note: '해마다 가을 원주 도심에서 열리는 원주만두축제. 여러분 생각은 어때요?',
  options: ['계속해요', '바꿔서 계속해요', '그만해도 돼요'],
  startsAt: new Date('2026-12-10T00:00:00+09:00'),
  endsAt: new Date('2027-01-01T00:00:00+09:00'),
};
let demoState = {
  tally: { c0: 41, c1: 33, c2: 12, a20_0: 9, a20_1: 8, a20_2: 4, a30_0: 14, a30_1: 10, a30_2: 3, a40_0: 11, a40_1: 9, a40_2: 3, gf_0: 22, gf_1: 18, gf_2: 5, gm_0: 15, gm_1: 12, gm_2: 6 } as Tally,
  myVote: null as MyVote,
  comments: [
    { uid: 'd1', nickname: '단구동주민', text: '줄 서는 시간만 줄여 주면 계속 가고 싶어요', choice: 1, createdAt: new Date(Date.now() - 3600_000) },
    { uid: 'd2', nickname: '만두사랑', text: '원주 하면 만두죠! 내년에도 꼭 해 주세요', choice: 0, createdAt: new Date(Date.now() - 7200_000) },
    { uid: 'd3', nickname: '무실동아빠', text: '아이랑 가기엔 너무 붐벼서 장소를 넓혔으면', choice: 1, createdAt: new Date(Date.now() - 86400_000) },
  ] as PollComment[],
};
// 값을 바꿀 때마다 새 객체로 바꿔서 화면이 바뀐 걸 알아채게 해요 (React Compiler 가 옛 값을 기억해 두지 않도록)
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
function setDemo(next: Partial<typeof demoState>) {
  demoState = { ...demoState, ...next };
  emit();
}

/** 내가 한 표 ('투표id:uid' → 고른 번호). 홈 칸과 투표 화면이 같은 값을 봐요. */
let myVotes: Record<string, number> = {};
function rememberVote(key: string, choice: number) {
  myVotes = { ...myVotes, [key]: choice };
  emit();
}

// ---------- 읽기 ----------
type PollState = {
  loading: boolean;
  poll: Poll | null;
  tally: Tally;
  myVote: MyVote;
  comments: PollComment[];
  /** 개발용 예시 투표인지 */
  demo: boolean;
};

export function usePoll(profile: Profile | null): PollState {
  const [polls, setPolls] = useState<Poll[] | null>(() => (getDb() ? null : []));
  const [tally, setTally] = useState<Tally>({});
  const [comments, setComments] = useState<PollComment[]>([]);
  const votes = useSyncExternalStore(subscribe, () => myVotes, () => myVotes);
  const demoNow = useSyncExternalStore(subscribe, () => demoState, () => demoState);

  // 투표 목록 (열린 것만)
  useEffect(() => {
    const db = getDb();
    if (!db) return;
    getDocs(query(collection(db, 'polls'), where('status', '==', 'open')))
      .then((snap) =>
        setPolls(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              question: x.question,
              options: x.options ?? [],
              note: x.note || undefined,
              startsAt: toDate(x.startsAt) ?? new Date(0),
              endsAt: toDate(x.endsAt) ?? new Date(0),
            };
          }),
        ),
      )
      .catch((e) => {
        console.warn('투표를 불러오지 못했어요.', e);
        setPolls([]);
      });
  }, []);

  const real = polls ? pickCurrent(polls) : null;
  const demo = polls !== null && !real && __DEV__;
  const poll = real ?? (demo ? DEMO : null);
  const pollId = real?.id;

  // 표 수 (실시간)
  useEffect(() => {
    const db = getDb();
    if (!db || !pollId) return;
    return onSnapshot(
      doc(db, 'poll_tallies', pollId),
      (s) => setTally((s.data() as Tally) ?? {}),
      (e) => console.warn('투표 결과를 불러오지 못했어요.', e),
    );
  }, [pollId]);

  // 내 표
  const uid = profile?.uid;
  const voteKey = pollId && uid ? `${pollId}:${uid}` : null;
  useEffect(() => {
    const db = getDb();
    if (!db || !pollId || !uid || !voteKey || voteKey in myVotes) return;
    getDoc(doc(db, 'polls', pollId, 'votes', uid))
      .then((s) => {
        if (s.exists()) rememberVote(voteKey, s.data().choice);
      })
      .catch((e) => console.warn('내 투표를 불러오지 못했어요.', e));
  }, [pollId, uid, voteKey]);
  const myVote: MyVote = voteKey && voteKey in votes ? { choice: votes[voteKey] } : null;

  // 한줄 의견 (실시간, 숨긴 것 빼고)
  useEffect(() => {
    const db = getDb();
    if (!db || !pollId) return;
    return onSnapshot(
      query(collection(db, 'polls', pollId, 'comments'), where('hidden', '==', false)),
      (snap) =>
        setComments(
          snap.docs
            .map((d) => {
              const x = d.data();
              return {
                uid: d.id,
                nickname: x.nickname,
                text: x.text,
                choice: x.choice,
                createdAt: toDate(x.createdAt),
              };
            })
            .sort((a, b) => (b.createdAt?.getTime() ?? Date.now()) - (a.createdAt?.getTime() ?? Date.now())),
        ),
      (e) => console.warn('한줄 의견을 불러오지 못했어요.', e),
    );
  }, [pollId]);

  if (demo) {
    return {
      loading: false,
      poll: DEMO,
      tally: demoNow.tally,
      myVote: profile ? demoNow.myVote : null,
      comments: demoNow.comments,
      demo: true,
    };
  }
  return { loading: polls === null, poll, tally, myVote, comments, demo: false };
}

// ---------- 쓰기 ----------
/** 투표하기: 내 표 남기기 + 표 수 올리기를 한 번에 (둘 중 하나만 되는 일은 없어요) */
export async function castVote(
  poll: Poll,
  choice: number,
  profile: Profile,
  demo = false,
): Promise<void> {
  const keys = [
    `c${choice}`,
    profile.age ? `a${profile.age}_${choice}` : null,
    profile.gender ? `g${profile.gender}_${choice}` : null,
  ].filter((k): k is string => !!k);
  if (demo) {
    const tally = { ...demoState.tally };
    for (const k of keys) tally[k] = (tally[k] ?? 0) + 1;
    setDemo({ tally, myVote: { choice } });
    return;
  }
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const batch = writeBatch(db);
  batch.set(doc(db, 'polls', poll.id, 'votes', profile.uid), {
    choice,
    age: profile.age as AgeGroup,
    gender: profile.gender as Gender,
    createdAt: serverTimestamp(),
  });
  batch.update(
    doc(db, 'poll_tallies', poll.id),
    Object.fromEntries(keys.map((k) => [k, increment(1)])),
  );
  await batch.commit();
  rememberVote(`${poll.id}:${profile.uid}`, choice);
}

/** 한줄 의견 남기기 (투표한 사람만, 한 사람 하나) */
export async function postComment(
  poll: Poll,
  text: string,
  profile: Profile,
  choice: number,
  demo = false,
): Promise<void> {
  const t = text.trim().slice(0, COMMENT_MAX);
  if (demo) {
    setDemo({
      comments: [
        { uid: profile.uid, nickname: profile.nickname, text: t, choice, createdAt: new Date() },
        ...demoState.comments.filter((c) => c.uid !== profile.uid),
      ],
    });
    return;
  }
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const batch = writeBatch(db);
  batch.set(doc(db, 'polls', poll.id, 'comments', profile.uid), {
    nickname: profile.nickname,
    text: t,
    choice,
    hidden: false,
    reports: 0,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}

/** 내 의견 지우기 (지운 뒤 다시 쓸 수 있어요) */
export async function deleteMyComment(poll: Poll, profile: Profile, demo = false) {
  if (demo) {
    setDemo({ comments: demoState.comments.filter((c) => c.uid !== profile.uid) });
    return;
  }
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  await deleteDoc(doc(db, 'polls', poll.id, 'comments', profile.uid));
}

/** 의견 신고: 바로 숨기고, 신고 기록은 매일 아침 정리해서 운영자가 봐요 */
export async function reportComment(
  poll: Poll,
  commentUid: string,
  reason: CommentReportReason,
  profile: Profile,
  demo = false,
): Promise<void> {
  if (demo) {
    setDemo({ comments: demoState.comments.filter((c) => c.uid !== commentUid) });
    return;
  }
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const ref = doc(db, 'polls', poll.id, 'comments', commentUid);
  const batch = writeBatch(db);
  batch.update(ref, { hidden: true, reports: increment(1) });
  batch.set(doc(ref, 'flags', profile.uid), {
    reason,
    status: 'new',
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}
