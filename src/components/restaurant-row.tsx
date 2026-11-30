import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badge';
import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { Spacing } from '@/constants/theme';
import type { Restaurant } from '@/types';

/** 맛집 한 줄: 왼쪽 사진, 오른쪽 이름·분류·대표 메뉴. 누르면 주소·전화·휴무가 펼쳐져요. */
export function RestaurantRow({ item, last }: { item: Restaurant; last?: boolean }) {
  const [open, setOpen] = useState(false);
  const where = item.dong === '원주시' ? item.category : `${item.category} · ${item.dong}`;

  return (
    <ListRow
      last={last}
      onPress={() => setOpen((v) => !v)}
      accessibilityHint={open ? '자세한 정보를 접어요' : '주소와 전화번호를 펼쳐요'}>
      <Thumb
        uri={item.imageUrl}
        fallback={item.category === '카페·찻집' ? 'coffee' : 'soup'}
        label={item.name}
      />
      <View style={styles.body}>
        <ThemedText style={styles.name} numberOfLines={1}>
          {item.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {where}
        </ThemedText>
        {item.mainMenu ? (
          <ThemedText type="small" numberOfLines={1}>
            {item.mainMenu}
          </ThemedText>
        ) : null}
        {item.hours ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={open ? undefined : 1}>
            {item.hours}
          </ThemedText>
        ) : null}
        {item.badges.length > 0 ? (
          <View style={styles.badges}>
            {item.badges.map((b) => (
              <Badge key={b} label={b} accent />
            ))}
          </View>
        ) : null}
        {open ? (
          <View style={styles.more}>
            {item.closedDays ? (
              <ThemedText type="small" themeColor="textSecondary">
                휴무 {item.closedDays}
              </ThemedText>
            ) : null}
            <ThemedText type="small" themeColor="textSecondary">
              {item.address}
            </ThemedText>
            {item.phone ? (
              <ThemedText type="small" themeColor="textSecondary">
                {item.phone}
              </ThemedText>
            ) : null}
            {item.localTip ? <ThemedText type="small">“{item.localTip}”</ThemedText> : null}
            <ThemedText type="small" themeColor="textSecondary">
              출처 {item.source}
              {item.imageUrl ? ' (사진 포함)' : ''}
            </ThemedText>
          </View>
        ) : null}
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
  name: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 600,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  more: {
    marginTop: Spacing.two,
    gap: 2,
  },
});
