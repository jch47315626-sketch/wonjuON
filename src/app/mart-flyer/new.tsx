import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { ALBA_DONGS } from '@/data/alba';
import {
  checkFlyer,
  FLYER_HIDE_AT,
  MAX_FLYER_PHOTOS,
  splitItems,
  submitMartFlyer,
} from '@/data/mart-flyers';
import { useTheme } from '@/hooks/use-theme';
import { addDaysIso, formatPeriod } from '@/utils/date';

/** 전단 사진은 글씨가 읽히게 가로 1600px 까지 남겨요 (2MB 저장소 한도 안) */
async function shrink(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const ctx = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 1600) ctx.resize({ width: 1600 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  return out.uri;
}

const STARTS = [
  { label: '오늘부터', days: 0 },
  { label: '내일부터', days: 1 },
  { label: '모레부터', days: 2 },
] as const;
const LENGTHS = [
  { label: '하루', days: 1 },
  { label: '3일', days: 3 },
  { label: '일주일', days: 7 },
  { label: '2주', days: 14 },
] as const;

/**
 * 동네 마트 사장님이 이번 주 전단을 올리는 화면.
 * 사진·기간·주요 할인 품목을 올리면 바로 마트 탭과 홈 '이번 주 마트'에 보이고, 끝나는 날이 지나면 내려가요.
 */
export default function MartFlyerNewScreen() {
  const theme = useTheme();
  const [photos, setPhotos] = useState<string[]>([]);
  const [store, setStore] = useState('');
  const [dong, setDong] = useState('');
  const [phone, setPhone] = useState('');
  const [startDays, setStartDays] = useState<number>(0);
  const [lengthDays, setLengthDays] = useState<number>(7);
  const [itemsText, setItemsText] = useState('');
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<'edit' | 'sending' | 'error'>('edit');

  const start = addDaysIso(startDays);
  const end = addDaysIso(startDays + lengthDays - 1);
  const itemCount = splitItems(itemsText).length;

  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_FLYER_PHOTOS - photos.length,
      quality: 1,
    });
    if (res.canceled) return;
    const small = await Promise.all(res.assets.map(shrink));
    setPhotos((p) => [...p, ...small].slice(0, MAX_FLYER_PHOTOS));
  }

  async function send() {
    const input = { store, dong, phone, start, end, itemsText, photoUris: photos };
    const problem =
      checkFlyer(input) ?? (agree ? null : '마트 사장님(직원)인지 확인하는 칸을 눌러 주세요.');
    setError(problem);
    if (problem) return;
    setState('sending');
    try {
      const id = await submitMartFlyer(input);
      router.replace({ pathname: '/mart-flyer/[id]', params: { id, posted: '1' } });
    } catch (e) {
      console.warn('전단을 올리지 못했어요.', e);
      setState('error');
    }
  }

  const field = (props: TextInputProps) => (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      {...props}
      style={[styles.input, { color: theme.text, borderColor: theme.border }, props.style]}
    />
  );

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: '마트 전단 올리기' }} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <ThemedText style={styles.title}>우리 마트 전단 올리기</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.lead}>
            원주 동네 마트 사장님이 이번 주 전단을 무료로 올릴 수 있어요. 올리면 바로 원주ON 마트
            화면과 홈 &apos;이번 주 마트&apos;에 보이고, 끝나는 날이 지나면 저절로 내려가요.
          </ThemedText>

          <Label text={`전단 사진 (${photos.length}/${MAX_FLYER_PHOTOS})`} />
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
            {photos.length < MAX_FLYER_PHOTOS ? (
              <Pressable
                onPress={pick}
                accessibilityRole="button"
                accessibilityLabel="전단 사진 고르기"
                style={[styles.photo, styles.add, { borderColor: theme.border }]}>
                <Icon name="plus" size={24} color={theme.textSecondary} />
                <ThemedText type="small" themeColor="textSecondary">
                  사진
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            종이 전단을 찍은 사진이나 전단 그림 파일을 골라 주세요. 글씨가 잘 보이게 똑바로 찍으면
            좋아요.
          </ThemedText>

          <Label text="마트 이름" />
          {field({
            value: store,
            onChangeText: setStore,
            placeholder: '예: 무실 행복마트',
            maxLength: 30,
          })}

          <Label text="동네" />
          <View style={styles.bleed}>
            <ChipRow<string> options={ALBA_DONGS} value={dong} onChange={setDong} />
          </View>

          <Label text="마트 전화번호" />
          {field({
            value: phone,
            onChangeText: setPhone,
            placeholder: '033-000-0000',
            keyboardType: 'phone-pad',
            maxLength: 20,
          })}
          <ThemedText type="small" themeColor="textSecondary">
            전단에 그대로 보이고, 누르면 마트로 전화가 걸려요.
          </ThemedText>

          <Label text="할인 기간" />
          <View style={styles.bleed}>
            <ChipRow
              options={STARTS.map((s) => s.label)}
              value={STARTS.find((s) => s.days === startDays)?.label ?? ''}
              onChange={(l) => setStartDays(STARTS.find((s) => s.label === l)?.days ?? 0)}
            />
          </View>
          <View style={styles.bleed}>
            <ChipRow
              options={LENGTHS.map((s) => s.label)}
              value={LENGTHS.find((s) => s.days === lengthDays)?.label ?? ''}
              onChange={(l) => setLengthDays(LENGTHS.find((s) => s.label === l)?.days ?? 7)}
            />
          </View>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            {formatPeriod(start, end)}
          </ThemedText>

          <Label text={`주요 할인 품목 (${itemCount}/10)`} />
          {field({
            value: itemsText,
            onChangeText: setItemsText,
            placeholder: '한 줄에 하나씩 적어 주세요\n예: 계란 30구 5,980원\n삼겹살 100g 1,690원',
            multiline: true,
            maxLength: 500,
            style: styles.multi,
          })}
          <ThemedText type="small" themeColor="textSecondary">
            여기 적은 품목은 원주ON 검색에도 걸려요. 사진에 없는 값은 적지 말아 주세요.
          </ThemedText>

          <Pressable
            onPress={() => setAgree((v) => !v)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agree }}
            style={styles.check}>
            <View
              style={[
                styles.box,
                { borderColor: agree ? theme.accent : theme.border },
                agree && { backgroundColor: theme.accent },
              ]}
            />
            <ThemedText type="small" style={styles.flex}>
              이 마트의 사장님 또는 직원이고, 우리 마트가 만든 전단이에요. 원주ON에 보여 주는 데
              동의해요.
            </ThemedText>
          </Pressable>

          {error ? (
            <ThemedText type="smallBold" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}
          {state === 'error' ? (
            <ThemedText type="smallBold" style={styles.error}>
              올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
            </ThemedText>
          ) : null}
          <Pressable
            onPress={send}
            disabled={state === 'sending'}
            accessibilityRole="button"
            style={[styles.submit, { backgroundColor: theme.accent }]}>
            <ThemedText type="smallBold" style={styles.submitText}>
              {state === 'sending' ? '올리는 중…' : '전단 올리기'}
            </ThemedText>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            올리는 건 무료예요. 마트 전단이 아니거나 값이 다른 글은 이용자 신고가{' '}
            {FLYER_HIDE_AT}번 쌓이면 내려가요.
          </ThemedText>
        </View>
      </ScrollView>
    </View>
  );
}

function Label({ text }: { text: string }) {
  return <ThemedText style={styles.label}>{text}</ThemedText>;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  scroll: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.six,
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
    lineHeight: 21,
  },
  label: {
    marginTop: Spacing.three,
    fontSize: 16,
    fontWeight: 700,
  },
  bleed: {
    marginHorizontal: -(Spacing.three + Spacing.one),
  },
  photos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  photo: {
    width: 84,
    height: 112,
    borderRadius: Radius.thumb,
  },
  add: {
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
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
    borderRadius: Radius.thumb,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - 2,
    fontSize: 16,
    ...Platform.select({ web: { outlineWidth: 0 } }),
  },
  multi: {
    minHeight: 140,
    textAlignVertical: 'top',
  },
  check: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    marginTop: 1,
  },
  flex: {
    flex: 1,
    lineHeight: 21,
  },
  error: {
    color: '#E5484D',
  },
  submit: {
    marginTop: Spacing.three,
    borderRadius: Radius.thumb,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 17,
  },
  center: {
    textAlign: 'center',
  },
});
