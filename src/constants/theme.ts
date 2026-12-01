/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/**
 * 원주ON 색: 흰 바탕에 원주 초록 하나만 포인트로 써요 (깔끔한 생활 앱 느낌).
 * backgroundElement 는 회색 칸·구분 띠, backgroundSelected 는 눌렀을 때 바탕.
 */
export const Colors = {
  light: {
    text: '#212124',
    background: '#FFFFFF',
    backgroundElement: '#F2F3F6',
    backgroundSelected: '#E9EBEE',
    textSecondary: '#868B94',
    /** 원주 초록 (로고, 순위 숫자, 고른 탭) */
    accent: '#0E9F6E',
    /** 연한 초록 바탕 (꼬리표) */
    accentSoft: '#E7F6EF',
    /** 목록 사이 얇은 줄 */
    border: '#EAEBEE',
    /** 고른 필터 버튼 바탕 */
    chipSelected: '#212124',
    tabInactive: '#B0B3BA',
  },
  dark: {
    text: '#F3F4F5',
    background: '#17171A',
    backgroundElement: '#232427',
    backgroundSelected: '#2E2F33',
    textSecondary: '#9DA2AB',
    accent: '#2BC48A',
    accentSoft: '#173A2D',
    border: '#2C2D31',
    chipSelected: '#F3F4F5',
    tabInactive: '#6B6F77',
  },
} as const;

/** 둥근 정도 */
export const Radius = {
  thumb: 10,
  chip: 999,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
