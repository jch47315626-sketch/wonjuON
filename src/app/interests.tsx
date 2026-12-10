import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  INTERESTS,
  interestsStore,
  savePicks,
  skipInterests,
  validPicks,
  type InterestId,
} from '@/data/interests';
import { useTheme } from '@/hooks/use-theme';

/**
 * 관심사 고르기: 처음 앱을 열 때 한 번 나오고, 전체 탭 '관심사 바꾸기'로 다시 열 수 있어요.
 * 고른 것을 홈 위쪽에 고른 순서대로 먼저 보여 줘요.
 */
export default function InterestsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const safe = useSafeAreaInsets();
  const first = !interestsStore.get().asked;
  const [picks, setPicks] = useState<InterestId[]>(() => validPicks(interestsStore.get().picks));

  const toggle = (id: InterestId) =>
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const done = () => {
    savePicks(picks);
    close();
  };
  const skip = () => {
    skipInterests();
    close();
  };

  const top = Platform.OS === 'web' ? Spacing.four : safe.top + Spacing.two;

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: top }]} style={{ flex: 1 }}>
        <View style={styles.inner}>
          <View style={styles.topBar}>
            {first ? (
              <View />
            ) : (
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="뒤로"
                hitSlop={12}>
                <Icon name="chevron-left" size={26} color={theme.text} />
              </Pressable>
            )}
            {first ? (
              <Pressable onPress={skip} accessibilityRole="button" hitSlop={12}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  건너뛰기
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          <ThemedText style={styles.title}>
            {first ? '어떤 소식이\n궁금하세요?' : '관심사 바꾸기'}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.lead}>
            고르신 것을 홈 위쪽에 먼저 보여 드려요.{'\n'}여러 개 골라도 되고, 나중에 전체 탭에서
            바꿀 수 있어요.
          </ThemedText>

          <View style={styles.grid}>
            {INTERESTS.map((it) => {
              const order = picks.indexOf(it.id);
              const on = order >= 0;
              return (
                <Pressable
                  key={it.id}
                  onPress={() => toggle(it.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${it.label}, ${it.hint}`}
                  style={({ pressed }) => [
                    styles.tile,
                    {
                      borderColor: on ? theme.accent : theme.border,
                      backgroundColor: on ? theme.accentSoft : theme.background,
                    },
                    pressed && { opacity: 0.7 },
                  ]}>
                  <View style={styles.tileHead}>
                    <Icon name={it.icon} size={26} color={on ? theme.accent : theme.text} />
                    <View
                      style={[
                        styles.check,
                        on
                          ? { backgroundColor: theme.accent, borderColor: theme.accent }
                          : { borderColor: theme.border },
                      ]}>
                      {on ? <ThemedText style={styles.checkNum}>{order + 1}</ThemedText> : null}
                    </View>
                  </View>
                  <ThemedText style={styles.tileLabel}>{it.label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    {it.hint}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={styles.privacy}>
            고른 관심사는 이 휴대폰에만 저장돼요. 나이·성별 같은 개인정보는 묻지 않아요.
          </ThemedText>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: theme.border,
            backgroundColor: theme.background,
            paddingBottom: safe.bottom + Spacing.three,
          },
        ]}>
        <Pressable
          onPress={done}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.doneButton,
            { backgroundColor: theme.accent },
            pressed && { opacity: 0.85 },
          ]}>
          <ThemedText style={styles.doneText}>
            {picks.length > 0 ? `${picks.length}개 골랐어요 · 완료` : '고르지 않고 시작하기'}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingBottom: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  topBar: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 26,
    lineHeight: 36,
    fontWeight: 700,
    marginTop: Spacing.three,
  },
  lead: {
    marginTop: Spacing.two,
    fontSize: 15,
    lineHeight: 23,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.two + 2,
    marginTop: Spacing.four,
  },
  tile: {
    width: '48.5%',
    borderWidth: 1.5,
    borderRadius: 14,
    padding: Spacing.three,
    gap: 2,
  },
  tileHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.two,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkNum: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: 700,
  },
  tileLabel: {
    fontSize: 16,
    fontWeight: 700,
  },
  privacy: {
    marginTop: Spacing.four,
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.three,
    alignItems: 'center',
  },
  doneButton: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderRadius: 12,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  doneText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 700,
  },
});
