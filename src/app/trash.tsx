import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet, View } from 'react-native';

import { call } from '@/components/action-buttons';
import { ChipRow } from '@/components/chip-row';
import { Icon } from '@/components/icon';
import { ListRow } from '@/components/list-row';
import { Screen, SectionGap, SectionTitle } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { settingsStore, useSettings } from '@/data/settings';
import { useTheme } from '@/hooks/use-theme';
import {
  BIG_WASTE_URL,
  RECYCLE_ALL,
  TRASH_AREA_HELP,
  TRASH_AREAS,
  TRASH_CALLS,
  TRASH_GUIDE_URL,
  weekPlan,
} from '@/utils/trash';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const WARN = '#E5484D';

/** 쓰레기 품목별로 어떻게 내놓는지 (원주시청 폐기물 배출요령을 짧게) */
const HOW_TO: { title: string; lines: string[] }[] = [
  {
    title: '일반 쓰레기',
    lines: ['종량제봉투에 담아 묶어서 집 앞에', '깨진 유리·도자기·사기그릇은 특수 마대(PP마대)에'],
  },
  {
    title: '음식물',
    lines: [
      '주택·작은 가게: 음식물 봉투나 전용 통 + 납부필증(봉투 파는 곳에서 사요)',
      '아파트: 단지 안 음식물 종량기(RFID)에',
      '물기를 꼭 짜고, 김치·된장처럼 짠 건 헹궈서',
    ],
  },
  {
    title: '음식물에 넣으면 안 되는 것 → 일반 쓰레기',
    lines: [
      '뼈, 조개·게 껍데기, 달걀 껍데기',
      '복숭아·감 씨, 땅콩·호두 껍데기',
      '파·미나리 뿌리, 옥수수 껍질·속대, 고추씨·고추대',
      '녹차·한약 찌꺼기',
    ],
  },
  {
    title: '재활용',
    lines: [
      '투명한 비닐봉투에 요일별 품목만 담아서',
      '투명 페트병은 라벨 떼고 눌러서 따로 담기',
      '비닐은 비닐만 투명 봉투에',
      '씻어도 기름이 남은 용기, 영수증·택배전표, 과일망은 일반 쓰레기',
    ],
  },
  {
    title: '부탄가스·살충제 통',
    lines: ['바람 잘 통하는 곳에서 거꾸로 눌러 다 비운 뒤', '송곳·망치 말고 가스 제거기로'],
  },
];

/** 쓰레기 버리는 날·방법: 우리 구역의 이번 주 표, 품목별 방법, 대형폐기물, 문의 전화 */
export default function TrashScreen() {
  const theme = useTheme();
  const { trashArea } = useSettings();
  const area = trashArea ?? '동지역';
  const plan = weekPlan(area);

  return (
    <Screen title="쓰레기 버리는 날" subtitle="원주시 배출 요일·방법 (원주시청 안내)">
      <SectionTitle title="우리 집 구역" />
      <ChipRow
        options={TRASH_AREAS}
        value={area}
        onChange={(v) => settingsStore.set((s) => ({ ...s, trashArea: v }))}
      />
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
        {TRASH_AREA_HELP[area]}
      </ThemedText>

      <SectionGap />
      <SectionTitle title="이번 주, 밤에 내놓는 것" />
      {plan.map((d, i) => (
        <ListRow key={d.iso} last={i === plan.length - 1}>
          <ThemedText type="smallBold" style={[styles.day, i === 0 && { color: theme.accent }]}>
            {i === 0 ? '오늘' : i === 1 ? '내일' : `${d.date.getDate()}일`}
            {'\n'}
            <ThemedText type="small" themeColor="textSecondary">
              {WEEKDAYS[d.date.getDay()]}요일
            </ThemedText>
          </ThemedText>
          <View style={styles.flex}>
            {d.ok ? (
              <>
                <ThemedText>일반 · 음식물</ThemedText>
                <ThemedText type="small" themeColor={d.recycle ? 'text' : 'textSecondary'}>
                  {d.recycle
                    ? `재활용: ${d.recycle === RECYCLE_ALL ? '전부' : d.recycle}`
                    : '재활용은 쉬는 날'}
                </ThemedText>
              </>
            ) : (
              <ThemedText style={{ color: WARN }}>
                내놓지 마세요 ({d.date.getDay() === 6 ? '일요일' : '공휴일'} 수거 없음)
              </ThemedText>
            )}
          </View>
        </ListRow>
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
        해가 진 뒤(저녁 7시쯤)부터 다음 날 새벽 6시까지 집(가게) 앞에 내놓아요. 평일 낮과 토요일
        아침 6시~일요일 해 질 때까지는 내놓으면 안 돼요.
      </ThemedText>

      <SectionGap />
      <SectionTitle title="이렇게 버려요" />
      {HOW_TO.map((h) => (
        <View key={h.title} style={styles.block}>
          <ThemedText type="smallBold">{h.title}</ThemedText>
          {h.lines.map((l) => (
            <ThemedText key={l} type="small" themeColor="textSecondary">
              · {l}
            </ThemedText>
          ))}
        </View>
      ))}

      <SectionGap />
      <SectionTitle title="가구·가전처럼 큰 것" />
      <View style={styles.block}>
        <ThemedText type="small" themeColor="textSecondary">
          침대·책상처럼 봉투에 안 들어가는 건 먼저 신청하고 수수료를 낸 뒤, 수거 날 납부필증을 붙여
          대문 앞에 내놓아요. 냉장고·TV·에어컨 같은 큰 가전은 무료로 가져가요.
        </ThemedText>
      </View>
      <LinkRow
        icon="trash-2"
        label="대형폐기물 인터넷 신청"
        onPress={() => WebBrowser.openBrowserAsync(BIG_WASTE_URL)}
      />

      <SectionGap />
      <SectionTitle title="물어볼 곳" />
      {TRASH_CALLS.map((c, i) => (
        <ListRow key={c.tel} onPress={() => call(c.tel)} last={i === TRASH_CALLS.length - 1}>
          <ThemedText style={styles.flex}>{c.label}</ThemedText>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            {c.tel}
          </ThemedText>
          <Icon name="phone" size={16} color={theme.accent} />
        </ListRow>
      ))}
      <Pressable
        onPress={() => WebBrowser.openBrowserAsync(TRASH_GUIDE_URL)}
        accessibilityRole="link"
        style={styles.source}>
        <ThemedText type="small" themeColor="textSecondary">
          출처: 원주시청 폐기물 배출요령 (자원순환과). 명절 연휴는 시청 공지를 확인하세요. ›
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

function LinkRow({
  icon,
  label,
  onPress,
}: {
  icon: 'trash-2';
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <ListRow onPress={onPress} role="link" last>
      <Icon name={icon} size={18} color={theme.text} />
      <ThemedText style={styles.flex}>{label}</ThemedText>
      <Icon name="chevron-right" size={18} color={theme.textSecondary} />
    </ListRow>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    gap: 2,
  },
  day: {
    width: 56,
  },
  note: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.two,
  },
  block: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.two,
    gap: 3,
  },
  source: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingVertical: Spacing.three,
  },
});
