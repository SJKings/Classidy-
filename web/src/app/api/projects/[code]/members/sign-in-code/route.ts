import { getStore } from "@/lib/store";
import { handle, json, loadProject, requireMember } from "@/lib/api";
import { formatSignInCode, hashSignInSecret, newSignInSecret } from "@/lib/codes";

/**
 * Make a new sign-in code for the calling member, so they can open the project
 * as themselves on another device. Only a hash is stored, so the code is shown
 * once; making a new one replaces (and turns off) the previous one.
 */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/projects/[code]/members/sign-in-code">) => {
  const { code } = await loadProject((await ctx.params).code);
  const me = await requireMember(req, code);
  const secret = newSignInSecret();
  await getStore().putMember(code, { ...me, signInHash: hashSignInSecret(code, secret) });
  return json({ signInCode: formatSignInCode(code, secret) });
});
