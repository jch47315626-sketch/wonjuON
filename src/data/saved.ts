import { createLocalStore } from '@/lib/local-store';
import { cancelDeadlineAlert, scheduleDeadlineAlert } from '@/lib/notify';
import type { AlbaPost, EventItem, Job, Restaurant } from '@/types';

import { settingsStore } from './settings';

/** 저장한 것 하나. 저장한 그때의 내용을 통째로 기억해서, 목록에서 빠져도 다시 볼 수 있어요. */
export type SavedItem =
  | { kind: 'restaurant'; id: string; savedAt: string; item: Restaurant }
  | { kind: 'event'; id: string; savedAt: string; item: EventItem }
  | { kind: 'job'; id: string; savedAt: string; item: Job }
  | { kind: 'alba'; id: string; savedAt: string; item: AlbaPost };

export type SavedKind = SavedItem['kind'];

type State = { items: SavedItem[] };

/** 휴대폰 안에만 저장 (서버로 보내지 않음) */
export const savedStore = createLocalStore<State>('wonjuon.saved', { items: [] });

const keyOf = (kind: SavedKind, id: string) => `${kind}:${id}`;

export function useSaved() {
  return savedStore.use().items;
}

export function useIsSaved(kind: SavedKind, id: string) {
  return savedStore.use().items.some((s) => keyOf(s.kind, s.id) === keyOf(kind, id));
}

/** 마감일이 있는 저장 항목 (일자리·알바) */
export function deadlineOf(s: SavedItem): { date: string; title: string } | null {
  if (s.kind === 'job' && s.item.deadline) return { date: s.item.deadline, title: s.item.title };
  if (s.kind === 'alba') return { date: s.item.deadline, title: `${s.item.store} ${s.item.title}` };
  return null;
}

/** 저장돼 있으면 빼고, 없으면 넣어요. 저장하면 true. */
export function toggleSaved(entry: Omit<SavedItem, 'savedAt'>): boolean {
  const k = keyOf(entry.kind, entry.id);
  const exists = savedStore.get().items.some((s) => keyOf(s.kind, s.id) === k);
  if (exists) {
    savedStore.set((st) => ({ items: st.items.filter((s) => keyOf(s.kind, s.id) !== k) }));
    cancelDeadlineAlert(k);
    return false;
  }
  const saved = { ...entry, savedAt: new Date().toISOString() } as SavedItem;
  savedStore.set((st) => ({ items: [saved, ...st.items] }));
  const d = deadlineOf(saved);
  if (d && settingsStore.get().deadlineAlert) scheduleDeadlineAlert(k, d.date, d.title);
  return true;
}

/** 마감 알림을 켜고 끌 때 저장한 공고 전체에 다시 적용 */
export async function rescheduleAllDeadlines(on: boolean) {
  for (const s of savedStore.get().items) {
    const d = deadlineOf(s);
    if (!d) continue;
    const k = keyOf(s.kind, s.id);
    if (on) await scheduleDeadlineAlert(k, d.date, d.title);
    else await cancelDeadlineAlert(k);
  }
}
