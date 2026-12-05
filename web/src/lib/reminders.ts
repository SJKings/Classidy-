import { send } from "@vercel/queue";
import * as webpush from "web-push";
import { CONTACT_EMAIL } from "./site";
import { getStore } from "./store";
import type { Activity, WebPushSubscription } from "./types";

/**
 * Reminders for Classidy on the web, delivered as browser push notifications so
 * they arrive even when no Classidy tab is open.
 *
 * Each reminder is a delayed message on the "reminders" queue topic, due at the
 * activity's start less its reminder minutes. A queue message can wait at most
 * a week, so reminders further out hop forward a few days at a time. When one
 * is due, the handler checks the activity is still there and unchanged, then
 * pushes it to every member who should hear it and has a browser subscribed.
 * (The phone app schedules its own reminders on the device.)
 */

export const REMINDER_TOPIC = "reminders";
const HOP_SECONDS = 6 * 86_400;

export type ReminderNotification = {
  title: string;
  body?: string;
  project?: string;
  by?: string;
  startsAt?: string;
  endsAt?: string;
  tag: string;
  url: string;
};

export type ReminderMessage =
  | { kind: "activity"; code: string; activityId: string; fireAt: number }
  | { kind: "direct"; subscription: WebPushSubscription; notification: ReminderNotification };

let configured: boolean | null = null;
export function webPushReady(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  configured = !!(pub && priv);
  if (configured) webpush.setVapidDetails(`mailto:${CONTACT_EMAIL}`, pub!, priv!);
  return configured;
}

export function fireAtOf(a: Activity): number | null {
  return a.remindMinutes === null ? null : Date.parse(a.startsAt) - a.remindMinutes * 60_000;
}

/** Queue (or re-queue) a message to arrive at `fireAt`, or one hop closer to it. */
async function enqueueAt(msg: Extract<ReminderMessage, { kind: "activity" }>, key: string) {
  const delay = Math.max(0, Math.min(HOP_SECONDS, Math.floor((msg.fireAt - Date.now()) / 1000)));
  await send(REMINDER_TOPIC, msg, {
    delaySeconds: delay,
    retentionSeconds: Math.min(604_800, delay + 3_600),
    idempotencyKey: key,
  });
}

/** Queue the reminder for an activity, if it has one that is still to come. Never throws. */
export async function queueReminder(code: string, a: Activity): Promise<void> {
  const fireAt = fireAtOf(a);
  // A reminder whose time has already passed still rings (right away) if the activity hasn't started.
  if (fireAt === null || Date.parse(a.startsAt) <= Date.now() || !webPushReady()) return;
  try {
    await enqueueAt({ kind: "activity", code, activityId: a.id, fireAt }, `${a.id}:${fireAt}`);
  } catch (err) {
    console.warn("[classidy] could not queue reminder", err);
  }
}

/** Send a notification to a browser after `delaySeconds` (snooze), or now. */
export async function queueDirect(subscription: WebPushSubscription, notification: ReminderNotification, delaySeconds: number) {
  await send(REMINDER_TOPIC, { kind: "direct", subscription, notification } satisfies ReminderMessage, { delaySeconds });
}

/** Push to browsers. Returns the endpoints that are gone for good (unsubscribed or expired). */
export async function pushTo(subs: WebPushSubscription[], notification: ReminderNotification): Promise<string[]> {
  if (!webPushReady() || subs.length === 0) return [];
  const payload = JSON.stringify(notification);
  const gone: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        // Urgency "high" asks the push service to wake the device right away.
        await webpush.sendNotification(s, payload, { TTL: 15 * 60, urgency: "high" });
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(s.endpoint);
        else console.warn("[classidy] web push failed", status, (err as Error).message);
      }
    }),
  );
  return gone;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The queue consumer: deliver a reminder that is due, or move it a hop closer. */
export async function handleReminder(msg: ReminderMessage): Promise<void> {
  if (msg.kind === "direct") {
    await pushTo([msg.subscription], msg.notification);
    return;
  }
  const early = msg.fireAt - Date.now();
  if (early > 30_000) {
    await enqueueAt(msg, `${msg.activityId}:${msg.fireAt}:${Math.floor(early / 3_600_000)}h`);
    return;
  }
  if (early > 0) await sleep(early);

  const store = getStore();
  const project = await store.getProject(msg.code);
  const a = project && (await store.getActivities(msg.code)).find((x) => x.id === msg.activityId);
  if (!project || !a || fireAtOf(a) !== msg.fireAt) return; // removed or changed since
  if (Date.parse(a.startsAt) <= Date.now()) return; // already started: too late to be useful
  if (!(await store.claimOnce(`push:${a.id}:${msg.fireAt}`))) return; // already sent

  const members = await store.getMembers(msg.code);
  const to = members.filter((m) => m.webPush && (a.notifyAll || m.id === a.authorId));
  // Minutes left now, which is less than asked for when the reminder was set late.
  const minutes = Math.min(a.remindMinutes ?? 0, Math.max(0, Math.round((Date.parse(a.startsAt) - Date.now()) / 60_000)));
  const title =
    minutes === 0 ? `${a.title} is starting now` : minutes === 60 ? `${a.title} starts in 1 hour` : minutes === 1 ? `${a.title} starts in 1 min` : `${a.title} starts in ${minutes} min`;
  const gone = await pushTo(
    to.map((m) => m.webPush!),
    {
      title,
      project: project.name,
      by: `Added by ${a.authorName}`,
      startsAt: a.startsAt,
      endsAt: a.endsAt,
      tag: `${msg.code}:${a.id}`,
      url: `/app/project/${msg.code}`,
    },
  );
  // Forget browsers that unsubscribed, so they aren't tried again.
  for (const m of to) {
    if (m.webPush && gone.includes(m.webPush.endpoint)) await store.putMember(msg.code, { ...m, webPush: null });
  }
}
