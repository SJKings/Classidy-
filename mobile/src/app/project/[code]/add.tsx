import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateTimeField } from '@/components/DateTimeField';
import { Button, Field, Icon, IconButton, Label, T } from '@/components/ui';
import { normaliseCode } from '@/lib/api';
import { useClassidy } from '@/lib/classidy';
import { useLayout } from '@/lib/hooks';
import { allowRingOnTime, canRingOnTime, ensurePermission } from '@/lib/notifications';
import { showDialog } from '@/lib/dialog';
import { ACTIVITY_COLORS, colors, REMINDERS } from '@/lib/theme';
import { dayKey, parseDay, toIso } from '@/lib/time';

function nextQuarterHour(): Date {
  const d = new Date();
  d.setMinutes(Math.ceil((d.getMinutes() + 1) / 15) * 15, 0, 0);
  return d;
}

export default function AddActivity() {
  const params = useLocalSearchParams<{ code: string; day?: string }>();
  const code = normaliseCode(params.code ?? '');
  const { bundles, displayName, addActivity } = useClassidy();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const bundle = bundles[code];

  const startDay = bundle ? parseDay(bundle.project.startDate) : new Date();
  const endDay = bundle ? parseDay(bundle.project.endDate) : new Date();
  const [title, setTitle] = useState('');
  const [day, setDay] = useState(() => (params.day ? parseDay(params.day) : startDay));
  const [start, setStart] = useState(nextQuarterHour);
  const [end, setEnd] = useState(() => new Date(nextQuarterHour().getTime() + 45 * 60_000));
  const [remind, setRemind] = useState<number | null>(5);
  const [color, setColor] = useState<string>(ACTIVITY_COLORS[1].hex);
  const [notifyAll, setNotifyAll] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/project/[code]', params: { code } }));

  const startsAt = toIso(day, start);
  // An end time earlier than the start means it runs past midnight.
  const endDate = new Date(day);
  if (end.getHours() * 60 + end.getMinutes() <= start.getHours() * 60 + start.getMinutes()) endDate.setDate(endDate.getDate() + 1);
  const endsAt = toIso(endDate, end);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      if (remind !== null && (await ensurePermission().catch(() => false)) && !(await canRingOnTime())) {
        // Android 14+: without "Alarms & reminders" the reminder can arrive minutes late.
        await new Promise<void>((done) =>
          showDialog('Let reminders ring on time?', 'Turn on “Alarms & reminders” for Classidy so this reminder goes off exactly when it should.', [
            { text: 'Not now', style: 'cancel', onPress: () => done() },
            { text: 'Allow', onPress: () => void allowRingOnTime().finally(done) },
          ]),
        );
      }
      await addActivity(code, {
        title: title.trim(),
        startsAt,
        endsAt,
        remindMinutes: remind as 0 | 5 | 15 | 30 | 60 | null,
        notifyAll,
        color,
      });
      close();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const others = (bundle?.members.length ?? 1) - 1;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: layout.tablet ? 'center' : 'flex-end', alignItems: 'center' }}>
      <Pressable accessibilityLabel="Close" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} onPress={close} />
      <View
        accessibilityViewIsModal
        style={{
          width: '100%',
          maxWidth: layout.tablet ? 560 : undefined,
          maxHeight: layout.tablet ? '92%' : '94%',
          backgroundColor: colors.white,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderBottomLeftRadius: layout.tablet ? 28 : 0,
          borderBottomRightRadius: layout.tablet ? 28 : 0,
          paddingTop: 10,
        }}
      >
        {!layout.tablet && <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.field }} />}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10 }}>
          <View style={{ gap: 2 }}>
            <T w="extrabold" accessibilityRole="header" style={{ fontSize: 21, letterSpacing: -0.4 }}>New activity</T>
            <T w="semibold" style={{ fontSize: 12, color: colors.muted }}>{bundle?.project.name}</T>
          </View>
          <IconButton icon="x" label="Close" bordered={false} onPress={close} style={{ backgroundColor: colors.chip }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 20 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <Field label="Activity" value={title} onChangeText={setTitle} placeholder="e.g. Design review" maxLength={80} autoFocus focused={focused} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="user" size={14} color={colors.muted} />
            <T style={{ fontSize: 12, color: colors.muted }}>
              Added as <T w="bold" style={{ fontSize: 12, color: colors.text3 }}>{displayName || 'you'}</T>. Change your name in Settings.
            </T>
          </View>

          <DateTimeField label="Date" mode="date" value={day} onChange={setDay} minimumDate={startDay} maximumDate={endDay} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <DateTimeField label="Starts" mode="time" value={start} onChange={(d) => {
              const dur = end.getTime() - start.getTime();
              setStart(d);
              setEnd(new Date(d.getTime() + (dur > 0 ? dur : 45 * 60_000)));
            }} />
            <DateTimeField label="Ends" mode="time" value={end} onChange={setEnd} />
          </View>
          {dayKey(endDate) !== dayKey(day) && <T style={{ fontSize: 12, color: colors.muted }}>Ends the next day.</T>}

          <View style={{ gap: 8 }}>
            <Label>Remind everyone</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {REMINDERS.map((r) => {
                const on = remind === r.minutes;
                return (
                  <Pressable
                    key={r.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setRemind(r.minutes)}
                    style={{ height: 40, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', borderWidth: on ? 2 : 1, borderColor: on ? colors.ink : colors.field, backgroundColor: on ? colors.chip : colors.white }}
                  >
                    <T w="bold" style={{ fontSize: 13, color: on ? colors.blueDark : colors.text3 }}>{r.label}</T>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>Colour</Label>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {ACTIVITY_COLORS.map((c) => {
                const on = color === c.hex;
                return (
                  <Pressable
                    key={c.hex}
                    accessibilityRole="button"
                    accessibilityLabel={c.name}
                    accessibilityState={{ selected: on }}
                    onPress={() => setColor(c.hex)}
                    style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.hex, borderWidth: on ? 3 : 0, borderColor: colors.white, ...(on ? { outlineWidth: 2, outlineColor: colors.ink, outlineStyle: 'solid' } : {}) }}
                  />
                );
              })}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: colors.bg, borderRadius: 14 }}>
            <Icon name="users" size={20} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <T w="bold" style={{ fontSize: 14 }}>Notify all {others > 0 ? `${others + 1} members` : 'members'}</T>
              <T style={{ fontSize: 11, color: colors.muted }}>{notifyAll ? 'Everyone gets the alert, not just you' : 'Only you get the alert'}</T>
            </View>
            <Switch
              accessibilityLabel="Notify all members"
              value={notifyAll}
              onValueChange={setNotifyAll}
              trackColor={{ true: colors.accent, false: colors.field }}
              thumbColor={colors.white}
              // react-native-web colours the "on" thumb separately.
              {...({ activeThumbColor: colors.white } as object)}
            />
          </View>

          {error ? <T w="semibold" accessibilityLiveRegion="polite" style={{ color: colors.red }}>{error}</T> : null}
          <Button title="Add to timeline" icon="plus" disabled={!title.trim() || !bundle} loading={busy} onPress={submit} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
