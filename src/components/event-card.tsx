import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type DimensionValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionBar } from '@/components/action-buttons';
import { Icon } from '@/components/icon';
import { PhotoCard } from '@/components/photo-card';
import { PhotoCredit, photoCreditText } from '@/components/photo-credit';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { EventItem } from '@/types';
import { formatPeriod } from '@/utils/date';

type Props = {
  item: EventItem;
  dimmed?: boolean;
  width?: DimensionValue;
};

/** 행사 카드: 넓은 사진 위, 제목·기간·장소 아래. 누르면 자세한 내용·저장·보내기·전화가 올라와요. */
export function EventCard({ item, dimmed, width }: Props) {
  const [open, setOpen] = useState(false);
  const free = item.fee?.includes('무료');
  return (
    <>
      <PhotoCard
        uri={item.imageUrl}
        cover="행사"
        tag={free ? `${item.category} · 무료` : item.category}
        title={item.title}
        meta={`${formatPeriod(item.startDate, item.endDate)} · ${item.place}`}
        aspect={16 / 9}
        width={width}
        dimmed={dimmed}
        onPress={() => setOpen(true)}
        accessibilityHint="기간·장소·요금을 봐요"
      />
      <EventSheet item={item} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function EventSheet({
  item,
  visible,
  onClose,
}: {
  item: EventItem;
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const period = formatPeriod(item.startDate, item.endDate);
  const rows: [string, string | undefined][] = [
    ['기간', period],
    ['시간', item.playtime],
    ['장소', item.address ? `${item.place}\n${item.address}` : item.place],
    ['요금', item.fee],
    ['대상', item.target],
    ['주최', item.host],
    ['문의', item.tel],
  ];
  const sources = [item.source, ...(item.alsoFrom ?? [])].join(', ');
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
                accessibilityLabel={`${item.title} 사진`}
              />
              <PhotoCredit source={item.source} license={item.imageLicense} />
            </View>
          ) : null}
          <View style={styles.body}>
            <View style={styles.titleRow}>
              <ThemedText style={styles.name}>{item.title}</ThemedText>
              <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="닫기">
                <Icon name="x" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {item.category}
            </ThemedText>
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
            {item.overview ? (
              <ThemedText type="small" style={styles.overview} numberOfLines={8}>
                {item.overview}
              </ThemedText>
            ) : null}
            <ActionBar
              save={{ kind: 'event', id: item.id, item }}
              share={[item.title, period, item.place, item.fee]}
              phone={item.tel}
            />
            {item.url ? (
              <Pressable
                onPress={() => WebBrowser.openBrowserAsync(item.url!)}
                accessibilityRole="link"
                style={[styles.link, { borderColor: theme.border }]}>
                <ThemedText type="small" style={styles.linkText}>
                  원문에서 자세히 보기
                </ThemedText>
                <Icon name="chevron-right" size={18} color={theme.textSecondary} />
              </Pressable>
            ) : null}
            <ThemedText type="small" themeColor="textSecondary" style={styles.source}>
              출처 {sources}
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
  overview: {
    marginTop: Spacing.two,
    lineHeight: 22,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    marginTop: Spacing.three,
  },
  linkText: {
    fontWeight: 600,
  },
  source: {
    marginTop: Spacing.three,
    fontSize: 12,
  },
});
