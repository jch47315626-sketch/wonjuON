import * as WebBrowser from 'expo-web-browser';
import type { DimensionValue } from 'react-native';

import { PhotoCard } from '@/components/photo-card';
import type { Notice } from '@/types';
import { formatDay } from '@/utils/date';

/** 출처 이름. 당근 글은 board 앞에 '당근·'이 붙어 있어서 따로 표시합니다. */
const SOURCE_LABEL: Record<string, string> = { daangn: '당근 모임' };

/**
 * 소식 카드: 사진(있으면 사진, 없으면 분류 그림) 위, 제목 아래.
 * 누르면 원문(원주시청 홈페이지 또는 당근 모임 글)을 엽니다.
 */
export function NoticeCard({ item, width }: { item: Notice; width?: DimensionValue }) {
  const boardName = item.board.replace(/^당근·/, '');
  const sourceLabel = SOURCE_LABEL[item.source];
  const meta = `${
    item.source === 'daangn' ? `${sourceLabel} ${boardName}` : (item.dept ?? boardName)
  } · ${formatDay(item.date)}`;

  return (
    <PhotoCard
      uri={item.imageUrl}
      cover={item.topic}
      tag={item.source === 'daangn' ? '당근' : item.topic}
      title={item.title}
      meta={meta}
      titleLines={2}
      width={width}
      onPress={() => WebBrowser.openBrowserAsync(item.url)}
      accessibilityHint={
        item.source === 'daangn' ? '당근 모임의 원문을 엽니다' : '원주시청 홈페이지의 원문을 엽니다'
      }
    />
  );
}
