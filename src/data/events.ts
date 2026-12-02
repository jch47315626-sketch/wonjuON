import type { EventItem } from '@/types';

import bundled from './events.json';
import { useSummaryDoc } from './summary-doc';

type EventsDoc = { fetchedAt: string; items: EventItem[] };

/**
 * 원주 행사 목록. 매일 새벽 TourAPI·원주시청 문화행사 달력·원주문화재단에서 모아
 * 겹치는 행사를 합친 Firestore 문서 summaries/events 하나를 읽어요.
 */
export function useEvents() {
  const doc = useSummaryDoc<EventsDoc>('events', bundled as EventsDoc);
  return { events: doc.items, fetchedAt: doc.fetchedAt, origin: doc === bundled ? 'bundled' : 'live' };
}
