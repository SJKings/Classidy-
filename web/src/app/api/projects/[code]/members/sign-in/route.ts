import { getStore } from "@/lib/store";
import { handle, HttpError, json, loadProject, publicMember, readBody, signInSchema } from "@/lib/api";
import { hashKey, hashSignInSecret, memberHasKey, normaliseSignInSecret } from "@/lib/codes";

const MAX_DEVICES = 10;

/**
 * Sign this device in as an existing member, using the member's sign-in code.
 * The device then acts as that member: same name, can remove their activities.
 */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/members/sign-in">) => {
  const { code } = await loadProject((await ctx.params).code);
  const body = await readBody(req, signInSchema);
  const secret = normaliseSignInSecret(body.secret);
  const wrong = new HttpError(403, "That sign-in code isn't right. Check it, or ask for a new one.");
  if (!secret) throw wrong;

  const store = getStore();
  const members = await store.getMembers(code);
  const target = members.find((m) => m.signInHash && m.signInHash === hashSignInSecret(code, secret));
  if (!target) throw wrong;

  const keyHash = hashKey(body.deviceKey);
  if (memberHasKey(target, keyHash)) return json({ me: publicMember(target) });

  const other = members.find((m) => m.id !== target.id && memberHasKey(m, keyHash));
  if (other) {
    throw new HttpError(409, `This device is already in the project as ${other.name}. Leave the project first, then sign in.`);
  }

  const extra = [...(target.extraKeyHashes ?? []), keyHash].slice(-MAX_DEVICES);
  await store.putMember(code, {
    ...target,
    extraKeyHashes: extra,
    pushToken: body.pushToken ?? target.pushToken ?? null,
  });
  return json({ me: publicMember(target) });
});
