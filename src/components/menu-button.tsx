import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SOURCES =
  '맛집·행사: 한국관광공사 TourAPI\n시청 소식: 원주시청 홈페이지\n뉴스: 네이버 뉴스 검색\n부동산: 국토교통부 아파트 매매 실거래가\n날씨: 기상청 · 미세먼지: 에어코리아\n약국·병원: 국립중앙의료원';

/** 화면 오른쪽 위 메뉴 버튼. 누르면 아래에서 메뉴가 올라와요 (저장한 곳, 정보 출처). */
export function MenuButton() {
  const theme = useTheme();
  const router = useRouter();
  const safe = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [showSources, setShowSources] = useState(false);

  const close = () => {
    setOpen(false);
    setShowSources(false);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="메뉴 열기"
        hitSlop={12}
        style={({ pressed }) => pressed && styles.pressed}>
        <Icon name="menu" size={24} color={theme.text} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="메뉴 닫기" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.background, paddingBottom: safe.bottom + Spacing.three },
          ]}>
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          <MenuItem
            icon="bookmark"
            label="저장한 곳"
            onPress={() => {
              close();
              router.push('/saved');
            }}
          />
          <MenuItem icon="info" label="정보 출처" onPress={() => setShowSources((v) => !v)} />
          {showSources ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.sources}>
              {SOURCES}
            </ThemedText>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.item,
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      <Icon name={icon} size={22} color={theme.text} />
      <ThemedText style={styles.itemText}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.5,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: Spacing.two,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: Spacing.two,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  itemText: {
    fontSize: 16,
    fontWeight: 600,
  },
  sources: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    lineHeight: 22,
  },
});
