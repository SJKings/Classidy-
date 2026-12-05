import { after } from "next/server";
import { getStore } from "@/lib/store";
import { activitySchema, handle, HttpError, json, loadProject, readBody, requireMember } from "@/lib/api";
import { newId } from "@/lib/codes";
import { sendPush } from "@/lib/push";
import { queueReminder } from "@/lib/reminders";
import type { Activity } from "@/lib/types";

const MAX_ACTIVITIES = 1000;

/** Add a timed activity. Members with the app get a push so their reminders update. */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/activities">) => {
  const { code, project } = await loadProject((await ctx.params).code);
  const me = await requireMember(req, code);
  const body = await readBody(req, activitySchema);
  const store = getStore();

  if ((await store.getActivities(code)).length >= MAX_ACTIVITIES) {
    throw new HttpError(409, "This project has too many activities");
  }

  const activity: Activity = {
    id: newId(),
    title: body.title,
    authorId: me.id,
    authorName: me.name,
    startsAt: new Date(body.startsAt).toISOString(),
    endsAt: new Date(body.endsAt).toISOString(),
    remindMinutes: body.remindMinutes,
    notifyAll: body.notifyAll,
    color: body.color,
    createdAt: new Date().toISOString(),
  };
  await store.putActivity(code, activity);
  // Browser reminders (the phone app schedules its own on the device).
  after(() => queueReminder(code, activity));

  if (activity.notifyAll) {
    after(async () => {
      const others = (await store.getMembers(code)).filter((m) => m.id !== me.id && m.pushToken);
      await sendPush(
        others.map((m) => ({
          to: m.pushToken as string,
          title: `${project.name}`,
          body: `${me.name} added “${activity.title}”`,
          data: { type: "activity-added", code, activityId: activity.id },
        })),
      );
    });
  }

  return json({ activity }, 201);
});
