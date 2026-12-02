import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/list-row';
import { ReportPanel } from '@/components/report-panel';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CoverKind } from '@/components/cover-art';
import type { Business } from '@/types';

/** 업종별 그림 (사진이 없을 때) */
function artFor(b: Business): CoverKind {
  if (b.category === '음식점') return '맛집';
  if (b.category === '카페') return '카페';
  if (b.category === '병원·약국') return '병원·약국';
  return '업체';
}

type Props = {
  item: Business;
  /** 검색어와 맞는 키워드 (진하게 보여줌) */
  matched: Set<string>;
  /** 내 위치에서 거리(km), 모르면 없음 */
  distance?: number;
  /** 지금 검색어 (신고할 때 함께 남김) */
  query: string;
  /** 목록 맨 아래 업체면 구분선을 뺌 */
  last?: boolean;
};

/** 검색 결과 업체 한 곳: 이름, 업종·동네, 소개, 등록 키워드, 연락처 */
export function BusinessCard({ item, matched, distance, query, last }: Props) {
  const theme = useTheme();
  const [reporting, setReporting] = useState(false);
  const where = [
    item.category,
    item.dong !== '원주시' && item.dong,
    distance != null && formatKm(distance),
  ]
    .filter(Boolean)
    .join(' · ');
  // 맞는 키워드를 앞으로, 최대 6개
  const keywords = [...item.keywords]
    .sort((a, b) => Number(matched.has(b)) - Number(matched.has(a)))
    .slice(0, 6);

  return (
    <View>
      <ListRow last={last}>
        <Thumb uri={item.imageUrl} art={artFor(item)} label={item.name} size={64} />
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
          {keywords.length > 0 ? (
            <View style={styles.keywords}>
              {keywords.map((k) => {
                const hit = matched.has(k);
                return (
                  <ThemedText
                    key={k}
                    type={hit ? 'smallBold' : 'small'}
                    style={{ color: hit ? theme.accent : theme.textSecondary }}>
                    #{k}
                  </ThemedText>
                );
              })}
            </View>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {item.address}
          </ThemedText>
          <View style={styles.actions}>
            {item.phone ? (
              <Pressable
                onPress={() => Linking.openURL(`tel:${item.phone}`)}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}에 전화하기`}
                hitSlop={8}>
                <ThemedText type="smallBold" themeColor="accent">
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
                {reporting ? '신고 접기' : '신고'}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </ListRow>
      {reporting ? (
        <ReportPanel target={item} query={query} onClose={() => setReporting(false)} />
      ) : null}
    </View>
  );
}

function formatKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
  },
  name: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  keywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.half,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
});
