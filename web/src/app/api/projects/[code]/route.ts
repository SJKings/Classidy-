import { handle, HttpError, json, loadBundle } from "@/lib/api";
import { formatCode, normaliseCode } from "@/lib/codes";

/** Everything needed to draw a project's timeline. Anyone with the code can read it. */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[code]">) => {
  const code = normaliseCode((await ctx.params).code);
  const bundle = code ? await loadBundle(code) : null;
  if (!bundle) throw new HttpError(404, "No project with that code");
  return json({ ...bundle, displayCode: formatCode(bundle.project.code) });
});
