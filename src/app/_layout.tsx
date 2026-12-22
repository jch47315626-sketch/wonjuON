import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { appFontFiles } from '@/constants/fonts';
import { settingsStore } from '@/data/settings';
import { syncTrashAlerts } from '@/lib/notify';

// 글꼴을 다 불러올 때까지 시작 화면을 유지
SplashScreen.preventAutoHideAsync();

/** 맨 바깥 틀: 탭 묶음 위에 '저장한 곳'·맛집·행사 같은 화면을 쌓아 올림 */
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts(appFontFiles);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  // 쓰레기 알림은 2주치만 예약해 두니, 앱을 열 때마다 앞으로 2주를 다시 채워요
  useEffect(() => {
    settingsStore.ready.then(() => {
      if (settingsStore.get().trashAlert) syncTrashAlerts(true);
    });
  }, []);

  // 글꼴을 못 불러와도(fontError) 기본 글꼴로 앱은 띄움
  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerBackTitle: '뒤로' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="saved" options={{ title: '저장한 곳' }} />
        <Stack.Screen name="clinic-register" options={{ title: '병원 신청' }} />
        {/* 관심사 고르기: 처음 열 때 한 번, 그 뒤엔 전체 탭에서 */}
        <Stack.Screen
          name="interests"
          options={{ headerShown: false, animation: 'slide_from_bottom' }}
        />
        {/* 전체 탭·홈 바로가기에서 여는 화면: 제목과 뒤로 버튼은 화면 안(Screen)에서 그려요 */}
        {['restaurants', 'events', 'deals', 'realestate', 'support', 'medical', 'trash', 'bus', 'poll'].map((name) => (
          <Stack.Screen key={name} name={name} options={{ headerShown: false }} />
        ))}
      </Stack>
    </ThemeProvider>
  );
}
