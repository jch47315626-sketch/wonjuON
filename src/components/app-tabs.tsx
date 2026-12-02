import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { usePathname } from 'expo-router';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tab = { name: string; href: string; label: string; icon: IconName };

/**
 * 하단 탭 5개 한 줄 (깔끔한 생활 앱처럼). 자주 쓰는 것만 탭에 두고,
 * 맛집·행사·할인·부동산·지원사업은 홈 바로가기와 '전체' 탭에서 열어요.
 * 알바(사장님이 올리는 동네 알바)와 일자리(공공기관·노인일자리·시청 채용)는 따로 봐요.
 */
const TABS: Tab[] = [
  { name: 'index', href: '/', label: '홈', icon: 'house' },
  { name: 'alba', href: '/alba', label: '알바', icon: 'coffee' },
  { name: 'jobs', href: '/jobs', label: '일자리', icon: 'briefcase' },
  { name: 'search', href: '/search', label: '업체찾기', icon: 'search' },
  { name: 'more', href: '/more', label: '전체', icon: 'layout-grid' },
];
/** 한 줄에 5칸 */
const CELL_WIDTH = '20%';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      {/* TabList 는 Tabs 바로 아래, 트리거는 TabList 바로 아래에 있어야 지금 탭을 알아봐요 */}
      <TabList asChild>
        <TabBar>
          {TABS.map((t) => (
            <TabTrigger key={t.name} name={t.name} href={t.href as never} asChild>
              <TabButton icon={t.icon} path={t.href}>
                {t.label}
              </TabButton>
            </TabTrigger>
          ))}
        </TabBar>
      </TabList>
    </Tabs>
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
});
