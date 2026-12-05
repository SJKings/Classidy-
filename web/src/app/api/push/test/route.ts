import { z } from "zod";
import { handle, HttpError, json, readBody, subscriptionSchema } from "@/lib/api";
import { pushTo, webPushReady } from "@/lib/reminders";

/** Sends a test reminder to this browser right away, through the same push path as real ones. */
export const POST = handle(async (req: Request) => {
  if (!webPushReady()) throw new HttpError(503, "Push notifications are not set up");
  const { subscription } = await readBody(req, z.object({ subscription: subscriptionSchema }));
  const gone = await pushTo([subscription], {
    title: "Test reminder",
    body: "This is how Classidy reminds you when an activity is about to start.",
    tag: "classidy-test",
    url: "/app/alerts",
  });
  if (gone.length) throw new HttpError(410, "This browser's notification subscription has expired. Reload the page and try again.");
  return json({ ok: true });
});
