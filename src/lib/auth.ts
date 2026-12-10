import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Platform } from 'react-native';

import { getDb } from '@/lib/firebase';

let auth: FirebaseAuth.Auth | null = null;

/**
 * 로그인(익명). 이름·전화번호 없이 휴대폰마다 보이지 않는 번호(uid)를 하나 받아요.
 * 휴대폰 앱에서는 앱을 껐다 켜도 같은 번호를 쓰도록 휴대폰 안에 기억해 둬요.
 * 앱을 지우면 번호가 바뀌어서 닉네임도 새로 만들어야 해요.
 */
export function getUserAuth(): FirebaseAuth.Auth | null {
  if (!getDb()) return null;
  if (!auth) {
    const app = getApps().length ? getApp() : null;
    if (!app) return null;
    if (Platform.OS === 'web') {
      auth = FirebaseAuth.getAuth(app);
    } else {
      // 휴대폰용 firebase/auth 에만 있는 함수라 타입에는 없어요
      const rnPersistence = (
        FirebaseAuth as unknown as {
          getReactNativePersistence: (s: typeof AsyncStorage) => FirebaseAuth.Persistence;
        }
      ).getReactNativePersistence;
      try {
        auth = FirebaseAuth.initializeAuth(app, { persistence: rnPersistence(AsyncStorage) });
      } catch {
        // 빠른 새로고침으로 두 번 부르면 이미 만들어져 있어요
        auth = FirebaseAuth.getAuth(app);
      }
    }
  }
  return auth;
}

/** 지난번 로그인을 다 불러온 뒤의 사용자 (없으면 null). 새로 로그인하지는 않아요. */
export async function currentUser(): Promise<FirebaseAuth.User | null> {
  const a = getUserAuth();
  if (!a) return null;
  await a.authStateReady();
  return a.currentUser;
}

/** 로그인이 안 돼 있으면 익명으로 로그인해요 (닉네임을 만들 때만 불러요). */
export async function ensureSignedIn(): Promise<FirebaseAuth.User> {
  const a = getUserAuth();
  if (!a) throw new Error('Firebase 설정이 없어요.');
  await a.authStateReady();
  if (a.currentUser) return a.currentUser;
  const cred = await FirebaseAuth.signInAnonymously(a);
  return cred.user;
}
