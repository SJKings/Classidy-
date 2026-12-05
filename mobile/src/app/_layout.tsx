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
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClassidyProvider } from '@/lib/classidy';
import { DialogHost } from '@/lib/dialog';
import { WEB_MAX_WIDTH, webFloating } from '@/lib/hooks';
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
  const win = useWindowDimensions();
  // A roomy browser window shows the app as a floating panel on a grey page, like the reference dashboard.
  const floating = Platform.OS === 'web' && webFloating(win.width, win.height);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  // Browser: the page around the centred app.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.body.style.backgroundColor = colors.canvas;
    document.title = 'Classidy';
    // Installable web app (needed for reminders on iPhone, which only allows them from the home screen).
    const add = (tag: string, attrs: Record<string, string>) => {
      const el = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      document.head.appendChild(el);
    };
    if (!document.querySelector('link[rel="manifest"]')) {
      add('link', { rel: 'manifest', href: '/app/manifest.json' });
      add('link', { rel: 'apple-touch-icon', href: '/app/icon-192.png' });
      add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
      add('meta', { name: 'apple-mobile-web-app-title', content: 'Classidy' });
    }
  }, []);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <ClassidyProvider>
        <StatusBar style="dark" />
        {/* In a wide browser window the app is a 10" tablet screen, centred. */}
        <View style={Platform.OS === 'web' ? { flex: 1, padding: floating ? 20 : 0, backgroundColor: colors.canvas } : { flex: 1 }}>
        <View
          style={
            Platform.OS === 'web'
              ? {
                  flex: 1,
                  width: '100%',
                  maxWidth: WEB_MAX_WIDTH,
                  alignSelf: 'center',
                  overflow: 'hidden',
                  backgroundColor: colors.bg,
                  borderRadius: floating ? 20 : 0,
                  borderWidth: floating ? 1 : 0,
                  borderLeftWidth: 1,
                  borderRightWidth: 1,
                  borderColor: colors.line,
                  ...(floating ? { shadowColor: '#16181D', shadowOpacity: 0.08, shadowRadius: 30, shadowOffset: { width: 0, height: 12 } } : null),
                }
              : { flex: 1 }
          }
        >
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'default' }}>
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen name="alerts" options={{ animation: 'none' }} />
            <Stack.Screen name="settings" options={{ animation: 'none' }} />
            <Stack.Screen name="project/[code]/add" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
          </Stack>
        </View>
        </View>
        <DialogHost />
      </ClassidyProvider>
    </SafeAreaProvider>
  );
}
