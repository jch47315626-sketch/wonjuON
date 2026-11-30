import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badge';
import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import type { EventItem } from '@/types';
import { formatPeriod } from '@/utils/date';

type Props = {
  item: EventItem;
  /** 지난 행사는 흐리게 */
  dimmed?: boolean;
  last?: boolean;
};

/** 행사 한 줄: 왼쪽 사진, 오른쪽 제목·기간·장소. */
export function EventRow({ item, dimmed, last }: Props) {
  return (
    <ListRow last={last}>
      <View style={dimmed && styles.dimmed}>
        <Thumb uri={item.imageUrl} fallback="calendar-days" label={item.title} />
      </View>
      <View style={[styles.body, dimmed && styles.dimmed]}>
        <ThemedText style={styles.title} numberOfLines={2}>
          {item.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {formatPeriod(item.startDate, item.endDate)}
          {item.playtime ? ` · ${item.playtime}` : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {item.place}
        </ThemedText>
        <View style={styles.badges}>
          <Badge label={item.category} />
          {item.fee ? <Badge label={item.fee} accent={item.fee.includes('무료')} /> : null}
        </View>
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
  badges: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  dimmed: {
    opacity: 0.5,
  },
});
