/**
 * Sends notifications through Expo's push service to members who registered a
 * push token in the app. Best effort: failures are logged, never thrown.
 */
type PushMessage = { to: string; title: string; body: string; data?: Record<string, unknown> };

export async function sendPush(messages: PushMessage[]): Promise<void> {
  const valid = messages.filter((m) => /^Expo(nent)?PushToken\[.+\]$/.test(m.to));
  for (let i = 0; i < valid.length; i += 100) {
    const chunk = valid.slice(i, i + 100).map((m) => ({ ...m, sound: "default", channelId: "reminders" }));
    try {
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
        },
        body: JSON.stringify(chunk),
      });
      if (!res.ok) console.warn("[classidy] push failed", res.status, await res.text());
    } catch (err) {
      console.warn("[classidy] push error", err);
    }
  }
}
