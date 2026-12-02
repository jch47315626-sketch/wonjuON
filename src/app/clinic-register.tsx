import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { submitClinicProgram } from '@/data/clinic-programs';
import { useTheme } from '@/hooks/use-theme';

/**
 * 병원이 '비만·체중 관리' 진료 병원으로 보이도록 신청하는 화면.
 * 약 이름·가격·효과는 받지 않아요 (전문의약품 광고·의료광고 규정). 운영자가 전화로 확인한 뒤 보여요.
 */
export default function ClinicRegisterScreen() {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [tel, setTel] = useState('');
  const [contact, setContact] = useState('');
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<'edit' | 'sending' | 'done' | 'error'>('edit');
  const ready =
    name.trim() &&
    tel.replace(/\D/g, '').length >= 8 &&
    contact.replace(/\D/g, '').length >= 8 &&
    agree;

  async function send() {
    if (!ready) return;
    setState('sending');
    try {
      await submitClinicProgram({
        name: name.trim(),
        tel: tel.trim(),
        contact: contact.trim(),
        program: '비만·체중 관리',
      });
      setState('done');
    } catch (e) {
      console.warn('병원 신청을 보내지 못했어요.', e);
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
      <View style={styles.inner}>
        {state === 'done' ? (
          <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.title}>신청이 접수됐어요</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              담당자 연락처로 확인 전화를 드린 뒤, 약국·병원 화면의 &apos;비만·체중 관리&apos;에
              병원이 보여요. 보통 1~2일 걸려요.
            </ThemedText>
          </View>
        ) : (
          <>
            <ThemedText style={styles.title}>비만·체중 관리 진료 병원 신청</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.lead}>
              원주에서 비만·체중 관리 진료를 하는 병원·의원이 신청할 수 있어요. 앱에는 병원 이름,
              주소, 전화, 진료시간만 보이고, 약 이름·가격·효과는 표시하지 않아요.
            </ThemedText>

            <ThemedText type="smallBold">병원 이름</ThemedText>
            {input({
              value: name,
              onChangeText: setName,
              placeholder: '예: 원주OO의원',
              maxLength: 40,
            })}
            <ThemedText type="smallBold">병원 대표 전화</ThemedText>
            {input({
              value: tel,
              onChangeText: setTel,
              placeholder: '예: 033-123-4567',
              keyboardType: 'phone-pad',
              maxLength: 20,
            })}
            <ThemedText type="smallBold">확인 전화 받을 담당자 연락처</ThemedText>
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
                병원 대표자 또는 직원이며, 실제로 비만·체중 관리 진료를 하고 있어요. 확인 전화를
                받는 데 동의해요.
              </ThemedText>
            </Pressable>

            {state === 'error' ? (
              <ThemedText type="small" style={styles.error}>
                신청을 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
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
                {state === 'sending' ? '보내는 중…' : '신청하기'}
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
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    minHeight: 48,
    fontSize: 16,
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
