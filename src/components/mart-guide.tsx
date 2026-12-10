import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardRail } from '@/components/card-grid';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  FLYER_LINKS,
  matchesDeal,
  percentOff,
  useMart,
  won,
  type MartChain,
  type MartDeal,
} from '@/data/mart';
import {
  dayLabel,
  daysFrom,
  MART_GUIDE,
  mapUrl,
  martStatus,
  nextMartHoliday,
} from '@/data/mart-guide';
import { useTheme } from '@/hooks/use-theme';

const WARN = '#E5484D';

/** 마트 묶음별 이번 주 할인 상품 수 */
function useDealCounts() {
  const { deals, storeOf } = useMart();
  const counts = new Map<MartChain, number>();
  for (const d of deals) {
    const c = storeOf(d)?.chain;
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return counts;
}

/**
 * 마트 탭 맨 위: 원주 큰 마트마다 오늘 문 여는지, 다음 쉬는 날, 할인 상품 수, 전단·지도.
 * 카드를 누르면 그 마트 할인만 보여요 (onSelect).
 */
export function MartGuideRail({
  selected,
  onSelect,
}: {
  selected?: MartChain;
  onSelect: (c: MartChain) => void;
}) {
  const theme = useTheme();
  const [today] = useState(() => new Date());
  const counts = useDealCounts();
  return (
    <CardRail>
      {MART_GUIDE.map((g) => {
        const { closedToday, next } = martStatus(g, today);
        const flyer = FLYER_LINKS.find((f) => f.chain === g.chain);
        const active = selected === g.chain;
        const n = counts.get(g.chain) ?? 0;
        return (
          <Pressable
            key={g.name}
            onPress={() => onSelect(g.chain)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${g.name}, ${closedToday ? '오늘 쉬어요' : '오늘 영업'}`}
            style={[
              styles.card,
              {
                borderColor: active ? theme.accent : theme.border,
                backgroundColor: theme.background,
              },
            ]}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {g.name}
            </ThemedText>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: closedToday ? WARN : theme.accent },
                ]}
              />
              <ThemedText
                type="smallBold"
                style={{ color: closedToday ? WARN : theme.accent }}>
                {closedToday ? '오늘 쉬어요' : g.holidayRule ? '오늘 영업' : '매장 확인'}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {next && !closedToday ? `다음 휴무 ${dayLabel(next)}` : (g.note ?? '')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {n > 0 ? `할인·1+1 ${n}개` : '할인 정보 준비 중'}
            </ThemedText>
            <View style={styles.links}>
              {flyer ? (
                <SmallLink label="전단" onPress={() => WebBrowser.openBrowserAsync(flyer.url)} />
              ) : null}
              <SmallLink label="지도" onPress={() => WebBrowser.openBrowserAsync(mapUrl(g.name))} />
            </View>
          </Pressable>
        );
      })}
    </CardRail>
  );
}

function SmallLink({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      hitSlop={6}
      style={[styles.smallLink, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

/**
 * 홈 '이번 주 마트': 오늘·곧 쉬는 마트 알림 한 줄 + 많이 아끼는 할인 3개. 누르면 마트 탭으로.
 */
export function MartHomeCard() {
  const theme = useTheme();
  const router = useRouter();
  const [today] = useState(() => new Date());
  const { deals, storeOf } = useMart();
  const next = nextMartHoliday(today);
  const inDays = daysFrom(today, next);
  const big = MART_GUIDE.filter((g) => g.holidayRule)
    .map((g) => g.name.replace(' 원주점', ''))
    .join('·');
  const holidayText =
    inDays === 0
      ? `오늘은 ${big} 쉬는 날이에요`
      : inDays <= 3
        ? `${inDays === 1 ? '내일' : dayLabel(next)} ${big} 쉬어요`
        : `대형마트 다음 휴무 ${dayLabel(next)}`;
  const top = [...deals]
    .sort((a, b) => (percentOff(b) ?? 0) - (percentOff(a) ?? 0))
    .slice(0, 3);

  return (
    <Pressable
      onPress={() => router.push('/mart')}
      accessibilityRole="link"
      accessibilityHint="마트 할인 화면으로 갑니다"
      style={({ pressed }) => [
        styles.home,
        { backgroundColor: theme.backgroundElement },
        pressed && { opacity: 0.85 },
      ]}>
      <View style={styles.homeLine}>
        <Icon name="calendar-days" size={20} color={inDays <= 1 ? WARN : theme.text} />
        <ThemedText style={[styles.flex, inDays <= 1 ? { color: WARN } : null]}>
          {holidayText}
        </ThemedText>
      </View>
      {top.length === 0 ? (
        <View style={styles.homeLine}>
          <Icon name="shopping-cart" size={20} color={theme.text} />
          <ThemedText style={styles.flex}>마트별 전단·지도 보기</ThemedText>
        </View>
      ) : (
        top.map((d) => {
          const off = percentOff(d);
          return (
            <View key={d.id} style={styles.homeLine}>
              <Icon name="shopping-cart" size={20} color={theme.text} />
              <View style={styles.flex}>
                <ThemedText numberOfLines={1}>{d.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {[storeOf(d)?.name, d.kind, off ? `${off}% 저렴` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </ThemedText>
              </View>
              <ThemedText type="smallBold">{won(d.price)}</ThemedText>
            </View>
          );
        })
      )}
      <View style={[styles.homeMore, { borderColor: theme.border }]}>
        <ThemedText type="smallBold" style={{ color: theme.accent }}>
          마트별 할인·쉬는 날 보기
        </ThemedText>
        <Icon name="chevron-right" size={16} color={theme.accent} />
      </View>
    </Pressable>
  );
}

const unit = (d: MartDeal) => (d.kind === '1+1' ? d.price / 2 : d.price);

/**
 * 검색 화면(업체 찾기)에 함께 나오는 '마트 할인 상품': 검색어에 맞는 상품을 싼 순서로 3개.
 * 없으면 아무것도 그리지 않아요. '모두 보기'는 마트 탭에서 같은 검색어로 찾아요.
 */
export function MartMatches({ query }: { query: string }) {
  const theme = useTheme();
  const router = useRouter();
  const { deals, storeOf } = useMart();
  const q = query.trim();
  if (!q) return null;
  const found = deals
    .filter((d) => matchesDeal(d, storeOf(d)?.name ?? '', q))
    .sort((a, b) => unit(a) - unit(b));
  if (found.length === 0) return null;
  return (
    <View style={[styles.matches, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.homeLine}>
        <Icon name="shopping-cart" size={18} color={theme.accent} />
        <ThemedText type="smallBold" style={styles.flex}>
          마트 할인 상품 ‘{q}’ {found.length}개
        </ThemedText>
      </View>
      {found.slice(0, 3).map((d) => (
        <View key={d.id} style={styles.homeLine}>
          <View style={styles.flex}>
            <ThemedText numberOfLines={1}>{d.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {storeOf(d)?.name} · {d.kind}
            </ThemedText>
          </View>
          <ThemedText type="smallBold">{won(d.price)}</ThemedText>
        </View>
      ))}
      <Pressable
        onPress={() => router.push({ pathname: '/mart', params: { q } })}
        accessibilityRole="link"
        style={[styles.homeMore, { borderColor: theme.border }]}>
        <ThemedText type="smallBold" style={{ color: theme.accent }}>
          마트별로 모두 보기
        </ThemedText>
        <Icon name="chevron-right" size={16} color={theme.accent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  matches: {
    padding: Spacing.three,
    borderRadius: 14,
    gap: Spacing.two + 2,
  },
  card: {
    width: 168,
    padding: Spacing.three,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: Spacing.one,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  links: {
    flexDirection: 'row',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  smallLink: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 8,
  },
  home: {
    marginHorizontal: Spacing.three + Spacing.one,
    padding: Spacing.three,
    borderRadius: 14,
    gap: Spacing.two + 2,
  },
  homeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  homeMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
});
