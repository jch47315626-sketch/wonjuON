import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import type { IconName } from '@/components/icon-paths';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  uri?: string;
  /** 사진이 없을 때 보여줄 아이콘 */
  fallback: IconName;
  label: string;
  size?: number;
};

/** 목록 왼쪽 네모 사진. 사진이 없으면 회색 바탕에 선 아이콘. */
export function Thumb({ uri, fallback, label, size = 96 }: Props) {
  const theme = useTheme();
  return (
    <View
      style={[styles.box, { width: size, height: size, backgroundColor: theme.backgroundElement }]}>
      {uri ? (
        <Image
          source={uri}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`${label} 사진`}
        />
      ) : (
        <Icon name={fallback} size={size * 0.32} color={theme.tabInactive} strokeWidth={1.5} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: Radius.thumb,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
