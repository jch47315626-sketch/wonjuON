import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  castVote,
  endsText,
  groupCounts,
  isOpen,
  totalVotes,
  usePoll,
  GROUP_MIN,
  type Poll,
  type Tally,
} from '@/data/polls';
import {
  AGE_GROUPS,
  GENDERS,
  checkNickname,
  createNickname,
  useProfile,
  __setDemoProfile,
  type AgeGroup,
  type Gender,
  type Profile,
} from '@/data/profile';
import { useTheme } from '@/hooks/use-theme';

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

/**
 * 선택지 목록. 아직 안 골랐고 진행 중이면 누르는 버튼, 고른 뒤나 마감 뒤에는 결과 막대.
 */
export function PollOptions({
  poll,
  tally,
  myChoice,
  onPick,
  busy,
}: {
  poll: Poll;
  tally: Tally;
  myChoice: number | null;
  onPick: (i: number) => void;
  busy?: boolean;
}) {
  const theme = useTheme();
  const showResult = myChoice !== null || !isOpen(poll);
  const total = totalVotes(poll, tally);
  const counts = poll.options.map((_, i) => tally[`c${i}`] ?? 0);
  const max = Math.max(...counts);

  return (
    <View style={styles.options}>
      {poll.options.map((label, i) => {
        if (!showResult) {
          return (
            <Pressable
              key={i}
              disabled={busy}
              onPress={() => onPick(i)}
              accessibilityRole="button"
              accessibilityLabel={`${label}에 투표`}
              style={({ pressed }) => [
                styles.option,
                { borderColor: theme.border, backgroundColor: theme.background },
                pressed && { borderColor: theme.accent, backgroundColor: theme.accentSoft },
                busy && { opacity: 0.5 },
              ]}>
              <ThemedText style={styles.optionText}>{label}</ThemedText>
            </Pressable>
          );
        }
        const p = pct(counts[i], total);
        const mine = myChoice === i;
        const lead = counts[i] === max && max > 0;
        return (
          <View
            key={i}
            accessibilityLabel={`${label} ${p}퍼센트${mine ? ', 내가 고른 것' : ''}`}
            style={[styles.option, styles.result, { borderColor: mine ? theme.accent : theme.border }]}>
            <View
              style={[
                styles.bar,
                { width: `${p}%`, backgroundColor: lead ? theme.accentSoft : theme.backgroundElement },
              ]}
            />
            <View style={styles.resultRow}>
              {mine ? <Icon name="check" size={16} color={theme.accent} strokeWidth={2.6} /> : null}
              <ThemedText
                style={[styles.optionText, styles.flex, (lead || mine) && styles.bold]}
                numberOfLines={2}>
                {label}
              </ThemedText>
              <ThemedText style={[styles.optionText, styles.bold, lead && { color: theme.accent }]}>
                {p}%
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** 홈에 넣는 '이번 주 원주 투표' 칸 */
export function PollHomeCard() {
  const theme = useTheme();
  const router = useRouter();
  const { profile } = useProfile();
  const { poll, tally, myVote, comments, demo } = usePoll(profile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!poll) return null;

  const total = totalVotes(poll, tally);
  const open = isOpen(poll);

  async function pick(i: number) {
    if (!poll) return;
    // 닉네임이 없으면 투표 화면에서 먼저 만들어요 (고른 선택지를 들고 가요)
    if (!profile) return router.push({ pathname: '/poll', params: { pick: String(i) } });
    setBusy(true);
    setError(false);
    try {
      await castVote(poll, i, profile, demo);
    } catch (e) {
      console.warn('투표하지 못했어요.', e);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.card, { borderColor: theme.border }]}>
      <View style={styles.labelRow}>
        <Icon name="vote" size={16} color={theme.accent} strokeWidth={2.2} />
        <ThemedText type="smallBold" themeColor="accent">
          {open ? '이번 주 원주 투표' : '지난 원주 투표 결과'}
        </ThemedText>
      </View>
      <ThemedText style={styles.question}>{poll.question}</ThemedText>
      <PollOptions
        poll={poll}
        tally={tally}
        myChoice={myVote?.choice ?? null}
        onPick={pick}
        busy={busy}
      />
      {error ? (
        <ThemedText type="small" style={{ color: WARN }}>
          투표하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.
        </ThemedText>
      ) : null}
      <Pressable
        onPress={() => router.push('/poll')}
        accessibilityRole="link"
        accessibilityHint="투표 결과와 한줄 의견을 봅니다"
        style={({ pressed }) => [styles.footer, pressed && { opacity: 0.6 }]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
          {total.toLocaleString()}명 참여 · {open ? endsText(poll) : '마감'}
        </ThemedText>
        <Icon name="message-circle" size={15} color={theme.textSecondary} />
        <ThemedText type="smallBold" themeColor="textSecondary">
          한줄 의견 {comments.length}
        </ThemedText>
        <Icon name="chevron-right" size={16} color={theme.textSecondary} />
      </Pressable>
    </View>
  );
}

/** 연령대·성별 고르기 (안 골라도 돼요). 같은 걸 다시 누르면 해제 */
export function AgeGenderPicker({
  age,
  gender,
  onChange,
}: {
  age: AgeGroup;
  gender: Gender;
  onChange: (age: AgeGroup, gender: Gender) => void;
}) {
  return (
    <View style={styles.pickerBlock}>
      <ThemedText type="smallBold">연령대 (선택)</ThemedText>
      <View style={styles.chips}>
        {AGE_GROUPS.map((a) => (
          <Chip
            key={a.id}
            label={a.label}
            on={age === a.id}
            onPress={() => onChange(age === a.id ? '' : a.id, gender)}
          />
        ))}
      </View>
      <ThemedText type="smallBold">성별 (선택)</ThemedText>
      <View style={styles.chips}>
        {GENDERS.map((g) => (
          <Chip
            key={g.id}
            label={g.label}
            on={gender === g.id}
            onPress={() => onChange(age, gender === g.id ? '' : g.id)}
          />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        결과를 연령대·성별로 나눠 보는 데만 써요. 누가 무엇을 골랐는지는 아무도 볼 수 없어요.
      </ThemedText>
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[
        styles.chip,
        on
          ? { backgroundColor: theme.chipSelected, borderColor: theme.chipSelected }
          : { borderColor: theme.border },
      ]}>
      <ThemedText type="smallBold" style={{ color: on ? theme.background : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** 닉네임 만들기 칸. 닉네임을 만든 사람만 투표·의견을 쓸 수 있어요. */
export function NicknameForm({ demo, onDone }: { demo?: boolean; onDone?: (p: Profile) => void }) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [age, setAge] = useState<AgeGroup>('');
  const [gender, setGender] = useState<Gender>('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const problem = checkNickname(name);
    if (problem) return setMsg(problem);
    setBusy(true);
    setMsg(null);
    try {
      if (demo) {
        const p: Profile = { uid: 'me', nickname: name.trim(), age, gender };
        __setDemoProfile(p);
        onDone?.(p);
        return;
      }
      const r = await createNickname(name, age, gender);
      if (r === 'taken') setMsg('이미 누가 쓰고 있는 닉네임이에요. 다른 걸로 해 주세요.');
      else onDone?.({ uid: '', nickname: name.trim(), age, gender });
    } catch (e) {
      console.warn('닉네임을 만들지 못했어요.', e);
      setMsg('만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.nickBox, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={styles.nickTitle}>닉네임을 만들면 투표할 수 있어요</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        이름·전화번호는 받지 않아요. 한줄 의견에 닉네임이 함께 보여요.
      </ThemedText>
      <TextInput
        value={name}
        onChangeText={(t) => {
          setName(t);
          setMsg(null);
        }}
        placeholder="닉네임 (2~10자, 한글·영어·숫자)"
        placeholderTextColor={theme.textSecondary}
        maxLength={10}
        autoCorrect={false}
        autoCapitalize="none"
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
      />
      <AgeGenderPicker
        age={age}
        gender={gender}
        onChange={(a, g) => {
          setAge(a);
          setGender(g);
        }}
      />
      {msg ? (
        <ThemedText type="small" style={{ color: WARN }}>
          {msg}
        </ThemedText>
      ) : null}
      <Pressable
        onPress={submit}
        disabled={busy || name.trim().length === 0}
        accessibilityRole="button"
        style={[
          styles.primary,
          { backgroundColor: theme.accent, opacity: busy || !name.trim() ? 0.4 : 1 },
        ]}>
        <ThemedText type="smallBold" style={styles.primaryText}>
          {busy ? '만드는 중…' : '닉네임 만들기'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** 연령대·성별로 나눠 본 결과 (그 무리에서 GROUP_MIN 명 넘게 투표했을 때만) */
export function GroupResults({ poll, tally }: { poll: Poll; tally: Tally }) {
  const theme = useTheme();
  const [by, setBy] = useState<'age' | 'gender'>('age');
  const groups =
    by === 'age'
      ? AGE_GROUPS.map((a) => ({ key: `a${a.id}`, label: a.label }))
      : GENDERS.map((g) => ({ key: `g${g.id}`, label: g.label }));
  return (
    <View style={styles.groupBlock}>
      <View style={styles.chips}>
        <Chip label="연령대별" on={by === 'age'} onPress={() => setBy('age')} />
        <Chip label="성별" on={by === 'gender'} onPress={() => setBy('gender')} />
      </View>
      {groups.map((g) => {
        const counts = groupCounts(poll, tally, g.key);
        const n = counts.reduce((s, x) => s + x, 0);
        const top = counts.indexOf(Math.max(...counts));
        return (
          <View key={g.key} style={styles.groupRow}>
            <ThemedText type="smallBold" style={styles.groupLabel}>
              {g.label}
            </ThemedText>
            {n < GROUP_MIN ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
                아직 {GROUP_MIN}명이 안 돼서 숨겨 둬요
              </ThemedText>
            ) : (
              <View style={styles.flex}>
                <View style={[styles.stack, { backgroundColor: theme.backgroundElement }]}>
                  {counts.map((c, i) =>
                    c ? (
                      <View
                        key={i}
                        style={{ flex: c, backgroundColor: SHADES[i % SHADES.length] }}
                      />
                    ) : null,
                  )}
                </View>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {poll.options[top]} {pct(counts[top], n)}% · {n}명
                </ThemedText>
              </View>
            )}
          </View>
        );
      })}
      <View style={styles.legend}>
        {poll.options.map((o, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: SHADES[i % SHADES.length] }]} />
            <ThemedText type="small" themeColor="textSecondary">
              {o}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

/** 선택지 색 (연령대·성별 막대에서 선택지 구분용): 원주 초록에서 회색으로 */
const SHADES = ['#0E9F6E', '#7FCFAF', '#B9C0C8', '#E1E4E8'];
export const WARN = '#E5484D';

/** 투표 화면에서 쓰는 훅 묶음 */
export function usePollScreen() {
  const profileState = useProfile();
  const pollState = usePoll(profileState.profile);
  return { ...profileState, ...pollState };
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginTop: Spacing.three,
    padding: Spacing.three + Spacing.one,
    borderRadius: 16,
    borderWidth: 1,
    gap: Spacing.two + 2,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  question: { fontSize: 19, lineHeight: 27, fontWeight: '700' },
  options: { gap: Spacing.two },
  option: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 13,
    overflow: 'hidden',
  },
  optionText: { fontSize: 16, lineHeight: 22 },
  result: { paddingVertical: 0 },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 13 },
  bold: { fontWeight: '700' },
  flex: { flex: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: Spacing.one },
  pickerBlock: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  nickBox: { padding: Spacing.three, borderRadius: 14, gap: Spacing.two + 2 },
  nickTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: 16,
  },
  primary: { borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22 },
  groupBlock: { gap: Spacing.two + 2 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  groupLabel: { width: 64 },
  stack: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
