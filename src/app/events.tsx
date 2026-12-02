import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/card-grid';
import { ChipRow } from '@/components/chip-row';
import { EventCard } from '@/components/event-card';
import { NoticeCard } from '@/components/notice-card';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useEvents } from '@/data/events';
import { useNotices } from '@/data/notices';
import { useTheme } from '@/hooks/use-theme';
import type { EventItem } from '@/types';
import { formatUpdatedAt, splitEvents } from '@/utils/date';

const FILTERS = ['전체', '축제·행사', '공연', '전시', '무료'] as const;
type Filter = (typeof FILTERS)[number];

/** 처음에 보여 주는 개수, '더 보기'를 누를 때마다 이만큼 더 */
const PAGE = 20;
const PAST_PAGE = 10;

/** 시청 새소식·보도자료 중 축제·장터 소식 (청춘마켓·야시장처럼 행사 달력에 안 올라오는 것) */
const FESTIVAL_WORDS = /축제|페스티벌|마켓|야시장|장터|문화제|카니발|공연|음악회|콘서트|전시|버스킹/;

function matches(e: EventItem, f: Filter) {
  switch (f) {
    case '전체':
      return true;
    case '축제·행사':
      return e.category === '축제' || e.category === '행사';
    case '무료':
      return !!e.fee && /무료|^0\s*원/.test(e.fee);
    default:
      return e.category === f;
  }
}

export default function EventsScreen() {
  const { events, fetchedAt } = useEvents();
  const { notices } = useNotices();
  const [filter, setFilter] = useState<Filter>('전체');
  const [shown, setShown] = useState(PAGE);
  const [pastShown, setPastShown] = useState(PAST_PAGE);

  const { ongoing, upcoming, past } = splitEvents(events.filter((e) => matches(e, filter)));
  const current = [...ongoing, ...upcoming];
  const cityNews = notices
    .filter((n) => n.source === '원주시청' && n.topic === '행사·문화' && FESTIVAL_WORDS.test(n.title))
    .slice(0, 6);

  const changeFilter = (f: Filter) => {
    setFilter(f);
    setShown(PAGE);
    setPastShown(PAST_PAGE);
  };

  return (
    <Screen
      title="행사"
      subtitle={`원주 축제·공연·전시 ${events.length}건 · ${formatUpdatedAt(fetchedAt)} 갱신`}>
      <ChipRow options={FILTERS} value={filter} onChange={changeFilter} />

      <SectionTitle title={`진행 중·예정 ${current.length}건`} />
      {current.length === 0 ? (
        <Empty text="지금 진행 중이거나 예정된 행사가 없어요. 새 행사가 올라오면 여기에 보여요." />
      ) : (
        <View style={styles.column}>
          {current.slice(0, shown).map((e) => (
            <EventCard key={e.id} item={e} />
          ))}
          {current.length > shown ? (
            <MoreButton
              label={`예정 행사 더 보기 (${current.length - shown}건 남음)`}
              onPress={() => setShown((n) => n + PAGE)}
            />
          ) : null}
        </View>
      )}

      {cityNews.length > 0 ? (
        <>
          <SectionGap />
          <SectionTitle title="시청에서 알린 축제·행사 소식" />
          <CardGrid>
            {cityNews.map((n) => (
              <NoticeCard key={n.id} item={n} />
            ))}
          </CardGrid>
        </>
      ) : null}

      {past.length > 0 ? (
        <>
          <SectionGap />
          <SectionTitle title={`지난 행사 ${past.length}건`} />
          <View style={styles.column}>
            {past.slice(0, pastShown).map((e) => (
              <EventCard key={e.id} item={e} dimmed />
            ))}
            {past.length > pastShown ? (
              <MoreButton
                label={`지난 행사 더 보기 (${past.length - pastShown}건 남음)`}
                onPress={() => setPastShown((n) => n + PAGE)}
              />
            ) : null}
          </View>
        </>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary" style={styles.footnote}>
        한국관광공사, 원주시청 문화행사 달력, 원주문화재단에서 매일 새벽에 모아요. 같은 행사는 한 번만 보여요.
      </ThemedText>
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

function MoreButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.more, { borderColor: theme.border }]}>
      <ThemedText type="small" style={styles.moreText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three,
    gap: Spacing.four,
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
  more: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  moreText: {
    fontWeight: 600,
  },
  footnote: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.four,
    fontSize: 12,
  },
});
