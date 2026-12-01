import { Children, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

const SIDE = Spacing.three + Spacing.one;
const GAP = Spacing.three - 4;

/** 카드를 두 개씩 나란히 놓는 판 */
export function CardGrid({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={styles.grid}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((c, i) => (
            <View key={i} style={styles.cell}>
              {c}
            </View>
          ))}
          {row.length === 1 ? <View style={styles.cell} /> : null}
        </View>
      ))}
    </View>
  );
}

/** 카드를 옆으로 넘겨 보는 줄 */
export function CardRail({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.rail}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: {
    paddingHorizontal: SIDE,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    gap: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    gap: GAP,
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
  rail: {
    paddingHorizontal: SIDE,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    gap: GAP,
  },
});
