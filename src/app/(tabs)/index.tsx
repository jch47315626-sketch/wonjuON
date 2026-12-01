import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EventRow } from '@/components/event-row';
import { Icon } from '@/components/icon';
import { IssueRow } from '@/components/issue-row';
import { NoticeRow } from '@/components/notice-row';
import { RestaurantRow } from '@/components/restaurant-row';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useEvents } from '@/data/events';
import { pickIssues } from '@/data/issues';
import { useNews } from '@/data/news';
import { useNotices } from '@/data/notices';
import { pickOfTheDay, useRestaurants } from '@/data/restaurants';
import { useTheme } from '@/hooks/use-theme';
import { splitEvents, todayIso } from '@/utils/date';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function HomeScreen() {
  const theme = useTheme();
  const { events } = useEvents();
  const { ongoing, upcoming } = splitEvents(events);
  const current = [...ongoing, ...upcoming].slice(0, 3);
  const { restaurants: all } = useRestaurants();
  const restaurants = pickOfTheDay(all, 3);
  const { notices } = useNotices();
  const { news } = useNews();
  const issues = pickIssues(news, notices);
  const [allIssues, setAllIssues] = useState(false);
  const shownIssues = allIssues ? issues : issues.slice(0, 5);
  const [allNotices, setAllNotices] = useState(false);
  const shownNotices = allNotices ? notices : notices.slice(0, 3);

  const now = new Date();
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEKDAYS[now.getDay()]}요일`;
  const newToday = notices.filter((n) => n.date === todayIso()).length;

  return (
    <Screen
      title="원주ON"
      header={
        <View style={styles.header}>
          <ThemedText type="logo" style={{ color: theme.accent }}>
            원주ON
          </ThemedText>
          <ThemedText style={styles.greeting}>
            {today},{'\n'}오늘 원주 소식을 모아 왔어요
          </ThemedText>
          <View style={styles.pills}>
            {issues.length > 0 ? (
              <Pill icon="megaphone" label={`최근 소식 ${issues.length}건`} />
            ) : null}
            {ongoing.length + upcoming.length > 0 ? (
              <Pill icon="ticket" label={`진행·예정 행사 ${ongoing.length + upcoming.length}개`} />
            ) : null}
            {newToday > 0 ? <Pill icon="landmark" label={`오늘 시청 ${newToday}건`} /> : null}
          </View>
        </View>
      }>
      <SectionGap />
      <SectionTitle title="지금 원주 이슈" />
      {issues.length === 0 ? (
        <Empty text="새 소식을 모으는 중이에요." />
      ) : (
        shownIssues.map((i, n) => (
          <IssueRow key={i.id} issue={i} rank={n + 1} last={n === shownIssues.length - 1} />
        ))
      )}
      {issues.length > 5 ? (
        <MoreButton
          label={allIssues ? '접기' : '이슈 더보기'}
          onPress={() => setAllIssues((v) => !v)}
        />
      ) : null}

      <SectionGap />
      <SectionTitle title="오늘의 원주 맛집" right={<MoreLink href="/restaurants" />} />
      {restaurants.map((r, n) => (
        <RestaurantRow key={r.id} item={r} last={n === restaurants.length - 1} />
      ))}

      <SectionGap />
      <SectionTitle title="진행 중·다가오는 행사" right={<MoreLink href="/events" />} />
      {current.length === 0 ? (
        <Empty text="지금은 예정된 행사가 없어요. 행사 탭에서 지난 행사를 볼 수 있어요." />
      ) : (
        current.map((e, n) => <EventRow key={e.id} item={e} last={n === current.length - 1} />)
      )}

      <SectionGap />
      <SectionTitle title="원주시청 소식" />
      {notices.length === 0 ? (
        <Empty text="최근 2주 동안 올라온 시청 소식이 없어요." />
      ) : (
        shownNotices.map((x, n) => (
          <NoticeRow key={x.id} item={x} last={n === shownNotices.length - 1} />
        ))
      )}
      {notices.length > 3 ? (
        <MoreButton
          label={allNotices ? '접기' : `시청 소식 ${notices.length - 3}건 더보기`}
          onPress={() => setAllNotices((v) => !v)}
        />
      ) : null}
    </Screen>
  );
}

function Pill({ icon, label }: { icon: 'megaphone' | 'ticket' | 'landmark'; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
      <Icon name={icon} size={14} color={theme.textSecondary} strokeWidth={2} />
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.pillText}>
        {label}
      </ThemedText>
    </View>
  );
}

function MoreLink({ href }: { href: '/events' | '/restaurants' }) {
  const theme = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" hitSlop={10} style={styles.moreLink}>
        <ThemedText type="small" themeColor="textSecondary">
          더보기
        </ThemedText>
        <Icon name="chevron-right" size={16} color={theme.textSecondary} />
      </Pressable>
    </Link>
  );
}

function MoreButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.moreButton,
        { borderColor: theme.border },
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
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
  header: {
    gap: Spacing.two,
  },
  greeting: {
    fontSize: 23,
    lineHeight: 32,
    fontWeight: 700,
    marginTop: Spacing.two,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: Spacing.two + 3,
    paddingVertical: 6,
  },
  pillText: {
    fontSize: 13,
    lineHeight: 18,
  },
  moreLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreButton: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: Spacing.two + 2,
    alignItems: 'center',
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
});
