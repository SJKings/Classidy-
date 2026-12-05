import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimeField } from '@/components/DateTimeField';
import { Button, Field, IconButton, T } from '@/components/ui';
import { useClassidy } from '@/lib/classidy';
import { colors } from '@/lib/theme';
import { addDays, dayKey } from '@/lib/time';

export default function NewProject() {
  const { displayName, createProject } = useClassidy();
  const [name, setName] = useState('');
  // null until typed in, so a saved name that loads late still shows.
  const [typedWho, setWho] = useState<string | null>(null);
  const who = typedWho ?? displayName;
  const [start, setStart] = useState(() => new Date());
  const [end, setEnd] = useState(() => addDays(new Date(), 6));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [focus, setFocus] = useState<string | null>(null);

  const valid = name.trim() && who.trim() && dayKey(end) >= dayKey(start);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const code = await createProject({ name: name.trim(), startDate: dayKey(start), endDate: dayKey(end), displayName: who.trim() });
      router.replace({ pathname: '/project/[code]', params: { code, created: '1' } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
          <IconButton icon="chevron-left" label="Back" bordered={false} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 12, gap: 20, flexGrow: 1, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 8 }}>
            <T w="extrabold" accessibilityRole="header" style={{ fontSize: 28, letterSpacing: -0.5 }}>Start a project</T>
            <T style={{ fontSize: 15, lineHeight: 22, color: colors.text2 }}>You&apos;ll get a short code to share. Everyone with it can add timed activities.</T>
          </View>
          <Field label="Project name" value={name} onChangeText={setName} placeholder="e.g. Product Launch Week" maxLength={60} focused={focus === 'name'} onFocus={() => setFocus('name')} onBlur={() => setFocus(null)} autoFocus />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <DateTimeField
              label="Starts"
              mode="date"
              value={start}
              onChange={(d) => {
                setStart(d);
                // Keep the end on or after the start, and within a year of it.
                if (dayKey(end) < dayKey(d)) setEnd(d);
                else if (dayKey(end) > dayKey(addDays(d, 366))) setEnd(addDays(d, 366));
              }}
            />
            <DateTimeField label="Ends" mode="date" value={end} onChange={setEnd} minimumDate={start} maximumDate={addDays(start, 366)} />
          </View>
          <Field label="Your display name" value={who} onChangeText={setWho} placeholder="e.g. Sarah" maxLength={40} focused={focus === 'who'} onFocus={() => setFocus('who')} onBlur={() => setFocus(null)} hint="Shown next to the activities you add." />
          {error ? <T w="semibold" style={{ color: colors.red }}>{error}</T> : null}
          <View style={{ flex: 1 }} />
          <Button title="Create project" icon="plus" disabled={!valid} loading={busy} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
