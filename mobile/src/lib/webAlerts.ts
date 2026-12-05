/**
 * Reminders in the browser.
 *
 * - Push: a service worker (/app/sw.js) receives reminders from the server, so
 *   they arrive with the tab closed. `webPushSubscription()` sets that up.
 * - In the tab: when a reminder is due while Classidy is open, it chimes and
 *   shows an in-app alert with Snooze and Open, as well as the system popup.
 */
import { router } from 'expo-router';
import { API_URL } from './api';
import { showDialog } from './dialog';

export type WebPushSub = { endpoint: string; keys: { p256dh: string; auth: string } };
export type TabReminder = { title: string; body?: string; tag: string; url: string };

const hasWindow = typeof window !== 'undefined';

// ---- chime -------------------------------------------------------------------

let audio: AudioContext | null = null;
function audioContext(): AudioContext | null {
  if (!hasWindow) return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  audio ??= new Ctx();
  return audio;
}

/** Browsers only let a page play sound after the person has interacted with it; unlock on the first tap. */
export function unlockSound() {
  if (!hasWindow) return;
  const unlock = () => {
    void audioContext()?.resume();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

/** A bright three-note chime, played twice. */
export function playChime() {
  const ctx = audioContext();
  if (!ctx) return;
  void ctx.resume();
  const notes = [880, 1174.66, 1567.98];
  const start = ctx.currentTime + 0.05;
  for (let round = 0; round < 2; round++) {
    notes.forEach((f, i) => {
      const t = start + round * 0.9 + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }
}

// ---- push subscription ---------------------------------------------------------

let subscribed = false;
/** True once this browser receives reminders by push (the service worker shows them). */
export const webPushActive = () => subscribed;

function base64UrlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Resolves to null if `p` takes longer than `ms`: push setup must never hold up the app. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

// Scope "/app" (no slash) so the home page, /app itself, is covered too.
// The server sends Service-Worker-Allowed for this (next.config.ts).
const SW_SCOPE = '/app';

async function activeRegistration(reg: ServiceWorkerRegistration): Promise<ServiceWorkerRegistration> {
  if (reg.active) return reg;
  const sw = reg.installing ?? reg.waiting;
  await new Promise<void>((done) => {
    if (!sw) return done();
    sw.addEventListener('statechange', () => sw.state === 'activated' && done());
  });
  return reg;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!hasWindow || !('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  try {
    const reg = await navigator.serviceWorker.register('/app/sw.js', { scope: SW_SCOPE });
    return await within(activeRegistration(reg), 10_000);
  } catch (err) {
    console.warn('[classidy] service worker unavailable', err);
    return null;
  }
}

/**
 * This browser's push subscription, made if needed. Null when the browser can't
 * do push, notifications aren't allowed, or the server has push turned off.
 */
export async function webPushSubscription(): Promise<WebPushSub | null> {
  if (!hasWindow || typeof Notification === 'undefined' || Notification.permission !== 'granted') return null;
  const reg = await registration();
  if (!reg) return null;
  try {
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const res = await fetch(`${API_URL}/api/push/key`);
      const { publicKey } = (await res.json()) as { publicKey: string | null };
      if (!publicKey) return null;
      // Some browsers never answer when their push service is unreachable.
      sub = await within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(publicKey) }), 10_000);
      if (!sub) return null;
    }
    const json = sub.toJSON() as WebPushSub;
    subscribed = !!json.endpoint;
    return subscribed ? json : null;
  } catch (err) {
    console.warn('[classidy] web push unavailable', err);
    return null;
  }
}

async function post(path: string, body: unknown) {
  const res = await fetch(`${API_URL}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Request failed (${res.status})`);
}

/** Asks the server to push a test reminder to this browser now. Falls back to an in-tab one. */
export async function webTestReminder(): Promise<void> {
  const sub = await webPushSubscription();
  if (sub) {
    await post('/push/test', { subscription: sub });
    return;
  }
  setTimeout(
    () =>
      showTabReminder({
        title: 'Test reminder',
        body: 'This is how Classidy reminds you when an activity is about to start.',
        tag: 'classidy-test',
        url: '/app/alerts',
      }, true),
    3000,
  );
}

// ---- in-tab alert ----------------------------------------------------------------

async function closeSystemPopup(tag: string) {
  const reg = hasWindow && 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration(SW_SCOPE) : undefined;
  const shown = await reg?.getNotifications({ tag }).catch(() => []);
  shown?.forEach((n) => n.close());
}

function appPath(url: string) {
  return url.replace(/^\/app/, '') || '/';
}

/**
 * Chime and show the reminder inside the app. With `systemPopup`, also shows the
 * browser's own notification (when push didn't already).
 */
const recent = new Map<string, number>();
export function showTabReminder(r: TabReminder, systemPopup = false) {
  // The tab's own timer and the pushed copy arrive together: show each reminder once.
  const last = recent.get(r.tag);
  if (last && Date.now() - last < 2 * 60_000) return;
  recent.set(r.tag, Date.now());
  playChime();
  if (systemPopup && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      const n = new Notification(r.title, { body: r.body, tag: r.tag, requireInteraction: true, icon: '/app/icon-192.png' });
      n.onclick = () => {
        window.focus();
        router.push(appPath(r.url) as never);
        n.close();
      };
    } catch {
      /* the browser refused to show it */
    }
  }
  showDialog(r.title, r.body, [
    {
      text: 'Snooze 5 min',
      style: 'cancel',
      onPress: () => {
        void closeSystemPopup(r.tag);
        void snoozeTab(r);
      },
    },
    {
      text: 'Open',
      onPress: () => {
        void closeSystemPopup(r.tag);
        router.push(appPath(r.url) as never);
      },
    },
  ]);
}

async function snoozeTab(r: TabReminder) {
  const sub = subscribed ? await webPushSubscription() : null;
  if (sub) {
    // Through the server, so it still arrives if the tab is closed in the meantime.
    await post('/push/snooze', { subscription: sub, notification: r, minutes: 5 }).catch(() => setTimeout(() => showTabReminder(r, true), 5 * 60_000));
  } else {
    setTimeout(() => showTabReminder(r, true), 5 * 60_000);
  }
}

let listening = false;
/** Reminders pushed while a tab is open: the service worker tells the tab, which chimes and shows them. */
export function listenForPushedReminders() {
  if (listening || !hasWindow || !('serviceWorker' in navigator)) return;
  listening = true;
  navigator.serviceWorker.addEventListener('message', (e: MessageEvent) => {
    const d = e.data as (TabReminder & { type?: string }) | null;
    if (d?.type === 'classidy-reminder') showTabReminder(d);
  });
}

/** A reminder came due in this tab. Push normally shows the system popup; if none appears, show one here. */
export function tabReminderDue(r: TabReminder) {
  if (!subscribed) return showTabReminder(r, true);
  showTabReminder(r);
  setTimeout(async () => {
    const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
    const shown = await reg?.getNotifications({ tag: r.tag }).catch(() => []);
    if (!shown?.length && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(r.title, { body: r.body, tag: r.tag, requireInteraction: true, icon: '/app/icon-192.png' });
      } catch {
        /* the browser refused to show it */
      }
    }
  }, 20_000);
}
