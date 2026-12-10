import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAlbaPosts } from '@/data/alba';
import { useMartLabel } from '@/data/mart';
import { useTheme } from '@/hooks/use-theme';

type Choice = { href: '/jobs' | '/alba'; label: string; desc: string; icon: IconName };
type Tab = {
  name: string;
  href: string;
  label: string;
  icon: IconName;
  /** 있으면 탭을 눌렀을 때 바로 넘어가지 않고 이 중에서 고르게 해요 */
  choices?: Choice[];
};

/** '일자리' 탭 하나에 공공일자리와 알바를 묶어요. 누르면 둘 중 하나를 골라요. */
const WORK_CHOICES: Choice[] = [
  {
    href: '/jobs',
    label: '공공일자리',
    desc: '공공기관·어르신 채용·시청 채용',
    icon: 'briefcase',
  },
  { href: '/alba', label: '알바', desc: '원주 사장님이 직접 올린 알바', icon: 'coffee' },
];

/**
 * 하단 탭 한 줄 (깔끔한 생활 앱처럼). 자주 쓰는 것만 탭에 두고,
 * 맛집·행사·할인·부동산·지원사업은 홈 바로가기와 '전체' 탭에서 열어요. 마트할인은 하단 탭에 있어요.
 * 일자리와 알바는 '일자리' 탭 하나로 묶고, 누르면 둘 중 하나를 골라요.
 */
const TABS: Tab[] = [
  { name: 'index', href: '/', label: '홈', icon: 'house' },
  { name: 'work', href: '/jobs', label: '일자리', icon: 'briefcase', choices: WORK_CHOICES },
  { name: 'mart', href: '/mart', label: '마트할인', icon: 'shopping-cart' },
  { name: 'search', href: '/search', label: '업체찾기', icon: 'search' },
  { name: 'more', href: '/more', label: '전체', icon: 'layout-grid' },
];
/** 한 줄 칸 너비 (탭 수에 맞춰) */
const CELL_WIDTH = `${100 / TABS.length}%` as const;

export default function AppTabs() {
  // 할인 가격이 아직 없으면 '마트'(쉬는 날·전단·지도)라고만 써요
  const mart = useMartLabel();
  const { posts } = useAlbaPosts();
  const choicesOf = (t: Tab) =>
    t.choices?.map((c) =>
      c.href === '/alba' && posts.length === 0
        ? { ...c, desc: '아직 올라온 알바가 없어요 · 사장님은 여기서 올려요' }
        : c,
    );
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      {/* TabList 는 Tabs 바로 아래, 트리거는 TabList 바로 아래에 있어야 지금 탭을 알아봐요 */}
      <TabList asChild>
        <TabBar>
          {TABS.flatMap((t) =>
            t.choices
              ? [
                  // 고르는 탭: 화면마다 숨은 트리거를 두고(경로 등록용), 보이는 버튼은 고르는 창을 열어요
                  ...t.choices.map((c) => (
                    <TabTrigger key={c.href} name={c.href.slice(1)} href={c.href} asChild>
                      <HiddenTrigger />
                    </TabTrigger>
                  )),
                  <ChooserButton key={t.name} tab={t} choices={choicesOf(t) ?? t.choices} />,
                ]
              : [
                  <TabTrigger key={t.name} name={t.name} href={t.href as never} asChild>
                    <TabButton icon={t.icon} path={t.href}>
                      {t.name === 'mart' ? mart.label : t.label}
                    </TabButton>
                  </TabTrigger>,
                ],
          )}
        </TabBar>
      </TabList>
    </Tabs>
  );
}

/** 탭 바에 보이지 않는 트리거 */
function HiddenTrigger(_props: TabTriggerSlotProps) {
  return <View style={styles.hidden} />;
}

/** 누르면 아래에서 '일자리 / 동네 알바' 고르는 창이 올라오는 탭 버튼 */
function ChooserButton({ tab, choices }: { tab: Tab; choices: Choice[] }) {
  const theme = useTheme();
  const router = useRouter();
  const safe = useSafeAreaInsets();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const focused = choices.some((c) => pathname.startsWith(c.href));
  const color = focused ? theme.text : theme.tabInactive;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${tab.label}: 공공일자리 또는 알바 고르기`}
        style={({ pressed }) => [styles.cell, pressed && styles.pressed]}>
        <Icon name={tab.icon} size={22} color={color} strokeWidth={focused ? 2.1 : 1.7} />
        <ThemedText type={focused ? 'smallBold' : 'small'} style={[styles.label, { color }]}>
          {tab.label}
        </ThemedText>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityLabel="닫기"
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.background, paddingBottom: safe.bottom + Spacing.three },
          ]}>
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          <ThemedText style={styles.sheetTitle}>무엇을 찾으세요?</ThemedText>
          {choices.map((c) => {
            const here = pathname.startsWith(c.href);
            return (
              <Pressable
                key={c.href}
                onPress={() => {
                  setOpen(false);
                  router.navigate(c.href);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.choice,
                  { borderColor: here ? theme.accent : theme.border },
                  pressed && { backgroundColor: theme.backgroundElement },
                ]}>
                <View style={[styles.choiceIcon, { backgroundColor: theme.backgroundElement }]}>
                  <Icon name={c.icon} size={24} color={theme.text} strokeWidth={1.8} />
                </View>
                <View style={styles.choiceText}>
                  <ThemedText style={styles.choiceLabel}>{c.label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {c.desc}
                  </ThemedText>
                </View>
                <Icon name="chevron-right" size={18} color={theme.textSecondary} />
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </>
  );
}

/** 탭 바 바탕: 위쪽 얇은 선, 아래 안전 영역 */
function TabBar({ children, style, ...props }: TabListProps) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  return (
    <View
      {...props}
      style={[
        styles.bar,
        {
          backgroundColor: theme.background,
          borderTopColor: theme.border,
          paddingBottom: Math.max(safe.bottom, Spacing.two),
        },
      ]}>
      <View style={styles.list}>{children}</View>
    </View>
  );
}

function TabButton({
  children,
  isFocused,
  icon,
  path,
  ...props
}: TabTriggerSlotProps & { icon: IconName; path: string }) {
  const theme = useTheme();
  // 탭 묶음이 Stack 안에 들어가면 isFocused 가 항상 false 로 와서, 주소로 직접 확인해요
  const pathname = usePathname();
  const focused = isFocused || (path === '/' ? pathname === '/' : pathname.startsWith(path));
  const color = focused ? theme.text : theme.tabInactive;
  return (
    <Pressable
      {...(props as PressableProps)}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}>
      <Icon name={icon} size={22} color={color} strokeWidth={focused ? 2.1 : 1.7} />
      <ThemedText type={focused ? 'smallBold' : 'small'} style={[styles.label, { color }]}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  bar: {
    borderTopWidth: 1,
    alignItems: 'center',
  },
  list: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingTop: Spacing.one,
  },
  cell: {
    width: CELL_WIDTH,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.one + 2,
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
  hidden: {
    display: 'none',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: Spacing.two,
    paddingHorizontal: Spacing.three + Spacing.one,
    gap: Spacing.two + 2,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: 700,
    paddingVertical: Spacing.two,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 14,
    borderWidth: 1,
  },
  choiceIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: {
    flex: 1,
    gap: 2,
  },
  choiceLabel: {
    fontSize: 16,
    fontWeight: 700,
  },
});
