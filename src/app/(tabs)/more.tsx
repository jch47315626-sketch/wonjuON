import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ServiceGrid } from '@/components/service-grid';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { interestLabel, useInterests, validPicks } from '@/data/interests';
import { rescheduleAllDeadlines } from '@/data/saved';
import { settingsStore, useSettings } from '@/data/settings';
import { syncTrashAlerts } from '@/lib/notify';
import { useTheme } from '@/hooks/use-theme';

const SOURCES =
  '맛집·행사: 한국관광공사 TourAPI\n시청 소식: 원주시청 홈페이지\n뉴스: 구글 뉴스·원주투데이·강원도민일보 (RSS)\n날씨: 기상청 단기예보\n미세먼지: 한국환경공단 에어코리아\n약국·병원·응급실: 국립중앙의료원\n쓰레기 배출: 원주시청 폐기물 배출요령·전국생활쓰레기배출정보\n버스: 국토교통부 TAGO 버스정보·원주시 교통정보센터\n부동산: 국토교통부 아파트 매매 실거래가\n일자리: 나라일터·노인일자리 여기·원주시청';

/** 전체 탭: 원주ON 서비스를 한눈에 + 저장한 곳·정보 출처 */
export default function MoreScreen() {
  const router = useRouter();
  const [showSources, setShowSources] = useState(false);
  const settings = useSettings();
  const picks = validPicks(useInterests().picks);
  return (
    <Screen title="전체" subtitle="원주ON 서비스를 모두 모았어요">
      <SectionTitle title="원주 생활" />
      <ServiceGrid />
      <SectionGap />
      <SectionTitle title="편하게 보기" />
      <Toggle
        icon="type"
        label="글씨 크게"
        hint="앱의 모든 글씨를 크게 보여 줘요"
        value={settings.bigText}
        onChange={(v) => settingsStore.set((s) => ({ ...s, bigText: v }))}
      />
      {Platform.OS === 'web' ? null : (
        <>
          <Toggle
            icon="trash-2"
            label="쓰레기 내놓는 날 알림"
            hint="내놓는 날 저녁 6시 30분에 알려 줘요 (토요일·공휴일 전날은 빼고)"
            value={settings.trashAlert}
            onChange={(v) => {
              settingsStore.set((s) => ({ ...s, trashAlert: v }));
              syncTrashAlerts(v);
            }}
          />
          <Toggle
            icon="bell"
            label="저장한 공고 마감 알림"
            hint="저장한 일자리·알바 마감 하루 전 아침 9시에 알려 줘요"
            value={settings.deadlineAlert}
            onChange={(v) => {
              settingsStore.set((s) => ({ ...s, deadlineAlert: v }));
              rescheduleAllDeadlines(v);
            }}
          />
        </>
      )}
      <SectionGap />
      <SectionTitle title="나의 원주ON" />
      <Row
        icon="sliders-horizontal"
        label="관심사 바꾸기"
        hint={
          picks.length ? picks.map(interestLabel).join(', ') : '고르면 홈 위쪽에 먼저 보여 드려요'
        }
        onPress={() => router.push('/interests')}
      />
      <Row icon="bookmark" label="저장한 곳" onPress={() => router.push('/saved')} />
      <Row
        icon="shopping-cart"
        label="마트 사장님: 전단 올리기"
        hint="동네 마트 이번 주 전단을 무료로 올려요"
        onPress={() => router.push('/mart-flyer/new')}
      />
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

function Toggle({
  icon,
  label,
  hint,
  value,
  onChange,
}: {
  icon: IconName;
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityHint={hint}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      <Icon name={icon} size={22} color={theme.text} />
      <View style={styles.toggleText}>
        <ThemedText style={styles.rowLabel}>{label}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.accent, false: theme.border }}
        thumbColor="#FFFFFF"
      />
    </Pressable>
  );
}

function Row({
  icon,
  label,
  hint,
  onPress,
  open,
}: {
  icon: IconName;
  label: string;
  hint?: string;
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
      <View style={styles.toggleText}>
        <ThemedText style={styles.rowLabel}>{label}</ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {hint}
          </ThemedText>
        ) : null}
      </View>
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
  rowLabel: {
    fontSize: 16,
    fontWeight: 600,
  },
  toggleText: {
    flex: 1,
    gap: 2,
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
