import { ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** 오른쪽 위 메뉴 → '저장한 곳'. 탭에서 빠지고 메뉴로 옮겼어요. */
export default function SavedScreen() {
  // TODO: 저장한 맛집·행사 목록
  const theme = useTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.background }}>
      <View style={styles.empty}>
        <Icon name="bookmark" size={40} color={theme.tabInactive} strokeWidth={1.4} />
        <ThemedText style={styles.title}>아직 저장한 곳이 없어요</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          마음에 드는 맛집과 행사를 저장하면{'\n'}여기에서 모아 볼 수 있어요.
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.six * 2,
  },
  title: {
    fontSize: 17,
    fontWeight: 700,
  },
  center: {
    textAlign: 'center',
  },
});
