import { useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BusinessCard } from '@/components/business-card';
import { BusinessRegisterForm } from '@/components/business-register-form';
import { ChipRow } from '@/components/chip-row';
import { MartMatches } from '@/components/mart-guide';
import { Screen } from '@/components/screen';
import { SearchBox } from '@/components/search-box';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useBusinesses } from '@/data/businesses';
import { useMartLabel } from '@/data/mart';
import { useHere } from '@/hooks/use-here';
import { useTheme } from '@/hooks/use-theme';
import { BUSINESS_CATEGORIES, type BusinessCategory } from '@/types';
import {
  distanceKm,
  matchedKeywords,
  matchesQuery,
  SORT_KEYS,
  sortBusinesses,
  type SortKey,
} from '@/utils/business-search';

/**
 * 눌러 보는 예시 검색어. 실제로 찾아지는 것만 보여 줘요 (눌렀는데 0곳이면 실망하니까).
 * 생활 서비스는 그 키워드를 등록한 업체가 생기면 저절로 앞에 나와요.
 */
const SUGGESTION_POOL = [
  '세탁기 청소',
  '에어컨 청소',
  '이사',
  '도어락',
  '커트',
  '미용실',
  '막국수',
  '국밥',
  '카페',
  '칼국수',
  '돈카츠',
  '빵',
  '한우',
  '닭갈비',
  '추어탕',
];
const MAX_SUGGESTIONS = 6;
const PAGE = 20;

type CategoryFilter = '전체' | BusinessCategory;

