import { useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, View, type AlertButton } from 'react-native';
import { T } from '@/components/ui';
import { colors } from './theme';

/**
 * Alerts and option menus that work everywhere. Phones and tablets use the
 * system dialog (Alert.alert); in a browser, where Alert does nothing, the same
 * buttons are shown in a dialog drawn by <DialogHost />.
 */
type Dialog = { title: string; message?: string; buttons: AlertButton[] };

let show: ((d: Dialog | null) => void) | null = null;

export function showDialog(title: string, message?: string, buttons: AlertButton[] = [{ text: 'OK' }]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  show?.({ title, message, buttons: buttons.length ? buttons : [{ text: 'OK' }] });
}

/** Mount once, near the root. Renders nothing except in a browser. */
export function DialogHost() {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  useEffect(() => {
    show = setDialog;
    return () => {
      show = null;
    };
  }, []);
  if (Platform.OS !== 'web' || !dialog) return null;

  const cancel = dialog.buttons.find((b) => b.style === 'cancel');
  const close = () => setDialog(null);
  // Cancel goes last, like the system sheets.
  const ordered = [...dialog.buttons.filter((b) => b.style !== 'cancel'), ...(cancel ? [cancel] : [])];

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => { close(); cancel?.onPress?.(); }}>
      <Pressable
        accessibilityLabel="Close"
        onPress={() => { close(); cancel?.onPress?.(); }}
        style={{ flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 }}
      >
        <Pressable
          accessibilityRole="alert"
          onPress={() => undefined}
          style={{ width: '100%', maxWidth: 420, backgroundColor: colors.white, borderRadius: 22, padding: 22, gap: 16, shadowColor: '#0F172A', shadowOpacity: 0.18, shadowRadius: 30, shadowOffset: { width: 0, height: 12 } }}
        >
          <View style={{ gap: 6 }}>
            <T w="extrabold" accessibilityRole="header" style={{ fontSize: 18 }}>{dialog.title}</T>
            {dialog.message ? <T style={{ fontSize: 14, lineHeight: 21, color: colors.text2 }}>{dialog.message}</T> : null}
          </View>
          <View style={{ gap: 8 }}>
            {ordered.map((b, i) => {
              const danger = b.style === 'destructive';
              const quiet = b.style === 'cancel';
              const primary = !danger && !quiet && ordered.filter((x) => x.style !== 'cancel').length === 1;
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  accessibilityRole="button"
                  onPress={() => {
                    close();
                    b.onPress?.();
                  }}
                  style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => ({
                    height: 46,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: primary ? colors.primary : danger ? colors.redSoft : quiet ? 'transparent' : colors.chip,
                    borderWidth: quiet ? 1 : 0,
                    borderColor: colors.line,
                    opacity: pressed ? 0.75 : hovered ? 0.9 : 1,
                  })}
                >
                  <T w="bold" style={{ fontSize: 15, color: primary ? colors.white : danger ? colors.red : colors.ink }}>{b.text}</T>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
