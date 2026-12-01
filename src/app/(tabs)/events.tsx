import { EventRow } from '@/components/event-row';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useEvents } from '@/data/events';
import { formatUpdatedAt, splitEvents } from '@/utils/date';

/** 지난 행사는 최근 것만 이만큼 보여줌 */
const PAST_LIMIT = 10;

export default function EventsScreen() {
  // TODO: 이번 주말·무료 필터, 달력 보기, 관심 행사 알림
  const { events, fetchedAt } = useEvents();
  const { ongoing, upcoming, past } = splitEvents(events);
  const current = [...ongoing, ...upcoming];
  const shownPast = past.slice(0, PAST_LIMIT);

  return (
    <Screen title="행사" subtitle={`원주 축제·공연·행사 · ${formatUpdatedAt(fetchedAt)} 갱신`}>
      <SectionGap />
      <SectionTitle title="진행 중·예정" />
      {current.length === 0 ? (
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={{
            paddingHorizontal: Spacing.three + Spacing.one,
            paddingVertical: Spacing.three,
          }}>
          지금 진행 중이거나 예정된 행사가 없어요. 새 행사가 등록되면 여기에 보여요.
        </ThemedText>
      ) : (
        current.map((e, n) => <EventRow key={e.id} item={e} last={n === current.length - 1} />)
      )}

      {shownPast.length > 0 ? (
        <>
          <SectionGap />
          <SectionTitle title="지난 행사" />
          {shownPast.map((e, n) => (
            <EventRow key={e.id} item={e} dimmed last={n === shownPast.length - 1} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
