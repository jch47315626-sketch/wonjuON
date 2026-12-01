import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { submitBusinessRequest } from '@/data/businesses';
import { useTheme } from '@/hooks/use-theme';
import { BUSINESS_CATEGORIES, type BusinessCategory } from '@/types';

const MAX_KEYWORDS = 10;

/** 쉼표로 적은 키워드를 나눔: "세탁기 청소, 에어컨 청소" → ["세탁기 청소", "에어컨 청소"] */
export function splitKeywords(text: string): string[] {
  const list = text
    .split(/[,\n]/)
    .map((k) => k.trim().replace(/^#/, ''))
    .filter((k) => k.length > 0 && k.length <= 20);
  return [...new Set(list)].slice(0, MAX_KEYWORDS);
}

/** 사장님이 가게와 서비스 키워드를 적어 등록을 신청하는 칸. 운영자가 확인한 뒤 검색에 나옴. */
export function BusinessRegisterForm() {
  const theme = useTheme();
  const panel = [styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }];
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('생활서비스');
  const [keywordText, setKeywordText] = useState('');
  const [intro, setIntro] = useState('');
  const [dong, setDong] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'done' | 'error'>('edit');

  const keywords = splitKeywords(keywordText);
  const ready = name.trim() && keywords.length > 0 && address.trim() && phone.trim();

  async function send() {
    if (!ready) return;
    setState('sending');
    try {
      await submitBusinessRequest({
        name: name.trim(),
        category,
        keywords,
        intro: intro.trim(),
        dong: dong.trim(),
        address: address.trim(),
        phone: phone.trim(),
      });
      setState('done');
    } catch (e) {
      console.warn('업체 등록 신청을 보내지 못했어요.', e);
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <View style={panel}>
        <ThemedText type="smallBold">신청이 접수됐어요 🙌</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          확인을 마치면 검색에 나와요. 보통 1~2일 걸려요.
        </ThemedText>
      </View>
    );
  }

  const input = (props: TextInputProps) => (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
      {...props}
    />
  );

  return (
    <View style={panel}>
      <ThemedText type="smallBold">가게 이름</ThemedText>
      {input({ value: name, onChangeText: setName, placeholder: '예: 반짝 세탁기청소', maxLength: 40 })}

      <ThemedText type="smallBold">업종</ThemedText>
      <ChipRow options={BUSINESS_CATEGORIES} value={category} onChange={setCategory} />

      <ThemedText type="smallBold">서비스 키워드 (쉼표로 나눠 최대 {MAX_KEYWORDS}개)</ThemedText>
      {input({
        value: keywordText,
        onChangeText: setKeywordText,
        placeholder: '예: 세탁기 청소, 드럼 세탁기, 에어컨 청소',
        multiline: true,
      })}
      {keywords.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {keywords.map((k) => `#${k}`).join('  ')}
        </ThemedText>
      ) : null}

      <ThemedText type="smallBold">한 줄 소개 (선택)</ThemedText>
      {input({ value: intro, onChangeText: setIntro, placeholder: '어떤 점이 좋은지 짧게 적어 주세요', maxLength: 80 })}

      <ThemedText type="smallBold">동네 · 주소</ThemedText>
      {input({ value: dong, onChangeText: setDong, placeholder: '예: 단계동', maxLength: 10 })}
      {input({ value: address, onChangeText: setAddress, placeholder: '도로명 주소', maxLength: 100 })}

      <ThemedText type="smallBold">전화번호</ThemedText>
      {input({ value: phone, onChangeText: setPhone, placeholder: '033-000-0000', keyboardType: 'phone-pad', maxLength: 20 })}

      {state === 'error' ? (
        <ThemedText type="small" themeColor="accent">
          보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
        </ThemedText>
      ) : null}

      <Pressable
        onPress={send}
        disabled={!ready || state === 'sending'}
        accessibilityRole="button"
        style={[styles.button, { backgroundColor: theme.accent, opacity: ready ? 1 : 0.4 }]}>
        <ThemedText type="smallBold" style={styles.buttonText}>
          {state === 'sending' ? '보내는 중…' : '등록 신청하기'}
        </ThemedText>
      </Pressable>
      <ThemedText type="small" themeColor="textSecondary">
        등록은 무료예요. 돈을 내고 위에 올라가는 자리는 없어요.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginBottom: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.thumb,
  },
  input: {
    borderWidth: 2,
    borderRadius: Radius.thumb,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
    fontSize: 16,
  },
  button: {
    marginTop: Spacing.two,
    borderRadius: Radius.chip,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
});
