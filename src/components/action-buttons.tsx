import { Linking, Pressable, Share, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { toggleSaved, useIsSaved, type SavedItem } from '@/data/saved';
import { useTheme } from '@/hooks/use-theme';

type SaveEntry = Omit<SavedItem, 'savedAt'>;

/** 카톡·문자로 보내기. 메시지 맨 끝에 "원주ON에서 봤어요"를 붙여요. */
export function shareText(lines: (string | undefined)[]) {
  const message = [...lines.filter(Boolean), '', '원주ON에서 봤어요'].join('\n');
  Share.share({ message }).catch(() => {});
}

/** 전화 걸기 (번호의 숫자·하이픈만 남김) */
export function call(phone: string) {
  Linking.openURL(`tel:${phone.replace(/[^0-9-]/g, '')}`).catch(() => {});
}

/** 상세 화면 아래쪽에 나란히 두는 큰 버튼 줄: 저장 · 공유 · (전화하기) */
export function ActionBar({
  save,
  share,
  phone,
}: {
  save?: SaveEntry;
  share?: (string | undefined)[];
  phone?: string;
}) {
  return (
    <View style={styles.bar}>
      {save ? <SaveButton entry={save} /> : null}
      {share ? (
        <SmallButton icon="share-2" label="보내기" onPress={() => shareText(share)} />
      ) : null}
      {phone ? <CallButton phone={phone} /> : null}
    </View>
  );
}

export function SaveButton({ entry }: { entry: SaveEntry }) {
  const saved = useIsSaved(entry.kind, entry.id);
  return (
    <SmallButton
      icon="bookmark"
      label={saved ? '저장됨' : '저장'}
      active={saved}
      onPress={() => toggleSaved(entry)}
    />
  );
}

/** 목록 줄 오른쪽에 두는 작은 저장 아이콘 */
export function SaveIcon({ entry }: { entry: SaveEntry }) {
  const theme = useTheme();
  const saved = useIsSaved(entry.kind, entry.id);
  return (
    <Pressable
      onPress={() => toggleSaved(entry)}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={saved ? '저장 취소' : '저장하기'}
      accessibilityState={{ selected: saved }}
      style={({ pressed }) => pressed && styles.pressed}>
      <Icon
        name="bookmark"
        size={22}
        color={saved ? theme.accent : theme.tabInactive}
        strokeWidth={saved ? 2.4 : 1.8}
      />
    </Pressable>
  );
}

function SmallButton({
  icon,
  label,
  onPress,
  active,
}: {
  icon: 'bookmark' | 'share-2';
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  const theme = useTheme();
  const color = active ? theme.accent : theme.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [
        styles.small,
        { borderColor: active ? theme.accent : theme.border },
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      <Icon name={icon} size={20} color={color} strokeWidth={active ? 2.4 : 1.8} />
      <ThemedText type="smallBold" style={{ color }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** 큰 초록 '전화하기' 버튼 */
export function CallButton({ phone, label = '전화하기' }: { phone: string; label?: string }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => call(phone)}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${phone}`}
      style={({ pressed }) => [
        styles.call,
        { backgroundColor: theme.accent },
        pressed && { opacity: 0.85 },
      ]}>
      <Icon name="phone" size={20} color="#FFFFFF" strokeWidth={2.2} />
      <ThemedText type="smallBold" style={styles.callText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  small: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
  },
  call: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 52,
    borderRadius: 12,
  },
  callText: {
    color: '#FFFFFF',
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
