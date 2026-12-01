import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppFont } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<TextInputProps, 'onChangeText' | 'value'> & {
  value: string;
  onChangeText: (v: string) => void;
};

/** 돋보기 + 글 입력 + 지우기(✕) 검색창 */
export function SearchBox({ value, onChangeText, ...rest }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
      <ThemedText style={styles.icon}>🔍</ThemedText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={theme.textSecondary}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { color: theme.text }]}
        {...rest}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="검색어 지우기" hitSlop={8}>
          <ThemedText themeColor="textSecondary">✕</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.chip,
    borderWidth: 2,
    minHeight: 52,
  },
  icon: {
    fontSize: 18,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: AppFont.regular,
    paddingVertical: Spacing.two + Spacing.half,
    // 웹에서 글 입력칸에 생기는 검은 테두리 없앰 (바깥 둥근 칸이 테두리 역할)
    ...Platform.select({ web: { outlineWidth: 0 } }),
  },
});
