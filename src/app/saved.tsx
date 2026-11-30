import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function SavedScreen() {
  // TODO: 저장한 맛집·행사 목록, 큰 글씨 모드, 알림 설정
  const theme = useTheme();
  return (
    <Screen title="저장">
      <View style={styles.empty}>
        <Icon name="bookmark" size={40} color={theme.tabInactive} strokeWidth={1.4} />
        <ThemedText style={styles.title}>아직 저장한 곳이 없어요</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          마음에 드는 맛집과 행사를 저장하면{'\n'}여기에서 모아 볼 수 있어요.
        </ThemedText>
      </View>
    </Screen>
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
