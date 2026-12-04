import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvatarStack, Button, Field, Icon, IconButton, Label, T } from '@/components/ui';
import { api, formatTypedCode, normaliseCode } from '@/lib/api';
import { useClassidy } from '@/lib/classidy';
import { colors, fonts } from '@/lib/theme';
import { rangeLabel } from '@/lib/time';
import type { ProjectBundle } from '@/lib/types';

export default function Join() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { displayName, joinProject, signInToProject, joined } = useClassidy();
  const [code, setCode] = useState(params.code ? formatTypedCode(params.code) : '');
  const [name, setName] = useState(displayName);
  const [lookup, setLookup] = useState<{ code: string; bundle?: ProjectBundle; error?: string }>({ code: '' });
  const [joinError, setJoinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState<'code' | 'name' | null>(null);

  const typed = normaliseCode(code);
  // 6 characters: a project code. 14: a member's sign-in code (project code + 8).
  const clean = typed.slice(0, 6);
  const signingIn = typed.length > 6;
  const secret = typed.length === 14 ? typed.slice(6) : '';
  const complete = clean.length === 6;
  const preview = complete && lookup.code === clean ? (lookup.bundle ?? null) : null;
  const looking = complete && lookup.code !== clean;
  const error = joinError || (complete && lookup.code === clean ? (lookup.error ?? '') : '');

  // Look the code up as soon as it's complete.
  useEffect(() => {
    if (!complete) return;
    let live = true;
    api
      .getProject(clean)
      .then((b) => live && setLookup({ code: clean, bundle: b }))
      .catch((e: Error) => live && setLookup({ code: clean, error: e.message }));
    return () => {
      live = false;
    };
  }, [clean, complete]);

  const already = joined.some((p) => p.code === clean);

  const canSubmit = !!preview && (signingIn ? !!secret : !!name.trim());

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    try {
      const joinedCode = signingIn ? await signInToProject(clean, secret) : await joinProject(clean, name.trim());
      router.replace({ pathname: '/project/[code]', params: { code: joinedCode } });
    } catch (e) {
      setJoinError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 12, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconButton icon="chevron-left" label="Back" bordered={false} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 12, gap: 22, flexGrow: 1, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 8 }}>
            <T w="extrabold" accessibilityRole="header" style={{ fontSize: 28, letterSpacing: -0.5 }}>Join a project</T>
            <T style={{ fontSize: 15, lineHeight: 22, color: colors.text2 }}>Type the code someone shared with you and you&apos;re straight onto the timeline. Already a member on another device? Type your personal sign-in code instead.</T>
          </View>

          <View style={{ gap: 8 }}>
            <Label nativeID="code-label">Project code</Label>
            <TextInput
              accessibilityLabelledBy="code-label"
              accessibilityLabel="Project code"
              value={code}
              onChangeText={(t) => {
                setCode(formatTypedCode(t));
                setJoinError('');
              }}
              onFocus={() => setFocus('code')}
              onBlur={() => setFocus(null)}
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus={!params.code}
              placeholder="K4P-29X"
              placeholderTextColor="#94A3B8"
              maxLength={17}
              style={{
                height: 64,
                borderRadius: 16,
                borderWidth: 2,
                borderColor: focus === 'code' || preview ? colors.blue : colors.field,
                backgroundColor: '#F8FAFF',
                textAlign: 'center',
                fontFamily: fonts.extrabold,
                fontSize: signingIn ? 20 : 28,
                letterSpacing: signingIn ? 2 : 6,
                color: colors.ink,
              }}
            />
            {error ? (
              <T w="semibold" accessibilityLiveRegion="polite" style={{ color: colors.red, fontSize: 13 }}>{error}</T>
            ) : null}
          </View>

          {looking && <ActivityIndicator color={colors.blue} />}

          {preview && (
            <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 16, gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                  <T w="extrabold" style={{ color: colors.white }}>{preview.project.name.slice(0, 2).toUpperCase()}</T>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T w="bold" style={{ fontSize: 16 }}>{preview.project.name}</T>
                  <T w="medium" style={{ fontSize: 12, color: colors.muted }}>
                    Started by {preview.members.find((m) => m.id === preview.project.ownerId)?.name ?? 'someone'} · {preview.members.length} member{preview.members.length === 1 ? '' : 's'}
                  </T>
                </View>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={14} color={colors.white} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Icon name="calendar" size={14} color={colors.text2} />
                  <T w="semibold" style={{ fontSize: 12, color: colors.text2 }}>{rangeLabel(preview.project.startDate, preview.project.endDate)}</T>
                </View>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Icon name="clock" size={14} color={colors.text2} />
                  <T w="semibold" style={{ fontSize: 12, color: colors.text2 }}>{preview.activities.length} activities</T>
                </View>
                <View style={{ flex: 1 }} />
                <AvatarStack people={preview.members} size={24} />
              </View>
            </View>
          )}

          {signingIn ? (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: '#F8FAFF', borderRadius: 14, padding: 14 }}>
              <Icon name="user" size={18} color={colors.blue} />
              <T style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.text2 }}>
                {secret
                  ? 'Sign-in code: this device will open the project as the member the code belongs to, with their name and activities.'
                  : 'Looks like a sign-in code. Keep typing: it has 14 letters and numbers, like BZF-9RY-K7MQ-D8WP.'}
              </T>
            </View>
          ) : (
          <Field
            label="Your display name"
            value={name}
            onChangeText={setName}
            focused={focus === 'name'}
            onFocus={() => setFocus('name')}
            onBlur={() => setFocus(null)}
            placeholder="e.g. Tunde"
            maxLength={40}
            autoComplete="name"
            hint="Shown next to the activities you add in this project."
          />
          )}

          <View style={{ flex: 1 }} />
          <View style={{ gap: 10 }}>
            <Button
              title={already ? 'Open project' : signingIn ? 'Sign in' : 'Join project'}
              icon="chevron-right"
              disabled={!canSubmit}
              loading={busy}
              onPress={submit}
            />
            <T style={{ textAlign: 'center', fontSize: 12, color: colors.muted }}>You&apos;ll get reminders for this project&apos;s activities on this device.</T>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
