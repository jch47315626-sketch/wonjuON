import type { DimensionValue } from 'react-native';

import { PhotoCard } from '@/components/photo-card';
import type { EventItem } from '@/types';
import { formatPeriod } from '@/utils/date';

type Props = {
  item: EventItem;
  dimmed?: boolean;
  width?: DimensionValue;
};

/** 행사 카드: 넓은 사진 위, 제목·기간·장소 아래 */
export function EventCard({ item, dimmed, width }: Props) {
  const free = item.fee?.includes('무료');
  return (
    <PhotoCard
      uri={item.imageUrl}
      cover="행사"
      tag={free ? `${item.category} · 무료` : item.category}
      title={item.title}
      meta={`${formatPeriod(item.startDate, item.endDate)} · ${item.place}`}
      aspect={16 / 9}
      width={width}
      dimmed={dimmed}
    />
  );
}
