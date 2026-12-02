import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CallButton } from '@/components/action-buttons';
import { ChipRow } from '@/components/chip-row';
import { Icon } from '@/components/icon';
import { Screen, SectionGap } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Thumb } from '@/components/thumb';
import { Spacing } from '@/constants/theme';
import {
  closingSoon,
  DEPT_CHOICES,
  formatHours,
  hasDept,
  isOpenNow,
  todayHours,
  useMedical,
  type DeptChoice,
  type MedicalPlace,
} from '@/data/medical';
import { clinicIdsWith, useClinicPrograms } from '@/data/clinic-programs';
import { useToday } from '@/data/today';
import { useHere } from '@/hooks/use-here';
import { useTheme } from '@/hooks/use-theme';
import { distanceKm } from '@/utils/business-search';
import { isHoliday } from '@/utils/holidays';
import { formatDay, todayIso } from '@/utils/date';

const KINDS = ['약국', '병원·의원', '응급실'] as const;
type Kind = (typeof KINDS)[number];
const SHOW = 30;

/**
 * 지금 문 연 약국·병원·응급실. 국립중앙의료원 진료시간으로 '지금 열림'을 계산해요.
 * 응급실은 매시간 받은 남은 침대 수도 보여 줘요.
 */
export default function MedicalScreen() {
  const theme = useTheme();
  const { pharmacies, clinics, ers, fetchedAt } = useMedical();
  const { er: beds } = useToday();
  const { here, status, ask } = useHere();
  const [kind, setKind] = useState<Kind>('약국');
  const [openOnly, setOpenOnly] = useState(true);
  const [dept, setDept] = useState<DeptChoice>('전체');
  const router = useRouter();
  const programs = useClinicPrograms();
  const obesityIds = useMemo(
    () => clinicIdsWith('비만·체중 관리', programs, clinics),
    [programs, clinics],
  );
  // 피부과 전문의 정보(심평원)가 들어와 있는지
  const hasDermInfo = clinics.some((c) => c.dermSpecialists != null);
  const [more, setMore] = useState(false);
  const now = new Date();
  const holiday = isHoliday(todayIso(now));

  const list = useMemo(() => {
    const src = kind === '약국' ? pharmacies : kind === '응급실' ? ers : clinics;
    const filtered = src.filter(
      (p) =>
        (kind === '응급실' || !openOnly || isOpenNow(p)) &&
        (kind !== '병원·의원' || hasDept(p, dept)) &&
        (kind !== '병원·의원' || dept !== '비만·체중 관리' || obesityIds.has(p.id)),
    );
    const dist = (p: MedicalPlace) =>
      here && p.lat != null && p.lng != null ? distanceKm(here, { lat: p.lat, lng: p.lng }) : null;
    return filtered
      .map((p) => ({ p, km: dist(p) }))
      .sort((a, b) =>
        a.km != null && b.km != null ? a.km - b.km : a.p.name.localeCompare(b.p.name, 'ko'),
      );
  }, [kind, openOnly, dept, obesityIds, pharmacies, clinics, ers, here]);

  const shown = more ? list : list.slice(0, SHOW);
  const empty = pharmacies.length + clinics.length + ers.length === 0;

  return (
    <Screen title="약국·병원" subtitle="지금 문 연 곳을 가까운 순으로 찾아요">
      <View style={[styles.notice, styles.noticeRow, { backgroundColor: theme.backgroundElement }]}>
        <Thumb art="병원·약국" label="약국·병원" size={56} />
        <ThemedText type="small" style={styles.noticeText}>
          위급하면 바로 <ThemedText type="smallBold">119</ThemedText>에 전화하세요.
          {holiday ? ' 오늘은 공휴일이라 공휴일 진료시간으로 보여 드려요.' : ''} 진료시간은 바뀔 수
          있으니 가기 전에 전화로 확인해 주세요.
        </ThemedText>
      </View>

      <ChipRow options={KINDS} value={kind} onChange={(k) => (setKind(k), setMore(false))} />

      {kind === '병원·의원' ? (
        <>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.label}>
            진료과목
          </ThemedText>
          <ChipRow
            options={DEPT_CHOICES}
            value={dept}
            onChange={(d) => (setDept(d), setMore(false))}
          />
        </>
      ) : null}

      {kind === '병원·의원' && dept === '비만·체중 관리' ? (
        <View style={[styles.notice, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="small" style={styles.dermText}>
            비만·체중 관리 진료를 한다고 병원이 직접 신청하고, 원주ON이 전화로 확인한 곳이에요. 어떤
            약을 쓰는지·가격은 병원에 전화로 물어보세요. 비만 치료 약은 의사 진료와 처방이 꼭
            필요해요.
          </ThemedText>
          <Pressable
            onPress={() => router.push('/clinic-register')}
            accessibilityRole="link"
            style={styles.registerLink}>
            <ThemedText type="smallBold" style={{ color: theme.accent }}>
              우리 병원 신청하기 ›
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {kind === '병원·의원' && (dept === '피부과' || dept === '피부미용') ? (
        <View style={[styles.notice, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="small" style={styles.dermText}>
            {!hasDermInfo
              ? '피부과 전문의 정보를 준비하고 있어요. 지금은 진료과목에 피부과가 있는 곳을 모두 피부과로 보여 드려요.'
              : dept === '피부과'
                ? '건강보험심사평가원에 피부과 전문의가 등록된 곳이에요. 아토피·여드름·습진 같은 피부 질환은 여기로 가세요. 전문의가 있어도 미용 위주인 곳이 있으니, 전화로 "건강보험 피부 진료"가 되는지 물어보면 확실해요.'
                : '진료과목에 피부과가 있지만 피부과 전문의는 없는 곳이에요. 레이저·보톡스 같은 미용 시술 위주인 곳이 많아요.'}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.tools}>
        {kind !== '응급실' ? (
          <ToolButton
            label={openOnly ? '지금 문 연 곳만' : '모두 보기'}
            active={openOnly}
            onPress={() => setOpenOnly((v) => !v)}
          />
        ) : null}
        <ToolButton
          label={
            here ? '가까운 순' : status === 'asking' ? '위치 찾는 중…' : '내 위치에서 가까운 순'
          }
          active={!!here}
          onPress={ask}
        />
      </View>
      {status === 'denied' ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.pad}>
          위치를 허락하지 않아 이름 순으로 보여 드려요.
        </ThemedText>
      ) : null}

      <SectionGap />

      {empty ? (
        <ThemedText themeColor="textSecondary" style={styles.empty}>
          약국·병원 정보를 모으는 중이에요. 잠시 뒤에 다시 열어 주세요.
        </ThemedText>
      ) : list.length === 0 ? (
        <ThemedText themeColor="textSecondary" style={styles.empty}>
          {kind === '병원·의원' && dept !== '전체'
            ? `${openOnly ? '지금 문 연 ' : ''}${dept} 병원이 없어요. '모두 보기'를 눌러 보세요.`
            : `지금 문 연 ${kind}이 없어요. 응급실을 확인해 보세요.`}
        </ThemedText>
      ) : (
        shown.map(({ p, km }, i) => (
          <PlaceRow
            key={p.id}
            p={p}
            km={km}
            beds={beds.find((b) => b.id === p.id || b.name === p.name)}
            last={i === shown.length - 1}
          />
        ))
      )}
      {!more && list.length > SHOW ? (
        <Pressable onPress={() => setMore(true)} accessibilityRole="button" style={styles.more}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {list.length - SHOW}곳 더 보기
          </ThemedText>
        </Pressable>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary" style={styles.source}>
        출처 국립중앙의료원
        {fetchedAt ? ` (${formatDay(todayIso(new Date(fetchedAt)))} 기준)` : ''}
      </ThemedText>
    </Screen>
  );
}

function PlaceRow({
  p,
  km,
  beds,
  last,
}: {
  p: MedicalPlace;
  km: number | null;
  beds?: { beds: number | null; tel?: string };
  last?: boolean;
}) {
  const theme = useTheme();
  const open = isOpenNow(p);
  const soon = closingSoon(p);
  const hours = todayHours(p);
  const phone = p.kind === '응급실' ? (beds?.tel ?? p.erTel ?? p.tel) : p.tel;
  const meta = [
    p.type,
    p.depts?.length ? p.depts.slice(0, 4).join('·') + (p.depts.length > 4 ? ' 등' : '') : null,
    km != null ? `${km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[styles.row, !last && { borderBottomColor: theme.border, borderBottomWidth: 1 }]}>
      <View style={styles.rowTop}>
        <ThemedText style={styles.name}>{p.name}</ThemedText>
        {p.kind === '응급실' ? (
          <Badge text="24시간" color={theme.accent} />
        ) : open ? (
          <Badge text={soon ? '곧 닫아요' : '진료 중'} color={soon ? '#E5484D' : theme.accent} />
        ) : (
          <Badge text="닫음" color={theme.textSecondary} />
        )}
      </View>
      {p.dermSpecialists != null && p.depts?.includes('피부과') ? (
        <View style={styles.info}>
          <Icon
            name="shield-check"
            size={16}
            color={p.dermSpecialists > 0 ? theme.accent : theme.textSecondary}
          />
          <ThemedText
            type="smallBold"
            style={[
              styles.infoText,
              {
                color: p.dermSpecialists > 0 ? theme.accent : theme.textSecondary,
              },
            ]}>
            {p.dermSpecialists > 0
              ? `피부과 전문의 ${p.dermSpecialists}명`
              : '피부과 전문의 없음 (진료과목만 피부과)'}
          </ThemedText>
        </View>
      ) : null}
      {meta ? (
        <ThemedText type="small" themeColor="textSecondary">
          {meta}
        </ThemedText>
      ) : null}
      <View style={styles.info}>
        <Icon name="map-pin" size={16} color={theme.textSecondary} />
        <ThemedText type="small" style={styles.infoText}>
          {p.addr}
        </ThemedText>
      </View>
      {p.kind !== '응급실' ? (
        <View style={styles.info}>
          <Icon name="clock" size={16} color={theme.textSecondary} />
          <ThemedText type="small" style={styles.infoText}>
            오늘 {formatHours(hours)}
          </ThemedText>
        </View>
      ) : beds?.beds != null ? (
        <View style={styles.info}>
          <Icon name="hospital" size={16} color={theme.textSecondary} />
          <ThemedText type="small" style={styles.infoText}>
            {beds.beds > 0 ? `응급실 빈 침대 ${beds.beds}개` : '응급실 침대가 다 찼어요 (대기)'}
          </ThemedText>
        </View>
      ) : null}
      {phone ? (
        <View style={styles.callWrap}>
          <CallButton phone={phone} label={p.kind === '응급실' ? '응급실 전화' : '전화하기'} />
        </View>
      ) : null}
    </View>
  );
}

function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <ThemedText type="smallBold" style={{ color }}>
        {text}
      </ThemedText>
    </View>
  );
}

function ToolButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.tool,
        { borderColor: active ? theme.accent : theme.border },
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      {active ? <Icon name="shield-check" size={16} color={theme.accent} /> : null}
      <ThemedText type="smallBold" style={{ color: active ? theme.accent : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const SIDE = Spacing.three + Spacing.one;

const styles = StyleSheet.create({
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  noticeText: {
    flex: 1,
  },
  notice: {
    marginHorizontal: SIDE,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
    padding: Spacing.three,
    borderRadius: 12,
  },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingHorizontal: SIDE,
    paddingBottom: Spacing.three,
  },
  tool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    paddingHorizontal: SIDE,
    paddingTop: Spacing.one,
  },
  registerLink: {
    marginTop: Spacing.two,
  },
  dermText: {
    lineHeight: 21,
  },
  pad: {
    paddingHorizontal: SIDE,
    paddingBottom: Spacing.two,
  },
  empty: {
    padding: SIDE,
  },
  row: {
    marginHorizontal: SIDE,
    paddingVertical: Spacing.three,
    gap: 4,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  name: {
    flex: 1,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  infoText: {
    flex: 1,
  },
  callWrap: {
    flexDirection: 'row',
    marginTop: Spacing.two,
  },
  more: {
    alignItems: 'center',
    padding: Spacing.three,
  },
  source: {
    padding: SIDE,
    fontSize: 12,
  },
});
