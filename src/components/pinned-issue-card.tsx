import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { PinnedIssue } from '@/data/pinned-issue';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/utils/date';

/** 홈 맨 위 메인 이슈: 영상 사진과 제목을 크게. 사진이 없으면 글만 더 크게 보여요. */
export function PinnedIssueCard({ item }: { item: PinnedIssue }) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const photo = failed ? undefined : item.imageUrl;
  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(item.url)}
      accessibilityRole="link"
      accessibilityLabel={`지금 원주 이슈. ${item.title.replace('\n', ' ')}. ${item.press} 영상, ${item.length}`}
      accessibilityHint="유튜브에서 영상을 엽니다"
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.accent },
        pressed && { opacity: 0.85 },
      ]}>
      {photo ? (
        <View style={styles.photo}>
          <Image
            source={photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={150}
            onError={() => setFailed(true)}
          />
        </View>
      ) : null}
      <View style={[styles.body, !photo && styles.bodyTextOnly]}>
        <View style={styles.row}>
          <Icon name="megaphone" size={16} color="#FFFFFF" strokeWidth={2.2} />
          <ThemedText type="smallBold" style={styles.white}>
            지금 원주 이슈
          </ThemedText>
        </View>
        <ThemedText style={[styles.title, !photo && styles.titleTextOnly]}>{item.title}</ThemedText>
        <ThemedText type="small" style={styles.white}>
          {item.press} · {formatDay(item.date)}
        </ThemedText>
        <View style={styles.button}>
          <PlayMark />
          <ThemedText type="smallBold" style={styles.buttonText}>
            영상 보기 · {item.length}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

/** 재생 세모 (선 아이콘 묶음에는 채운 세모가 없어서 여기서 그려요) */
function PlayMark() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"
        fill="#0B7A55"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginTop: Spacing.two,
    borderRadius: 16,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  body: {
    padding: Spacing.three + Spacing.one,
    gap: Spacing.two,
  },
  bodyTextOnly: {
    paddingVertical: Spacing.four + Spacing.one,
    gap: Spacing.two + Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  white: {
    color: '#FFFFFF',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 25,
    lineHeight: 34,
    fontWeight: '800',
  },
  titleTextOnly: {
    fontSize: 32,
    lineHeight: 43,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.one,
    paddingVertical: Spacing.two + 4,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  buttonText: {
    color: '#0B7A55',
  },
});
