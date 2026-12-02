import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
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
import { useRestaurantExtra, type RestaurantExtra } from '@/data/restaurant-extras';
import { useTheme } from '@/hooks/use-theme';
import type { Photo, Restaurant } from '@/types';

const where = (r: Restaurant) => (r.dong === '원주시' ? r.category : `${r.category} · ${r.dong}`);

/** 맛집 카드: 사진 위, 이름·분류 아래. 누르면 주소·전화·영업시간이 아래에서 올라와요. */
export function RestaurantCard({ item }: { item: Restaurant }) {
  const [open, setOpen] = useState(false);
  const extra = useRestaurantExtra(item.id);
  return (
    <>
      <PhotoCard
        uri={item.imageUrl ?? extra?.photos[0]}
        cover={item.category === '카페·찻집' ? '카페' : '맛집'}
        title={item.name}
        meta={item.mainMenu ? `${where(item)} · ${item.mainMenu}` : where(item)}
        titleLines={1}
        aspect={1}
        onPress={() => setOpen(true)}
        accessibilityHint="주소와 전화번호를 봐요"
      />
      <RestaurantSheet item={item} extra={extra} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function RestaurantSheet({
  item,
  extra,
  visible,
  onClose,
}: {
  item: Restaurant;
  extra?: RestaurantExtra;
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const rows: [string, string | undefined][] = [
    ['영업시간', item.hours],
    ['휴무', item.closedDays],
    ['주소', item.address],
    ['전화', item.phone],
    ['주차', item.parking],
    ['좌석', item.seats],
    ['포장', item.takeout],
    ['예약', item.reservation],
    ['놀이방', item.kids],
    ['흡연', item.smoking],
    ['카드', item.cards],
  ];
  // 사장님이 올린 사진을 먼저, 그다음 관광공사 사진
  const photos: Photo[] = [
    ...(extra?.photos ?? []).map((url) => ({ url, source: '사장님 제공' })),
    ...(item.photos ?? (item.imageUrl ? [{ url: item.imageUrl, license: item.imageLicense }] : [])),
  ];
  // 검색어에 '원주'를 붙여 같은 이름의 다른 지역 가게가 덜 나오게
  const q = encodeURIComponent(`원주 ${item.name}`);
  const links: [string, string][] = [
    ['유튜브에서 영상 찾아보기', `https://www.youtube.com/results?search_query=${q}`],
    ['네이버에서 후기 찾아보기', `https://search.naver.com/search.naver?query=${q}`],
  ];
  if (item.homepage) links.unshift(['가게 홈페이지', item.homepage]);
  if (extra?.video) links.unshift(['가게 영상 보기 (사장님 제공)', extra.video]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기" />
      <View
        style={[
          styles.sheet,
          { backgroundColor: theme.background, paddingBottom: safe.bottom + Spacing.three },
        ]}>
        <ScrollView>
          {photos.length > 0 ? (
            <PhotoPager photos={photos} source={item.source} label={item.name} />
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
            {item.overview ? (
              <ThemedText type="small" style={styles.overview} numberOfLines={6}>
                {item.overview}
              </ThemedText>
            ) : null}
            <MenuSection item={item} ownerMenus={extra?.menus} />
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
            <View style={[styles.links, { borderTopColor: theme.border }]}>
              {links.map(([label, url]) => (
                <Pressable
                  key={label}
                  onPress={() => WebBrowser.openBrowserAsync(url)}
                  accessibilityRole="link"
                  style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
                  <Icon
                    name={
                      label === '가게 홈페이지'
                        ? 'house'
                        : label.startsWith('가게 영상')
                          ? 'ticket'
                          : 'search'
                    }
                    size={18}
                    color={theme.accent}
                  />
                  <ThemedText type="smallBold" style={{ color: theme.accent, flex: 1 }}>
                    {label}
                  </ThemedText>
                  <Icon name="chevron-right" size={16} color={theme.textSecondary} />
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  onClose();
                  router.push({
                    pathname: '/restaurant-owner',
                    params: { id: item.id, name: item.name },
                  });
                }}
                accessibilityRole="link"
                style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
                <Icon name="plus" size={18} color={theme.textSecondary} />
                <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                  사장님이세요? 가게 사진·메뉴·영상 올리기
                </ThemedText>
                <Icon name="chevron-right" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>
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

/** 메뉴: 대표 메뉴, 그 밖의 메뉴 글, 메뉴 사진 (있는 것만) */
function MenuSection({ item, ownerMenus }: { item: Restaurant; ownerMenus?: string }) {
  const theme = useTheme();
  const menus = item.menus && item.menus !== item.mainMenu ? item.menus : undefined;
  if (!item.mainMenu && !menus && !ownerMenus && !item.menuPhotos?.length) return null;
  return (
    <View style={[styles.menu, { borderTopColor: theme.border }]}>
      <ThemedText style={styles.menuTitle}>메뉴</ThemedText>
      {item.mainMenu ? (
        <ThemedText type="small">
          <ThemedText type="smallBold">대표 </ThemedText>
          {item.mainMenu}
        </ThemedText>
      ) : null}
      {ownerMenus ? (
        <View style={[styles.ownerMenu, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            사장님이 올린 메뉴
          </ThemedText>
          <ThemedText type="small">{ownerMenus}</ThemedText>
        </View>
      ) : menus ? (
        <ThemedText type="small" themeColor="textSecondary">
          {menus}
        </ThemedText>
      ) : null}
      {item.menuPhotos?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.menuRail}>
          {item.menuPhotos.map((p) => (
            <View key={p.url} style={styles.menuPhotoBox}>
              <Image
                source={p.url}
                style={styles.menuPhoto}
                contentFit="cover"
                accessibilityLabel={p.caption ?? `${item.name} 메뉴 사진`}
              />
              {p.caption ? (
                <ThemedText type="small" numberOfLines={1} style={styles.menuCaption}>
                  {p.caption}
                </ThemedText>
              ) : null}
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

/** 사진 여러 장을 옆으로 넘겨 봐요. 오른쪽 위에 "1/5", 오른쪽 아래에 출처. */
function PhotoPager({ photos, source, label }: { photos: Photo[]; source: string; label: string }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const now = photos[Math.min(index, photos.length - 1)];
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) =>
          width > 0 && setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        onScroll={(e) => width > 0 && setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={100}>
        {photos.map((p, i) => (
          <Image
            key={p.url}
            source={p.url}
            style={[styles.photo, { width: width || '100%' }]}
            contentFit="cover"
            accessibilityLabel={`${label} 사진 ${i + 1}`}
          />
        ))}
      </ScrollView>
      {photos.length > 1 ? (
        <View style={styles.count} pointerEvents="none">
          <ThemedText style={styles.countText}>
            {index + 1}/{photos.length}
          </ThemedText>
        </View>
      ) : null}
      <PhotoCredit source={now.source ?? source} license={now.license} />
    </View>
  );
}

const styles = StyleSheet.create({
  overview: {
    marginTop: Spacing.two,
    lineHeight: 22,
  },
  menu: {
    borderTopWidth: 1,
    marginTop: Spacing.two,
    paddingTop: Spacing.three,
    gap: Spacing.one,
  },
  menuTitle: {
    fontSize: 17,
    fontWeight: 700,
    marginBottom: 2,
  },
  ownerMenu: {
    borderRadius: 10,
    padding: Spacing.three,
    gap: 2,
    marginTop: Spacing.one,
  },
  menuRail: {
    marginTop: Spacing.two,
  },
  menuPhotoBox: {
    width: 120,
    marginRight: Spacing.two,
  },
  menuPhoto: {
    width: 120,
    height: 120,
    borderRadius: 10,
  },
  menuCaption: {
    marginTop: 4,
  },
  count: {
    position: 'absolute',
    right: 8,
    top: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 18,
  },
  links: {
    borderTopWidth: 1,
    marginTop: Spacing.three,
    paddingTop: Spacing.one,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + 2,
  },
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
