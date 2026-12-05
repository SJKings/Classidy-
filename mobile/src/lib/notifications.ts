import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { hhmm } from './time';
import { tabReminderDue, webTestReminder } from './webAlerts';
import type { JoinedProject, ProjectBundle } from './types';

/**
 * Reminders are scheduled as local notifications on each device, so they fire
 * on time even with no network. Every sync cancels Classidy's pending
 * reminders and schedules the next ones again from the latest timelines.
 */

// Reminders get their own channel at the highest importance (heads-up popup + sound).
// Android fixes a channel's settings when it is first made, so this is a new id rather
// than the original 'reminders' channel, which stays for "someone added an activity" pushes.
const CHANNEL = 'activity-reminders';
const PUSH_CHANNEL = 'reminders';
const CATEGORY = 'reminder';
const KIND = 'classidy-reminder';
// iOS keeps at most 64 pending local notifications per app.
const MAX_SCHEDULED = 60;

if (Platform.OS !== 'web') Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let setupDone = false;
export async function setupNotifications(): Promise<void> {
  if (setupDone || Platform.OS === 'web') return;
  setupDone = true;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Activity reminders',
      description: 'Rings when an activity is about to start',
      // eslint-disable-next-line import/namespace -- re-exported enum the import plugin can't see
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 400, 250, 400, 250, 400],
      // eslint-disable-next-line import/namespace -- re-exported enum the import plugin can't see
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      lightColor: '#7C5CFC',
    });
    await Notifications.setNotificationChannelAsync(PUSH_CHANNEL, {
      name: 'Project updates',
      description: 'When someone adds an activity to your project',
      // eslint-disable-next-line import/namespace -- re-exported enum the import plugin can't see
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7C5CFC',
    });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: 'snooze', buttonTitle: 'Snooze 5 min', options: { opensAppToForeground: false } },
    { identifier: 'open', buttonTitle: 'Open', options: { opensAppToForeground: true } },
  ]);
}

type WebPermission = 'granted' | 'denied' | 'default' | 'unsupported';

/** Browser notification permission ('unsupported' when the browser has none). */
export function webPermission(): WebPermission {
  const N = (globalThis as { Notification?: { permission: NotificationPermission } }).Notification;
  return N ? N.permission : 'unsupported';
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    const state = webPermission();
    if (state === 'granted') return true;
    if (state !== 'default') return false;
    return (await Notification.requestPermission()) === 'granted';
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Android 12+: reminders only fire on time when the app may set exact alarms
 * ("Alarms & reminders" in the app's settings). Android 14 turns this off for new installs.
 */
export async function canRingOnTime(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return true;
  }
}

/** Opens the "Alarms & reminders" switch for Classidy; resolves when the person comes back. */
export async function allowRingOnTime(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Shows a reminder a few seconds from now, so people can hear what one sounds like. */
export async function sendTestReminder(): Promise<void> {
  if (Platform.OS === 'web') return webTestReminder();
  await setupNotifications();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Test reminder',
      body: 'This is how Classidy reminds you when an activity is about to start.',
      data: { kind: 'classidy-test' },
      sound: 'default',
       
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}

/**
 * Expo push token, used so the server can tell this device when someone adds
 * an activity. Needs an EAS project id (set by `eas init`); returns null
 * without one, on simulators, or if permission is refused.
 */
export async function getPushToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web' || !Device.isDevice) return null;
    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId) return null;
    if (!(await ensurePermission())) return null;
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch (err) {
    console.warn('[classidy] push token unavailable', err);
    return null;
  }
}

function reminderTitle(title: string, minutes: number): string {
  if (minutes === 0) return `${title} is starting now`;
  if (minutes === 60) return `${title} starts in 1 hour`;
  if (minutes === 1) return `${title} starts in 1 min`;
  return `${title} starts in ${minutes} min`;
}

// Browser reminders while Classidy is open in a tab (push covers a closed tab; see webAlerts).
const webTimers = new Map<string, ReturnType<typeof setTimeout>>();
const WEB_AHEAD_MS = 24 * 60 * 60_000; // timers are re-made on every sync (at least once a minute)

