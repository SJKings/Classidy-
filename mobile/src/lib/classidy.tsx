import * as Notifications from 'expo-notifications';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { api, ApiError, normaliseCode } from './api';
import { getPushToken, setupNotifications, syncReminders, ensurePermission } from './notifications';
import * as storage from './storage';
import type { Activity, JoinedProject, ProjectBundle } from './types';

type NewActivity = Pick<Activity, 'title' | 'startsAt' | 'endsAt' | 'remindMinutes' | 'notifyAll' | 'color'>;

type Ctx = {
  ready: boolean;
  displayName: string;
  joined: JoinedProject[];
  bundles: Record<string, ProjectBundle | undefined>;
  /** Codes whose project no longer exists on the server. */
  missing: Record<string, boolean>;
  refreshing: boolean;
  lastError: string | null;
  refreshAll: () => Promise<void>;
  refresh: (code: string) => Promise<ProjectBundle | null>;
  setName: (name: string) => Promise<void>;
  createProject: (input: { name: string; startDate: string; endDate: string; displayName: string }) => Promise<string>;
  joinProject: (code: string, displayName: string) => Promise<string>;
  /** Open a project on this device as an existing member, with their sign-in code. */
  signInToProject: (code: string, secret: string) => Promise<string>;
  /** A new sign-in code for me in this project (turns off the previous one). */
  newSignInCode: (code: string) => Promise<string>;
  leaveProject: (code: string) => Promise<void>;
  addActivity: (code: string, input: NewActivity) => Promise<void>;
  deleteActivity: (code: string, id: string) => Promise<void>;
  memberIdFor: (code: string) => string | undefined;
};

const ClassidyContext = createContext<Ctx | null>(null);

export function useClassidy(): Ctx {
  const ctx = useContext(ClassidyContext);
  if (!ctx) throw new Error('useClassidy must be used inside <ClassidyProvider>');
  return ctx;
}

