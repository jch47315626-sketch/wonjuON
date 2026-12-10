import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useMartLabel } from '@/data/mart';
import { useTheme } from '@/hooks/use-theme';

/**
 * 홈 화면 맨 위 검색창. 누르면 업체 찾기(찾기 탭)로 넘어가요.
 * (입력은 그 화면의 검색창에서 해요 — 홈은 넘겨 주는 역할만)
 */
export function SearchBoxLink() {
  const theme = useTheme();
  const router = useRouter();
  const { hasDeals } = useMartLabel();
  // Link asChild 는 웹에서 눌림 스타일(함수)을 잃어 모양이 흐트러져서, 직접 이동해요
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => router.push('/search')}
        accessibilityRole="search"
        accessibilityLabel="원주 업체 검색"
        accessibilityHint="업체 찾기 화면으로 넘어갑니다"
        style={({ pressed }) => [
          styles.box,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          pressed && styles.pressed,
        ]}>
        <Icon name="search" size={18} color={theme.textSecondary} strokeWidth={1.8} />
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.text}>
          {hasDeals
            ? '가게·마트 상품 찾기 (예: 막국수, 우유)'
            : '원주 가게·메뉴 찾기 (예: 막국수, 카페)'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.two,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 46,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.chip,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.7,
  },
});
