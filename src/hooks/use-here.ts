import * as Location from 'expo-location';
import { useCallback, useState } from 'react';

import type { LatLng } from '@/utils/business-search';

type State = { here: LatLng | null; status: 'idle' | 'asking' | 'ok' | 'denied' | 'error' };

/** 사용자가 버튼을 눌렀을 때만 지금 위치를 한 번 물어봄. 위치는 저장하지 않음. */
export function useHere() {
  const [state, setState] = useState<State>({ here: null, status: 'idle' });

  const ask = useCallback(async () => {
    setState((s) => ({ ...s, status: 'asking' }));
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        setState({ here: null, status: 'denied' });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setState({ here: { lat: pos.coords.latitude, lng: pos.coords.longitude }, status: 'ok' });
    } catch {
      setState({ here: null, status: 'error' });
    }
  }, []);

  return { ...state, ask };
}
