import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { illustrationXml, type IllustrationKind } from '@/components/illustrations';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

/** 사진이 없는 글에 쓰는 분류별 그림 종류 */
export type CoverKind = IllustrationKind;

/** 어두운 화면에서 쓰는 그림 바탕 (흰 바탕 대신) */
const DARK_BG = '#1C1F1E';

/**
 * 사진 대신 쓰는 분류 그림: 흰 바탕에 원주 초록 한 가지 색으로 직접 그린 그림.
 * 부모 칸을 가득 채워요. radius 는 부모 칸의 둥근 정도와 맞춰 주세요.
 */
export function CoverArt({
  kind,
  radius = 12,
  zoom,
}: {
  kind: CoverKind;
  radius?: number;
  /** 작은 칸이면 그림 가운데를 크게 */
  zoom?: boolean;
}) {
  const dark = useColorScheme() === 'dark';
  const theme = useTheme();
  const xml = illustrationXml(
    kind,
    {
      bg: dark ? DARK_BG : '#FFFFFF',
      line: theme.accent,
      soft: theme.accentSoft,
    },
    zoom,
  );
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.box,
        {
          borderRadius: radius,
          borderColor: theme.border,
          backgroundColor: dark ? DARK_BG : '#FFFFFF',
        },
      ]}>
      <SvgXml xml={xml} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    borderWidth: 1,
  },
});
