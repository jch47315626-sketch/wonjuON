import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Empty } from '@/components/home-sections';
import { Icon } from '@/components/icon';
import {
  AgeGenderPicker,
  GroupResults,
  NicknameForm,
  PollOptions,
  WARN,
  usePollScreen,
} from '@/components/poll';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  COMMENT_MAX,
  COMMENT_REPORT_REASONS,
  castVote,
  deleteMyComment,
  endsText,
  isOpen,
  postComment,
  reportComment,
  totalVotes,
  type CommentReportReason,
  type PollComment,
} from '@/data/polls';
import { AGE_GROUPS, GENDERS, updateAgeGender, type AgeGroup, type Gender } from '@/data/profile';
import { useTheme } from '@/hooks/use-theme';
import { hasBadWord } from '@/utils/bad-words';

/**
 * 이번 주 원주 투표: 질문, 결과 막대, 연령대·성별 결과, 한줄 의견.
 * 닉네임을 만든 사람만 투표할 수 있고, 투표한 사람만 한줄 의견을 남길 수 있어요.
 */
export default function PollScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ pick?: string }>();
  const { profile, loading: profileLoading, poll, tally, myVote, comments, demo, loading } =
    usePollScreen();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 닉네임이 없을 때 누른 선택지: 닉네임을 만들면 바로 그걸로 투표해요
  const [pending, setPending] = useState<number | null>(
    params.pick !== undefined ? Number(params.pick) : null,
  );
  const [editInfo, setEditInfo] = useState(false);

  async function vote(i: number) {
    if (!poll || !profile) return setPending(i);
    setBusy(true);
    setError(null);
    try {
      await castVote(poll, i, profile, demo);
    } catch (e) {
      console.warn('투표하지 못했어요.', e);
      setError('투표하지 못했어요. 이미 투표했거나 인터넷 연결이 끊겼어요.');
    } finally {
      setBusy(false);
    }
  }

  // 닉네임을 막 만들었고 골라 둔 게 있으면 투표
  const voted = useRef(false);
  useEffect(() => {
    if (profile && pending !== null && poll && !myVote && !voted.current && isOpen(poll)) {
      voted.current = true;
      setPending(null);
      vote(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, pending, poll, myVote]);

  if (!poll) {
    return (
      <Screen title="원주 투표">
        <Empty text={loading ? '불러오는 중…' : '지금은 진행 중인 투표가 없어요. 곧 새 질문이 올라와요.'} />
      </Screen>
    );
  }

  const open = isOpen(poll);
  const total = totalVotes(poll, tally);
  const myChoice = myVote?.choice ?? null;
  const showResult = myChoice !== null || !open;
  const needNick = !profile && !profileLoading && open && (pending !== null || myChoice === null);
  const mine = profile ? comments.find((c) => c.uid === profile.uid) : undefined;
  const others = comments.filter((c) => c.uid !== profile?.uid);

  return (
    <Screen title="원주 투표" subtitle={open ? `${endsText(poll)} · 매주 새 질문` : '마감된 투표'}>
      <View style={styles.block}>
        <ThemedText style={styles.question}>{poll.question}</ThemedText>
        {poll.note ? (
          <ThemedText type="small" themeColor="textSecondary">
            {poll.note}
          </ThemedText>
        ) : null}
        <PollOptions
          poll={poll}
          tally={tally}
          myChoice={myChoice}
          onPick={(i) => (profile ? vote(i) : setPending(i))}
          busy={busy}
        />
        {pending !== null && !profile ? (
          <ThemedText type="small" themeColor="accent">
            ‘{poll.options[pending]}’를 골랐어요. 아래에서 닉네임을 만들면 바로 투표돼요.
          </ThemedText>
        ) : null}
        {error ? (
          <ThemedText type="small" style={{ color: WARN }}>
            {error}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {total.toLocaleString()}명 참여 · 한 사람 한 표{showResult ? '' : ' · 투표하면 결과가 보여요'}
        </ThemedText>
        {needNick ? <NicknameForm demo={demo} /> : null}
        {profile ? (
          <View style={[styles.me, { borderColor: theme.border }]}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
              {profile.nickname}
              {profile.age ? ` · ${AGE_GROUPS.find((a) => a.id === profile.age)?.label}` : ''}
              {profile.gender ? ` · ${GENDERS.find((g) => g.id === profile.gender)?.label}` : ''}
            </ThemedText>
            <Pressable onPress={() => setEditInfo((v) => !v)} accessibilityRole="button" hitSlop={8}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {editInfo ? '닫기' : '연령대·성별 바꾸기'}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
        {profile && editInfo ? (
          <EditInfo
            age={profile.age}
            gender={profile.gender}
            demo={demo}
            onDone={() => setEditInfo(false)}
          />
        ) : null}
      </View>

      {showResult && total > 0 ? (
        <>
          <SectionGap />
          <SectionTitle title="연령대·성별로 보기" />
          <View style={styles.block}>
            <GroupResults poll={poll} tally={tally} />
          </View>
        </>
      ) : null}

      <SectionGap />
      <SectionTitle title={`한줄 의견 ${comments.length}`} />
      <View style={styles.block}>
        {open && profile && myChoice !== null && !mine ? (
          <CommentInput
            onSend={(t) => postComment(poll, t, profile, myChoice, demo)}
          />
        ) : null}
        {open && myChoice === null ? (
          <ThemedText type="small" themeColor="textSecondary">
            투표한 사람만 한줄 의견을 남길 수 있어요.
          </ThemedText>
        ) : null}
        {mine && profile ? (
          <CommentRow
            c={mine}
            label={poll.options[mine.choice]}
            onDelete={() => deleteMyComment(poll, profile, demo)}
          />
        ) : null}
        {others.length === 0 && !mine ? (
          <ThemedText type="small" themeColor="textSecondary">
            아직 의견이 없어요. 첫 의견을 남겨 주세요.
          </ThemedText>
        ) : null}
        {others.map((c) => (
          <CommentRow
            key={c.uid}
            c={c}
            label={poll.options[c.choice]}
            onReport={
              profile ? (reason) => reportComment(poll, c.uid, reason, profile, demo) : undefined
            }
          />
        ))}
        <ThemedText type="small" themeColor="textSecondary" style={styles.rules}>
          욕설은 자동으로 걸러요. 신고된 의견은 바로 숨기고, 운영자가 매일 아침 확인해요.
        </ThemedText>
      </View>
    </Screen>
  );
}

function EditInfo({
  age: age0,
  gender: gender0,
  demo,
  onDone,
}: {
  age: AgeGroup;
  gender: Gender;
  demo: boolean;
  onDone: () => void;
}) {
  const theme = useTheme();
  const [age, setAge] = useState(age0);
  const [gender, setGender] = useState(gender0);
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.editBox, { backgroundColor: theme.backgroundElement }]}>
      <AgeGenderPicker
        age={age}
        gender={gender}
        onChange={(a, g) => {
          setAge(a);
          setGender(g);
        }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        이미 한 투표는 그대로 두고, 다음 투표부터 바뀌어요.
      </ThemedText>
      {failed ? (
        <ThemedText type="small" style={{ color: WARN }}>
          저장하지 못했어요. 다시 눌러 주세요.
        </ThemedText>
      ) : null}
      <Pressable
        onPress={async () => {
          try {
            if (!demo) await updateAgeGender(age, gender);
            onDone();
          } catch (e) {
            console.warn('연령대·성별을 저장하지 못했어요.', e);
            setFailed(true);
          }
        }}
        accessibilityRole="button"
        style={[styles.send, { backgroundColor: theme.accent }]}>
        <ThemedText type="smallBold" style={styles.sendText}>
          저장
        </ThemedText>
      </Pressable>
    </View>
  );
}

function CommentInput({ onSend }: { onSend: (text: string) => Promise<void> }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const t = text.trim();

  async function send() {
    if (!t) return;
    if (hasBadWord(t)) return setMsg('욕설이나 비하하는 말은 쓸 수 없어요. 고쳐서 다시 올려 주세요.');
    setBusy(true);
    setMsg(null);
    try {
      await onSend(t);
      setText('');
    } catch (e) {
      console.warn('의견을 올리지 못했어요.', e);
      setMsg('올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.inputBlock}>
      <View style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={(v) => {
            setText(v);
            setMsg(null);
          }}
          placeholder="한줄 의견 (50자까지)"
          placeholderTextColor={theme.textSecondary}
          maxLength={COMMENT_MAX}
          returnKeyType="send"
          onSubmitEditing={send}
          style={[
            styles.input,
            { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundElement },
          ]}
        />
        <Pressable
          onPress={send}
          disabled={!t || busy}
          accessibilityRole="button"
          style={[styles.send, { backgroundColor: theme.accent, opacity: !t || busy ? 0.4 : 1 }]}>
          <ThemedText type="smallBold" style={styles.sendText}>
            올리기
          </ThemedText>
        </Pressable>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.counter}>
        {t.length}/{COMMENT_MAX} · 한 사람 하나만 남길 수 있어요
      </ThemedText>
      {msg ? (
        <ThemedText type="small" style={{ color: WARN }}>
          {msg}
        </ThemedText>
      ) : null}
    </View>
  );
}

function CommentRow({
  c,
  label,
  onDelete,
  onReport,
}: {
  c: PollComment;
  label?: string;
  onDelete?: () => Promise<void>;
  onReport?: (reason: CommentReportReason) => Promise<void>;
}) {
  const theme = useTheme();
  const [reporting, setReporting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run(fn: () => Promise<void>) {
    setFailed(false);
    try {
      await fn();
    } catch (e) {
      console.warn(e);
      setFailed(true);
    }
  }

  return (
    <View style={[styles.comment, { borderBottomColor: theme.border }]}>
      <View style={styles.commentHead}>
        <ThemedText type="smallBold">{c.nickname}</ThemedText>
        {label ? (
          <View style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
            <ThemedText type="small" themeColor="accent" style={styles.tagText}>
              {label}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
          {c.createdAt ? ago(c.createdAt) : '방금'}
        </ThemedText>
        {onDelete ? (
          <Pressable onPress={() => run(onDelete)} accessibilityRole="button" hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              지우기
            </ThemedText>
          </Pressable>
        ) : null}
        {onReport ? (
          <Pressable
            onPress={() => setReporting((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel="이 의견 신고"
            hitSlop={8}>
            <Icon name="flag" size={15} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      <ThemedText style={styles.commentText}>{c.text}</ThemedText>
      {reporting && onReport ? (
        <View style={[styles.reportBox, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold">어떤 점이 문제인가요? 누르면 바로 숨겨요.</ThemedText>
          {COMMENT_REPORT_REASONS.map((r) => (
            <Pressable
              key={r.code}
              onPress={() => run(() => onReport(r.code))}
              accessibilityRole="button"
              style={({ pressed }) => [styles.reportOption, pressed && { opacity: 0.6 }]}>
              <ThemedText type="small">{r.label}</ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      {failed ? (
        <ThemedText type="small" style={{ color: WARN }}>
          처리하지 못했어요. 이미 신고했거나 인터넷 연결이 끊겼어요.
        </ThemedText>
      ) : null}
    </View>
  );
}

function ago(d: Date): string {
  const m = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

const styles = StyleSheet.create({
  block: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  question: { fontSize: 22, lineHeight: 31, fontWeight: '700' },
  flex: { flex: 1 },
  me: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderTopWidth: 1,
    paddingTop: Spacing.three,
  },
  editBox: { padding: Spacing.three, borderRadius: 14, gap: Spacing.two + 2 },
  inputBlock: { gap: Spacing.one },
  inputRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: 11,
    fontSize: 16,
  },
  send: { flexShrink: 0, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: 12, alignItems: 'center' },
  sendText: { color: '#FFFFFF' },
  counter: { fontSize: 12 },
  comment: { gap: Spacing.one, paddingBottom: Spacing.three, borderBottomWidth: StyleSheet.hairlineWidth },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  tagText: { fontSize: 12, lineHeight: 18 },
  commentText: { fontSize: 16, lineHeight: 23 },
  reportBox: { padding: Spacing.three, borderRadius: 12, gap: Spacing.one, marginTop: Spacing.one },
  reportOption: { paddingVertical: 6 },
  rules: { fontSize: 12, marginTop: Spacing.one },
});
