import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
  /** 맨 아래 줄은 구분선을 빼요 */
  last?: boolean;
  role?: 'button' | 'link';
};

/** 목록 한 줄: 좌우 여백, 아래 얇은 구분선, 누르면 살짝 회색. */
export function ListRow({ children, onPress, accessibilityHint, last, role = 'button' }: Props) {
  const theme = useTheme();
  const body = (
    <View style={[styles.row, !last && { borderBottomColor: theme.border, borderBottomWidth: 1 }]}>
      {children}
    </View>
  );
  if (!onPress) return <View style={styles.pad}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.pad,
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: Spacing.three + Spacing.one,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
});
