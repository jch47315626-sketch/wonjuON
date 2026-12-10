import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ActionBar } from '@/components/action-buttons';
import { CoverArt } from '@/components/cover-art';
import { ReportPanel } from '@/components/report-panel';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { FLYER_HIDE_AT, useMartFlyers } from '@/data/mart-flyers';
import { FLYER_REPORT_REASONS } from '@/data/reports';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil, formatPeriod } from '@/utils/date';

/** 동네 마트 전단 자세히: 전단 사진 크게, 기간, 주요 할인 품목, 전화·보내기, 신고 */
export default function MartFlyerScreen() {
  const theme = useTheme();
  const { id, posted } = useLocalSearchParams<{ id: string; posted?: string }>();
  const { flyers, loading } = useMartFlyers();
  const [reporting, setReporting] = useState(false);
  const flyer = flyers.find((f) => f.id === id);

  if (!flyer) {
    return (
      <View style={[styles.fill, styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '마트 전단' }} />
        <ThemedText themeColor="textSecondary">
          {loading ? '불러오는 중이에요…' : '기간이 끝났거나 내려간 전단이에요.'}
        </ThemedText>
      </View>
    );
  }

  const left = daysUntil(flyer.end);
  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: flyer.store }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {posted ? (
            <View style={[styles.done, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">전단이 올라갔어요 🎉</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                마트 화면과 홈 &apos;이번 주 마트&apos;에 보이고, 끝나는 날이 지나면 저절로
                내려가요.
              </ThemedText>
            </View>
          ) : null}

          <ThemedText type="small" themeColor="textSecondary">
            {flyer.dong} · 사장님이 올린 전단
          </ThemedText>
          <ThemedText style={styles.title}>{flyer.store}</ThemedText>
          <ThemedText style={[styles.period, { color: theme.accent }]}>
            {formatPeriod(flyer.start, flyer.end)}
            {left === 0 ? ' (오늘까지)' : left <= 2 && left > 0 ? ` (${left}일 남음)` : ''}
          </ThemedText>

          {flyer.items.length > 0 ? (
            <View style={[styles.items, { borderColor: theme.border }]}>
              <ThemedText type="smallBold">주요 할인 품목</ThemedText>
              {flyer.items.map((it, n) => (
                <ThemedText key={`${n}-${it}`} style={styles.item}>
                  · {it}
                </ThemedText>
              ))}
            </View>
          ) : null}

          {flyer.photos.length === 0 ? (
            <View style={[styles.noPhoto, { backgroundColor: theme.backgroundElement }]}>
              <CoverArt kind="할인" radius={Radius.thumb} />
            </View>
          ) : (
            flyer.photos.map((uri, n) => (
              <Image
                key={uri}
                source={uri}
                style={[styles.photo, { backgroundColor: theme.backgroundElement }]}
                contentFit="contain"
                accessibilityLabel={`${flyer.store} 전단 사진 ${n + 1}`}
              />
            ))
          )}

          <ThemedText type="small" themeColor="textSecondary">
            값과 재고는 마트 사정에 따라 달라질 수 있어요. 가기 전에 전화로 확인하면 좋아요.
          </ThemedText>

          <ActionBar
            share={[
              `[마트 전단] ${flyer.store} (${flyer.dong})`,
              formatPeriod(flyer.start, flyer.end),
              ...flyer.items.slice(0, 5).map((i) => `· ${i}`),
              `전화 ${flyer.phone}`,
            ]}
            phone={flyer.phone}
          />

          <Pressable
            onPress={() => setReporting((v) => !v)}
            accessibilityRole="button"
            style={styles.reportLink}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.underline}>
              {reporting ? '신고 접기' : '이 전단 신고하기'}
            </ThemedText>
          </Pressable>
          {reporting ? (
            <ReportPanel
              target={{ id: `flyer:${flyer.id}`, name: flyer.store, keywords: flyer.items }}
              reasons={FLYER_REPORT_REASONS}
              doneText={`신고가 ${FLYER_HIDE_AT}번 쌓이면 전단이 내려가요.`}
              onClose={() => setReporting(false)}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  done: {
    padding: Spacing.three,
    borderRadius: Radius.thumb,
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  title: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  period: {
    fontSize: 16,
    fontWeight: 700,
  },
  items: {
    marginTop: Spacing.two,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: Spacing.three,
    gap: Spacing.one,
  },
  item: {
    fontSize: 16,
    lineHeight: 24,
  },
  photo: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.thumb,
    marginTop: Spacing.two,
  },
  noPhoto: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radius.thumb,
    overflow: 'hidden',
    marginTop: Spacing.two,
  },
  reportLink: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