export function ClassidyProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [joined, setJoined] = useState<JoinedProject[]>([]);
  const [bundles, setBundles] = useState<Record<string, ProjectBundle | undefined>>({});
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  // Refs so async work always sees the latest values; every write to
  // `joined`/`bundles` below goes through these refs first.
  const joinedRef = useRef(joined);
  const bundlesRef = useRef(bundles);
  const keyRef = useRef<string>('');
  const pushRef = useRef<string | null>(null);

  const persistJoined = useCallback(async (list: JoinedProject[]) => {
    joinedRef.current = list;
    setJoined(list);
    await storage.saveJoinedProjects(list);
  }, []);

  const putBundle = useCallback((b: ProjectBundle) => {
    bundlesRef.current = { ...bundlesRef.current, [b.project.code]: b };
    setBundles(bundlesRef.current);
    void storage.cacheBundle(b);
  }, []);

  const reschedule = useCallback(async () => {
    try {
      await syncReminders(joinedRef.current, bundlesRef.current);
    } catch (err) {
      console.warn('[classidy] could not schedule reminders', err);
    }
  }, []);

  const fetchOne = useCallback(
    async (code: string): Promise<ProjectBundle | null> => {
      try {
        const b = await api.getProject(code);
        putBundle(b);
        setMissing((m) => ({ ...m, [code]: false }));
        // Keep the project's name on the device in step with the server.
        const list = joinedRef.current;
        const j = list.find((p) => p.code === code);
        if (j && j.name !== b.project.name) {
          await persistJoined(list.map((p) => (p.code === code ? { ...p, name: b.project.name } : p)));
        }
        return b;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) setMissing((m) => ({ ...m, [code]: true }));
        throw err;
      }
    },
    [persistJoined, putBundle],
  );

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    const results = await Promise.allSettled(joinedRef.current.map((p) => fetchOne(p.code)));
    const failed = results.find((r) => r.status === 'rejected' && !(r.reason instanceof ApiError && r.reason.status === 404));
    setLastError(failed && failed.status === 'rejected' ? (failed.reason as Error).message : null);
    setRefreshing(false);
    await reschedule();
  }, [fetchOne, reschedule]);

  const refresh = useCallback(
    async (code: string) => {
      try {
        const b = await fetchOne(code);
        setLastError(null);
        await reschedule();
        return b;
      } catch (err) {
        setLastError((err as Error).message);
        return null;
      }
    },
    [fetchOne, reschedule],
  );

  // Start-up: load what's on the device, show it, then sync.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await setupNotifications().catch(() => undefined);
      keyRef.current = await storage.getDeviceKey();
      const [name, list] = await Promise.all([storage.getDisplayName(), storage.getJoinedProjects()]);
      const cached = await Promise.all(list.map((p) => storage.getCachedBundle(p.code)));
      if (cancelled) return;
      setDisplayName(name);
      joinedRef.current = list;
      setJoined(list);
      const map: Record<string, ProjectBundle> = {};
      cached.forEach((b) => b && (map[b.project.code] = b));
      bundlesRef.current = map;
      setBundles(map);
      setReady(true);
      void refreshAll();

      // Register for pushes (new activities) once we can.
      pushRef.current = await getPushToken();
      if (pushRef.current && name) {
        for (const p of list) {
          api.join(p.code, { displayName: name, deviceKey: keyRef.current, pushToken: pushRef.current }).catch(() => undefined);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh when the app comes back to the foreground, and every minute while open.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void refreshAll());
    const id = setInterval(() => AppState.currentState === 'active' && void refreshAll(), 60_000);
    return () => {
      sub.remove();
      clearInterval(id);
    };
  }, [refreshAll]);

  // A push saying someone added an activity: pull that project now.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationReceivedListener((n) => {
      const data = n.request.content.data as { type?: string; code?: string } | null;
      if (data?.type === 'activity-added' && data.code) void refresh(data.code);
    });
    return () => sub.remove();
  }, [refresh]);

  const remember = useCallback(
    async (code: string, name: string, memberId: string) => {
      const list = joinedRef.current.filter((p) => p.code !== code);
      await persistJoined([{ code, name, memberId, joinedAt: new Date().toISOString() }, ...list]);
    },
    [persistJoined],
  );

  const setName = useCallback(
    async (name: string) => {
      const clean = name.trim();
      await storage.setDisplayName(clean);
      setDisplayName(clean);
      // Members' names live on the server too; update them everywhere.
      await Promise.allSettled(
        joinedRef.current.map((p) =>
          api.join(p.code, { displayName: clean, deviceKey: keyRef.current, pushToken: pushRef.current }),
        ),
      );
      void refreshAll();
    },
    [refreshAll],
  );

  const value = useMemo<Ctx>(
    () => ({
      ready,
      displayName,
      joined,
      bundles,
      missing,
      refreshing,
      lastError,
      refreshAll,
      refresh,
      setName,
      memberIdFor: (code) => joined.find((p) => p.code === normaliseCode(code))?.memberId,
      createProject: async ({ name, startDate, endDate, displayName: who }) => {
        await ensurePermission().catch(() => false);
        if (!pushRef.current) pushRef.current = await getPushToken();
        await storage.setDisplayName(who);
        setDisplayName(who);
        const res = await api.createProject({
          name,
          startDate,
          endDate,
          displayName: who,
          deviceKey: keyRef.current,
          pushToken: pushRef.current,
        });
        await remember(res.project.code, res.project.name, res.me.id);
        await fetchOne(res.project.code).catch(() => undefined);
        await reschedule();
        return res.project.code;
      },
      joinProject: async (rawCode, who) => {
        const code = normaliseCode(rawCode);
        await ensurePermission().catch(() => false);
        if (!pushRef.current) pushRef.current = await getPushToken();
        const bundle = await api.getProject(code); // 404s with a clear message for a wrong code
        const res = await api.join(code, { displayName: who, deviceKey: keyRef.current, pushToken: pushRef.current });
        await storage.setDisplayName(who);
        setDisplayName(who);
        await remember(code, bundle.project.name, res.me.id);
        putBundle(bundle);
        await fetchOne(code).catch(() => undefined);
        await reschedule();
        return code;
      },
      signInToProject: async (rawCode, secret) => {
        const code = normaliseCode(rawCode);
        await ensurePermission().catch(() => false);
        if (!pushRef.current) pushRef.current = await getPushToken();
        const bundle = await api.getProject(code);
        const res = await api.signIn(code, { secret, deviceKey: keyRef.current, pushToken: pushRef.current });
        if (!displayName) {
          await storage.setDisplayName(res.me.name);
          setDisplayName(res.me.name);
        }
        await remember(code, bundle.project.name, res.me.id);
        putBundle(bundle);
        await fetchOne(code).catch(() => undefined);
        await reschedule();
        return code;
      },
      newSignInCode: async (code) => (await api.newSignInCode(code, keyRef.current)).signInCode,
      leaveProject: async (code) => {
        await api.leave(code, keyRef.current).catch(() => undefined);
        await persistJoined(joinedRef.current.filter((p) => p.code !== code));
        const next = { ...bundlesRef.current };
        delete next[code];
        bundlesRef.current = next;
        setBundles(next);
        await storage.forgetBundle(code);
        await reschedule();
      },
      addActivity: async (code, input) => {
        await api.addActivity(code, keyRef.current, input);
        await fetchOne(code);
        await reschedule();
      },
      deleteActivity: async (code, id) => {
        await api.deleteActivity(code, keyRef.current, id);
        await fetchOne(code);
        await reschedule();
      },
    }),
    [ready, displayName, joined, bundles, missing, refreshing, lastError, refreshAll, refresh, setName, remember, fetchOne, putBundle, persistJoined, reschedule],
  );

  return <ClassidyContext.Provider value={value}>{children}</ClassidyContext.Provider>;
}
