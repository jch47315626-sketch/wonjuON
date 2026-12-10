import { createLocalStore } from '@/lib/local-store';
import type { TrashArea } from '@/utils/trash';

export type Settings = {
  /** 글씨 크게 (모든 글씨 1.25배) */
  bigText: boolean;
  /** 쓰레기 배출 알림 (배출하는 날 저녁 6시 30분) */
  trashAlert: boolean;
  /** 저장한 일자리·알바 마감 하루 전 아침 9시 알림 */
  deadlineAlert: boolean;
  /** 쓰레기 수거 구역 (재활용 요일이 달라요) */
  trashArea: TrashArea;
};

export const settingsStore = createLocalStore<Settings>('wonjuon.settings', {
  bigText: false,
  trashAlert: false,
  deadlineAlert: true,
  trashArea: '동지역',
});

export const useSettings = settingsStore.use;

/** 글씨 크게를 켰을 때 곱하는 배율 */
export const BIG_TEXT_SCALE = 1.25;
