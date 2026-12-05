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
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 52 }}
          >
            <View style={{ width: 48, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.chip : 'transparent' }}>
              <Icon name={it.icon} size={20} color={on ? colors.ink : colors.muted} />
            </View>
            <T w={on ? 'bold' : 'semibold'} style={{ fontSize: 11, color: on ? colors.ink : colors.muted }}>{it.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tablet (landscape) side navigation: a quiet list with small section labels, like the reference dashboard. */
export function SideNav({ badge, footer }: { badge?: number; footer?: React.ReactNode }) {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ width: 232, borderRightWidth: 1, borderColor: colors.line, paddingTop: 18 + insets.top, paddingBottom: 18 + insets.bottom, paddingHorizontal: 12, gap: 22, backgroundColor: colors.white }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 }}>
        <LogoMark size={30} />
        <View style={{ flex: 1 }}>
          <T w="extrabold" style={{ fontSize: 16, letterSpacing: -0.3 }}>Classidy</T>
          <T w="medium" style={{ fontSize: 11, color: colors.muted }}>Shared timelines</T>
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <T w="semibold" style={{ fontSize: 11, color: colors.muted, paddingHorizontal: 10, marginBottom: 6 }}>Overview</T>
        {ITEMS.map((it) => {
          const on = path === it.href || (it.href === '/' && path.startsWith('/project'));
          return (
            <Pressable
              key={it.href}
              accessibilityRole="link"
              accessibilityState={{ selected: on }}
              onPress={() => router.replace(it.href)}
              style={(state) => ({
                height: 36,
                borderRadius: 9,
                paddingHorizontal: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: on ? colors.chip : (state as { hovered?: boolean }).hovered ? colors.stripe : 'transparent',
              })}
            >
              <Icon name={it.icon} size={16} color={on ? colors.ink : colors.text2} />
              <T w={on ? 'bold' : 'semibold'} style={{ flex: 1, fontSize: 13, color: on ? colors.ink : colors.text2 }}>{it.label === 'Home' ? 'Projects' : it.label}</T>
              {it.href === '/alerts' && badge ? (
                <View style={{ backgroundColor: colors.red, borderRadius: 5, minWidth: 18, paddingHorizontal: 5, paddingVertical: 1, alignItems: 'center' }}>
                  <T w="extrabold" style={{ color: colors.white, fontSize: 10 }}>{badge}</T>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 2 }}>
        <T w="semibold" style={{ fontSize: 11, color: colors.muted, paddingHorizontal: 10, marginBottom: 6 }}>Quick actions</T>
        {(
          [
            { label: 'Start a project', icon: 'plus-square', href: '/new' },
            { label: 'Join with code', icon: 'link', href: '/join' },
          ] as const
        ).map((it) => (
          <Pressable
            key={it.href}
            accessibilityRole="link"
            onPress={() => router.push(it.href)}
            style={(state) => ({ height: 36, borderRadius: 9, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: (state as { hovered?: boolean }).hovered ? colors.stripe : 'transparent' })}
          >
            <Icon name={it.icon} size={16} color={colors.text2} />
            <T w="semibold" style={{ fontSize: 13, color: colors.text2 }}>{it.label}</T>
          </Pressable>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      {footer}
    </View>
  );
}
