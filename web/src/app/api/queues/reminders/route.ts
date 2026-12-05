import { handleCallback } from "@vercel/queue";
import { handleReminder, type ReminderMessage } from "@/lib/reminders";

/** Consumer of the "reminders" topic (registered in vercel.json). Vercel calls it; it has no other use. */
export const POST = handleCallback<ReminderMessage>(async (message) => handleReminder(message), {
  retry: (_err, meta) => (meta.deliveryCount > 4 ? { acknowledge: true } : { afterSeconds: 20 }),
});
