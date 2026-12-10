import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { settingsStore } from '@/data/settings';
import { nextPutOutDays, recycleTonight, TRASH_RULE } from '@/utils/trash';

/**
 * 휴대폰 안에서 예약하는 알림 (서버 없이 동작).
 *  - 쓰레기 배출 알림: 내놓는 날 저녁 6시 30분. 앞으로 2주치를 예약하고 앱을 열 때마다 다시 채워요.
 *  - 저장한 일자리·알바 마감 알림: 마감 하루 전 아침 9시.
 * 웹에서는 아무것도 하지 않아요.
 */
const supported = Platform.OS !== 'web';
const TRASH_PREFIX = 'trash-';
const DEADLINE_PREFIX = 'deadline-';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** 알림 허락을 받아요 (이미 받았으면 바로 true) */
export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: '원주ON 알림',
      // AndroidImportance 는 export * 로 다시 내보내져서 eslint 가 못 찾아요 (타입 검사는 통과)
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

async function scheduledIds(prefix: string) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.map((n) => n.identifier).filter((id) => id.startsWith(prefix));
}

/** 쓰레기 배출 알림을 켜거나 꺼요. 켜면 앞으로 14일 중 내놓는 날마다 예약. */
export async function syncTrashAlerts(on: boolean) {
  if (!supported) return;
  try {
    for (const id of await scheduledIds(TRASH_PREFIX))
      await Notifications.cancelScheduledNotificationAsync(id);
    if (!on || !(await ensurePermission())) return;
    for (const day of nextPutOutDays(14)) {
      const at = new Date(`${day}T18:30:00`);
      if (at.getTime() <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `${TRASH_PREFIX}${day}`,
        content: {
          title: '오늘 쓰레기 내놓는 날이에요',
          body: [
            `${TRASH_RULE.from}부터 ${TRASH_RULE.until}까지 ${TRASH_RULE.place}에 내놓아요.`,
            ((r) => (r ? `재활용: ${r}` : '재활용은 쉬는 날이에요.'))(
              recycleTonight(settingsStore.get().trashArea, new Date(`${day}T12:00:00`)),
            ),
          ].join(' '),
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  } catch (e) {
    console.warn('쓰레기 알림을 예약하지 못했어요.', e);
  }
}

/** 저장한 공고 마감 하루 전 아침 9시 알림 (이미 지난 시각이면 예약하지 않음) */
export async function scheduleDeadlineAlert(key: string, deadline: string, title: string) {
  if (!supported) return;
  try {
    const at = new Date(`${deadline}T09:00:00`);
    at.setDate(at.getDate() - 1);
    if (at.getTime() <= Date.now()) return;
    if (!(await ensurePermission())) return;
    await Notifications.scheduleNotificationAsync({
      identifier: `${DEADLINE_PREFIX}${key}`,
      content: { title: '내일 마감이에요', body: title },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    });
  } catch (e) {
    console.warn('마감 알림을 예약하지 못했어요.', e);
  }
}

export async function cancelDeadlineAlert(key: string) {
  if (!supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(`${DEADLINE_PREFIX}${key}`);
  } catch {
    // 예약된 알림이 없으면 그냥 넘어가요
  }
}
