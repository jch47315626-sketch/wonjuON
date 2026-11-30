import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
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
 */
export function Screen({ title, subtitle, header, children }: Props) {
  const safe = useSafeAreaInsets();
  const theme = useTheme();
  // 웹 미리보기는 탭 바가 화면 아래에 떠 있어서 그만큼 비워 둠
  const bottom = Platform.OS === 'web' ? 88 : safe.bottom + BottomTabInset + Spacing.three;
  const top = Platform.OS === 'web' ? Spacing.four : safe.top + Spacing.two;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={styles.inner}>
        <View style={styles.head}>
          {header ?? <ThemedText type="subtitle">{title}</ThemedText>}
          {subtitle ? (
            <ThemedText type="small" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          ) : null}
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
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three,
    gap: Spacing.half,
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
