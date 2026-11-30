import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/badge';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, type PastelTone } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Notice } from '@/types';
import { formatDay } from '@/utils/date';

const TONE: Record<Notice['topic'], PastelTone> = {
  '생활·안전': 'peach',
  '지원·혜택': 'butter',
  '행사·문화': 'mint',
  '모집·채용': 'lilac',
};

/** 출처 이름. 당근 글은 board 앞에 '당근·'이 붙어 있어서 게시판 이름만 따로 씁니다. */
const SOURCE_LABEL: Record<string, string> = { daangn: '당근 모임' };

/** 소식 한 건. 누르면 원문(원주시청 홈페이지 또는 당근)을 엽니다. */
export function NoticeCard({ item }: { item: Notice }) {
  const theme = useTheme();
  const boardName = item.board.replace(/^당근·/, '');
  const sourceLabel = SOURCE_LABEL[item.source] ?? item.source;

  const text = (
    <>
      <ThemedText type="smallBold" style={styles.title} numberOfLines={item.imageUrl ? 2 : undefined}>
        {item.title}
      </ThemedText>
      {item.summary ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={item.imageUrl ? 2 : 3}>
          {item.summary}
        </ThemedText>
      ) : null}
    </>
  );

  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(item.url)}
      accessibilityRole="link"
      accessibilityHint="글의 원문을 엽니다">
      {({ pressed }) => (
        <Card style={[styles.card, pressed && styles.pressed]}>
          <View style={styles.row}>
            <Badge label={item.topic} tone={TONE[item.topic]} />
            <ThemedText type="small" themeColor="textSecondary">
              {formatDay(item.date)} · {item.dept ?? boardName}
            </ThemedText>
          </View>
          {item.imageUrl ? (
            <View style={styles.withImage}>
              <Image
                source={item.imageUrl}
                style={[styles.thumb, { backgroundColor: theme.backgroundSelected }]}
                contentFit="cover"
                accessibilityLabel={`${item.title} 사진`}
              />
              <View style={styles.textColumn}>{text}</View>
            </View>
          ) : (
            text
          )}
          <ThemedText type="small" themeColor="textSecondary">
            출처: {sourceLabel} {boardName} · 원문 보기 ›
          </ThemedText>
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    gap: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  withImage: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  thumb: {
    width: 88,
    height: 88,
    borderRadius: Radius.icon,
  },
  textColumn: {
    flex: 1,
    gap: Spacing.half,
  },
  title: {
    fontSize: 16,
    lineHeight: 24,
  },
});
