import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { EventRow } from '@/components/event-row';
import { ListRow } from '@/components/list-row';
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
  const theme = useTheme();
  const { notices } = useNotices();
  const { news } = useNews();
  const { events } = useEvents();
  const deals = pickDeals(notices, news);
  const { ongoing, upcoming } = splitEvents(events);
  const free = [...ongoing, ...upcoming].filter((e) => e.fee?.includes('무료'));

  return (
    <Screen title="할인" subtitle="원주에서 아끼고 누리는 정보">
      <SectionGap />
      <SectionTitle title="할인·혜택 소식" />
      {deals.length === 0 ? (
        <Empty text="지금은 새 할인·혜택 소식이 없어요. 시청 소식과 뉴스에서 찾는 대로 보여 드릴게요." />
      ) : (
        deals.map((d, n) => (
          <ListRow
            key={d.id}
            role="link"
            last={n === deals.length - 1}
            onPress={() => WebBrowser.openBrowserAsync(d.url)}
            accessibilityHint="원문을 엽니다">
            <View style={styles.body}>
              <ThemedText type="smallBold" style={[styles.kind, { color: theme.accent }]}>
                {d.kind === '시청' ? '원주시 소식' : '뉴스'}
              </ThemedText>
              <ThemedText style={styles.title} numberOfLines={2}>
                {d.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {d.meta} · {formatDay(d.date)}
              </ThemedText>
            </View>
          </ListRow>
        ))
      )}

      <SectionGap />
      <SectionTitle title="무료로 즐기는 행사" />
      {free.length === 0 ? (
        <Empty text="지금 진행 중이거나 예정된 무료 행사가 없어요." />
      ) : (
        free.map((e, n) => <EventRow key={e.id} item={e} last={n === free.length - 1} />)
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
  body: {
    flex: 1,
    gap: 3,
  },
  kind: {
    fontSize: 13,
    lineHeight: 18,
  },
  title: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 600,
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
});
