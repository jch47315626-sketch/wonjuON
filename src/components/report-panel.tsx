import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  REPORT_REASONS,
  submitReport,
  type ReportReason,
  type ReportReasonOption,
  type ReportTarget,
} from '@/data/reports';
import { useTheme } from '@/hooks/use-theme';

/** 업체 카드·알바 공고 아래에 펼쳐지는 신고 칸: 사유 하나 고르고(필수) 한 줄 적기(선택) */
export function ReportPanel({
  target,
  query = '',
  reasons = REPORT_REASONS,
  doneText = '확인해서 키워드를 고치거나 업체를 내려요.',
  onClose,
}: {
  target: ReportTarget;
  query?: string;
  reasons?: readonly ReportReasonOption[];
  doneText?: string;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [memo, setMemo] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'done' | 'error'>('edit');

  async function send() {
    if (!reason) return;
    setState('sending');
    try {
      await submitReport({ target, reason, memo, query, reasons });
      setState('done');
    } catch (e) {
      console.warn('신고를 보내지 못했어요.', e);
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <View style={[styles.panel, { backgroundColor: theme.background }]}>
        <ThemedText type="smallBold">신고가 접수됐어요. 알려 주셔서 고마워요 🙏</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {doneText}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.panel, { backgroundColor: theme.background }]}>
      <ThemedText type="smallBold">어떤 점이 문제인가요?</ThemedText>
      {reasons.map((r) => {
        const selected = r.code === reason;
        return (
          <Pressable
            key={r.code}
            onPress={() => setReason(r.code)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={styles.option}>
            <View
              style={[
                styles.radio,
                { borderColor: selected ? theme.accent : theme.border },
                selected && { backgroundColor: theme.accent },
              ]}
            />
            <ThemedText type="small">{r.label}</ThemedText>
          </Pressable>
        );
      })}
      <TextInput
        value={memo}
        onChangeText={setMemo}
        placeholder="덧붙일 말 (선택)"
        placeholderTextColor={theme.textSecondary}
        maxLength={200}
        style={[
          styles.input,
          {
            color: theme.text,
            borderColor: theme.border,
            backgroundColor: theme.backgroundElement,
          },
        ]}
      />
      {state === 'error' ? (
        <ThemedText type="small" themeColor="accent">
          보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
        </ThemedText>
      ) : null}
      <View style={styles.buttons}>
        <Pressable onPress={onClose} accessibilityRole="button" style={styles.button}>
          <ThemedText type="small" themeColor="textSecondary">
            취소
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={send}
          disabled={!reason || state === 'sending'}
          accessibilityRole="button"
          style={[
            styles.button,
            styles.submit,
            { backgroundColor: theme.accent, opacity: reason ? 1 : 0.4 },
          ]}>
          <ThemedText type="smallBold" style={styles.submitText}>
            {state === 'sending' ? '보내는 중…' : '신고하기'}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginBottom: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
  input: {
    borderWidth: 2,
    borderRadius: Radius.thumb,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 15,
    ...Platform.select({ web: { outlineWidth: 0 } }),
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  button: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.chip,
  },
  submit: {},
  submitText: {
    color: '#FFFFFF',
  },
});
