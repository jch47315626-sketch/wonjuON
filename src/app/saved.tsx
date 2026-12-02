import { ScrollView, StyleSheet, View } from 'react-native';

import { AlbaRow } from '@/components/alba-row';
import { CardGrid } from '@/components/card-grid';
import { EventCard } from '@/components/event-card';
import { Icon } from '@/components/icon';
import { JobRow } from '@/components/job-row';
import { RestaurantCard } from '@/components/restaurant-card';
import { SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useSaved } from '@/data/saved';
import { useTheme } from '@/hooks/use-theme';
import { todayIso } from '@/utils/date';

/**
 * 오른쪽 위 메뉴·전체 탭 → '저장한 곳'.
 * 맛집·행사·일자리·알바에서 저장 버튼을 누른 것을 모아 보여 줘요. 휴대폰 안에만 저장돼요.
 */
export default function SavedScreen() {
  const theme = useTheme();
  const saved = useSaved();
  const today = todayIso();

  const restaurants = saved.flatMap((s) => (s.kind === 'restaurant' ? [s.item] : []));
  const events = saved.flatMap((s) => (s.kind === 'event' ? [s.item] : []));
  // 일자리·알바는 마감이 가까운 순, 지난 건 맨 뒤
  const byDeadline = (a?: string, b?: string) => {
    const ka = !a ? '9' : a < today ? `8${a}` : a;
    const kb = !b ? '9' : b < today ? `8${b}` : b;
    return ka.localeCompare(kb);
  };
  const jobs = saved
    .flatMap((s) => (s.kind === 'job' ? [s.item] : []))
    .sort((a, b) => byDeadline(a.deadline, b.deadline));
  const albas = saved
    .flatMap((s) => (s.kind === 'alba' ? [s.item] : []))
    .sort((a, b) => byDeadline(a.deadline, b.deadline));

  if (saved.length === 0) {
    return (
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={styles.empty}>
          <Icon name="bookmark" size={40} color={theme.tabInactive} strokeWidth={1.4} />
          <ThemedText style={styles.title}>아직 저장한 곳이 없어요</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            맛집·행사·일자리·알바에서 저장 버튼을 누르면{'\n'}여기에서 모아 볼 수 있어요.
          </ThemedText>
        </View>
      </ScrollView>
    );
  }

  const sections = [
    jobs.length > 0 && (
      <View key="jobs">
        <SectionTitle title={`일자리 ${jobs.length}`} />
        {jobs.map((j, i) => (
          <JobRow key={j.id} job={j} last={i === jobs.length - 1} />
        ))}
      </View>
    ),
    albas.length > 0 && (
      <View key="alba">
        <SectionTitle title={`알바 ${albas.length}`} />
        {albas.map((p, i) => (
          <AlbaRow key={p.id} post={p} last={i === albas.length - 1} />
        ))}
      </View>
    ),
    restaurants.length > 0 && (
      <View key="restaurants">
        <SectionTitle title={`맛집 ${restaurants.length}`} />
        <CardGrid>
          {restaurants.map((r) => (
            <RestaurantCard key={r.id} item={r} />
          ))}
        </CardGrid>
      </View>
    ),
    events.length > 0 && (
      <View key="events">
        <SectionTitle title={`행사 ${events.length}`} />
        <CardGrid>
          {events.map((e) => (
            <EventCard key={e.id} item={e} dimmed={e.endDate < today} />
          ))}
        </CardGrid>
      </View>
    ),
  ].filter(Boolean);

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll}>
      <View style={styles.inner}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
          저장한 것은 이 휴대폰에만 남아요. 일자리·알바는 마감 하루 전 아침에 알려 드려요.
        </ThemedText>
        {sections.map((s, i) => (
          <View key={i}>
            {i > 0 ? <SectionGap /> : null}
            {s}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.five,
  },
  inner: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.three,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.six * 2,
  },
  title: {
    fontSize: 17,
    fontWeight: 700,
  },
  center: {
    textAlign: 'center',
  },
});
