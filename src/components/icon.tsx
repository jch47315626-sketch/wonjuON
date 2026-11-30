import { SvgXml } from 'react-native-svg';

import { ICON_PATHS, type IconName } from '@/components/icon-paths';

type Props = {
  name: IconName;
  size?: number;
  color: string;
  /** 선 굵기 (기본 1.8) */
  strokeWidth?: number;
};

/** 앱 전체에서 같은 모양으로 쓰는 선 아이콘 */
export function Icon({ name, size = 22, color, strokeWidth = 1.8 }: Props) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}
