import type { Activity, Member, Project, ProjectBundle } from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://classidy.vercel.app').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit & { deviceKey?: string } = {}): Promise<T> {
  const { deviceKey, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      ...rest,
      headers: {
        'content-type': 'application/json',
        ...(deviceKey ? { authorization: `Bearer ${deviceKey}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(0, "Can't reach Classidy. Check your connection and try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? `Request failed (${res.status})`);
  return body as T;
}

export function normaliseCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatCode(code: string): string {
  const c = normaliseCode(code);
  return c.length === 6 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
}

export const api = {
  createProject: (body: {
    name: string;
    startDate: string;
    endDate: string;
    displayName: string;
    deviceKey: string;
    pushToken?: string | null;
  }) => request<{ project: Project; displayCode: string; me: Member }>('/projects', { method: 'POST', body: JSON.stringify(body) }),

  getProject: (code: string) => request<ProjectBundle>(`/projects/${normaliseCode(code)}`),

  join: (code: string, body: { displayName: string; deviceKey: string; pushToken?: string | null }) =>
    request<{ me: Member }>(`/projects/${normaliseCode(code)}/members`, { method: 'POST', body: JSON.stringify(body) }),

  leave: (code: string, deviceKey: string) =>
    request<{ ok: true }>(`/projects/${normaliseCode(code)}/members`, { method: 'DELETE', deviceKey }),

  addActivity: (
    code: string,
    deviceKey: string,
    body: Pick<Activity, 'title' | 'startsAt' | 'endsAt' | 'remindMinutes' | 'notifyAll' | 'color'>,
  ) =>
    request<{ activity: Activity }>(`/projects/${normaliseCode(code)}/activities`, {
      method: 'POST',
      deviceKey,
      body: JSON.stringify(body),
    }),

  deleteActivity: (code: string, deviceKey: string, id: string) =>
    request<{ ok: true }>(`/projects/${normaliseCode(code)}/activities/${id}`, { method: 'DELETE', deviceKey }),
};
