import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardRail } from '@/components/card-grid';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { Radius, Spacing } from '@/constants/theme';
import { flyerPeriodShort, useMartFlyers, type MartFlyer } from '@/data/mart-flyers';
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
              <View style={[styles.dot, { backgroundColor: closedToday ? WARN : theme.accent }]} />
              <ThemedText type="smallBold" style={{ color: closedToday ? WARN : theme.accent }}>
                {closedToday ? '오늘 쉬어요' : g.holidayRule ? '오늘 영업' : '매장 확인'}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {next && !closedToday ? `다음 휴무 ${dayLabel(next)}` : (g.note ?? '')}
            </ThemedText>
            {n > 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                할인·1+1 {n}개
              </ThemedText>
            ) : null}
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

/**
 * 마트 탭 '동네 마트 전단': 사장님이 올린 전단(기간 지난 건 숨김) + 맨 끝에 '우리 마트 전단 올리기'.
 * query 가 있으면 품목·마트 이름에 맞는 전단만 보여요.
 */
export function LocalFlyerRail({ query = '' }: { query?: string }) {
  const theme = useTheme();
  const router = useRouter();
  const { flyers } = useMartFlyers();
  const q = query.trim();
  const shown = q ? flyers.filter((f) => flyerMatches(f, q)) : flyers;
  if (q && shown.length === 0) return null;
  return (
    <CardRail>
      {shown.map((f) => (
        <Pressable
          key={f.id}
          onPress={() => router.push({ pathname: '/mart-flyer/[id]', params: { id: f.id } })}
          accessibilityRole="link"
          accessibilityLabel={`${f.store} 전단, ${flyerPeriodShort(f)}`}
          style={({ pressed }) => [
            styles.flyer,
            { borderColor: theme.border, backgroundColor: theme.background },
            pressed && { opacity: 0.85 },
          ]}>
          <Thumb uri={f.photos[0]} art="할인" label={f.store} size={136} />
          <ThemedText type="smallBold" numberOfLines={1}>
            {f.store}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.accent }} numberOfLines={1}>
            {flyerPeriodShort(f)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {[f.dong, ...f.items.slice(0, 2)].join(' · ')}
          </ThemedText>
        </Pressable>
      ))}
      {!q ? (
        <Pressable
          onPress={() => router.push('/mart-flyer/new')}
          accessibilityRole="button"
          accessibilityLabel="마트 사장님, 우리 마트 전단 올리기"
          style={[
            styles.flyer,
            styles.flyerAdd,
            { borderColor: theme.border, backgroundColor: theme.backgroundElement },
          ]}>
          <View style={[styles.plus, { backgroundColor: theme.background }]}>
            <Icon name="plus" size={24} color={theme.accent} />
          </View>
          <ThemedText type="smallBold" style={styles.centerText}>
            마트 사장님이세요?
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
            이번 주 전단을{'\n'}무료로 올려 보세요
          </ThemedText>
        </Pressable>
      ) : null}
    </CardRail>
  );
}

/** 마트 이름·동네·품목에 검색어가 들어 있나요 (띄어쓰기 무시) */
export function flyerMatches(f: MartFlyer, q: string): boolean {
  const n = (s: string) => s.replace(/\s+/g, '').toLowerCase();
  const k = n(q);
  if (!k) return true;
  return [f.store, f.dong, ...f.items].some((s) => n(s).includes(k));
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
  const { flyers } = useMartFlyers();
  // 동네 마트 전단이 있으면 2곳까지 먼저, 남는 자리에 할인 상품
  const flyerTop = flyers.slice(0, 2);
  const top = [...deals]
    .sort((a, b) => (percentOff(b) ?? 0) - (percentOff(a) ?? 0))
    .slice(0, 3 - flyerTop.length);

  return (
    <Pressable
      onPress={() => router.push('/mart')}
      accessibilityRole="link"
      accessibilityHint="마트 화면으로 갑니다"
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
      {flyerTop.map((f) => (
        <View key={f.id} style={styles.homeLine}>
          <Icon name="tag" size={20} color={theme.accent} />
          <View style={styles.flex}>
            <ThemedText numberOfLines={1}>{f.store} 전단</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[f.dong, flyerPeriodShort(f), f.items[0]].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
        </View>
      ))}
      {top.length === 0 && flyerTop.length === 0 ? (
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
          {deals.length > 0 || flyerTop.length > 0
            ? '마트별 할인·전단·쉬는 날 보기'
            : '마트별 쉬는 날·전단 보기'}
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
  flyer: {
    width: 162,
    padding: Spacing.two + 2,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  flyerAdd: {
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    gap: Spacing.one,
  },
  plus: {
    width: 48,
    height: 48,
    borderRadius: Radius.thumb,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  centerText: {
    textAlign: 'center',
  },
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
