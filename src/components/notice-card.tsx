import * as WebBrowser from 'expo-web-browser';
import type { DimensionValue } from 'react-native';

import { PhotoCard } from '@/components/photo-card';
import type { Notice } from '@/types';
import { formatDay } from '@/utils/date';

/** 시청 소식 카드: 분류 그림 위, 제목 아래. 누르면 원주시청 원문을 엶. */
export function NoticeCard({ item, width }: { item: Notice; width?: DimensionValue }) {
  return (
    <PhotoCard
      cover={item.topic}
      tag={item.topic}
      title={item.title}
      meta={`${item.dept ?? item.board} · ${formatDay(item.date)}`}
      titleLines={3}
      width={width}
      onPress={() => WebBrowser.openBrowserAsync(item.url)}
      accessibilityHint="원주시청 홈페이지의 원문을 엽니다"
    />
  );
}
