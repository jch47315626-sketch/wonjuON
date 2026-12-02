import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlbaRow } from '@/components/alba-row';
import { ChipRow } from '@/components/chip-row';
import { Icon } from '@/components/icon';
import { Screen, SectionGap } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { Radius, Spacing } from '@/constants/theme';
import { useAlbaPosts } from '@/data/alba';
import { useTheme } from '@/hooks/use-theme';

const ALL = '모든 동네';

/** 동네 알바 탭: 원주 사장님이 직접 올린 알바 공고 (공공일자리는 일자리 탭에 따로) */
export default function AlbaScreen() {
  const theme = useTheme();
  const { posts, loading } = useAlbaPosts();
  const [dong, setDong] = useState(ALL);

  const counts = new Map<string, number>();
  for (const p of posts) counts.set(p.dong, (counts.get(p.dong) ?? 0) + 1);
  const dongs = [
    ALL,
    ...[...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([d]) => d),
  ];
  const shown = dong === ALL ? posts : posts.filter((p) => p.dong === dong);

  return (
    <View style={styles.fill}>
      <Screen title="동네 알바" subtitle="사업자 확인을 마친 원주 가게가 올린 알바예요">
        {dongs.length > 2 ? <ChipRow options={dongs} value={dong} onChange={setDong} /> : null}
        <SectionGap />
        {shown.length === 0 ? (
          <View style={styles.empty}>
            <Thumb art="알바" label="동네 알바" size={120} />
            <ThemedText style={styles.emptyTitle}>
              {loading ? '알바 공고를 불러오는 중이에요' : '아직 올라온 알바가 없어요'}
            </ThemedText>
            {!loading ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                사장님이라면 오른쪽 아래 버튼으로{'\n'}첫 알바 공고를 올려 보세요. 무료예요.
              </ThemedText>
            ) : null}
          </View>
        ) : (
          shown.map((p, n, arr) => <AlbaRow key={p.id} post={p} last={n === arr.length - 1} />)
        )}
        <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
          지원하기 전에 돈을 먼저 내라고 하거나 통장·신분증을 달라고 하면 사기예요. 이상한 공고는
          공고 안의 신고 버튼으로 알려 주세요.
        </ThemedText>
        {/* 아래 버튼에 가리지 않게 */}
        <View style={styles.fabSpace} />
      </Screen>
      <Pressable
        onPress={() => router.push('/alba/new')}
        accessibilityRole="button"
        accessibilityLabel="알바 올리기"
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: theme.accent },
          pressed && styles.pressed,
        ]}>
        <Icon name="plus" size={20} color="#FFFFFF" strokeWidth={2.4} />
        <ThemedText type="smallBold" style={styles.fabText}>
          알바 올리기
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.four,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: 700,
  },
  center: {
    textAlign: 'center',
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
    fontSize: 12,
  },
  fabSpace: {
    height: 64,
  },
  fab: {
    position: 'absolute',
    right: Spacing.three + Spacing.one,
    bottom: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three - 2,
    borderRadius: Radius.chip,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  pressed: {
    opacity: 0.85,
  },
});
