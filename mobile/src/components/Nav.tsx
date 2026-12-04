import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';
import { Icon, LogoMark, T, type IconName } from './ui';

const ITEMS: { label: string; icon: IconName; href: '/' | '/alerts' | '/settings' }[] = [
  { label: 'Home', icon: 'home', href: '/' },
  { label: 'Alerts', icon: 'bell', href: '/alerts' },
  { label: 'Settings', icon: 'sliders', href: '/settings' },
];

/** Phone bottom navigation. */
export function BottomNav() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line, paddingTop: 6, paddingBottom: Math.max(10, insets.bottom), paddingHorizontal: 8 }}
    >
      {ITEMS.map((it) => {
        const on = path === it.href;
        return (
          <Pressable
            key={it.href}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => !on && router.replace(it.href)}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 52 }}
          >
            <Icon name={it.icon} size={22} color={on ? colors.blue : colors.muted} />
            <T w={on ? 'bold' : 'semibold'} style={{ fontSize: 11, color: on ? colors.blue : colors.muted }}>{it.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tablet (landscape) side navigation, with the join-by-code card from the design. */
export function SideNav({ badge, footer }: { badge?: number; footer?: React.ReactNode }) {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ width: 232, borderRightWidth: 1, borderColor: colors.line, paddingTop: 22 + insets.top, paddingBottom: 22 + insets.bottom, paddingHorizontal: 16, gap: 26, backgroundColor: colors.white }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 }}>
        <LogoMark size={32} />
        <T w="extrabold" style={{ fontSize: 21, letterSpacing: -0.4 }}>Classidy</T>
      </View>
      <View style={{ gap: 4 }}>
        {ITEMS.map((it) => {
          const on = path === it.href || (it.href === '/' && path.startsWith('/project'));
          return (
            <Pressable
              key={it.href}
              accessibilityRole="link"
              accessibilityState={{ selected: on }}
              onPress={() => router.replace(it.href)}
              style={{ height: 44, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: on ? colors.blueSoft : 'transparent' }}
            >
              <Icon name={it.icon} size={18} color={on ? colors.blueDark : colors.text2} />
              <T w={on ? 'bold' : 'semibold'} style={{ flex: 1, fontSize: 14, color: on ? colors.blueDark : colors.text2 }}>{it.label}</T>
              {it.href === '/alerts' && badge ? (
                <View style={{ backgroundColor: colors.red, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
                  <T w="extrabold" style={{ color: colors.white, fontSize: 11 }}>{badge}</T>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      {footer}
    </View>
  );
}
