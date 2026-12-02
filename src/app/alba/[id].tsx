import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { SaveButton, shareText } from '@/components/action-buttons';
import { Icon } from '@/components/icon';
import { ReportPanel } from '@/components/report-panel';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { formatPay, timeAgo, useAlbaPosts } from '@/data/alba';
import { ALBA_REPORT_REASONS } from '@/data/reports';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil, formatDay } from '@/utils/date';

/** 알바 공고 자세히: 조건 표, 하는 일, 전화하기, 신고 */
export default function AlbaDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { posts, loading } = useAlbaPosts();
  const [reporting, setReporting] = useState(false);
  const post = posts.find((p) => p.id === id);

  if (!post) {
    return (
      <View style={[styles.fill, styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '알바' }} />
        <ThemedText themeColor="textSecondary">
          {loading ? '불러오는 중이에요…' : '마감됐거나 내려간 공고예요.'}
        </ThemedText>
      </View>
    );
  }

  const left = daysUntil(post.deadline);
  const rows: [string, string][] = [
    ['급여', formatPay(post)],
    ['요일', post.days],
    ['시간', post.hours || '협의'],
    ['동네', post.dong],
    [
      '마감',
      `${formatDay(post.deadline)}${left <= 3 ? (left <= 0 ? ' (오늘 마감)' : ` (D-${left})`) : ''}`,
    ],
  ];

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: post.store }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <ThemedText type="small" themeColor="textSecondary">
            {[post.store, post.dong, timeAgo(post.createdAt)].filter(Boolean).join(' · ')}
          </ThemedText>
          <ThemedText style={styles.title}>{post.title}</ThemedText>

          <View style={[styles.table, { borderColor: theme.border }]}>
            {rows.map(([k, v]) => (
              <View key={k} style={styles.tr}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.th}>
                  {k}
                </ThemedText>
                <ThemedText style={k === '급여' ? styles.payValue : styles.td}>{v}</ThemedText>
              </View>
            ))}
          </View>

          {post.intro ? (
            <>
              <ThemedText style={styles.h}>하는 일</ThemedText>
              <ThemedText style={styles.body}>{post.intro}</ThemedText>
            </>
          ) : null}

          <View style={[styles.tip, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary">
              일하기 전에 근로계약서를 꼭 쓰세요. 돈을 먼저 내라거나 통장·신분증을 달라고 하면
              사기예요.
            </ThemedText>
          </View>

          <View style={styles.actions}>
            <SaveButton entry={{ kind: 'alba', id: post.id, item: post }} />
            <Pressable
              onPress={() =>
                shareText([
                  `[알바] ${post.store} · ${post.title}`,
                  `${formatPay(post)} · ${post.days} ${post.hours}`,
                  `${post.dong} · 마감 ${formatDay(post.deadline)}`,
                  `전화 ${post.phone}`,
                ])
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.shareBtn,
                { borderColor: theme.border },
                pressed && { backgroundColor: theme.backgroundElement },
              ]}>
              <Icon name="share-2" size={20} color={theme.text} />
              <ThemedText type="smallBold">보내기</ThemedText>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setReporting((v) => !v)}
            accessibilityRole="button"
            style={styles.reportLink}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.underline}>
              {reporting ? '신고 접기' : '이 공고 신고하기'}
            </ThemedText>
          </Pressable>
          {reporting ? (
            <ReportPanel
              target={{ id: `alba:${post.id}`, name: `${post.store} · ${post.title}` }}
              reasons={ALBA_REPORT_REASONS}
              doneText="신고가 3번 쌓이면 공고가 내려가요."
              onClose={() => setReporting(false)}
            />
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottom,
          { borderTopColor: theme.border, backgroundColor: theme.background },
        ]}>
        <View style={styles.bottomInner}>
          <View style={styles.bottomPay}>
            <ThemedText style={styles.payValue}>{formatPay(post)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {post.phone}
            </ThemedText>
          </View>
          <Pressable
            onPress={() => Linking.openURL(`tel:${post.phone}`)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.call,
              { backgroundColor: theme.accent },
              pressed && { opacity: 0.85 },
            ]}>
            <Icon name="phone" size={18} color="#FFFFFF" strokeWidth={2.2} />
            <ThemedText type="smallBold" style={styles.callText}>
              전화하기
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
  },
  fill: {
    flex: 1,
  },
  missing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.five,
  },
  inner: {
    flex: 1,
    maxWidth: MaxContentWidth,
    padding: Spacing.three + Spacing.one,
    gap: Spacing.two,
  },
  title: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  table: {
    marginTop: Spacing.two,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  tr: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  th: {
    width: 56,
  },
  td: {
    flex: 1,
    fontSize: 16,
    lineHeight: 23,
  },
  payValue: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  h: {
    marginTop: Spacing.three,
    fontSize: 17,
    fontWeight: 700,
  },
  body: {
    fontSize: 16,
    lineHeight: 25,
  },
  tip: {
    marginTop: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.thumb,
  },
  reportLink: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  bottom: {
    borderTopWidth: 1,
    alignItems: 'center',
  },
  bottomInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  bottomPay: {
    flex: 1,
  },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three - 2,
    borderRadius: Radius.thumb,
  },
  callText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
});
