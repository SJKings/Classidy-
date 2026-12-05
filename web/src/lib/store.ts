import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { Redis } from "@upstash/redis";
import type { Activity, Project, StoredMember } from "./types";

/**
 * Storage for projects, members and activities.
 *
 * On Vercel, connect a database in the project's Storage tab:
 *  - Neon (Postgres): sets DATABASE_URL (or STORAGE_DATABASE_URL / POSTGRES_URL
 *    when connected with a prefix). Tables are created on first use.
 *  - Upstash Redis: sets KV_REST_API_URL + KV_REST_API_TOKEN (or
 *    UPSTASH_REDIS_REST_*).
 * Without either (local dev) data lives in memory and is lost on restart.
 */
export interface Store {
  createProject(project: Project): Promise<boolean>; // false if code taken
  getProject(code: string): Promise<Project | null>;
  /** Overwrite an existing project's details (e.g. a new owner). */
  updateProject(project: Project): Promise<void>;
  getMembers(code: string): Promise<StoredMember[]>;
  putMember(code: string, member: StoredMember): Promise<void>;
  deleteMember(code: string, id: string): Promise<void>;
  getActivities(code: string): Promise<Activity[]>;
  putActivity(code: string, activity: Activity): Promise<void>;
  deleteActivity(code: string, id: string): Promise<void>;
  /** A number that goes up whenever the project's members or activities change. */
  getRevision(code: string): Promise<number>;
  /** True the first time a key is claimed (within about two days), false after that. */
  claimOnce(key: string): Promise<boolean>;
}

const k = {
  project: (c: string) => `cls:project:${c}`,
  members: (c: string) => `cls:members:${c}`,
  acts: (c: string) => `cls:acts:${c}`,
  rev: (c: string) => `cls:rev:${c}`,
};

/** Keep a project for 30 days after its last day, then let Redis drop it. */
function expiryFor(project: Project): number {
  const end = new Date(`${project.endDate}T23:59:59Z`).getTime();
  return Math.floor(end / 1000) + 30 * 24 * 3600;
}

function parse<T>(v: unknown): T {
  return (typeof v === "string" ? JSON.parse(v) : v) as T;
}

class RedisStore implements Store {
  constructor(private redis: Redis) {}

  async createProject(project: Project) {
    const ok = await this.redis.set(k.project(project.code), JSON.stringify(project), { nx: true });
    if (ok) await this.redis.expireat(k.project(project.code), expiryFor(project));
    return ok === "OK";
  }
  async getProject(code: string) {
    const v = await this.redis.get(k.project(code));
    return v ? parse<Project>(v) : null;
  }
  async updateProject(project: Project) {
    await this.redis.set(k.project(project.code), JSON.stringify(project), { xx: true });
    await this.redis.expireat(k.project(project.code), expiryFor(project));
    await this.bump(project.code, project);
  }
  async getMembers(code: string) {
    const all = await this.redis.hgetall<Record<string, unknown>>(k.members(code));
    return all ? Object.values(all).map((v) => parse<StoredMember>(v)) : [];
  }
  async putMember(code: string, member: StoredMember) {
    await this.redis.hset(k.members(code), { [member.id]: JSON.stringify(member) });
    const p = await this.getProject(code);
    if (p) await this.redis.expireat(k.members(code), expiryFor(p));
    await this.bump(code, p);
  }
  async deleteMember(code: string, id: string) {
    await this.redis.hdel(k.members(code), id);
    await this.bump(code);
  }
  async getActivities(code: string) {
    const all = await this.redis.hgetall<Record<string, unknown>>(k.acts(code));
    return all ? Object.values(all).map((v) => parse<Activity>(v)) : [];
  }
  async putActivity(code: string, activity: Activity) {
    await this.redis.hset(k.acts(code), { [activity.id]: JSON.stringify(activity) });
    const p = await this.getProject(code);
    if (p) await this.redis.expireat(k.acts(code), expiryFor(p));
    await this.bump(code, p);
  }
  async deleteActivity(code: string, id: string) {
    await this.redis.hdel(k.acts(code), id);
    await this.bump(code);
  }
  async getRevision(code: string) {
    return Number((await this.redis.get(k.rev(code))) ?? 0);
  }
  async claimOnce(key: string) {
    return (await this.redis.set(`cls:once:${key}`, 1, { nx: true, ex: 2 * 86400 })) === "OK";
  }
  private async bump(code: string, project?: Project | null) {
    await this.redis.incr(k.rev(code));
    const p = project ?? (await this.getProject(code));
    if (p) await this.redis.expireat(k.rev(code), expiryFor(p));
  }
}

