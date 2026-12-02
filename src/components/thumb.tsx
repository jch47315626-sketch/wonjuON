import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { CoverArt, type CoverKind } from '@/components/cover-art';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  uri?: string;
  /** 사진이 없을 때 보여줄 분류 그림 */
  art: CoverKind;
  label: string;
  size?: number;
};

/** 목록 왼쪽 네모 사진. 사진이 있으면 사진을 먼저 쓰고, 없으면 분류 그림을 보여줘요. */
export function Thumb({ uri, art, label, size = 96 }: Props) {
  const theme = useTheme();
  return (
    <View
      style={[styles.box, { width: size, height: size, backgroundColor: theme.backgroundElement }]}>
      <CoverArt kind={art} radius={Radius.thumb} zoom={size < 100} />
      {uri ? (
        <Image
          source={uri}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`${label} 사진`}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: Radius.thumb,
    overflow: 'hidden',
  },
});
