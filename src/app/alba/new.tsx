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
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { ALBA_DONGS, checkAlba, checkBiz, MIN_WAGE, submitAlbaPost } from '@/data/alba';
import { useTheme } from '@/hooks/use-theme';
import { ALBA_PAY_TYPES, type AlbaPayType } from '@/types';
import { addDaysIso, formatDay } from '@/utils/date';

const WEEK = ['월', '화', '수', '목', '금', '토', '일'] as const;
const DEADLINES = [
  { label: '1주 뒤', days: 7 },
  { label: '2주 뒤', days: 14 },
  { label: '한 달 뒤', days: 30 },
] as const;

/** 고른 요일 → "월~금", "토, 일", "매일" */
export function daysText(picked: string[], negotiable: boolean): string {
  if (negotiable) return '요일 협의';
  const ordered = WEEK.filter((d) => picked.includes(d));
  if (ordered.length === 7) return '매일';
  const s = ordered.join('');
  if (s.length >= 3 && '월화수목금토일'.includes(s)) return `${s[0]}~${s[s.length - 1]}`;
  return ordered.join(', ');
}

/** 알바 올리기: 사장님이 한 화면에서 쓰고 바로 올림 */
export default function AlbaNewScreen() {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [store, setStore] = useState('');
  const [dong, setDong] = useState<string>('');
  const [payType, setPayType] = useState<AlbaPayType>('시급');
  const [payText, setPayText] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const [negotiable, setNegotiable] = useState(false);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [deadlineDays, setDeadlineDays] = useState<number>(14);
  const [phone, setPhone] = useState('');
  const [intro, setIntro] = useState('');
  const [bizNo, setBizNo] = useState('');
  const [owner, setOwner] = useState('');
  const [startDate, setStartDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<'edit' | 'sending' | 'done'>('edit');

  const pay = Number(payText.replace(/[^0-9]/g, '')) || 0;
  const deadline = addDaysIso(deadlineDays);
  const input = {
    title,
    store,
    dong,
    payType,
    pay,
    days: days.length || negotiable ? daysText(days, negotiable) : '',
    hours: start.trim() || end.trim() ? `${start.trim()}~${end.trim()}` : '',
    deadline,
    phone,
    intro,
  };

  async function send() {
    const biz = { bizNo, owner, startDate };
    const problem = checkBiz(biz) ?? checkAlba(input);
    setError(problem);
    if (problem) return;
    setState('sending');
    try {
      await submitAlbaPost(input, biz);
      setState('done');
    } catch (e) {
      console.warn('알바 공고를 올리지 못했어요.', e);
      setError('올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
      setState('edit');
    }
  }

  const field = (props: TextInputProps) => (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      {...props}
      style={[
        styles.input,
        { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
        props.style,
      ]}
    />
  );

  if (state === 'done') {
    return (
      <View style={[styles.fill, styles.done, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '알바 올리기' }} />
        <ThemedText style={styles.doneTitle}>사업자 확인 중이에요</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.center}>
          국세청에서 사업자등록증을 확인하면{'\n'}보통 1시간 안에 동네 알바 목록에 올라가요.{'\n'}
          {formatDay(deadline)}까지 보여요.
        </ThemedText>
        <Pressable
          onPress={() => router.replace('/alba')}
          accessibilityRole="button"
          style={[styles.submit, { backgroundColor: theme.accent }]}>
          <ThemedText type="smallBold" style={styles.submitText}>
            목록으로 가기
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: '알바 올리기' }} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <View style={[styles.bizBox, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.bizTitle}>사업자 확인</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              사업자등록증에 적힌 대로 적어 주세요. 국세청에서 영업 중인 가게인지 확인한 뒤에만
              공고가 올라가요. 이 정보는 다른 사람에게 보이지 않고, 확인이 끝나면 지워요.
            </ThemedText>
            <Label text="사업자등록번호" />
            {field({
              value: formatBizNo(bizNo),
              onChangeText: (t) => setBizNo(t.replace(/[^0-9]/g, '').slice(0, 10)),
              placeholder: '000-00-00000',
              keyboardType: 'number-pad',
              maxLength: 12,
            })}
            <Label text="대표자 이름" />
            {field({ value: owner, onChangeText: setOwner, placeholder: '홍길동', maxLength: 20 })}
            <Label text="개업일" />
            {field({
              value: startDate,
              onChangeText: (t) => setStartDate(t.replace(/[^0-9]/g, '').slice(0, 8)),
              placeholder: '예: 20200315 (숫자 8자리)',
              keyboardType: 'number-pad',
              maxLength: 8,
            })}
          </View>

          <Label text="어떤 일인가요?" />
          {field({
            value: title,
            onChangeText: setTitle,
            placeholder: '예: 주말 카페 홀서빙',
            maxLength: 40,
          })}

          <Label text="가게 이름" />
          {field({
            value: store,
            onChangeText: setStore,
            placeholder: '예: 무실 카페',
            maxLength: 30,
          })}

          <Label text="동네" />
          <View style={styles.bleed}>
            <ChipRow<string> options={ALBA_DONGS} value={dong} onChange={setDong} />
          </View>

          <Label text="급여" />
          <View style={styles.bleed}>
            <ChipRow options={ALBA_PAY_TYPES} value={payType} onChange={setPayType} />
          </View>
          <View style={styles.payRow}>
            {field({
              value: payText ? pay.toLocaleString('ko-KR') : '',
              onChangeText: setPayText,
              placeholder: payType === '시급' ? MIN_WAGE.toLocaleString('ko-KR') : '금액',
              keyboardType: 'number-pad',
              maxLength: 12,
              style: styles.payInput,
            })}
            <ThemedText style={styles.won}>원</ThemedText>
          </View>
          {payType === '시급' ? (
            <ThemedText type="small" themeColor="textSecondary">
              2026년 최저시급은 {MIN_WAGE.toLocaleString('ko-KR')}원이에요.
            </ThemedText>
          ) : null}

          <Label text="일하는 요일" />
          <View style={styles.week}>
            {WEEK.map((d) => {
              const on = days.includes(d) && !negotiable;
              return (
                <Pressable
                  key={d}
                  onPress={() => {
                    setNegotiable(false);
                    setDays((prev) =>
                      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
                    );
                  }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[
                    styles.day,
                    on
                      ? { backgroundColor: theme.chipSelected, borderColor: theme.chipSelected }
                      : { borderColor: theme.border },
                  ]}>
                  <ThemedText
                    type={on ? 'smallBold' : 'small'}
                    style={on ? { color: theme.background } : undefined}>
                    {d}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={() => setNegotiable((v) => !v)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: negotiable }}
            style={styles.check}>
            <View
              style={[
                styles.box,
                { borderColor: negotiable ? theme.accent : theme.border },
                negotiable && { backgroundColor: theme.accent },
              ]}
            />
            <ThemedText type="small">요일은 협의할게요</ThemedText>
          </Pressable>

          <Label text="일하는 시간 (선택)" />
          <View style={styles.payRow}>
            {field({
              value: start,
              onChangeText: setStart,
              placeholder: '10:00',
              maxLength: 10,
              style: styles.flex,
            })}
            <ThemedText style={styles.won}>~</ThemedText>
            {field({
              value: end,
              onChangeText: setEnd,
              placeholder: '16:00',
              maxLength: 10,
              style: styles.flex,
            })}
          </View>

          <Label text="언제까지 구하나요?" />
          <View style={styles.bleed}>
            <ChipRow
              options={DEADLINES.map((d) => d.label)}
              value={DEADLINES.find((d) => d.days === deadlineDays)?.label ?? ''}
              onChange={(l) => setDeadlineDays(DEADLINES.find((d) => d.label === l)?.days ?? 14)}
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {formatDay(deadline)}까지 보이고, 그 뒤에는 저절로 내려가요.
          </ThemedText>

          <Label text="연락받을 전화번호" />
          {field({
            value: phone,
            onChangeText: setPhone,
            placeholder: '010-0000-0000',
            keyboardType: 'phone-pad',
            maxLength: 20,
          })}
          <ThemedText type="small" themeColor="textSecondary">
            공고에 그대로 보여요.
          </ThemedText>

          <Label text="하는 일·우대 사항 (선택)" />
          {field({
            value: intro,
            onChangeText: setIntro,
            placeholder: '예: 음료 서빙과 정리. 처음이어도 괜찮아요.',
            multiline: true,
            maxLength: 300,
            style: styles.multi,
          })}

          {error ? (
            <ThemedText type="smallBold" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}
          <Pressable
            onPress={send}
            disabled={state === 'sending'}
            accessibilityRole="button"
            style={[styles.submit, { backgroundColor: theme.accent }]}>
            <ThemedText type="smallBold" style={styles.submitText}>
              {state === 'sending' ? '올리는 중…' : '알바 공고 올리기'}
            </ThemedText>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            올리는 건 무료예요. 사업자 확인을 통과한 가게만 올라가고, 거짓 공고는 신고가 쌓이면
            내려가요.
          </ThemedText>
        </View>
      </ScrollView>
    </View>
  );
}

/** "1234567890" → "123-45-67890" */
function formatBizNo(d: string): string {
  if (d.length <= 3) return d;
  if (d.length <= 5) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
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
  bizBox: {
    padding: Spacing.three,
    borderRadius: Radius.thumb,
    gap: Spacing.two,
  },
  bizTitle: {
    fontSize: 17,
    fontWeight: 700,
  },
  label: {
    marginTop: Spacing.three,
    fontSize: 16,
    fontWeight: 700,
  },
  bleed: {
    marginHorizontal: -(Spacing.three + Spacing.one),
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.thumb,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - 2,
    fontSize: 16,
    ...Platform.select({ web: { outlineWidth: 0 } }),
  },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  payInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 18,
    fontWeight: 700,
  },
  flex: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    width: '100%',
  },
  won: {
    fontSize: 16,
  },
  week: {
    flexDirection: 'row',
    gap: 6,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.thumb,
  },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  box: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
  },
  multi: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submit: {
    marginTop: Spacing.three,
    borderRadius: Radius.thumb,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 17,
  },
  center: {
    textAlign: 'center',
  },
  error: {
    color: '#D93B3B',
  },
  done: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  doneTitle: {
    fontSize: 20,
    fontWeight: 700,
  },
});
