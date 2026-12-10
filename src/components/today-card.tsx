import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useSettings } from '@/data/settings';
import { isFresh, useToday, type Air, type Weather } from '@/data/today';
import { useTheme } from '@/hooks/use-theme';
import { trashToday } from '@/utils/trash';

const WARN = '#E5484D';

/** 홈 맨 위 '오늘의 원주': 날씨, 미세먼지, 오늘 쓰레기 내놓는 시간, 문 연 약국·병원 바로가기 */
export function TodayCard() {
  const theme = useTheme();
  const router = useRouter();
  const today = useToday();
  const fresh = isFresh(today.fetchedAt);
  const { trashArea } = useSettings();
  const trash = trashToday(new Date(), trashArea ?? '동지역');

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      {fresh && today.weather ? <WeatherLine w={today.weather} /> : null}
      {fresh && today.air?.grade ? <AirLine a={today.air} /> : null}
      <Pressable
        onPress={() => router.push('/trash')}
        accessibilityRole="link"
        accessibilityHint="쓰레기 버리는 요일과 방법을 봅니다"
        style={({ pressed }) => [styles.trashRow, pressed && { opacity: 0.6 }]}>
        <View style={styles.flex}>
          <Line icon="trash-2" text={trash.text} color={trash.ok ? undefined : WARN} />
        </View>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </Pressable>
      <Pressable
        onPress={() => router.push('/medical')}
        accessibilityRole="link"
        style={({ pressed }) => [
          styles.medical,
          { backgroundColor: theme.background, borderColor: theme.border },
          pressed && { opacity: 0.8 },
        ]}>
        <Icon name="pill" size={20} color={theme.accent} strokeWidth={2} />
        <ThemedText style={styles.medicalText}>지금 문 연 약국·병원</ThemedText>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </Pressable>
    </View>
  );
}

function WeatherLine({ w }: { w: Weather }) {
  const icon: IconName = /눈/.test(w.sky)
    ? 'cloud-snow'
    : /비|소나기|빗방울/.test(w.sky)
      ? 'cloud-rain'
      : w.sky === '맑음'
        ? 'sun'
        : 'cloud';
  const parts = [
    [w.sky, w.temp != null ? `${w.temp}°` : null].filter(Boolean).join(' '),
    w.min != null && w.max != null ? `최저 ${w.min}° 최고 ${w.max}°` : null,
    w.pop != null && w.pop >= 30 ? `비·눈 올 확률 ${w.pop}%` : null,
  ].filter(Boolean);
  return <Line icon={icon} text={parts.join(' · ')} />;
}

function AirLine({ a }: { a: Air }) {
  const bad = a.grade === '나쁨' || a.grade === '매우나쁨';
  const text = `미세먼지 ${a.grade}${bad ? ', 마스크 챙기세요' : ''}`;
  return <Line icon="wind" text={text} color={bad ? WARN : undefined} />;
}

function Line({ icon, text, color }: { icon: IconName; text: string; color?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.line}>
      <Icon name={icon} size={20} color={color ?? theme.text} />
      <ThemedText style={[styles.lineText, color ? { color } : null]}>{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginTop: Spacing.two,
    padding: Spacing.three,
    borderRadius: 14,
    gap: Spacing.two,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  lineText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  trashRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
  medical: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: Spacing.one,
  },
  medicalText: {
    flex: 1,
    fontSize: 16,
    fontWeight: 700,
  },
});
