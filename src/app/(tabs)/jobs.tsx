import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { JobRow } from '@/components/job-row';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { daysLeft, SOON_DAYS, useJobs } from '@/data/jobs';
import { useTheme } from '@/hooks/use-theme';
import { formatUpdatedAt } from '@/utils/date';

const KINDS = ['전체', '공공기관', '어르신 채용', '원주시청'] as const;
/** 공고 id 앞머리로 출처 나누기 (gojobs-, senuri-, notice-) */
const KIND_PREFIX: Record<(typeof KINDS)[number], string> = {
  전체: '',
  공공기관: 'gojobs-',
  '어르신 채용': 'senuri-',
  원주시청: 'notice-',
};
const ALL_DONGS = '모든 동네';
/** 한 번에 그리는 공고 수 (더보기로 늘림) */
const PAGE = 30;

/** 일자리 탭: 원주 공공 채용 공고 (나라일터·노인일자리·원주시청). 사장님이 올리는 동네 알바는 알바 탭에 따로 */
export default function JobsScreen() {
  const theme = useTheme();
  const { jobs, fetchedAt } = useJobs();
  const [kind, setKind] = useState<(typeof KINDS)[number]>('전체');
  const [dong, setDong] = useState(ALL_DONGS);
  const [soonOnly, setSoonOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  // 공고가 많은 동네부터 칩으로
  const counts = new Map<string, number>();
  for (const j of jobs) if (j.dong) counts.set(j.dong, (counts.get(j.dong) ?? 0) + 1);
  const dongs = [
    ALL_DONGS,
    ...[...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([d]) => d),
  ];

  const isSoon = (d: number | null) => d !== null && d <= SOON_DAYS;
  const filtered = jobs
    .filter((j) => j.id.startsWith(KIND_PREFIX[kind]))
    .filter((j) => dong === ALL_DONGS || j.dong === dong);
  const soonCount = filtered.filter((j) => isSoon(daysLeft(j))).length;
  const shown = soonOnly
    ? filtered
        .filter((j) => isSoon(daysLeft(j)))
        .sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''))
    : filtered;

  const reset = () => setLimit(PAGE);

  return (
    <Screen
      title="공공일자리"
      subtitle={`원주 채용 공고 ${jobs.length.toLocaleString('ko-KR')}건 · ${formatUpdatedAt(fetchedAt)} 갱신`}>
      <ChipRow
        options={KINDS}
        value={kind}
        onChange={(k) => {
          setKind(k);
          reset();
        }}
      />
      {dongs.length > 2 ? (
        <ChipRow
          options={dongs}
          value={dong}
          onChange={(d) => {
            setDong(d);
            reset();
          }}
        />
      ) : null}
      <SectionGap />
      <SectionTitle
        title={soonOnly ? '마감 임박 공고' : '새로 올라온 공고'}
        right={
          <Pressable
            onPress={() => {
              setSoonOnly((v) => !v);
              reset();
            }}
            accessibilityRole="switch"
            accessibilityState={{ checked: soonOnly }}
            style={[
              styles.toggle,
              soonOnly
                ? { backgroundColor: theme.accentSoft, borderColor: theme.accent }
                : { borderColor: theme.border },
            ]}>
            <ThemedText
              type="smallBold"
              style={{ color: soonOnly ? theme.accent : theme.textSecondary }}>
              마감 임박 {soonCount}
            </ThemedText>
          </Pressable>
        }
      />
      {shown.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          {jobs.length === 0
            ? '원주 일자리 공고를 모으는 중이에요. 나라일터·노인일자리·원주시청 공고가 하루 두 번 채워져요.'
            : soonOnly
              ? '3일 안에 마감되는 공고가 없어요.'
              : '조건에 맞는 공고가 없어요. 분류나 동네를 바꿔 보세요.'}
        </ThemedText>
      ) : (
        shown
          .slice(0, limit)
          .map((j, n, arr) => <JobRow key={j.id} job={j} last={n === arr.length - 1} />)
      )}
      {shown.length > limit ? (
        <ThemedText
          type="smallBold"
          themeColor="textSecondary"
          style={styles.more}
          onPress={() => setLimit((l) => l + PAGE)}
          accessibilityRole="button">
          공고 더보기
        </ThemedText>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
        출처 나라일터, 노인일자리 여기, 원주시청. 누르면 공고 원문이 열려요. 지원 전에 원문에서
        조건과 마감일을 꼭 확인하세요.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggle: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 3,
    borderRadius: Radius.chip,
    borderWidth: 1,
  },
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
  more: {
    textAlign: 'center',
    paddingVertical: Spacing.three,
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
    fontSize: 12,
  },
});
