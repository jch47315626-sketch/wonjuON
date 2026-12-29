import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badge';
import { ChipRow } from '@/components/chip-row';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { flyerMatches, LocalFlyerRail, MartGuideRail } from '@/components/mart-guide';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { SearchBox } from '@/components/search-box';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  FLYER_LINKS,
  MART_CHAINS,
  MART_SUGGESTIONS,
  matchesDeal,
  percentOff,
  useMart,
  won,
  type MartDeal,
} from '@/data/mart';
import { useMartFlyers } from '@/data/mart-flyers';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/utils/date';

const ALL = '전체';
const CHIPS = [ALL, ...MART_CHAINS] as const;
const KINDS = ['모두', '할인', '1+1'] as const;
/** 한 번에 그리는 상품 수 (더보기로 늘림) */
const PAGE = 30;

/** 마트 할인: 원주 마트의 이번 주 할인·1+1 상품 (한국소비자원 참가격) + 마트 전단 찾아보기 */
export default function MartScreen() {
  const theme = useTheme();
  const { deals, inspectDay, source, sample, storeOf } = useMart();
  const [chain, setChain] = useState<(typeof CHIPS)[number]>(ALL);
  const [kind, setKind] = useState<(typeof KINDS)[number]>('모두');
  const [limit, setLimit] = useState(PAGE);
  // 검색 화면에서 '마트별로 모두 보기'로 오면 ?q=검색어 로 들어와요
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [lastParam, setLastParam] = useState(params.q);
  if (params.q !== lastParam) {
    setLastParam(params.q);
    if (params.q != null) setQuery(params.q);
  }
  const q = query.trim();
  const { flyers } = useMartFlyers();
  const flyerHits = q ? flyers.filter((f) => flyerMatches(f, q)).length : flyers.length;
  // 할인 가격이 아직 하나도 없으면 빈 검색·목록 대신 쉬는 날·전단·지도만 보여 줘요
  const hasDeals = deals.length > 0;

  const shown = deals
    .filter((d) => chain === ALL || storeOf(d)?.chain === chain)
    .filter((d) => kind === '모두' || d.kind === kind)
    .filter((d) => matchesDeal(d, storeOf(d)?.name ?? '', q))
    // 품목을 찾을 땐 어느 마트가 싼지 보이게 값 싼 순서, 아니면 많이 아끼는 순서
    .sort((a, b) =>
      q ? unitPrice(a) - unitPrice(b) : (percentOff(b) ?? 0) - (percentOff(a) ?? 0),
    );

  const search = (v: string) => {
    setQuery(v);
    setLimit(PAGE);
  };

  return (
    <Screen
      title={hasDeals ? '마트 할인' : '마트'}
      subtitle={
        !hasDeals
          ? '원주 마트 쉬는 날·전단·지도'
          : inspectDay
            ? `원주 마트 할인·1+1 ${deals.length}개 · ${formatDay(inspectDay)} 조사`
            : '원주 마트 이번 주 할인·1+1'
      }>
      {hasDeals ? (
        <View style={styles.searchArea}>
          <SearchBox
            value={query}
            onChangeText={search}
            placeholder="찾는 품목 (예: 우유, 계란, 라면)"
            accessibilityLabel="마트 할인 품목 검색"
          />
          {!q ? (
            <View style={styles.suggestions}>
              {MART_SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => search(s)}
                  accessibilityRole="button"
                  accessibilityLabel={`${s} 찾기`}
                  style={[
                    styles.suggestion,
                    {
                      borderColor: theme.border,
                      backgroundColor: theme.backgroundElement,
                    },
                  ]}>
                  <ThemedText type="small">{s}</ThemedText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {!q ? (
        <>
          <SectionTitle title="원주 마트별 안내" />
          <MartGuideRail
            selected={chain === ALL ? undefined : chain}
            onSelect={(c) => {
              setChain((now) => (now === c ? ALL : c));
              setLimit(PAGE);
            }}
          />
          <SectionGap />
        </>
      ) : null}
      {!q || flyerHits > 0 ? (
        <>
          <SectionTitle
            title={q ? `'${q}' 동네 마트 전단 ${flyerHits}곳` : '동네 마트 전단'}
          />
          <LocalFlyerRail query={q} />
          <SectionGap />
        </>
      ) : null}
      {hasDeals ? (
        <>
          <ChipRow
            options={CHIPS}
            value={chain}
            onChange={(c) => {
              setChain(c);
              setLimit(PAGE);
            }}
          />
          <ChipRow
            options={KINDS}
            value={kind}
            onChange={(k) => {
              setKind(k);
              setLimit(PAGE);
            }}
          />
          <SectionGap />
          <SectionTitle
            title={q ? `'${q}' 할인 ${shown.length}개 · 싼 순서` : '많이 아끼는 순서'}
            right={sample ? <Badge label="예시" /> : null}
          />
          {shown.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
              {deals.length === 0
                ? '원주 마트 할인 정보를 모으는 중이에요. 매주 금요일 조사한 가격이 며칠 뒤 채워져요.'
                : q
                  ? `이번 주 '${q}' 할인·1+1 상품이 없어요. 다른 이름으로 찾거나 아래 전단을 찾아보세요.`
                  : '이 마트에서는 이번 주 할인·1+1 상품이 없어요. 다른 마트를 골라 보세요.'}
            </ThemedText>
          ) : (
            shown
              .slice(0, limit)
              .map((d, n, arr) => (
                <DealRow
                  key={d.id}
                  deal={d}
                  store={storeOf(d)?.name ?? ''}
                  last={n === arr.length - 1}
                />
              ))
          )}
          {shown.length > limit ? (
            <ListRow onPress={() => setLimit((l) => l + PAGE)} last>
              <ThemedText type="smallBold" style={[styles.more, { color: theme.textSecondary }]}>
                {shown.length - limit}개 더 보기
              </ThemedText>
            </ListRow>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
            출처: {source.replace(/\s*\(예시\)/, '') || '한국소비자원 참가격'} (매주 금요일 조사).
            매장 가격은 그날그날 달라질 수 있으니 계산대에서 꼭 확인하세요.
          </ThemedText>

          <SectionGap />
        </>
      ) : null}
      <SectionTitle title="이번 주 전단 찾아보기" />
      {FLYER_LINKS.filter((f) => chain === ALL || f.chain === chain).map((f, n, arr) => (
        <ListRow
          key={f.label}
          role="link"
          onPress={() => WebBrowser.openBrowserAsync(f.url)}
          accessibilityHint="전단을 찾아봅니다"
          last={n === arr.length - 1}>
          <View style={[styles.circle, { backgroundColor: theme.backgroundElement }]}>
            <Icon name="shopping-cart" size={18} color={theme.text} />
          </View>
          <ThemedText style={styles.flex}>{f.label} 전단</ThemedText>
          <Icon name="chevron-right" size={18} color={theme.textSecondary} />
        </ListRow>
      ))}
      {chain === '동네마트' ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
          동네 마트는 한국소비자원 가격 조사에 들어간 곳만 보여요.
        </ThemedText>
      ) : null}
    </Screen>
  );
}

/** 1+1 은 한 개 값으로 쳐서 비교 */
const unitPrice = (d: MartDeal) => (d.kind === '1+1' ? d.price / 2 : d.price);

function DealRow({ deal, store, last }: { deal: MartDeal; store: string; last?: boolean }) {
  const theme = useTheme();
  const off = percentOff(deal);
  const period = deal.end ? `${formatDay(deal.end)}까지` : '';
  return (
    <ListRow last={last}>
      <View style={styles.flex}>
        <View style={styles.badges}>
          <Badge label={deal.kind} accent />
          {off ? <Badge label={`${off}% 저렴`} /> : null}
        </View>
        <ThemedText style={styles.name} numberOfLines={2}>
          {deal.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[store, period].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
      <View style={styles.priceBox}>
        <ThemedText style={styles.price}>{won(deal.price)}</ThemedText>
        {deal.others ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            다른 곳 {won(deal.others)}
          </ThemedText>
        ) : null}
      </View>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    gap: 2,
    alignSelf: 'center',
  },
  badges: {
    flexDirection: 'row',
    gap: Spacing.one,
    marginBottom: 2,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
  },
  priceBox: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
  },
  price: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
  searchArea: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  suggestion: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + Spacing.half,
    borderRadius: Radius.chip,
    borderWidth: 1,
  },
  more: {
    flex: 1,
    textAlign: 'center',
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
