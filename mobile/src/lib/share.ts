import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';
import { showDialog } from './dialog';

/**
 * Share a message. Phones use the share sheet; browsers use the Web Share API
 * where there is one (most phones), and otherwise copy it to the clipboard.
 */
export async function shareText(message: string): Promise<void> {
  if (Platform.OS !== 'web') {
    await Share.share({ message });
    return;
  }
  const nav = globalThis.navigator as Navigator | undefined;
  if (nav?.share) {
    try {
      await nav.share({ text: message });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // closed the share sheet
    }
  }
  await Clipboard.setStringAsync(message);
  showDialog('Copied to clipboard', 'Paste it into a message to share it.');
}
