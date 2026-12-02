import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

/** 공공누리 유형 → 쉬운 말 */
const LICENSE: Record<string, string> = {
  Type1: '공공누리 제1유형',
  Type3: '공공누리 제3유형',
};

/** 사진 아래 줄에 쓰는 출처 문구. 예: "사진 한국관광공사 (공공누리 제3유형)" */
export function photoCreditText(source: string, license?: string) {
  const who = source.replace(/\s*TourAPI$/, '');
  const lic = license ? (LICENSE[license] ?? license) : undefined;
  return lic ? `사진 ${who} (${lic})` : `사진 ${who}`;
}

/** 사진 오른쪽 아래에 얹는 작은 출처 꼬리표 (부모가 position 기준이 돼야 해요) */
export function PhotoCredit({ source, license }: { source: string; license?: string }) {
  return (
    <View style={styles.box} pointerEvents="none">
      <ThemedText style={styles.text}>{photoCreditText(source, license)}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 16,
  },
});
