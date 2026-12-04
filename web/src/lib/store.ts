import { Redis } from "@upstash/redis";
import type { Activity, Project, StoredMember } from "./types";

/**
 * Storage for projects, members and activities.
 *
 * On Vercel, add the Upstash Redis integration (Storage tab → Upstash / Redis).
 * It sets KV_REST_API_URL + KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*), which
 * we pick up here. Without them (local dev) data lives in memory and is lost on
 * restart.
 */
export interface Store {
  createProject(project: Project): Promise<boolean>; // false if code taken
  getProject(code: string): Promise<Project | null>;
  getMembers(code: string): Promise<StoredMember[]>;
  putMember(code: string, member: StoredMember): Promise<void>;
  deleteMember(code: string, id: string): Promise<void>;
  getActivities(code: string): Promise<Activity[]>;
  putActivity(code: string, activity: Activity): Promise<void>;
  deleteActivity(code: string, id: string): Promise<void>;
}

const k = {
  project: (c: string) => `cls:project:${c}`,
  members: (c: string) => `cls:members:${c}`,
  acts: (c: string) => `cls:acts:${c}`,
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
  async getMembers(code: string) {
    const all = await this.redis.hgetall<Record<string, unknown>>(k.members(code));
    return all ? Object.values(all).map((v) => parse<StoredMember>(v)) : [];
  }
  async putMember(code: string, member: StoredMember) {
    await this.redis.hset(k.members(code), { [member.id]: JSON.stringify(member) });
    const p = await this.getProject(code);
    if (p) await this.redis.expireat(k.members(code), expiryFor(p));
  }
  async deleteMember(code: string, id: string) {
    await this.redis.hdel(k.members(code), id);
  }
  async getActivities(code: string) {
    const all = await this.redis.hgetall<Record<string, unknown>>(k.acts(code));
    return all ? Object.values(all).map((v) => parse<Activity>(v)) : [];
  }
  async putActivity(code: string, activity: Activity) {
    await this.redis.hset(k.acts(code), { [activity.id]: JSON.stringify(activity) });
    const p = await this.getProject(code);
    if (p) await this.redis.expireat(k.acts(code), expiryFor(p));
  }
  async deleteActivity(code: string, id: string) {
    await this.redis.hdel(k.acts(code), id);
  }
}

class MemoryStore implements Store {
  private projects = new Map<string, Project>();
  private members = new Map<string, Map<string, StoredMember>>();
  private acts = new Map<string, Map<string, Activity>>();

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
  async getMembers(code: string) {
    return [...this.bucket(this.members, code).values()];
  }
  async putMember(code: string, m: StoredMember) {
    this.bucket(this.members, code).set(m.id, m);
  }
  async deleteMember(code: string, id: string) {
    this.bucket(this.members, code).delete(id);
  }
  async getActivities(code: string) {
    return [...this.bucket(this.acts, code).values()];
  }
  async putActivity(code: string, a: Activity) {
    this.bucket(this.acts, code).set(a.id, a);
  }
  async deleteActivity(code: string, id: string) {
    this.bucket(this.acts, code).delete(id);
  }
}

const globalForStore = globalThis as unknown as { __classidyStore?: Store };

export function getStore(): Store {
  if (globalForStore.__classidyStore) return globalForStore.__classidyStore;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  let store: Store;
  if (url && token) {
    store = new RedisStore(new Redis({ url, token }));
  } else {
    if (process.env.VERCEL_ENV === "production") {
      console.warn("[classidy] No Redis configured: using in-memory storage. Data will not persist.");
    }
    store = new MemoryStore();
  }
  globalForStore.__classidyStore = store;
  return store;
}
