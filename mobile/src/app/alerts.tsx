import * as Notifications from 'expo-notifications';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNav, SideNav } from '@/components/Nav';
import { Button, Icon, T } from '@/components/ui';
import { useClassidy } from '@/lib/classidy';
import { useLayout, useNow } from '@/lib/hooks';
import { showDialog } from '@/lib/dialog';
import { allowRingOnTime, canRingOnTime, ensurePermission, sendTestReminder, webPermission } from '@/lib/notifications';
import { colors } from '@/lib/theme';
import { hhmm, longDate, relativeStart } from '@/lib/time';

/** Upcoming reminders across every project on this device. */
export default function Alerts() {
  const { joined, bundles, refreshing, refreshAll, enableWebPush } = useClassidy();
  const now = useNow();
  const layout = useLayout();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined' | 'unsupported'>('undetermined');
  const [onTime, setOnTime] = useState(true);
  const [testSent, setTestSent] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') {
        const w = webPermission();
        return setPermission(w === 'default' ? 'undetermined' : w);
      }
      Notifications.getPermissionsAsync().then((p) => setPermission(p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied'));
      canRingOnTime().then(setOnTime);
    }, []),
  );

  const items = useMemo(() => {
    const out = [];
    for (const j of joined) {
      const b = bundles[j.code];
      if (!b) continue;
      for (const a of b.activities) {
        if (a.remindMinutes === null || (!a.notifyAll && a.authorId !== j.memberId)) continue;
        if (Date.parse(a.endsAt) < now.getTime()) continue;
        out.push({ a, project: b.project });
      }
    }
    return out.sort((x, y) => x.a.startsAt.localeCompare(y.a.startsAt)).slice(0, 50);
  }, [joined, bundles, now]);

  const content = (
    <ScrollView
      contentContainerStyle={{ padding: layout.tablet ? 28 : 20, gap: 12, maxWidth: 760, width: '100%', alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.accent} />}
    >
      <T w="extrabold" accessibilityRole="header" style={{ fontSize: 26, letterSpacing: -0.5 }}>Alerts</T>
      {permission !== 'granted' && permission !== 'unsupported' && (
        <View style={{ backgroundColor: colors.blueSoft, borderRadius: 16, padding: 16, gap: 10 }}>
          <T w="bold" style={{ fontSize: 15 }}>Turn on notifications</T>
          <T style={{ color: colors.text2 }}>
            {Platform.OS === 'web'
              ? 'Allow notifications and Classidy reminds you in this browser when activities are about to start, even with the tab closed.'
              : 'Classidy needs permission to remind you when activities are about to start.'}
          </T>
          <Button
            title={permission === 'denied' ? (Platform.OS === 'web' ? 'How to turn them on' : 'Open settings') : 'Allow notifications'}
            onPress={async () => {
              if (permission === 'denied') {
                if (Platform.OS === 'web') {
                  return showDialog('Notifications are blocked', 'Allow notifications for classidy.site in your browser’s site settings (the icon next to the address), then reload this page.');
                }
                return Linking.openSettings();
              }
              const ok = await ensurePermission();
              setPermission(ok ? 'granted' : 'denied');
              if (ok) {
                void refreshAll();
                void enableWebPush(); // browser: reminders arrive even with the tab closed
              }
            }}
          />
        </View>
      )}
      {Platform.OS !== 'web' && permission === 'granted' && !onTime && (
        <View style={{ backgroundColor: colors.redSoft, borderRadius: 16, padding: 16, gap: 10 }}>
          <T w="bold" style={{ fontSize: 15 }}>Reminders may arrive late</T>
          <T style={{ color: colors.text2 }}>
            Turn on “Alarms & reminders” for Classidy so reminders ring exactly when an activity is about to start.
          </T>
          <Button
            title="Allow alarms & reminders"
            onPress={async () => {
              const ok = await allowRingOnTime();
              setOnTime(ok);
              if (ok) void refreshAll(); // re-set every reminder as an exact alarm
            }}
          />
        </View>
      )}
      {permission === 'granted' && (
        <Button
          title={testSent ? `Test reminder coming in ${Platform.OS === 'web' ? 'a moment' : '5 seconds'}` : 'Send a test reminder'}
          icon="bell"
          variant="outline"
          disabled={testSent}
          onPress={async () => {
            setTestSent(true);
            await sendTestReminder().catch((e: Error) => showDialog('Could not send it', e.message));
            setTimeout(() => setTestSent(false), 6000);
          }}
        />
      )}
      {items.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 32, gap: 8 }}>
          <Icon name="bell-off" size={28} color={colors.muted} />
          <T w="bold" style={{ fontSize: 16 }}>No reminders coming up</T>
        </View>
      ) : (
        items.map(({ a, project }) => {
          const started = Date.parse(a.startsAt) <= now.getTime();
          return (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/project/[code]', params: { code: project.code } })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14 }}
            >
              <View style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: started ? colors.greenSoft : colors.redSoft }}>
                <Icon name={started ? 'play' : 'bell'} size={20} color={started ? colors.green : colors.red} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <T w="bold" numberOfLines={1} style={{ fontSize: 15 }}>{a.title}</T>
                <T numberOfLines={1} style={{ fontSize: 12, color: colors.text2 }}>
                  {project.name} · {longDate(new Date(a.startsAt))} · {hhmm(new Date(a.startsAt))}
                </T>
              </View>
              <T w="bold" style={{ fontSize: 12, color: started ? colors.green : colors.blueDark }}>{started ? 'Now' : relativeStart(a.startsAt, now)}</T>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );

  if (layout.kind === 'tablet-landscape') {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
        <SideNav />
        <SafeAreaView edges={['top', 'right']} style={{ flex: 1 }}>{content}</SafeAreaView>
      </View>
    );
  }
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>{content}</View>
      <BottomNav />
    </SafeAreaView>
  );
}
