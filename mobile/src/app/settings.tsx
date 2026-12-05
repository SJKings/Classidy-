import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNav, SideNav } from '@/components/Nav';
import { Button, Field, T } from '@/components/ui';
import { API_URL } from '@/lib/api';
import { useClassidy } from '@/lib/classidy';
import { useLayout } from '@/lib/hooks';
import { colors, CONTACT_EMAIL, PRIVACY_URL, TERMS_URL } from '@/lib/theme';

export default function Settings() {
  const { displayName, setName, joined } = useClassidy();
  const layout = useLayout();
  // null until typed in, so a saved name that loads late still shows.
  const [typed, setLocalName] = useState<string | null>(null);
  const name = typed ?? displayName;
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const content = (
    <ScrollView contentContainerStyle={{ padding: layout.tablet ? 28 : 20, gap: 20, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <T w="extrabold" accessibilityRole="header" style={{ fontSize: 26, letterSpacing: -0.5 }}>Settings</T>
      <View style={{ backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 14 }}>
        <Field
          label="Your display name"
          value={name}
          onChangeText={(t) => {
            setLocalName(t);
            setSaved(false);
          }}
          maxLength={40}
          hint={`Shown on your activities in ${joined.length} project${joined.length === 1 ? '' : 's'}.`}
        />
        <Button
          title={saved ? 'Saved' : 'Save name'}
          icon={saved ? 'check' : undefined}
          disabled={!name.trim() || name.trim() === displayName}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            await setName(name);
            setBusy(false);
            setSaved(true);
          }}
        />
      </View>
      <View style={{ backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 10 }}>
        <T w="bold" style={{ fontSize: 15 }}>Notifications</T>
        <T style={{ color: colors.text2, lineHeight: 20 }}>
          Reminders are scheduled on this device from each project&apos;s timeline and refresh whenever you open Classidy.
        </T>
        <Button
          title="Notification settings"
          variant="outline"
          // Browsers have no settings page to open; the Alerts screen asks for permission there.
          onPress={() => (Platform.OS === 'web' ? router.replace('/alerts') : void Linking.openSettings())}
        />
      </View>
      <View style={{ backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 10 }}>
        <T w="bold" style={{ fontSize: 15 }}>Privacy, terms &amp; support</T>
        <T style={{ color: colors.text2, lineHeight: 20 }}>
          No account needed. Anyone with a project&apos;s code can see that project&apos;s members and activities.
        </T>
        <Button title="Privacy policy" variant="outline" icon="shield" onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)} />
        <Button title="Terms of service" variant="outline" icon="file-text" onPress={() => void WebBrowser.openBrowserAsync(TERMS_URL)} />
        <Button title="Contact us" variant="outline" icon="mail" onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=Classidy`)} />
        <T style={{ fontSize: 12, color: colors.muted, textAlign: 'center' }}>{CONTACT_EMAIL}</T>
      </View>
      <View style={{ gap: 4, paddingHorizontal: 4 }}>
        <T style={{ fontSize: 12, color: colors.muted }}>Classidy {Constants.expoConfig?.version ?? ''}</T>
        <T style={{ fontSize: 12, color: colors.muted }}>Server: {API_URL}</T>
      </View>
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
