import type { ReactNode } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { MenuButton } from '@/components/menu-button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  subtitle?: string;
  /** 제목 자리를 대신할 머리 부분 (홈의 로고 등) */
  header?: ReactNode;
  children: ReactNode;
};

/**
 * 탭 화면 공통 틀: 안전 영역, 하단 탭 여백, 제목.
 * 화면 양옆 여백은 없고, 안의 Section·ListRow 가 각자 여백을 가져요 (구분 띠를 끝까지 채우려고).
 * 하단 탭이 아닌 화면(전체 탭에서 연 맛집·행사 등)은 제목 왼쪽에 뒤로 버튼이 생겨요.
 */
export function Screen({ title, subtitle, header, children }: Props) {
  const safe = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const inTabs = useSegments()[0] === '(tabs)';
  // 탭 바가 화면 아래에 따로 자리를 차지해서 끝 여백만 조금 둠
  const bottom = Spacing.five;
  const top = Platform.OS === 'web' ? Spacing.four : safe.top + Spacing.two;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={styles.inner}>
        <View style={styles.head}>
          {inTabs ? null : (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/more'))}
              accessibilityRole="button"
              accessibilityLabel="뒤로"
              hitSlop={12}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
              <Icon name="chevron-left" size={26} color={theme.text} />
            </Pressable>
          )}
          <View style={styles.headText}>
            {header ?? <ThemedText type="subtitle">{title}</ThemedText>}
            {subtitle ? (
              <ThemedText type="small" themeColor="textSecondary">
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.menu}>
            <MenuButton />
          </View>
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

/** 화면을 끝까지 가로지르는 회색 구분 띠 */
export function SectionGap() {
  const theme = useTheme();
  return <View style={[styles.gap, { backgroundColor: theme.backgroundElement }]} />;
}

/** 제목과 '더보기'가 있는 묶음 머리 */
export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <ThemedText style={styles.sectionText}>{title}</ThemedText>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  inner: {
    flex: 1,
    minWidth: 0,
    maxWidth: MaxContentWidth,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three,
  },
  headText: {
    flex: 1,
    gap: Spacing.half,
  },
  back: {
    paddingTop: 2,
    marginLeft: -Spacing.two,
    marginRight: Spacing.one,
  },
  pressed: {
    opacity: 0.5,
  },
  menu: {
    paddingTop: Spacing.one,
    paddingLeft: Spacing.three,
  },
  gap: {
    height: 8,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.one,
  },
  sectionText: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: 700,
  },
});
