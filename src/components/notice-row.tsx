import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Notice } from '@/types';
import { formatDay } from '@/utils/date';

/** 시청 소식 한 줄. 누르면 원주시청 원문을 엽니다. */
export function NoticeRow({ item, last }: { item: Notice; last?: boolean }) {
  const theme = useTheme();
  return (
    <ListRow
      last={last}
      role="link"
      onPress={() => WebBrowser.openBrowserAsync(item.url)}
      accessibilityHint="원주시청 홈페이지의 원문을 엽니다">
      <View style={styles.body}>
        <ThemedText type="smallBold" style={[styles.topic, { color: theme.accent }]}>
          {item.topic}
        </ThemedText>
        <ThemedText style={styles.title} numberOfLines={2}>
          {item.title}
        </ThemedText>
        {item.summary ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {item.summary}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {item.dept ?? item.board} · {formatDay(item.date)}
        </ThemedText>
      </View>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 3,
  },
  topic: {
    fontSize: 13,
    lineHeight: 18,
  },
  title: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: 600,
  },
});
