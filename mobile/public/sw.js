/*
 * Classidy service worker: shows reminders pushed by the server, even when no
 * Classidy tab is open. Served from /app/sw.js with scope /app (Service-Worker-Allowed is set in next.config.ts).
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function hhmm(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function bodyOf(d) {
  if (d.body) return d.body;
  // Times are formatted here, in the viewer's own time zone.
  const when = d.startsAt && d.endsAt ? `${hhmm(d.startsAt)} – ${hhmm(d.endsAt)}` : '';
  return [d.project, d.by, when].filter(Boolean).join(' · ');
}

self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { title: e.data ? e.data.text() : 'Classidy reminder' };
  }
  const title = d.title || 'Classidy reminder';
  const body = bodyOf(d);
  const tag = d.tag || 'classidy';
  const url = d.url || '/app';
  e.waitUntil(
    (async () => {
      await self.registration.showNotification(title, {
        body,
        tag,
        renotify: true, // sound and popup again even if one with this tag is showing
        requireInteraction: true, // stays on screen until dismissed
        silent: false,
        vibrate: [400, 250, 400, 250, 400],
        icon: '/app/icon-192.png',
        badge: '/app/badge-96.png',
        data: { title, body, tag, url },
        actions: [
          { action: 'snooze', title: 'Snooze 5 min' },
          { action: 'open', title: 'Open' },
        ],
      });
      // An open Classidy tab also chimes and shows the reminder in the app.
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const t of tabs) t.postMessage({ type: 'classidy-reminder', title, body, tag, url });
    })(),
  );
});

async function openUrl(url) {
  const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const tab = tabs.find((t) => new URL(t.url).pathname.startsWith('/app'));
  if (tab) {
    await tab.focus();
    if ('navigate' in tab) await tab.navigate(url).catch(() => undefined);
    return;
  }
  await self.clients.openWindow(url);
}

async function snooze(data) {
  const sub = await self.registration.pushManager.getSubscription();
  if (!sub) return;
  await fetch('/api/push/snooze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON(), notification: data, minutes: 5 }),
  });
}

self.addEventListener('notificationclick', (e) => {
  const data = e.notification.data || {};
  e.notification.close();
  e.waitUntil(e.action === 'snooze' ? snooze(data) : openUrl(data.url || '/app'));
});
