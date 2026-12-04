import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClassidyProvider } from '@/lib/classidy';
import { snooze } from '@/lib/notifications';
import { colors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

/** Tapping a reminder opens its project; its "Snooze" button re-schedules it. */
function useNotificationTaps() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const handle = (r: Notifications.NotificationResponse | null) => {
      if (!r) return;
      const content = r.notification.request.content;
      const data = content.data as { code?: string } | null;
      if (r.actionIdentifier === 'snooze') {
        void snooze(content);
        return;
      }
      if (data?.code) router.push({ pathname: '/project/[code]', params: { code: data.code } });
    };
    handle(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, []);
}

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  useNotificationTaps();

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <ClassidyProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'default' }}>
          <Stack.Screen name="index" options={{ animation: 'none' }} />
          <Stack.Screen name="alerts" options={{ animation: 'none' }} />
          <Stack.Screen name="settings" options={{ animation: 'none' }} />
          <Stack.Screen name="project/[code]/add" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
        </Stack>
      </ClassidyProvider>
    </SafeAreaProvider>
  );
}
