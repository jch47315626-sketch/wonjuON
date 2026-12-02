import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { isYoutubeUrl, MAX_OWNER_PHOTOS, submitRestaurantExtra } from '@/data/restaurant-extras';
import { useTheme } from '@/hooks/use-theme';

/** 올리기 전에 사진을 가로 1280px 이하 JPEG 로 줄여요 (저장 비용과 데이터 사용을 줄이려고) */
async function shrink(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 1280) ctx.resize({ width: 1280 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  return out.uri;
}

/**
 * 사장님이 맛집 사진·메뉴·유튜브 영상을 올리는 화면.
 * 운영자가 가게 전화번호로 사장님이 맞는지 확인한 뒤 맛집 화면에 보여요.
 */
export default function RestaurantOwnerScreen() {
  const theme = useTheme();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const [photos, setPhotos] = useState<string[]>([]);
  const [menus, setMenus] = useState('');
  const [video, setVideo] = useState('');
  const [contact, setContact] = useState('');
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<'edit' | 'sending' | 'done' | 'error'>('edit');
  const videoOk = !video.trim() || isYoutubeUrl(video);
  const ready =
    (photos.length > 0 || menus.trim() || video.trim()) &&
    videoOk &&
    contact.replace(/\D/g, '').length >= 8 &&
    agree;

  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_OWNER_PHOTOS - photos.length,
      quality: 1,
    });
    if (res.canceled) return;
    const small = await Promise.all(res.assets.map(shrink));
    setPhotos((p) => [...p, ...small].slice(0, MAX_OWNER_PHOTOS));
  }

  async function send() {
    if (!ready || !id) return;
    setState('sending');
    try {
      await submitRestaurantExtra({
        restaurantId: id,
        name: name ?? '',
        photoUris: photos,
        menus: menus.trim() || undefined,
        video: video.trim() || undefined,
        contact: contact.trim(),
      });
      setState('done');
    } catch (e) {
      console.warn('맛집 정보를 보내지 못했어요.', e);
      setState('error');
    }
  }

  const input = (props: TextInputProps) => (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      style={[styles.input, { color: theme.text, borderColor: theme.border }]}
      {...props}
    />
  );

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll}>
      <Stack.Screen options={{ title: '사진·메뉴 올리기' }} />
      <View style={styles.inner}>
        {state === 'done' ? (
          <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.title}>올려 주셔서 고마워요</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              가게 전화번호로 사장님이 맞는지 확인한 뒤 맛집 화면에 보여요. 보통 1~2일 걸려요.
            </ThemedText>
          </View>
        ) : (
          <>
            <ThemedText style={styles.title}>{name || '우리 가게'} 사진·메뉴 올리기</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.lead}>
              사장님이 직접 찍은 가게·음식 사진, 메뉴와 가격, 유튜브 영상 주소를 올릴 수 있어요.
              확인을 마치면 원주ON 맛집 화면에 &apos;사장님 제공&apos;으로 보여요. 무료예요.
            </ThemedText>

            <ThemedText type="smallBold">
              사진 ({photos.length}/{MAX_OWNER_PHOTOS})
            </ThemedText>
            <View style={styles.photos}>
              {photos.map((uri) => (
                <View key={uri}>
                  <Image source={uri} style={styles.photo} contentFit="cover" />
                  <Pressable
                    onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}
                    accessibilityLabel="이 사진 빼기"
                    hitSlop={8}
                    style={styles.remove}>
                    <Icon name="x" size={14} color="#FFFFFF" strokeWidth={2.4} />
                  </Pressable>
                </View>
              ))}
              {photos.length < MAX_OWNER_PHOTOS ? (
                <Pressable
                  onPress={pick}
                  accessibilityRole="button"
                  accessibilityLabel="사진 고르기"
                  style={[styles.photo, styles.add, { borderColor: theme.border }]}>
                  <Icon name="plus" size={24} color={theme.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ThemedText type="smallBold">메뉴와 가격</ThemedText>
            {input({
              value: menus,
              onChangeText: setMenus,
              placeholder: '예: 황태해장국 9,000원\n황태구이 정식 13,000원',
              multiline: true,
              maxLength: 1000,
              style: [styles.input, styles.multi, { color: theme.text, borderColor: theme.border }],
            })}

            <ThemedText type="smallBold">유튜브 영상 주소 (있으면)</ThemedText>
            {input({
              value: video,
              onChangeText: setVideo,
              placeholder: 'https://youtu.be/…',
              autoCapitalize: 'none',
              keyboardType: 'url',
              maxLength: 200,
            })}
            {!videoOk ? (
              <ThemedText type="small" style={styles.error}>
                유튜브 영상 주소만 넣을 수 있어요.
              </ThemedText>
            ) : null}

            <ThemedText type="smallBold">확인 전화 받을 연락처</ThemedText>
            {input({
              value: contact,
              onChangeText: setContact,
              placeholder: '예: 010-1234-5678 (앱에 보이지 않아요)',
              keyboardType: 'phone-pad',
              maxLength: 20,
            })}

            <Pressable
              onPress={() => setAgree((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agree }}
              style={styles.agree}>
              <View
                style={[
                  styles.check,
                  { borderColor: agree ? theme.accent : theme.border },
                  agree && { backgroundColor: theme.accent },
                ]}
              />
              <ThemedText type="small" style={styles.agreeText}>
                이 가게의 사장님 또는 직원이고, 올리는 사진은 직접 찍었거나 써도 되는 사진이에요.
                원주ON에 보여 주는 데 동의해요.
              </ThemedText>
            </Pressable>

            {state === 'error' ? (
              <ThemedText type="small" style={styles.error}>
                보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
              </ThemedText>
            ) : null}

            <Pressable
              onPress={send}
              disabled={!ready || state === 'sending'}
              accessibilityRole="button"
              style={[
                styles.send,
                { backgroundColor: ready ? theme.accent : theme.backgroundSelected },
              ]}>
              <ThemedText style={styles.sendText}>
                {state === 'sending' ? '올리는 중…' : '올리기'}
              </ThemedText>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.five,
  },
  inner: {
    flex: 1,
    maxWidth: MaxContentWidth,
    padding: Spacing.three + Spacing.one,
    gap: Spacing.two,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 700,
  },
  lead: {
    marginBottom: Spacing.two,
    lineHeight: 21,
  },
  photos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  photo: {
    width: 76,
    height: 76,
    borderRadius: 10,
  },
  add: {
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    minHeight: 48,
    fontSize: 16,
  },
  multi: {
    minHeight: 110,
    paddingTop: Spacing.three,
    textAlignVertical: 'top',
  },
  agree: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
    marginTop: Spacing.two,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    marginTop: 1,
  },
  agreeText: {
    flex: 1,
    lineHeight: 21,
  },
  error: {
    color: '#E5484D',
  },
  send: {
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.three,
  },
  sendText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 700,
  },
  box: {
    padding: Spacing.four,
    borderRadius: 14,
    gap: Spacing.two,
  },
});
