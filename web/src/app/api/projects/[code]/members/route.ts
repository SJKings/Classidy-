import { getStore } from "@/lib/store";
import { deviceKeyFrom, handle, HttpError, joinSchema, json, loadProject, publicMember, readBody } from "@/lib/api";
import { hashKey, memberColor, memberHasKey, newId } from "@/lib/codes";
import type { StoredMember } from "@/lib/types";

const MAX_MEMBERS = 300;

/** Join a project with a display name. Re-joining from the same device updates name and push token. */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/members">) => {
  const { code } = await loadProject((await ctx.params).code);
  const body = await readBody(req, joinSchema);
  const store = getStore();
  const members = await store.getMembers(code);
  const keyHash = hashKey(body.deviceKey);
  const existing = members.find((m) => memberHasKey(m, keyHash));

  if (!existing && members.length >= MAX_MEMBERS) throw new HttpError(409, "This project is full");

  const me: StoredMember = existing
    ? { ...existing, name: body.displayName, pushToken: body.pushToken ?? existing.pushToken ?? null }
    : {
        id: newId(),
        name: body.displayName,
        color: memberColor(members.length),
        joinedAt: new Date().toISOString(),
        keyHash,
        pushToken: body.pushToken ?? null,
      };
  await store.putMember(code, me);
  return json({ me: publicMember(me) }, existing ? 200 : 201);
});

/**
 * Leave a project on this device. If the member is also signed in on other
 * devices, only this device is removed and the member stays.
 */
export const DELETE = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/members">) => {
  const { code } = await loadProject((await ctx.params).code);
  const key = deviceKeyFrom(req);
  if (!key) throw new HttpError(401, "Missing device key");
  const store = getStore();
  const keyHash = hashKey(key);
  const me = (await store.getMembers(code)).find((m) => memberHasKey(m, keyHash));
  if (!me) return json({ ok: true });
  const keys = [me.keyHash, ...(me.extraKeyHashes ?? [])].filter((k) => k !== keyHash);
  if (keys.length === 0) {
    await store.deleteMember(code, me.id);
  } else {
    await store.putMember(code, { ...me, keyHash: keys[0], extraKeyHashes: keys.slice(1) });
  }
  return json({ ok: true });
});
