import { z } from "zod";
import { handle, HttpError, json, readBody, subscriptionSchema } from "@/lib/api";
import { pushTo, queueDirect, webPushReady } from "@/lib/reminders";

const notificationSchema = z.object({
  title: z.string().min(1).max(140),
  body: z.string().max(300).optional(),
  project: z.string().max(80).optional(),
  by: z.string().max(80).optional(),
  startsAt: z.string().max(40).optional(),
  endsAt: z.string().max(40).optional(),
  tag: z.string().max(100),
  url: z.string().startsWith("/app").max(200),
});

const snoozeSchema = z.object({
  subscription: subscriptionSchema,
  notification: notificationSchema,
  minutes: z.number().int().min(0).max(60).default(5),
});

/** Show this reminder again on this browser in a few minutes (the notification's "Snooze" button). */
export const POST = handle(async (req: Request) => {
  if (!webPushReady()) throw new HttpError(503, "Push notifications are not set up");
  const body = await readBody(req, snoozeSchema);
  if (body.minutes === 0) await pushTo([body.subscription], body.notification);
  else await queueDirect(body.subscription, body.notification, body.minutes * 60);
  return json({ ok: true });
});