export default function SearchScreen() {
  const theme = useTheme();
  const all = useBusinesses();
  // 홈 검색창에서 ?q=검색어 로 들어오면 그 검색어부터
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [lastParam, setLastParam] = useState(params.q);
  if (params.q !== lastParam) {
    setLastParam(params.q);
    if (params.q != null) setQuery(params.q);
  }
  const q = useDeferredValue(query.trim());
  const [category, setCategory] = useState<CategoryFilter>('전체');
  const [sort, setSort] = useState<SortKey>('가까운 순');
  const [limit, setLimit] = useState(PAGE);
  const [showForm, setShowForm] = useState(false);
  const { here, status, ask } = useHere();

  const suggestions = useMemo(
    () =>
      SUGGESTION_POOL.filter((s) => all.some((b) => matchesQuery(b, s))).slice(0, MAX_SUGGESTIONS),
    [all],
  );
  const mart = useMartLabel();

  const found = useMemo(() => all.filter((b) => matchesQuery(b, q)), [all, q]);
  const options = useMemo<CategoryFilter[]>(() => {
    const has = new Set(found.map((b) => b.category));
    return ['전체', ...BUSINESS_CATEGORIES.filter((c) => has.has(c))];
  }, [found]);
  const activeCategory = options.includes(category) ? category : '전체';
  const shown = useMemo(() => {
    const list =
      activeCategory === '전체' ? found : found.filter((b) => b.category === activeCategory);
    return sortBusinesses(list, sort, here);
  }, [found, activeCategory, sort, here]);

  const noReviewsYet = sort === '리뷰 많은 순' && !shown.some((b) => (b.reviewCount ?? 0) > 0);
  const sortNote =
    sort === '가까운 순' && !here
      ? null
      : noReviewsYet
        ? '아직 리뷰가 없어서 오늘의 순서로 보여 드려요.'
        : null;

  return (
    <Screen
      title="업체 찾기"
      subtitle={
        mart.hasDeals
          ? '가게 이름·메뉴·서비스나 마트 상품을 찾으면 원주 업체와 마트 할인이 함께 나와요'
          : '가게 이름·메뉴·서비스로 원주 업체를 찾아요'
      }>
      {/* 이 화면은 Screen 이 양옆 여백을 주지 않아서 여기서 줘요 */}
      <View style={styles.pad}>
        <SearchBox
          value={query}
          onChangeText={(v) => {
            setQuery(v);
            setLimit(PAGE);
          }}
          placeholder={`예: ${suggestions.slice(0, 2).join(', ') || '막국수, 카페'}`}
          accessibilityLabel="업체 검색"
        />

        {!q ? (
          <View style={styles.suggestions}>
            {suggestions.map((s) => (
              <Pressable
                key={s}
                onPress={() => setQuery(s)}
                accessibilityRole="button"
                style={[
                  styles.suggestion,
                  { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                ]}>
                <ThemedText type="small">{s}</ThemedText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {options.length > 1 ? (
        <ChipRow options={options} value={activeCategory} onChange={(c) => setCategory(c)} />
      ) : null}

      <View style={styles.pad}>
        <View style={styles.sortRow}>
          {SORT_KEYS.map((k) => {
            const selected = k === sort;
            return (
              <Pressable
                key={k}
                onPress={() => setSort(k)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                hitSlop={6}>
                <ThemedText
                  type={selected ? 'smallBold' : 'small'}
                  themeColor={selected ? 'text' : 'textSecondary'}>
                  {selected ? '✓ ' : ''}
                  {k}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {sort === '가까운 순' && !here ? (
          <Pressable
            onPress={ask}
            accessibilityRole="button"
            style={[styles.locate, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="accent">
              {status === 'asking'
                ? '위치를 확인하는 중…'
                : status === 'denied'
                  ? '위치 권한이 없어 오늘의 순서로 보여 드려요. 다시 허용하려면 눌러 주세요.'
                  : status === 'error'
                    ? '위치를 찾지 못했어요. 다시 눌러 주세요.'
                    : '📍 내 위치를 쓰면 가까운 순으로 보여 드려요. 지금은 오늘의 순서예요.'}
            </ThemedText>
          </Pressable>
        ) : null}

        <MartMatches query={q} />

        <ThemedText type="small" themeColor="textSecondary">
          {q ? `‘${q}’ 업체 ${shown.length}곳` : `등록된 업체 ${shown.length}곳`}
          {sortNote ? ` · ${sortNote}` : ''}
        </ThemedText>
      </View>

      {shown.length === 0 ? (
        <ThemedText themeColor="textSecondary" style={styles.empty}>
          아직 ‘{q}’ 키워드를 등록한 업체가 없어요.{'\n'}다른 말로 검색해 보세요. (예: 청소, 수리)
        </ThemedText>
      ) : (
        shown
          .slice(0, limit)
          .map((b) => (
            <BusinessCard
              key={b.id}
              item={b}
              matched={matchedKeywords(b, q)}
              query={q}
              distance={
                here && b.lat != null && b.lng != null
                  ? distanceKm(here, { lat: b.lat, lng: b.lng })
                  : undefined
              }
            />
          ))
      )}
      {shown.length > limit ? (
        <Pressable onPress={() => setLimit((n) => n + PAGE)} accessibilityRole="button">
          <ThemedText type="smallBold" themeColor="accent" style={styles.center}>
            {shown.length - limit}곳 더 보기
          </ThemedText>
        </Pressable>
      ) : null}

      <View style={styles.pad}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          순서는 고른 정렬로만 정해요. 돈을 내고 위에 올라가는 업체는 없어요.
        </ThemedText>

        <Pressable
          onPress={() => setShowForm((v) => !v)}
          accessibilityRole="button"
          style={[styles.ownerButton, { borderColor: theme.accent }]}>
          <ThemedText type="smallBold" themeColor="accent">
            {showForm ? '접기' : '🏪 사장님이세요? 우리 가게 등록하기'}
          </ThemedText>
        </Pressable>
        {showForm ? <BusinessRegisterForm /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.two,
    gap: Spacing.three,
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
  sortRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  locate: {
    padding: Spacing.three,
    borderRadius: Radius.thumb,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.five,
  },
  center: {
    textAlign: 'center',
  },
  ownerButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radius.chip,
    borderWidth: 2,
  },
});
