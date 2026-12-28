import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardGrid, CardRail } from '@/components/card-grid';
import { EventCard } from '@/components/event-card';
import {
  Empty,
  HealthSection,
  InterestsBar,
  JobsSection,
  KidsSection,
  MoreLink,
  RealEstateSection,
  SupportSection,
} from '@/components/home-sections';
import { MartHomeCard } from '@/components/mart-guide';
import { Icon } from '@/components/icon';
import { NoticeCard } from '@/components/notice-card';
import { PhotoCard } from '@/components/photo-card';
import { PinnedIssueCard } from '@/components/pinned-issue-card';
import { RestaurantCard } from '@/components/restaurant-card';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useEvents } from '@/data/events';
import { interestsStore, useInterests, validPicks, type InterestId } from '@/data/interests';
import { pickIssues } from '@/data/issues';
import { isCityJob } from '@/data/jobs';
import { useNews } from '@/data/news';
import { useNotices } from '@/data/notices';
import { usePinnedIssue } from '@/data/pinned-issue';
import { pickOfTheDay, useRestaurants } from '@/data/restaurants';
import { SearchBoxLink } from '@/components/search-box-link';
import { HOME_SERVICES, ServiceGrid } from '@/components/service-grid';
import { TodayCard } from '@/components/today-card';
import { TopNewsCard } from '@/components/top-news-card';
import { useTheme } from '@/hooks/use-theme';
import { splitEvents, todayIso } from '@/utils/date';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function HomeScreen() {
  const theme = useTheme();
  const { events } = useEvents();
  const { ongoing, upcoming } = splitEvents(events);
  const current = [...ongoing, ...upcoming].slice(0, 6);
  const { restaurants: all } = useRestaurants();
  const restaurants = pickOfTheDay(all, 4);
  // 채용 글은 일자리 탭 '공공일자리'에서만 보여요
  const notices = useNotices().notices.filter((n) => !isCityJob(n));
  const { news, top } = useNews();
  const pinned = usePinnedIssue();
  // 맨 위 '오늘의 원주 뉴스'에 나온 기사는 이슈 목록에서 빼요
  const issues = pickIssues(
    news.filter((n) => n.id !== top?.id),
    notices,
  );
  const [allNotices, setAllNotices] = useState(false);
  const shownNotices = allNotices ? notices : notices.slice(0, 4);

  const now = new Date();
  const today = `${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEKDAYS[now.getDay()]}요일`;
  const newToday = notices.filter((n) => n.date === todayIso()).length;

  // 관심사: 처음 열 때 한 번 고르는 화면을 띄우고, 고른 것을 홈 위쪽에 고른 순서대로 먼저 보여요
  const router = useRouter();
  const picks = validPicks(useInterests().picks);
  const askedOnce = useRef(false);
  useEffect(() => {
    interestsStore.ready.then(() => {
      if (askedOnce.current || interestsStore.get().asked) return;
      askedOnce.current = true;
      router.push('/interests');
    });
  }, [router]);

  const issuesBlock = (
    <>
      <SectionTitle title="지금 원주 이슈" />
      {issues.length === 0 ? (
        <Empty text="새 소식을 모으는 중이에요." />
      ) : (
        <CardRail>
          {issues.map((i) => (
            <PhotoCard
              key={i.id}
              uri={i.imageUrl}
              cover={i.cover}
              tag={i.tag}
              title={i.title}
              meta={i.meta}
              width={230}
              onPress={() => WebBrowser.openBrowserAsync(i.url)}
              accessibilityHint="원문을 엽니다"
            />
          ))}
        </CardRail>
      )}
    </>
  );
  const noticesBlock = (
    <>
      <SectionTitle title="원주 소식" />
      {notices.length === 0 ? (
        <Empty text="최근 소식을 모으고 있어요." />
      ) : (
        <CardGrid>
          {shownNotices.map((x) => (
            <NoticeCard key={x.id} item={x} />
          ))}
        </CardGrid>
      )}
      {notices.length > 4 ? (
        <MoreButton
          label={allNotices ? '접기' : `소식 ${notices.length - 4}건 더 보기`}
          onPress={() => setAllNotices((v) => !v)}
        />
      ) : null}
    </>
  );
  const martBlock = (
    <>
      <SectionTitle title="이번 주 마트" right={<MoreLink href="/mart" />} />
      <MartHomeCard />
    </>
  );
  const foodBlock = (
    <>
      <SectionTitle title="오늘의 원주 맛집" right={<MoreLink href="/restaurants" />} />
      <CardGrid>
        {restaurants.map((r) => (
          <RestaurantCard key={r.id} item={r} />
        ))}
      </CardGrid>
    </>
  );
  const eventsBlock = (
    <>
      <SectionTitle title="진행 중·다가오는 행사" right={<MoreLink href="/events" />} />
      {current.length === 0 ? (
        <Empty text="지금은 예정된 행사가 없어요. 행사 탭에서 지난 행사를 볼 수 있어요." />
      ) : (
        <CardRail>
          {current.map((e) => (
            <EventCard key={e.id} item={e} width={280} />
          ))}
        </CardRail>
      )}
    </>
  );

  /** 관심사마다 홈에 보여 줄 묶음 */
  const sections: Record<InterestId, ReactNode> = {
    food: foodBlock,
    events: eventsBlock,
    kids: <KidsSection />,
    jobs: <JobsSection />,
    mart: martBlock,
    health: <HealthSection />,
    support: <SupportSection />,
    realestate: <RealEstateSection />,
    news: (
      <>
        {issuesBlock}
        {noticesBlock}
      </>
    ),
  };
  /** 원래 홈 순서. 관심사로 이미 위에 나온 묶음은 빼요. */
  const defaults = {
    mart: martBlock,
    issues: issuesBlock,
    food: foodBlock,
    events: eventsBlock,
    notices: noticesBlock,
  };
  const pickedKey = (k: keyof typeof defaults): InterestId =>
    k === 'issues' || k === 'notices' ? 'news' : k;
  const rest = (Object.keys(defaults) as (keyof typeof defaults)[]).filter(
    (k) => !picks.includes(pickedKey(k)),
  );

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
            {newToday > 0 ? <Pill icon="landmark" label={`오늘 새 소식 ${newToday}건`} /> : null}
          </View>
        </View>
      }>
      {pinned ? <PinnedIssueCard item={pinned} /> : null}
      {top ? <TopNewsCard item={top} quiet={!!pinned} /> : null}
      <TodayCard />
      <SearchBoxLink />
      <InterestsBar picks={picks} />
      {picks.map((id) => (
        <Fragment key={id}>
          <SectionGap />
          {sections[id]}
        </Fragment>
      ))}
      <SectionGap />
      <ServiceGrid items={HOME_SERVICES} hideEmpty />
      {rest.map((key) => (
        <Fragment key={key}>
          <SectionGap />
          {defaults[key]}
        </Fragment>
      ))}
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
  moreButton: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: Spacing.two + 2,
    alignItems: 'center',
  },
});
