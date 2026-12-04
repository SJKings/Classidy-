// Mirrors web/src/lib/types.ts (the API's shapes).
export type Project = {
  code: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  ownerId: string;
  createdAt: string;
};

export type Member = { id: string; name: string; color: string; joinedAt: string };

export type Activity = {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  startsAt: string; // ISO, UTC
  endsAt: string;
  remindMinutes: 0 | 5 | 15 | 30 | 60 | null;
  notifyAll: boolean;
  color: string;
  createdAt: string;
};

export type ProjectBundle = { project: Project; members: Member[]; activities: Activity[]; displayCode: string };

/** A project this device has joined, as kept on the device. */
export type JoinedProject = { code: string; name: string; memberId: string; joinedAt: string };
