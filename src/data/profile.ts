import { doc, getDoc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { useSyncExternalStore } from 'react';

import { currentUser, ensureSignedIn } from '@/lib/auth';
import { getDb } from '@/lib/firebase';
import { hasBadWord } from '@/utils/bad-words';

/** 연령대 (고르지 않아도 돼요). '60' 은 60대 이상 */
export const AGE_GROUPS = [
  { id: '10', label: '10대' },
  { id: '20', label: '20대' },
  { id: '30', label: '30대' },
  { id: '40', label: '40대' },
  { id: '50', label: '50대' },
  { id: '60', label: '60대 이상' },
] as const;
export const GENDERS = [
  { id: 'f', label: '여성' },
  { id: 'm', label: '남성' },
] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number]['id'] | '';
export type Gender = (typeof GENDERS)[number]['id'] | '';

export type Profile = { uid: string; nickname: string; age: AgeGroup; gender: Gender };

type State = { loading: boolean; profile: Profile | null };

/**
 * 내 닉네임 (Firestore users/{uid}). 닉네임을 만든 사람만 투표·한줄 의견을 쓸 수 있어요.
 * 닉네임은 nicknames/{소문자 닉네임} 문서로 겹치지 않게 지켜요.
 */
let state: State = { loading: true, profile: null };
const listeners = new Set<() => void>();
const setState = (s: State) => {
  state = s;
  listeners.forEach((l) => l());
};
let started = false;

function load() {
  if (started) return;
  started = true;
  currentUser()
    .then(async (user) => {
      const db = getDb();
      if (!user || !db) return setState({ loading: false, profile: null });
      const snap = await getDoc(doc(db, 'users', user.uid));
      const d = snap.data();
      setState({
        loading: false,
        profile: d
          ? { uid: user.uid, nickname: d.nickname, age: d.age ?? '', gender: d.gender ?? '' }
          : null,
      });
    })
    .catch((e) => {
      console.warn('닉네임을 불러오지 못했어요.', e);
      setState({ loading: false, profile: null });
    });
}

export function useProfile(): State {
  load();
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

/** 닉네임 규칙: 2~10자, 한글·영어·숫자만 */
export function checkNickname(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return '닉네임은 2글자 이상이에요.';
  if (n.length > 10) return '닉네임은 10글자까지예요.';
  if (!/^[가-힣A-Za-z0-9]+$/.test(n)) return '한글·영어·숫자만 쓸 수 있어요. (띄어쓰기 안 돼요)';
  if (hasBadWord(n)) return '쓸 수 없는 말이 들어 있어요.';
  return null;
}

/** 닉네임 만들기. 이미 누가 쓰고 있으면 'taken' */
export async function createNickname(
  name: string,
  age: AgeGroup,
  gender: Gender,
): Promise<'ok' | 'taken'> {
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  const nickname = name.trim();
  const key = nickname.toLowerCase();
  const user = await ensureSignedIn();
  const taken = await getDoc(doc(db, 'nicknames', key));
  if (taken.exists() && taken.data().uid !== user.uid) return 'taken';
  const batch = writeBatch(db);
  batch.set(doc(db, 'nicknames', key), { uid: user.uid, createdAt: serverTimestamp() });
  batch.set(doc(db, 'users', user.uid), {
    nickname,
    nickKey: key,
    age,
    gender,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (e) {
    // 그 사이에 다른 사람이 같은 닉네임을 만들었을 때
    const again = await getDoc(doc(db, 'nicknames', key)).catch(() => null);
    if (again?.exists() && again.data().uid !== user.uid) return 'taken';
    throw e;
  }
  setState({ loading: false, profile: { uid: user.uid, nickname, age, gender } });
  return 'ok';
}

/** 연령대·성별 바꾸기 (이미 한 투표는 그대로예요) */
export async function updateAgeGender(age: AgeGroup, gender: Gender): Promise<void> {
  const db = getDb();
  const p = state.profile;
  if (!db || !p) throw new Error('닉네임이 없어요.');
  await updateDoc(doc(db, 'users', p.uid), { age, gender });
  setState({ loading: false, profile: { ...p, age, gender } });
}

/** 화면 미리보기(개발용)에서만: 닉네임이 있는 것처럼 */
export function __setDemoProfile(profile: Profile | null) {
  setState({ loading: false, profile });
}
