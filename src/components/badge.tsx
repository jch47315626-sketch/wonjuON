import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** 작은 네모 꼬리표. accent 면 연한 초록, 아니면 연한 회색. */
export function Badge({ label, accent }: { label: string; accent?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: accent ? theme.accentSoft : theme.backgroundElement,
        },
      ]}>
      <ThemedText
        type="smallBold"
        style={[styles.label, { color: accent ? theme.accent : theme.textSecondary }]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.one + Spacing.half,
    paddingVertical: 1,
    borderRadius: 4,
  },
  label: {
    fontSize: 12,
    lineHeight: 18,
  },
});
