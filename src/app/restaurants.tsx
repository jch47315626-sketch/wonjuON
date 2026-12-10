import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { CardGrid } from '@/components/card-grid';
import { RestaurantCard } from '@/components/restaurant-card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  GOOD_PRICE_FOOD,
  GOOD_PRICE_SOURCE,
  kindLabel,
  menuLine,
  type GoodPrice,
} from '@/data/good-price';
import { useRestaurants } from '@/data/restaurants';
import { useTheme } from '@/hooks/use-theme';
import type { Restaurant } from '@/types';
import { formatUpdatedAt } from '@/utils/date';

/** '착한가격'은 시·군이 지정한 값 착한 동네 식당 (관광공사 맛집과 따로 모아 보여요) */
const GOOD = '착한가격';
const FILTERS = ['전체', GOOD, '한식', '카페·찻집', '외국식', '간이음식', '주점'] as const;
type Filter = (typeof FILTERS)[number];

export default function RestaurantsScreen() {
  // TODO: 동네 필터, "지금 영업 중" 필터, 지도 보기, 주민 추천 맛집 따로 모아 보기
  const { restaurants, fetchedAt } = useRestaurants();
  // 홈 바로가기(예: 카페)에서 ?filter=카페·찻집 으로 들어오면 그 분류부터 보여줌
  const params = useLocalSearchParams<{ filter?: string }>();
  const fromLink = FILTERS.find((x) => x === params.filter);
  const [filter, setFilter] = useState<Filter>(fromLink ?? '전체');
  // 탭이 열려 있는 채로 다른 바로가기로 다시 들어오면 그 분류로 바꿈
  const [lastLink, setLastLink] = useState(params.filter);
  if (params.filter !== lastLink) {
    setLastLink(params.filter);
    if (fromLink) setFilter(fromLink);
  }

  const counts = new Map<Restaurant['category'], number>();
  for (const r of restaurants) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  const options = FILTERS.filter(
    (f) => f === '전체' || (f === GOOD ? GOOD_PRICE_FOOD.length > 0 : counts.has(f)),
  );
  const shown = filter === '전체' ? restaurants : restaurants.filter((r) => r.category === filter);
  const total = restaurants.length + GOOD_PRICE_FOOD.length;

  return (
    <Screen title="맛집" subtitle={`원주 음식점 ${total}곳 · ${formatUpdatedAt(fetchedAt)} 갱신`}>
      <ChipRow options={options} value={filter} onChange={setFilter} />
      {filter === GOOD ? (
        <>
          <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
            원주시가 지정한 값 착한 동네 식당 {GOOD_PRICE_FOOD.length}곳 · 누르면 지도
          </ThemedText>
          {GOOD_PRICE_FOOD.map((g, i) => (
            <GoodPriceRow key={g.id} item={g} last={i === GOOD_PRICE_FOOD.length - 1} />
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
            출처: {GOOD_PRICE_SOURCE}. 가격은 바뀔 수 있어요.
          </ThemedText>
        </>
      ) : (
        <>
          <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
            {shown.length}곳
            {filter === '전체' ? ` · 값 착한 동네 식당은 ‘${GOOD}’에 따로 있어요` : ''}
          </ThemedText>
          <CardGrid>
            {shown.map((r) => (
              <RestaurantCard key={r.id} item={r} />
            ))}
          </CardGrid>
        </>
      )}
    </Screen>
  );
}

/** 착한가격 식당 한 줄: 이름, 업종·동네, 대표 메뉴 가격. 누르면 카카오맵에서 찾아요 */
function GoodPriceRow({ item, last }: { item: GoodPrice; last?: boolean }) {
  const theme = useTheme();
  const line = menuLine(item);
  return (
    <ListRow
      role="link"
      last={last}
      accessibilityHint="지도에서 가게를 찾습니다"
      onPress={() =>
        WebBrowser.openBrowserAsync(
          `https://m.map.kakao.com/actions/searchView?q=${encodeURIComponent(`원주 ${item.name}`)}`,
        )
      }>
      <View style={styles.flex}>
        <ThemedText type="small" themeColor="textSecondary">
          {[kindLabel(item), item.dong !== '원주시' ? item.dong : null].filter(Boolean).join(' · ')}
        </ThemedText>
        <ThemedText type="smallBold">{item.name}</ThemedText>
        {line ? (
          <ThemedText type="small" style={{ color: theme.accent }}>
            {line}
          </ThemedText>
        ) : null}
      </View>
      <Icon name="map-pin" size={18} color={theme.textSecondary} />
    </ListRow>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    gap: 2,
  },
  count: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.three,
  },
});