function scheduleWeb(due: { at: number; content: Notifications.NotificationContentInput }[]) {
  for (const t of webTimers.values()) clearTimeout(t);
  webTimers.clear();
  // Even without notification permission, an open tab chimes and shows the reminder in the app.
  const now = Date.now();
  for (const d of due) {
    if (d.at - now > WEB_AHEAD_MS) continue;
    const data = d.content.data as { code?: string; activityId?: string; kind?: string };
    const id = `${data.code}:${data.activityId}`;
    const ring = () =>
      tabReminderDue({
        title: d.content.title ?? 'Classidy reminder',
        body: d.content.body ?? undefined,
        tag: id,
        url: `/app/project/${data.code}`,
      });
    // A late reminder rings now: a timer could be cleared by the next sync before it fires.
    if (data.kind === `${KIND}-late`) {
      ring();
      continue;
    }
    webTimers.set(
      id,
      setTimeout(() => {
        webTimers.delete(id);
        ring();
      }, d.at - now),
    );
  }
}

// Reminders already scheduled or shown on this device, so a late one (see below) rings once only.
const HANDLED_KEY = 'classidy.handledReminders';
let handled: Record<string, number> | null = null;
async function loadHandled(): Promise<Record<string, number>> {
  if (handled) return handled;
  try {
    handled = JSON.parse((await AsyncStorage.getItem(HANDLED_KEY)) ?? '{}') as Record<string, number>;
  } catch {
    handled = {};
  }
  return handled;
}
async function saveHandled(h: Record<string, number>) {
  const cutoff = Date.now() - 2 * 86_400_000;
  for (const k of Object.keys(h)) if (h[k] < cutoff) delete h[k];
  await AsyncStorage.setItem(HANDLED_KEY, JSON.stringify(h)).catch(() => undefined);
}

export async function syncReminders(joined: JoinedProject[], bundles: Record<string, ProjectBundle | undefined>) {
  if (Platform.OS !== 'web') {
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
  }

  const now = Date.now();
  const seen = await loadHandled();
  let seenChanged = false;
  const due: { at: number; content: Notifications.NotificationContentInput }[] = [];
  for (const j of joined) {
    const b = bundles[j.code];
    if (!b) continue;
    for (const a of b.activities) {
      if (a.remindMinutes === null) continue;
      if (!a.notifyAll && a.authorId !== j.memberId) continue;
      const start = Date.parse(a.startsAt);
      let at = start - a.remindMinutes * 60_000;
      let minutes: number = a.remindMinutes;
      let late = false;
      const key = `${a.id}:${a.startsAt}:${a.remindMinutes}`;
      if (at <= now + 5_000) {
        // The reminder time has passed (the activity was added or changed late, or the
        // phone was off). If it hasn't started yet and this device hasn't rung for it, ring now.
        if (start <= now || seen[key]) continue;
        at = now + 1_000;
        late = true;
        minutes = Math.max(0, Math.round((start - now) / 60_000));
      }
      if (!seen[key]) {
        seen[key] = start;
        seenChanged = true;
      }
      const added = a.authorId === j.memberId ? 'Added by you' : `Added by ${a.authorName}`;
      due.push({
        at,
        content: {
          title: reminderTitle(a.title, minutes),
          body: `${b.project.name} · ${added} · ${hhmm(new Date(a.startsAt))} – ${hhmm(new Date(a.endsAt))}`,
          // Late ones get their own kind so the next sync doesn't cancel them before they ring.
          data: { kind: late ? `${KIND}-late` : KIND, code: b.project.code, activityId: a.id },
          categoryIdentifier: CATEGORY,
          sound: 'default',
           
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
      });
    }
  }
  due.sort((x, y) => x.at - y.at);
  if (seenChanged) await saveHandled(seen);
  if (Platform.OS === 'web') return scheduleWeb(due);

  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((n) => (n.content.data as { kind?: string } | null)?.kind === KIND)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const d of due.slice(0, MAX_SCHEDULED)) {
    await Notifications.scheduleNotificationAsync({
      content: d.content,
      // An alarm-clock alarm: Android never delays it to save battery.
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d.at, channelId: CHANNEL, delivery: 'alarmClock' },
    });
  }
}

/** Re-show a reminder five minutes from now (the notification's "Snooze" button). */
export async function snooze(content: Notifications.NotificationContent): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: content.title ?? 'Classidy reminder',
      body: content.body ?? undefined,
      data: { ...(content.data ?? {}), kind: 'classidy-snooze' },
      categoryIdentifier: CATEGORY,
      sound: 'default',
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: Date.now() + 5 * 60_000, channelId: CHANNEL, delivery: 'alarmClock' },
  });
}
