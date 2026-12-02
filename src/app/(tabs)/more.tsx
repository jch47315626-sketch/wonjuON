import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ServiceGrid } from '@/components/service-grid';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SOURCES =
  '맛집·행사: 한국관광공사 TourAPI\n시청 소식: 원주시청 홈페이지\n뉴스: 네이버 뉴스 검색\n부동산: 국토교통부 아파트 매매 실거래가\n일자리: 나라일터·노인일자리 여기·원주시청';

/** 전체 탭: 원주ON 서비스를 한눈에 + 저장한 곳·정보 출처 */
export default function MoreScreen() {
  const router = useRouter();
  const [showSources, setShowSources] = useState(false);
  return (
    <Screen title="전체" subtitle="원주ON 서비스를 모두 모았어요">
      <SectionTitle title="원주 생활" />
      <ServiceGrid />
      <SectionGap />
      <SectionTitle title="나의 원주ON" />
      <Row icon="bookmark" label="저장한 곳" onPress={() => router.push('/saved')} />
      <Row
        icon="info"
        label="정보 출처"
        onPress={() => setShowSources((v) => !v)}
        open={showSources}
      />
      {showSources ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.sources}>
          {SOURCES}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function Row({
  icon,
  label,
  onPress,
  open,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  open?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      <Icon name={icon} size={22} color={theme.text} />
      <ThemedText style={styles.rowText}>{label}</ThemedText>
      <View style={open ? styles.rotated : undefined}>
        <Icon name="chevron-right" size={18} color={theme.textSecondary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
  rowText: {
    flex: 1,
    fontSize: 16,
    fontWeight: 600,
  },
  rotated: {
    transform: [{ rotate: '90deg' }],
  },
  sources: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three,
    lineHeight: 22,
  },
});
