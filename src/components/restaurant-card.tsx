import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionBar } from '@/components/action-buttons';
import { Badge } from '@/components/badge';
import { Icon } from '@/components/icon';
import { PhotoCard } from '@/components/photo-card';
import { PhotoCredit, photoCreditText } from '@/components/photo-credit';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Restaurant } from '@/types';

const where = (r: Restaurant) => (r.dong === '원주시' ? r.category : `${r.category} · ${r.dong}`);

/** 맛집 카드: 사진 위, 이름·분류 아래. 누르면 주소·전화·영업시간이 아래에서 올라와요. */
export function RestaurantCard({ item }: { item: Restaurant }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PhotoCard
        uri={item.imageUrl}
        cover={item.category === '카페·찻집' ? '카페' : '맛집'}
        title={item.name}
        meta={item.mainMenu ? `${where(item)} · ${item.mainMenu}` : where(item)}
        titleLines={1}
        aspect={1}
        onPress={() => setOpen(true)}
        accessibilityHint="주소와 전화번호를 봐요"
      />
      <RestaurantSheet item={item} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function RestaurantSheet({
  item,
  visible,
  onClose,
}: {
  item: Restaurant;
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const rows: [string, string | undefined][] = [
    ['대표 메뉴', item.mainMenu],
    ['영업시간', item.hours],
    ['휴무', item.closedDays],
    ['주소', item.address],
    ['전화', item.phone],
    ['주차', item.parking],
  ];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기" />
      <View
        style={[
          styles.sheet,
          { backgroundColor: theme.background, paddingBottom: safe.bottom + Spacing.three },
        ]}>
        <ScrollView>
          {item.imageUrl ? (
            <View>
              <Image
                source={item.imageUrl}
                style={styles.photo}
                contentFit="cover"
                accessibilityLabel={`${item.name} 사진`}
              />
              <PhotoCredit source={item.source} license={item.imageLicense} />
            </View>
          ) : null}
          <View style={styles.body}>
            <View style={styles.titleRow}>
              <ThemedText style={styles.name}>{item.name}</ThemedText>
              <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="닫기">
                <Icon name="x" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {where(item)}
            </ThemedText>
            {item.badges.length > 0 ? (
              <View style={styles.badges}>
                {item.badges.map((b) => (
                  <Badge key={b} label={b} accent />
                ))}
              </View>
            ) : null}
            {item.localTip ? <ThemedText style={styles.tip}>“{item.localTip}”</ThemedText> : null}
            {rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <View key={k} style={[styles.row, { borderTopColor: theme.border }]}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.key}>
                    {k}
                  </ThemedText>
                  <ThemedText type="small" style={styles.value}>
                    {v}
                  </ThemedText>
                </View>
              ))}
            <ActionBar
              save={{ kind: 'restaurant', id: item.id, item }}
              share={[item.name, where(item), item.address, item.phone && `전화 ${item.phone}`]}
              phone={item.phone}
            />
            <ThemedText type="small" themeColor="textSecondary" style={styles.source}>
              출처 {item.source}
              {item.imageUrl ? ` · ${photoCreditText(item.source, item.imageLicense)}` : ''}
            </ThemedText>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  body: {
    padding: Spacing.four,
    gap: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: {
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  badges: {
    flexDirection: 'row',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  tip: {
    marginTop: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    borderTopWidth: 1,
    paddingVertical: Spacing.two + 2,
    marginTop: Spacing.one,
  },
  key: {
    width: 64,
  },
  value: {
    flex: 1,
  },
  source: {
    marginTop: Spacing.three,
    fontSize: 12,
  },
});
