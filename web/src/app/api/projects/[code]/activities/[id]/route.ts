import { getStore } from "@/lib/store";
import { handle, HttpError, json, loadProject, requireMember } from "@/lib/api";

/** Remove an activity. Its author or the project's owner may do this. */
export const DELETE = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/activities/[id]">) => {
  const params = await ctx.params;
  const { code, project } = await loadProject(params.code);
  const me = await requireMember(req, code);
  const store = getStore();
  const activity = (await store.getActivities(code)).find((a) => a.id === params.id);
  if (!activity) throw new HttpError(404, "Activity not found");
  if (activity.authorId !== me.id && project.ownerId !== me.id) {
    throw new HttpError(403, "Only the person who added it or the project owner can remove it");
  }
  await store.deleteActivity(code, activity.id);
  return json({ ok: true });
});