class PostgresStore implements Store {
  private ready: Promise<void> | null = null;
  constructor(private sql: NeonQueryFunction<false, false>) {}

  /** Create tables once per server instance. */
  private init() {
    this.ready ??= (async () => {
      await this.sql`CREATE TABLE IF NOT EXISTS cls_projects (
        code text PRIMARY KEY, data jsonb NOT NULL, expires_at timestamptz NOT NULL)`;
      await this.sql`ALTER TABLE cls_projects ADD COLUMN IF NOT EXISTS rev bigint NOT NULL DEFAULT 0`;
      await this.sql`CREATE TABLE IF NOT EXISTS cls_members (
        code text NOT NULL, id text NOT NULL, data jsonb NOT NULL, PRIMARY KEY (code, id))`;
      await this.sql`CREATE TABLE IF NOT EXISTS cls_activities (
        code text NOT NULL, id text NOT NULL, data jsonb NOT NULL, PRIMARY KEY (code, id))`;
      await this.sql`CREATE TABLE IF NOT EXISTS cls_once (key text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())`;
    })().catch((e) => {
      this.ready = null;
      throw e;
    });
    return this.ready;
  }

  async createProject(project: Project) {
    await this.init();
    const expires = new Date(expiryFor(project) * 1000).toISOString();
    await this.purgeExpired();
    const rows = await this.sql`INSERT INTO cls_projects (code, data, expires_at)
      VALUES (${project.code}, ${JSON.stringify(project)}::jsonb, ${expires})
      ON CONFLICT (code) DO NOTHING RETURNING code`;
    return rows.length === 1;
  }
  async getProject(code: string) {
    await this.init();
    const rows = await this.sql`SELECT data FROM cls_projects
      WHERE code = ${code} AND expires_at >= now()`;
    return rows.length ? parse<Project>(rows[0].data) : null;
  }
  async updateProject(project: Project) {
    await this.init();
    await this.sql`UPDATE cls_projects SET data = ${JSON.stringify(project)}::jsonb, rev = rev + 1 WHERE code = ${project.code}`;
  }
  async getMembers(code: string) {
    await this.init();
    const rows = await this.sql`SELECT data FROM cls_members WHERE code = ${code}`;
    return rows.map((r) => parse<StoredMember>(r.data));
  }
  async putMember(code: string, member: StoredMember) {
    await this.init();
    await this.sql`INSERT INTO cls_members (code, id, data)
      VALUES (${code}, ${member.id}, ${JSON.stringify(member)}::jsonb)
      ON CONFLICT (code, id) DO UPDATE SET data = EXCLUDED.data`;
    await this.bump(code);
  }
  async deleteMember(code: string, id: string) {
    await this.init();
    await this.sql`DELETE FROM cls_members WHERE code = ${code} AND id = ${id}`;
    await this.bump(code);
  }
  async getActivities(code: string) {
    await this.init();
    const rows = await this.sql`SELECT data FROM cls_activities WHERE code = ${code}`;
    return rows.map((r) => parse<Activity>(r.data));
  }
  async putActivity(code: string, activity: Activity) {
    await this.init();
    await this.sql`INSERT INTO cls_activities (code, id, data)
      VALUES (${code}, ${activity.id}, ${JSON.stringify(activity)}::jsonb)
      ON CONFLICT (code, id) DO UPDATE SET data = EXCLUDED.data`;
    await this.bump(code);
  }
  async deleteActivity(code: string, id: string) {
    await this.init();
    await this.sql`DELETE FROM cls_activities WHERE code = ${code} AND id = ${id}`;
    await this.bump(code);
  }
  async getRevision(code: string) {
    await this.init();
    const rows = await this.sql`SELECT rev FROM cls_projects WHERE code = ${code}`;
    return rows.length ? Number(rows[0].rev) : 0;
  }
  async claimOnce(key: string) {
    await this.init();
    const rows = await this.sql`INSERT INTO cls_once (key) VALUES (${key}) ON CONFLICT (key) DO NOTHING RETURNING key`;
    return rows.length === 1;
  }
  private async bump(code: string) {
    await this.sql`UPDATE cls_projects SET rev = rev + 1 WHERE code = ${code}`;
  }

