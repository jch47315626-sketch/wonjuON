import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlbaRow } from '@/components/alba-row';
import { CardGrid, CardRail } from '@/components/card-grid';
import { EventCard } from '@/components/event-card';
import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { JobRow } from '@/components/job-row';
import { ListRow } from '@/components/list-row';
import { NoticeCard } from '@/components/notice-card';
import { SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAlbaPosts } from '@/data/alba';
import { formatPrice, toPyeong, useAptTrades } from '@/data/apt-trades';
import { useEvents } from '@/data/events';
import { INTERESTS, interestLabel, isKidsText, type InterestId } from '@/data/interests';
import { daysLeft, isCityJob, useJobs } from '@/data/jobs';
import { isOpenNow, useMedical } from '@/data/medical';
import { useNotices } from '@/data/notices';
import { useTheme } from '@/hooks/use-theme';
import { formatDay, splitEvents } from '@/utils/date';

/** 묶음 제목 오른쪽 '더보기' */
export function MoreLink({ href }: { href: Href }) {
  const theme = useTheme();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="link"
      hitSlop={10}
      style={styles.moreLink}>
      <ThemedText type="small" themeColor="textSecondary">
        더보기
      </ThemedText>
      <Icon name="chevron-right" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
      {text}
    </ThemedText>
  );
}

/** 홈 맞춤 머리: 고른 관심사 꼬리표 + 바꾸기. 안 골랐으면 고르기 안내. */
export function InterestsBar({ picks }: { picks: InterestId[] }) {
  const theme = useTheme();
  const router = useRouter();
  const open = () => router.push('/interests');
  if (picks.length === 0) {
    return (
      <Pressable
        onPress={open}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.invite,
          { backgroundColor: theme.accentSoft },
          pressed && { opacity: 0.8 },
        ]}>
        <Icon name="sliders-horizontal" size={20} color={theme.accent} strokeWidth={2} />
        <View style={styles.inviteText}>
          <ThemedText style={styles.inviteTitle}>관심사를 고르면 홈을 맞춰 드려요</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            맛집, 일자리, 아이·가족, 병원 중 궁금한 것을 골라 보세요
          </ThemedText>
        </View>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </Pressable>
    );
  }
  return (
    <View style={styles.bar}>
      <View style={styles.barTags}>
        <ThemedText type="smallBold">내 관심사</ThemedText>
        {picks.map((id) => {
          const icon = INTERESTS.find((i) => i.id === id)?.icon as IconName;
          return (
            <View key={id} style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
              <Icon name={icon} size={13} color={theme.accent} strokeWidth={2.2} />
              <ThemedText type="smallBold" style={[styles.tagText, { color: theme.accent }]}>
                {interestLabel(id)}
              </ThemedText>
            </View>
          );
        })}
      </View>
      <Pressable onPress={open} accessibilityRole="button" hitSlop={10}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.change}>
          바꾸기
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** 아이·가족: 어린이·가족 행사, 육아·보육 시청 소식 */
export function KidsSection() {
  const { events } = useEvents();
  const { ongoing, upcoming } = splitEvents(events);
  const kidsEvents = [...ongoing, ...upcoming].filter((e) => isKidsText(e.title)).slice(0, 6);
  const kidsNotices = useNotices()
    .notices.filter((n) => !isCityJob(n) && isKidsText(n.title))
    .slice(0, 4);
  return (
    <>
      <SectionTitle title="아이·가족" />
      {kidsEvents.length === 0 && kidsNotices.length === 0 ? (
        <Empty text="지금은 아이·가족 소식이 없어요. 새 행사·지원 소식이 올라오면 여기에 먼저 보여 드려요." />
      ) : null}
      {kidsEvents.length > 0 ? (
        <CardRail>
          {kidsEvents.map((e) => (
            <EventCard key={e.id} item={e} width={280} />
          ))}
        </CardRail>
      ) : null}
      {kidsNotices.length > 0 ? (
        <CardGrid>
          {kidsNotices.map((n) => (
            <NoticeCard key={n.id} item={n} />
          ))}
        </CardGrid>
      ) : null}
    </>
  );
}

