import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { Spacing } from '@/constants/theme';
import { formatPay, timeAgo } from '@/data/alba';
import { daysUntil } from '@/utils/date';
import { useTheme } from '@/hooks/use-theme';
import type { AlbaPost } from '@/types';

/** 동네 알바 한 줄 (당근알바처럼): 제목, 가게·동네·올린 때, 급여 굵게, 요일·시간 */
export function AlbaRow({ post, last }: { post: AlbaPost; last?: boolean }) {
  const theme = useTheme();
  const left = daysUntil(post.deadline);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/alba/[id]', params: { id: post.id } })}
      accessibilityRole="link"
      style={({ pressed }) => [
        styles.pad,
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      <View
        style={[styles.row, !last && { borderBottomColor: theme.border, borderBottomWidth: 1 }]}>
        <Thumb art="알바" label={post.store} size={64} />
        <View style={styles.text}>
          <View style={styles.top}>
            <ThemedText style={styles.title} numberOfLines={2}>
              {post.title}
            </ThemedText>
            {left <= 3 ? (
              <ThemedText type="smallBold" style={{ color: theme.accent }}>
                {left <= 0 ? '오늘 마감' : `D-${left}`}
              </ThemedText>
            ) : null}
          </View>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[post.store, post.dong, timeAgo(post.createdAt)].filter(Boolean).join(' · ')}
          </ThemedText>
          <ThemedText style={styles.pay} numberOfLines={1}>
            {formatPay(post)}
            <ThemedText type="small" themeColor="textSecondary">
              {'  '}
              {[post.days, post.hours].filter(Boolean).join(' ')}
            </ThemedText>
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: Spacing.three + Spacing.one,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 600,
  },
  pay: {
    marginTop: 2,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 700,
  },
});
