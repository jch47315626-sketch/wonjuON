import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** 사진이 없는 글에 쓰는 분류별 그림 종류 */
export type CoverKind =
  | '생활·안전'
  | '지원·혜택'
  | '행사·문화'
  | '모집·채용'
  | '뉴스'
  | '할인'
  | '맛집'
  | '카페'
  | '행사';

const LOOK: Record<CoverKind, { icon: IconName; light: [string, string]; dark: [string, string] }> =
  {
    '생활·안전': {
      icon: 'shield-check',
      light: ['#E6F0FF', '#3B6FD8'],
      dark: ['#1D2A44', '#8FB2FF'],
    },
    '지원·혜택': {
      icon: 'hand-coins',
      light: ['#FFF1DF', '#D9791C'],
      dark: ['#3D2B17', '#FFB866'],
    },
    '행사·문화': {
      icon: 'party-popper',
      light: ['#F6E8FF', '#9147D1'],
      dark: ['#33213F', '#D3A6FF'],
    },
    '모집·채용': { icon: 'briefcase', light: ['#E2F6F1', '#1E8C72'], dark: ['#163630', '#7FDCC2'] },
    뉴스: { icon: 'newspaper', light: ['#EEF0F3', '#4D5562'], dark: ['#26292E', '#B6BCC6'] },
    할인: { icon: 'tag', light: ['#FFE9EA', '#D63C4A'], dark: ['#3F1F23', '#FF9AA3'] },
    맛집: { icon: 'utensils-crossed', light: ['#FFF0E6', '#D4692B'], dark: ['#3D2618', '#FFAF80'] },
    카페: { icon: 'coffee', light: ['#F3ECE4', '#8A5A35'], dark: ['#33281F', '#D9B08C'] },
    행사: { icon: 'calendar-days', light: ['#E7F6EF', '#0E9F6E'], dark: ['#173A2D', '#2BC48A'] },
  };

/**
 * 사진 대신 쓰는 깔끔한 분류 그림: 연한 바탕에 진한 아이콘 하나,
 * 오른쪽 아래에 같은 아이콘을 크게 흐리게 깔아 빈 느낌을 줄여요.
 */
export function CoverArt({ kind }: { kind: CoverKind }) {
  const dark = useColorScheme() === 'dark';
  const look = LOOK[kind] ?? LOOK.뉴스;
  const [bg, fg] = dark ? look.dark : look.light;
  return (
    <View style={[StyleSheet.absoluteFill, styles.box, { backgroundColor: bg }]}>
      <View style={styles.ghost}>
        <Icon name={look.icon} size={120} color={fg} strokeWidth={1} />
      </View>
      <Icon name={look.icon} size={36} color={fg} strokeWidth={1.8} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ghost: {
    position: 'absolute',
    right: -24,
    bottom: -28,
    opacity: 0.12,
  },
});
