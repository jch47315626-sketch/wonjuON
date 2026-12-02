import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { AppFont } from '@/constants/fonts';
import { Fonts, ThemeColor } from '@/constants/theme';
import { BIG_TEXT_SCALE, useSettings } from '@/data/settings';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  /** logo 는 원주체(로고 전용), 나머지는 휴대폰 기본 글꼴 */
  type?:
    | 'default'
    | 'title'
    | 'small'
    | 'smallBold'
    | 'subtitle'
    | 'link'
    | 'linkPrimary'
    | 'code'
    | 'logo';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const { bigText } = useSettings();
  const font = type === 'logo' ? { fontFamily: AppFont.bold } : null;
  const merged = [{ color: theme[themeColor ?? 'text'] }, styles[type], font, style];

  // '글씨 크게'를 켜면 글씨 크기와 줄 간격을 함께 키워요 (휴대폰 글씨 크기 설정도 그대로 따라가요)
  if (bigText) {
    const flat = StyleSheet.flatten(merged) as TextStyle;
    const scaled: TextStyle = {
      ...flat,
      ...(flat.fontSize ? { fontSize: Math.round(flat.fontSize * BIG_TEXT_SCALE) } : null),
      ...(flat.lineHeight ? { lineHeight: Math.round(flat.lineHeight * BIG_TEXT_SCALE) } : null),
    };
    return <Text style={scaled} {...rest} />;
  }

  return <Text style={merged} {...rest} />;
}

const styles = StyleSheet.create({
  logo: {
    fontSize: 22,
    lineHeight: 30,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  title: {
    fontSize: 48,
    fontWeight: 600,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 26,
    lineHeight: 36,
    fontWeight: 700,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
