import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ReportPanel } from '@/components/report-panel';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Business } from '@/types';

type Props = {
  item: Business;
  /** 검색어와 맞는 키워드 (진하게 보여줌) */
  matched: Set<string>;
  /** 내 위치에서 거리(km), 모르면 없음 */
  distance?: number;
  /** 지금 검색어 (신고할 때 함께 남김) */
  query: string;
};

/** 검색 결과 업체 한 곳: 이름, 업종·동네, 소개, 등록 키워드, 연락처 */
export function BusinessCard({ item, matched, distance, query }: Props) {
  const theme = useTheme();
  const [reporting, setReporting] = useState(false);
  const where = [item.category, item.dong !== '원주시' && item.dong, distance != null && formatKm(distance)]
    .filter(Boolean)
    .join(' · ');
  // 맞는 키워드를 앞으로, 최대 6개
  const keywords = [...item.keywords]
    .sort((a, b) => Number(matched.has(b)) - Number(matched.has(a)))
    .slice(0, 6);

  return (
    <Card>
      <View style={styles.row}>
        {item.imageUrl ? (
          <Image source={item.imageUrl} style={styles.thumb} contentFit="cover" accessibilityLabel={`${item.name} 사진`} />
        ) : null}
        <View style={styles.body}>
          <ThemedText type="small" themeColor="textSecondary">
            {where}
          </ThemedText>
          <ThemedText style={styles.name}>{item.name}</ThemedText>
          {item.intro ? (
            <ThemedText type="small" numberOfLines={2}>
              {item.intro}
            </ThemedText>
          ) : null}
        </View>
      </View>

      {keywords.length > 0 ? (
        <View style={styles.keywords}>
          {keywords.map((k) => {
            const hit = matched.has(k);
            return (
              <View
                key={k}
                style={[
                  styles.keyword,
                  { backgroundColor: hit ? theme.backgroundSelected : theme.background },
                ]}>
                <ThemedText
                  type={hit ? 'smallBold' : 'small'}
                  style={[styles.keywordText, { color: hit ? theme.accentText : theme.textSecondary }]}>
                  #{k}
                </ThemedText>
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.address} numberOfLines={1}>
          {item.address}
        </ThemedText>
        {item.phone ? (
          <Pressable
            onPress={() => Linking.openURL(`tel:${item.phone}`)}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}에 전화하기`}
            hitSlop={8}>
            <ThemedText type="smallBold" themeColor="accentText">
              전화하기
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => setReporting((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name} 신고하기`}
          hitSlop={8}>
          <ThemedText type="small" themeColor="textSecondary">
            신고
          </ThemedText>
        </Pressable>
      </View>
      {reporting ? <ReportPanel business={item} query={query} onClose={() => setReporting(false)} /> : null}
    </Card>
  );
}

function formatKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    paddingBottom: Spacing.two,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: Radius.icon,
  },
  body: {
    flex: 1,
    gap: Spacing.half,
  },
  name: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
  },
  keywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  keyword: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.chip,
  },
  keywordText: {
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
    borderTopWidth: 1,
  },
  address: {
    flex: 1,
  },
});
