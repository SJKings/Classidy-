export type Project = {
  code: string; // normalised, no dash: "K4P29X"
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  ownerId: string;
  createdAt: string;
};

export type Member = {
  id: string;
  name: string;
  color: string;
  joinedAt: string;
};

/** Server-only shape: never send keyHash or pushToken to clients. */
export type StoredMember = Member & {
  keyHash: string;
  pushToken?: string | null;
  /** Browser push subscription (Classidy on the web), for reminders with the tab closed. */
  webPush?: WebPushSubscription | null;
};

export type WebPushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };

export const REMINDER_OPTIONS = [0, 5, 15, 30, 60] as const;
export type ReminderMinutes = (typeof REMINDER_OPTIONS)[number];

export const ACTIVITY_COLORS = ["#2563EB", "#EF4444", "#F59E0B", "#16A34A", "#7C3AED"] as const;

export type Activity = {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  startsAt: string; // ISO 8601, UTC
  endsAt: string; // ISO 8601, UTC
  remindMinutes: ReminderMinutes | null; // null = no reminder
  notifyAll: boolean;
  color: string;
  createdAt: string;
};

export type ProjectBundle = {
  project: Project;
  members: Member[];
  activities: Activity[];
};
