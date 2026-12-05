import { json } from "@/lib/api";

/** The public key browsers need to subscribe to Classidy's push notifications (null when push is off). */
export function GET() {
  return json({ publicKey: process.env.VAPID_PUBLIC_KEY ?? null });
}
