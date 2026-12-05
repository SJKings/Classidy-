import { z } from "zod";
import { getStore } from "./store";
import { hashKey, normaliseCode } from "./codes";
import type { Member, ProjectBundle, StoredMember } from "./types";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

/** Wraps a handler so thrown HttpErrors become JSON error responses. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error("[classidy] unhandled", err);
      return json({ error: "Something went wrong" }, 500);
    }
  };
}

export async function readBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Body must be JSON");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new HttpError(400, first ? `${first.path.join(".") || "body"}: ${first.message}` : "Invalid body");
  }
  return parsed.data;
}

export async function loadProject(codeParam: string) {
  const code = normaliseCode(codeParam);
  if (!code) throw new HttpError(404, "No project with that code");
  const project = await getStore().getProject(code);
  if (!project) throw new HttpError(404, "No project with that code");
  return { code, project };
}

export function deviceKeyFrom(req: Request): string | null {
  const h = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.{16,200})$/.exec(h);
  return m ? m[1] : null;
}

/** The member this device is in the project, or a 401/403. */
export async function requireMember(req: Request, code: string): Promise<StoredMember> {
  const key = deviceKeyFrom(req);
  if (!key) throw new HttpError(401, "Missing device key");
  const keyHash = hashKey(key);
  const members = await getStore().getMembers(code);
  const me = members.find((m) => m.keyHash === keyHash);
  if (!me) throw new HttpError(403, "Join this project first");
  return me;
}

export function publicMember(m: StoredMember): Member {
  return { id: m.id, name: m.name, color: m.color, joinedAt: m.joinedAt };
}

export async function loadBundle(code: string): Promise<ProjectBundle | null> {
  const store = getStore();
  const [project, members, activities] = await Promise.all([
    store.getProject(code),
    store.getMembers(code),
    store.getActivities(code),
  ]);
  if (!project) return null;
  return {
    project,
    members: members.sort((a, b) => a.joinedAt.localeCompare(b.joinedAt)).map(publicMember),
    activities: activities.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
  };
}

// ---- request schemas -------------------------------------------------------

const name = z.string().trim().min(1, "required").max(40, "too long");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");
const deviceKey = z.string().min(16).max(200);
const pushToken = z.string().max(200).nullish();

/** A browser's push subscription (PushSubscription.toJSON()). */
export const subscriptionSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
const webPush = subscriptionSchema.nullish();

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(1, "required").max(60, "too long"),
    startDate: day,
    endDate: day,
    displayName: name,
    deviceKey,
    pushToken,
    webPush,
  })
  .refine((v) => v.endDate >= v.startDate, { message: "must be on or after startDate", path: ["endDate"] })
  .refine(
    (v) => (Date.parse(v.endDate) - Date.parse(v.startDate)) / 86_400_000 <= 366,
    { message: "a project can run for at most a year", path: ["endDate"] },
  );

export const joinSchema = z.object({ displayName: name, deviceKey, pushToken, webPush });

export const activitySchema = z
  .object({
    title: z.string().trim().min(1, "required").max(80, "too long"),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    remindMinutes: z.union([z.literal(0), z.literal(5), z.literal(15), z.literal(30), z.literal(60)]).nullable(),
    notifyAll: z.boolean(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  })
  .refine((v) => Date.parse(v.endsAt) > Date.parse(v.startsAt), { message: "must be after startsAt", path: ["endsAt"] })
  .refine((v) => Date.parse(v.endsAt) - Date.parse(v.startsAt) <= 7 * 86_400_000, {
    message: "an activity can last at most 7 days",
    path: ["endsAt"],
  });
