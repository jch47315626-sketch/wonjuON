import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { ListRow } from '@/components/list-row';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { formatPrice, toPyeong, useAptTrades } from '@/data/apt-trades';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, formatUpdatedAt } from '@/utils/date';

/** 한 번에 그리는 거래 수 (더보기로 늘림) */
const PAGE = 30;

/** 부동산 탭: 원주 아파트 매매 실거래가 */
export default function RealEstateScreen() {
  // TODO: 전월세 실거래가, 청약·분양 소식, 단지별 시세 그래프
  const theme = useTheme();
  const { items, fetchedAt } = useAptTrades();
  const [dong, setDong] = useState('전체');
  const [limit, setLimit] = useState(PAGE);

  // 거래가 많은 동부터 칩으로
  const counts = new Map<string, number>();
  for (const t of items) counts.set(t.dong, (counts.get(t.dong) ?? 0) + 1);
  const dongs = [
    '전체',
    ...[...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([d]) => d),
  ];
  const shown = dong === '전체' ? items : items.filter((t) => t.dong === dong);
  const prices = shown.map((t) => t.price).sort((a, b) => a - b);
  const median = prices.length ? prices[Math.floor(prices.length / 2)] : 0;

  return (
    <Screen
      title="부동산"
      subtitle={`원주 아파트 매매 실거래가 · ${formatUpdatedAt(fetchedAt)} 갱신`}>
      {items.length === 0 ? (
        <>
          <SectionGap />
          <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
            실거래가를 모으는 중이에요. 국토교통부에 신고된 원주 아파트 거래가 매일 아침 채워져요.
          </ThemedText>
        </>
      ) : (
        <>
          <ChipRow
            options={dongs}
            value={dong}
            onChange={(d) => {
              setDong(d);
              setLimit(PAGE);
            }}
          />
          <View style={styles.stats}>
            <Stat label="최근 3개월 거래" value={`${shown.length.toLocaleString('ko-KR')}건`} />
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Stat label="중간 가격" value={formatPrice(median)} />
          </View>
          <SectionGap />
          <SectionTitle title="최근 거래" />
          {shown.slice(0, limit).map((t, n, arr) => (
            <ListRow key={t.id} last={n === arr.length - 1}>
              <View style={styles.body}>
                <ThemedText style={styles.apt} numberOfLines={1}>
                  {t.apt}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {t.dong} · 전용 {Math.round(t.area)}㎡({toPyeong(t.area)}평) · {t.floor}층
                  {t.buildYear ? ` · ${t.buildYear}년` : ''}
                </ThemedText>
              </View>
              <View style={styles.right}>
                <ThemedText style={styles.price}>{formatPrice(t.price)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDay(t.date)}
                </ThemedText>
              </View>
            </ListRow>
          ))}
          {shown.length > limit ? (
            <ThemedText
              type="smallBold"
              themeColor="textSecondary"
              style={styles.more}
              onPress={() => setLimit((l) => l + PAGE)}
              accessibilityRole="button">
              거래 더보기
            </ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
            출처 국토교통부 실거래가 공개시스템. 신고 뒤 공개까지 며칠 걸리고, 해제된 거래는 뺐어요.
          </ThemedText>
        </>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  statValue: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginHorizontal: Spacing.three,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  apt: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 600,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  price: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 700,
  },
  more: {
    textAlign: 'center',
    paddingVertical: Spacing.three,
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
    fontSize: 12,
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.four,
  },
});