  /**
   * Delete projects 30 days after their last day (their expires_at), with
   * their members and activities. Runs whenever a project is created, so the
   * database never keeps old projects for long.
   */
  private async purgeExpired() {
    await this.sql`DELETE FROM cls_once WHERE at < now() - interval '2 days'`;
    const gone = await this.sql`DELETE FROM cls_projects WHERE expires_at < now() RETURNING code`;
    if (!gone.length) return;
    const codes = gone.map((r) => r.code as string);
    await this.sql`DELETE FROM cls_members WHERE code = ANY(${codes})`;
    await this.sql`DELETE FROM cls_activities WHERE code = ANY(${codes})`;
  }
}

class MemoryStore implements Store {
  private projects = new Map<string, Project>();
  private members = new Map<string, Map<string, StoredMember>>();
  private acts = new Map<string, Map<string, Activity>>();
  private revs = new Map<string, number>();
  private bump(code: string) {
    this.revs.set(code, (this.revs.get(code) ?? 0) + 1);
  }

  private bucket<T>(m: Map<string, Map<string, T>>, code: string) {
    let b = m.get(code);
    if (!b) m.set(code, (b = new Map()));
    return b;
  }
  async createProject(p: Project) {
    if (this.projects.has(p.code)) return false;
    this.projects.set(p.code, p);
    return true;
  }
  async getProject(code: string) {
    return this.projects.get(code) ?? null;
  }
  async updateProject(p: Project) {
    if (!this.projects.has(p.code)) return;
    this.projects.set(p.code, p);
    this.bump(p.code);
  }
  async getMembers(code: string) {
    return [...this.bucket(this.members, code).values()];
  }
  async putMember(code: string, m: StoredMember) {
    this.bucket(this.members, code).set(m.id, m);
    this.bump(code);
  }
  async deleteMember(code: string, id: string) {
    this.bucket(this.members, code).delete(id);
    this.bump(code);
  }
  async getActivities(code: string) {
    return [...this.bucket(this.acts, code).values()];
  }
  async putActivity(code: string, a: Activity) {
    this.bucket(this.acts, code).set(a.id, a);
    this.bump(code);
  }
  async deleteActivity(code: string, id: string) {
    this.bucket(this.acts, code).delete(id);
    this.bump(code);
  }
  async getRevision(code: string) {
    return this.revs.get(code) ?? 0;
  }
  private once = new Set<string>();
  async claimOnce(key: string) {
    if (this.once.has(key)) return false;
    this.once.add(key);
    return true;
  }
}

const globalForStore = globalThis as unknown as { __classidyStore?: Store };

export function getStore(): Store {
  if (globalForStore.__classidyStore) return globalForStore.__classidyStore;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  const pgUrl =
    process.env.DATABASE_URL ??
    process.env.STORAGE_DATABASE_URL ??
    process.env.POSTGRES_URL ??
    process.env.STORAGE_POSTGRES_URL;
  let store: Store;
  if (pgUrl) {
    store = new PostgresStore(neon(pgUrl));
  } else if (url && token) {
    store = new RedisStore(new Redis({ url, token }));
  } else {
    if (process.env.VERCEL_ENV === "production") {
      console.warn("[classidy] No database configured: using in-memory storage. Data will not persist.");
    }
    store = new MemoryStore();
  }
  globalForStore.__classidyStore = store;
  return store;
}
