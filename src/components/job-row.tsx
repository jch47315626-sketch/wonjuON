import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { SaveIcon } from '@/components/action-buttons';
import { Badge } from '@/components/badge';
import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { daysLeft, jobSourceLabel, SOON_DAYS } from '@/data/jobs';
import { useTheme } from '@/hooks/use-theme';
import type { Job } from '@/types';
import { formatDay } from '@/utils/date';

/** 일자리 한 줄: 회사, 공고 제목, 분류·동네·급여, 오른쪽에 마감 */
export function JobRow({ job, last }: { job: Job; last?: boolean }) {
  const theme = useTheme();
  const d = daysLeft(job);
  const soon = d !== null && d <= SOON_DAYS;
  const meta = [job.dong, job.salary, job.career].filter(Boolean).join(' · ');
  return (
    <ListRow
      last={last}
      role="link"
      accessibilityHint="공고 원문을 열어요"
      onPress={() => WebBrowser.openBrowserAsync(job.url)}>
      <Thumb art={job.id.startsWith('gojobs-') ? '일자리' : '모집·채용'} label={job.title} size={56} />
      <View style={styles.body}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {job.company}
        </ThemedText>
        <ThemedText style={styles.title} numberOfLines={2}>
          {job.title}
        </ThemedText>
        <View style={styles.metaRow}>
          <Badge label={jobSourceLabel(job)} accent={job.id.startsWith('senuri-')} />
          {meta ? (
            <ThemedText
              type="small"
              themeColor="textSecondary"
              numberOfLines={1}
              style={styles.meta}>
              {meta}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <View style={styles.right}>
        {soon ? (
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            {d! <= 0 ? '오늘 마감' : `D-${d}`}
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {job.deadline ? `~${formatDay(job.deadline)}` : (job.deadlineText ?? '상시')}
          </ThemedText>
        )}
        <SaveIcon entry={{ kind: 'job', id: job.id, item: job }} />
      </View>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 600,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  meta: {
    flexShrink: 1,
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 2,
    maxWidth: 92,
  },
});
