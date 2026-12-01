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
 * 하단 탭 8개를 두 줄로 (한 줄에 4칸). 저장은 오른쪽 위 메뉴로 옮겼어요.
 * 주민 관심이 가장 큰 일자리는 첫 줄에 둬요.
 * 휴대폰 기본 탭 바는 한 줄만 되고 5개까지라, 직접 그린 탭 바를 써요.
 */
const TABS: Tab[] = [
  { name: 'index', href: '/', label: '홈', icon: 'house' },
  { name: 'search', href: '/search', label: '찾기', icon: 'search' },
  { name: 'jobs', href: '/jobs', label: '일자리', icon: 'briefcase' },
  { name: 'restaurants', href: '/restaurants', label: '맛집', icon: 'utensils' },
  { name: 'events', href: '/events', label: '행사', icon: 'calendar-days' },
  { name: 'deals', href: '/deals', label: '할인', icon: 'tag' },
  { name: 'realestate', href: '/realestate', label: '부동산', icon: 'building-2' },
  { name: 'support', href: '/support', label: '지원사업', icon: 'hand-coins' },
];
/** 한 줄에 4칸 */
const CELL_WIDTH = '25%';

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

/** 탭 바 바탕: 위쪽 얇은 선, 아래 안전 영역, 안에서 4칸마다 줄바꿈 */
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
    flexWrap: 'wrap',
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