/** 일자리·알바: 마감이 가까운 공공일자리 3개 + 최근 동네 알바 2개 */
export function JobsSection() {
  const { jobs } = useJobs();
  const { posts: alba } = useAlbaPosts();
  const soon = jobs
    .filter((j) => (daysLeft(j) ?? 99) >= 0)
    .sort((a, b) => (daysLeft(a) ?? 99) - (daysLeft(b) ?? 99))
    .slice(0, 3);
  const albaShown = alba.slice(0, 2);
  return (
    <>
      <SectionTitle title="마감 가까운 일자리" right={<MoreLink href="/jobs" />} />
      {soon.length === 0 ? <Empty text="지금 모집 중인 공고를 모으고 있어요." /> : null}
      {soon.map((j, n) => (
        <JobRow key={j.id} job={j} last={n === soon.length - 1} />
      ))}
      {albaShown.length > 0 ? (
        <>
          <SectionTitle title="동네 알바" right={<MoreLink href="/alba" />} />
          {albaShown.map((p, n) => (
            <AlbaRow key={p.id} post={p} last={n === albaShown.length - 1} />
          ))}
        </>
      ) : null}
    </>
  );
}

/** 건강·병원: 지금 문 연 약국·병원 수와 응급실 바로가기 */
export function HealthSection() {
  const theme = useTheme();
  const router = useRouter();
  const { pharmacies, clinics, ers } = useMedical();
  const now = new Date();
  const tiles: { icon: IconName; label: string; value: string }[] = [
    {
      icon: 'pill',
      label: '문 연 약국',
      value: `${pharmacies.filter((p) => isOpenNow(p, now)).length}곳`,
    },
    {
      icon: 'hospital',
      label: '문 연 병원',
      value: `${clinics.filter((p) => isOpenNow(p, now)).length}곳`,
    },
    { icon: 'siren', label: '응급실', value: `${ers.length}곳` },
  ];
  return (
    <>
      <SectionTitle title="지금 문 연 곳" right={<MoreLink href="/medical" />} />
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <Pressable
            key={t.label}
            onPress={() => router.push('/medical')}
            accessibilityRole="link"
            accessibilityLabel={`${t.label} ${t.value}`}
            style={({ pressed }) => [
              styles.tile,
              { backgroundColor: theme.backgroundElement },
              pressed && { opacity: 0.7 },
            ]}>
            <Icon name={t.icon} size={20} color={theme.accent} strokeWidth={2} />
            <ThemedText type="small" themeColor="textSecondary">
              {t.label}
            </ThemedText>
            <ThemedText style={styles.tileValue}>{t.value}</ThemedText>
          </Pressable>
        ))}
      </View>
    </>
  );
}

/** 지원금·혜택: 원주시청 지원·혜택 소식 */
export function SupportSection() {
  const list = useNotices()
    .notices.filter((n) => n.topic === '지원·혜택')
    .slice(0, 4);
  return (
    <>
      <SectionTitle title="원주시 지원금·혜택" right={<MoreLink href="/support" />} />
      {list.length === 0 ? (
        <Empty text="최근 올라온 지원사업 소식이 없어요. 하루 두 번 새로 찾아봐요." />
      ) : (
        <CardGrid>
          {list.map((n) => (
            <NoticeCard key={n.id} item={n} />
          ))}
        </CardGrid>
      )}
    </>
  );
}

/** 부동산: 최근 아파트 실거래 3건 */
export function RealEstateSection() {
  const { items } = useAptTrades();
  const shown = items.slice(0, 3);
  return (
    <>
      <SectionTitle title="최근 아파트 거래" right={<MoreLink href="/realestate" />} />
      {shown.length === 0 ? (
        <Empty text="실거래가를 모으는 중이에요. 매일 아침 채워져요." />
      ) : (
        shown.map((t, n) => (
          <ListRow key={t.id} last={n === shown.length - 1}>
            <View style={styles.aptBody}>
              <ThemedText style={styles.apt} numberOfLines={1}>
                {t.apt}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.dong} · {toPyeong(t.area)}평 · {t.floor}층
              </ThemedText>
            </View>
            <View style={styles.aptRight}>
              <ThemedText style={styles.apt}>{formatPrice(t.price)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatDay(t.date)}
              </ThemedText>
            </View>
          </ListRow>
        ))
      )}
    </>
  );
}

const styles = StyleSheet.create({
  moreLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginHorizontal: Spacing.three + Spacing.one,
    marginTop: Spacing.three,
    padding: Spacing.three,
    borderRadius: 12,
  },
  inviteText: {
    flex: 1,
    gap: 2,
  },
  inviteTitle: {
    fontSize: 15,
    fontWeight: 700,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.three,
  },
  barTags: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 13,
    lineHeight: 18,
  },
  change: {
    textDecorationLine: 'underline',
  },
  tiles: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three,
  },
  tile: {
    flex: 1,
    borderRadius: 12,
    padding: Spacing.three,
    gap: 2,
  },
  tileValue: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  aptBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  aptRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  apt: {
    fontSize: 16,
    fontWeight: 700,
  },
});
