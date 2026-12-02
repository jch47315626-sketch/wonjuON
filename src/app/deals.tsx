import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CardGrid, CardRail } from '@/components/card-grid';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { EventCard } from '@/components/event-card';
import { PhotoCard } from '@/components/photo-card';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { pickDeals } from '@/data/deals';
import { useEvents } from '@/data/events';
import { useNews } from '@/data/news';
import { useNotices } from '@/data/notices';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, splitEvents } from '@/utils/date';

/** 할인 탭: 할인·무료 관련 시청 소식과 뉴스, 무료 행사 */
export default function DealsScreen() {
  // TODO: 착한가격업소, 원주사랑상품권 가맹점, 가게 쿠폰
  const router = useRouter();
  const theme = useTheme();
  const { notices } = useNotices();
  const { news } = useNews();
  const { events } = useEvents();
  const deals = pickDeals(notices, news);
  const { ongoing, upcoming } = splitEvents(events);
  const free = [...ongoing, ...upcoming].filter((e) => e.fee?.includes('무료'));

  return (
    <Screen title="할인" subtitle="원주에서 아끼고 누리는 정보">
      <ListRow role="link" onPress={() => router.push('/mart')} last>
        <View style={[styles.circle, { backgroundColor: theme.accentSoft }]}>
          <Icon name="shopping-cart" size={20} color={theme.accent} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="smallBold">마트 할인·1+1</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            원주 마트 이번 주 할인 상품 모아 보기
          </ThemedText>
        </View>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </ListRow>
      <SectionGap />
      <SectionTitle title="할인·혜택 소식" />
      {deals.length === 0 ? (
        <Empty text="지금은 새 할인·혜택 소식이 없어요. 시청 소식과 뉴스에서 찾는 대로 보여 드릴게요." />
      ) : (
        <CardGrid>
          {deals.map((d) => (
            <PhotoCard
              key={d.id}
              uri={d.imageUrl}
              cover={d.kind === '시청' ? '할인' : '뉴스'}
              tag={d.source === 'daangn' ? '당근' : d.kind === '시청' ? '원주시 소식' : '뉴스'}
              title={d.title}
              meta={`${d.meta} · ${formatDay(d.date)}`}
              titleLines={3}
              onPress={() => WebBrowser.openBrowserAsync(d.url)}
              accessibilityHint="원문을 엽니다"
            />
          ))}
        </CardGrid>
      )}

      <SectionGap />
      <SectionTitle title="무료로 즐기는 행사" />
      {free.length === 0 ? (
        <Empty text="지금 진행 중이거나 예정된 무료 행사가 없어요." />
      ) : (
        <CardRail>
          {free.map((e) => (
            <EventCard key={e.id} item={e} width={280} />
          ))}
        </CardRail>
      )}
    </Screen>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
      {text}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    justifyContent: 'center',
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
});
