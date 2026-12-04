import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type Service = { href: Href; label: string; icon: IconName };

/** 원주ON 서비스 전체. 홈 바로가기와 '전체' 탭이 같은 목록을 써요. */
export const SERVICES: Service[] = [
  { href: '/restaurants', label: '맛집', icon: 'utensils' },
  { href: '/events', label: '행사', icon: 'calendar-days' },
  { href: '/alba', label: '알바', icon: 'coffee' },
  { href: '/jobs', label: '공공일자리', icon: 'briefcase' },
  { href: '/deals', label: '할인', icon: 'tag' },
  { href: '/mart', label: '마트할인', icon: 'shopping-cart' },
  { href: '/realestate', label: '부동산', icon: 'building-2' },
  { href: '/support', label: '지원사업', icon: 'hand-coins' },
  { href: '/search', label: '업체찾기', icon: 'search' },
  { href: '/medical', label: '약국·병원', icon: 'pill' },
];

/**
 * 홈 바로가기 (4칸×2줄). 약국·병원은 홈 '오늘의 원주'에 큰 버튼이, 업체찾기는 홈 검색창이
 * 따로 있어서 빼요.
 */
export const HOME_SERVICES = SERVICES.filter((s) => s.href !== '/medical' && s.href !== '/search');

/** 아이콘 + 이름을 한 줄에 4칸씩 */
export function ServiceGrid({ items = SERVICES }: { items?: Service[] }) {
  const theme = useTheme();
  const router = useRouter();
  // Link asChild 는 웹에서 눌림 스타일(함수)을 잃어 칸이 흐트러져서, 직접 이동해요
  return (
    <View style={styles.grid}>
      {items.map((s) => (
        <Pressable
          key={s.label}
          onPress={() => router.push(s.href)}
          accessibilityRole="link"
          style={({ pressed }) => [styles.cell, pressed && styles.pressed]}>
          <View style={[styles.circle, { backgroundColor: theme.backgroundElement }]}>
            <Icon name={s.icon} size={24} color={theme.text} strokeWidth={1.8} />
          </View>
          <ThemedText type="small" style={styles.label}>
            {s.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    gap: Spacing.one + 2,
    paddingVertical: Spacing.two + 2,
  },
  pressed: {
    opacity: 0.6,
  },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
  },
});
