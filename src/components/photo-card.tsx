import { Image } from 'expo-image';
import { Pressable, StyleSheet, View, type DimensionValue } from 'react-native';

import { CoverArt, type CoverKind } from '@/components/cover-art';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shortTitle } from '@/utils/short-title';

type Props = {
  /** 사진 주소. 없으면 cover 분류 그림을 보여줘요. */
  uri?: string;
  cover: CoverKind;
  title: string;
  /** 제목 아래 회색 한 줄 (출처·날짜 등) */
  meta?: string;
  /** 사진 위 왼쪽 위에 얹는 작은 꼬리표 */
  tag?: string;
  /** 사진 가로:세로 (기본 4:3) */
  aspect?: number;
  width?: DimensionValue;
  titleLines?: number;
  dimmed?: boolean;
  onPress?: () => void;
  accessibilityHint?: string;
};

/** 사진(또는 분류 그림)이 위에 크게, 아래에 짧은 제목이 있는 카드 */
export function PhotoCard({
  uri,
  cover,
  title,
  meta,
  tag,
  aspect = 4 / 3,
  width,
  titleLines = 2,
  dimmed,
  onPress,
  accessibilityHint,
}: Props) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? title : undefined}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [{ width }, dimmed && styles.dimmed, pressed && styles.pressed]}>
      <View
        style={[styles.photo, { aspectRatio: aspect, backgroundColor: theme.backgroundElement }]}>
        <CoverArt kind={cover} zoom={aspect <= 1} />
        {uri ? (
          <Image
            source={uri}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={150}
            accessibilityLabel={`${title} 사진`}
          />
        ) : null}
        {tag ? (
          <View style={styles.tag}>
            <ThemedText type="smallBold" style={styles.tagText}>
              {tag}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText style={styles.title} numberOfLines={titleLines}>
        {shortTitle(title)}
      </ThemedText>
      {meta ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.meta}>
          {meta}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  tag: {
    position: 'absolute',
    left: 8,
    top: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 16,
  },
  title: {
    marginTop: Spacing.two,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: 600,
  },
  meta: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
  },
  dimmed: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.7,
  },
});
