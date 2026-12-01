import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
};

/** 가로로 넘기는 필터 버튼 줄. 고른 버튼은 검정으로 채움. */
export function ChipRow<T extends string>({ options, value, onChange }: Props<T>) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}>
      {options.map((o) => {
        const selected = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[
              styles.chip,
              selected
                ? {
                    backgroundColor: theme.chipSelected,
                    borderColor: theme.chipSelected,
                  }
                : { borderColor: theme.border },
            ]}>
            <ThemedText
              type={selected ? 'smallBold' : 'small'}
              style={selected ? { color: theme.background } : undefined}>
              {o}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  row: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three - 2,
    paddingVertical: Spacing.two - 1,
    borderRadius: Radius.chip,
    borderWidth: 1,
  },
});
