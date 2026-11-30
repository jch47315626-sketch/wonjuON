import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import type { Issue } from '@/data/issues';
import { useTheme } from '@/hooks/use-theme';

/** '지금 원주 이슈' 한 줄: 순위 숫자, 제목, 출처·날짜. 누르면 원문을 엶. */
export function IssueRow({ issue, rank, last }: { issue: Issue; rank: number; last?: boolean }) {
  const theme = useTheme();
  return (
    <ListRow
      last={last}
      role="link"
      onPress={() => WebBrowser.openBrowserAsync(issue.url)}
      accessibilityHint="원문을 엽니다">
      <ThemedText style={[styles.rank, { color: rank <= 3 ? theme.accent : theme.textSecondary }]}>
        {rank}
      </ThemedText>
      <View style={styles.body}>
        <ThemedText style={styles.title} numberOfLines={2}>
          {issue.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {issue.tag} · {issue.meta}
        </ThemedText>
      </View>
    </ListRow>
  );
}

const styles = StyleSheet.create({
  rank: {
    width: 16,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: 700,
  },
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
});
