import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * 휴대폰 안에만 저장하는 작은 저장소 (로그인 없이 씀).
 * 앱을 켜면 한 번 불러오고, 바꿀 때마다 바로 저장해요. 여러 화면이 같은 값을 함께 봐요.
 */
export function createLocalStore<T>(key: string, initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const ready = AsyncStorage.getItem(key)
    .then((raw) => {
      if (raw) {
        value = { ...initial, ...JSON.parse(raw) } as T;
        emit();
      }
    })
    .catch((e) => console.warn(`${key} 을(를) 불러오지 못했어요.`, e));

  const get = () => value;
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === 'function' ? (next as (p: T) => T)(value) : next;
    emit();
    AsyncStorage.setItem(key, JSON.stringify(value)).catch((e) =>
      console.warn(`${key} 을(를) 저장하지 못했어요.`, e),
    );
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  const use = () => useSyncExternalStore(subscribe, get, get);

  return { get, set, use, ready };
}
