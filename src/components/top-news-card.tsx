import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { TopNews } from '@/types';
import { shortTitle } from '@/utils/short-title';

/** 'n시간 전' / '12월 10일' */
function ago(iso: string): string {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600_000);
  if (h < 1) return '방금 전';
  if (h < 24) return `${h}시간 전`;
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

/**
 * 홈 첫 화면 맨 위 '오늘의 원주 뉴스': 그날 가장 알아야 할 뉴스 하나를 크게.
 * 고르는 기준은 scripts/news.mjs 의 pickTop (여러 언론사가 다룬 일, 생활·안전 관련이면 먼저).
 * quiet: 위에 메인 이슈 카드가 있을 때 연한 바탕으로 한 발 물러나요.
 */
export function TopNewsCard({ item, quiet }: { item: TopNews; quiet?: boolean }) {
  const theme = useTheme();
  const ink = quiet ? theme.text : '#FFFFFF';
  const why = item.presses >= 2 ? `언론사 ${item.presses}곳이 다룬 소식` : '오늘 원주 소식';
  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(item.url)}
      accessibilityRole="link"
      accessibilityLabel={`오늘의 원주 뉴스. ${item.title}. ${item.press}`}
      accessibilityHint="기사 원문을 엽니다"
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: quiet ? theme.accentSoft : theme.accent },
        pressed && { opacity: 0.85 },
      ]}>
      <View style={styles.labelRow}>
        <Icon name="newspaper" size={16} color={ink} strokeWidth={2.2} />
        <ThemedText type="smallBold" style={[styles.label, { color: ink }]}>
          오늘의 원주 뉴스
        </ThemedText>
      </View>
      <ThemedText style={[styles.title, { color: ink }]} numberOfLines={4}>
        {shortTitle(item.title)}
      </ThemedText>
      {item.summary ? (
        <ThemedText type="small" style={[styles.summary, { color: ink }]} numberOfLines={2}>
          {item.summary}
        </ThemedText>
      ) : null}
      <View style={styles.metaRow}>
        <ThemedText type="small" style={[styles.meta, { color: ink }]} numberOfLines={1}>
          {item.press} · {ago(item.publishedAt)} · {why}
        </ThemedText>
        <Icon name="chevron-right" size={18} color={ink} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginTop: Spacing.two,
    padding: Spacing.three + Spacing.one,
    borderRadius: 16,
    gap: Spacing.two,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    opacity: 0.9,
  },
  title: {
    fontSize: 21,
    lineHeight: 29,
    fontWeight: '700',
  },
  summary: {
    opacity: 0.85,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  meta: {
    flex: 1,
    opacity: 0.85,
  },
});
