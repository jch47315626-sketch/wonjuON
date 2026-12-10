import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { SearchBox } from '@/components/search-box';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  fetchArrivals,
  hasLiveArrivals,
  kakaoStopUrl,
  useBusStops,
  WONJU_BUS_ROUTES_URL,
  WONJU_BUS_TIMETABLE_URL,
  type Arrival,
  type BusStop,
} from '@/data/bus';
import { useHere } from '@/hooks/use-here';
import { useTheme } from '@/hooks/use-theme';
import { distanceKm, normalize } from '@/utils/business-search';

/** 내 근처에서 보여 줄 정류장 수 */
const NEAR = 8;
/** 이름으로 찾을 때 보여 줄 수 */
const FOUND = 20;

/** 버스: 내 근처 정류장 → 누르면 곧 오는 버스. 노선·시간표는 원주시 교통정보센터로 */
export default function BusScreen() {
  const theme = useTheme();
  const { stops, cityCode, source } = useBusStops();
  const { here, status, ask } = useHere();
  const [query, setQuery] = useState('');
  const q = normalize(query.trim());

  const shown = useMemo(() => {
    if (q) return stops.filter((s) => normalize(s.name).includes(q)).slice(0, FOUND);
    if (!here) return [];
    return stops
      .map((s) => ({ s, km: distanceKm(here, s) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, NEAR)
      .map((x) => x.s);
  }, [stops, here, q]);

  return (
    <Screen title="버스" subtitle="원주 시내버스 정류장·곧 오는 버스">
      {stops.length > 0 ? (
        <>
          <SearchBox
            value={query}
            onChangeText={setQuery}
            placeholder="정류장 이름 (예: 원주역, 시청)"
            accessibilityLabel="버스 정류장 찾기"
          />
          {!q && !here ? (
            <Pressable
              onPress={ask}
              accessibilityRole="button"
              style={[styles.locate, { backgroundColor: theme.backgroundSelected }]}>
              <Icon name="map-pin" size={18} color={theme.accent} />
              <ThemedText type="smallBold" themeColor="accent" style={styles.flex}>
                {status === 'asking'
                  ? '위치를 확인하는 중…'
                  : status === 'denied'
                    ? '위치 권한이 없어요. 위에서 정류장 이름으로 찾아 주세요.'
                    : '내 근처 정류장 보기'}
              </ThemedText>
            </Pressable>
          ) : null}
          {shown.length > 0 ? (
            <>
              <SectionTitle title={q ? `‘${query.trim()}’ 정류장` : '내 근처 정류장'} />
              {shown.map((s, i) => (
                <StopRow
                  key={s.id}
                  stop={s}
                  cityCode={cityCode}
                  km={here && !q ? distanceKm(here, s) : undefined}
                  last={i === shown.length - 1}
                />
              ))}
            </>
          ) : q ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
              ‘{query.trim()}’ 이름의 정류장이 없어요. 다른 말로 찾아보세요.
            </ThemedText>
          ) : null}
          <SectionGap />
        </>
      ) : null}

      <SectionTitle title="노선·시간표" />
      <LinkRow label="원주 시내버스 노선 (원주시 교통정보센터)" url={WONJU_BUS_ROUTES_URL} />
      <LinkRow label="시내버스 시간표" url={WONJU_BUS_TIMETABLE_URL} last />
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
        {stops.length > 0
          ? `정류장 출처: ${source}. ${hasLiveArrivals ? '도착 시간은 버스 회사 사정으로 조금 다를 수 있어요.' : '정류장을 누르면 카카오맵에서 도착 시간을 볼 수 있어요.'}`
          : '정류장 목록을 받으면 내 근처 정류장과 곧 오는 버스를 여기서 바로 보여 드려요.'}
      </ThemedText>
    </Screen>
  );
}

/** 정류장 한 줄. 누르면 곧 오는 버스를 펼쳐요 (키가 없으면 카카오맵으로) */
function StopRow({
  stop,
  cityCode,
  km,
  last,
}: {
  stop: BusStop;
  cityCode: string;
  km?: number;
  last?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [arrivals, setArrivals] = useState<Arrival[]>([]);

  const load = async () => {
    setState('loading');
    try {
      setArrivals(await fetchArrivals(cityCode, stop.id));
      setState('ok');
    } catch {
      setState('error');
    }
  };

  const onPress = () => {
    if (!hasLiveArrivals) {
      WebBrowser.openBrowserAsync(kakaoStopUrl(stop.name));
      return;
    }
    const next = !open;
    setOpen(next);
    if (next) load();
  };

  return (
    <>
      <ListRow onPress={onPress} last={last && !open}>
        <View style={[styles.circle, { backgroundColor: theme.backgroundElement }]}>
          <Icon name="bus" size={18} color={theme.text} />
        </View>
        <View style={styles.flex}>
          <ThemedText numberOfLines={1}>{stop.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[stop.no ? `${stop.no}번 정류장` : null, km != null ? distanceLabel(km) : null]
              .filter(Boolean)
              .join(' · ')}
          </ThemedText>
        </View>
        <View style={open ? styles.down : undefined}>
          <Icon name="chevron-right" size={18} color={theme.textSecondary} />
        </View>
      </ListRow>
      {open ? (
        <View style={[styles.arrivals, { backgroundColor: theme.backgroundElement }]}>
          {state === 'loading' ? (
            <ActivityIndicator color={theme.accent} />
          ) : state === 'error' ? (
            <ThemedText type="small" themeColor="textSecondary">
              도착 정보를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.
            </ThemedText>
          ) : arrivals.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              지금 이 정류장으로 오는 버스 정보가 없어요.
            </ThemedText>
          ) : (
            arrivals.slice(0, 8).map((a, i) => (
              <View key={`${a.route}-${i}`} style={styles.arrival}>
                <ThemedText type="smallBold" style={styles.route}>
                  {a.route}
                </ThemedText>
                <ThemedText style={[styles.flex, { color: theme.accent }]}>
                  {minutesLabel(a.seconds)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {a.stopsLeft > 0 ? `${a.stopsLeft}정류장 전` : '곧 도착'}
                </ThemedText>
              </View>
            ))
          )}
          <Pressable onPress={load} accessibilityRole="button" hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              새로고침
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

function LinkRow({ label, url, last }: { label: string; url: string; last?: boolean }) {
  const theme = useTheme();
  return (
    <ListRow onPress={() => WebBrowser.openBrowserAsync(url)} role="link" last={last}>
      <ThemedText style={styles.flex}>{label}</ThemedText>
      <Icon name="chevron-right" size={18} color={theme.textSecondary} />
    </ListRow>
  );
}

const distanceLabel = (km: number) =>
  km < 1 ? `${Math.round((km * 1000) / 10) * 10}m` : `${km.toFixed(1)}km`;

const minutesLabel = (sec: number) => {
  const m = Math.round(sec / 60);
  return m <= 1 ? '곧 도착' : `${m}분 뒤`;
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  locate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three + Spacing.one,
    marginTop: Spacing.two,
    padding: Spacing.three,
    borderRadius: 10,
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  down: {
    transform: [{ rotate: '90deg' }],
  },
  arrivals: {
    marginHorizontal: Spacing.three + Spacing.one,
    marginBottom: Spacing.two,
    padding: Spacing.three,
    borderRadius: 10,
    gap: Spacing.two,
  },
  arrival: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  route: {
    minWidth: 48,
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.two,
  },
});
