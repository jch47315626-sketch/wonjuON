import { StyleSheet } from 'react-native';

import { CardGrid } from '@/components/card-grid';
import { NoticeCard } from '@/components/notice-card';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useNotices } from '@/data/notices';
import type { Notice } from '@/types';
import { formatUpdatedAt } from '@/utils/date';

type Props = {
  title: string;
  subtitle: string;
  topic: Notice['topic'];
  sectionTitle: string;
  empty: string;
};

/** 시청 소식 가운데 한 분류만 모아 보여주는 화면 (지원사업, 일자리) */
export function NoticeListScreen({ title, subtitle, topic, sectionTitle, empty }: Props) {
  const { notices, fetchedAt } = useNotices();
  const list = notices.filter((n) => n.topic === topic);
  return (
    <Screen title={title} subtitle={`${subtitle} · ${formatUpdatedAt(fetchedAt)} 갱신`}>
      <SectionGap />
      <SectionTitle title={sectionTitle} />
      {list.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          {empty}
        </ThemedText>
      ) : (
        <CardGrid>
          {list.map((n) => (
            <NoticeCard key={n.id} item={n} />
          ))}
        </CardGrid>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
});
