import { after } from "next/server";
import { getStore } from "@/lib/store";
import { deviceKeyFrom, handle, HttpError, joinSchema, json, loadProject, publicMember, readBody } from "@/lib/api";
import { hashKey, memberColor, newId } from "@/lib/codes";
import { queueReminder } from "@/lib/reminders";
import type { StoredMember } from "@/lib/types";

const MAX_MEMBERS = 300;

/** Join a project with a display name. Re-joining from the same device updates name and push token. */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/members">) => {
  const { code } = await loadProject((await ctx.params).code);
  const body = await readBody(req, joinSchema);
  const store = getStore();
  const members = await store.getMembers(code);
  const keyHash = hashKey(body.deviceKey);
  const existing = members.find((m) => m.keyHash === keyHash);

  if (!existing && members.length >= MAX_MEMBERS) throw new HttpError(409, "This project is full");

  // `webPush` left out keeps what the member had; null turns browser push off.
  const webPush = body.webPush === undefined ? (existing?.webPush ?? null) : body.webPush;
  const me: StoredMember = existing
    ? { ...existing, name: body.displayName, pushToken: body.pushToken ?? existing.pushToken ?? null, webPush }
    : {
        id: newId(),
        name: body.displayName,
        color: memberColor(members.length),
        joinedAt: new Date().toISOString(),
        keyHash,
        pushToken: body.pushToken ?? null,
        webPush,
      };
  const unchanged =
    existing && existing.name === me.name && existing.pushToken === me.pushToken && existing.webPush?.endpoint === me.webPush?.endpoint;
  // The app re-sends this on every start; only write (and wake everyone's screens) when something changed.
  if (!unchanged) await store.putMember(code, me);

  // A browser newly subscribed: queue its reminders for activities already on the timeline.
  if (me.webPush && me.webPush.endpoint !== existing?.webPush?.endpoint) {
    after(async () => {
      for (const a of await store.getActivities(code)) await queueReminder(code, a);
    });
  }
  return json({ me: publicMember(me) }, existing ? 200 : 201);
});

/** Leave a project (this device only). */
export const DELETE = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/members">) => {
  const { code, project } = await loadProject((await ctx.params).code);
  const key = deviceKeyFrom(req);
  if (!key) throw new HttpError(401, "Missing device key");
  const store = getStore();
  const members = await store.getMembers(code);
  const me = members.find((m) => m.keyHash === hashKey(key));
  if (me) {
    await store.deleteMember(code, me.id);
    // The owner left: the longest-standing member takes over, so someone can still tidy up activities.
    if (project.ownerId === me.id) {
      const next = members.filter((m) => m.id !== me.id).sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))[0];
      if (next) await store.updateProject({ ...project, ownerId: next.id });
    }
  }
  return json({ ok: true });
});
