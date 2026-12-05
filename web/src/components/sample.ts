// Illustrative data for the marketing mock-ups on the landing page.
export const people = [
  { i: "SC", c: "#F59E0B" },
  { i: "EJ", c: "#16A34A" },
  { i: "RA", c: "#7C3AED" },
  { i: "MB", c: "#EF4444" },
  { i: "JS", c: "#2563EB" },
];

export type PhoneItem = { time: string; title: string; who: string; i: string; c: string; range: string; remind: string; bar: string; live?: boolean; nowBefore?: boolean };

export const phoneItems: PhoneItem[] = [
  { time: "09:00", title: "Morning stand-up", who: "Sarah Campbell", i: "SC", c: "#F59E0B", range: "30m", remind: "10m", bar: "#F59E0B" },
  { time: "09:30", title: "App wireframes review", who: "Jessica Smith", i: "JS", c: "#2563EB", range: "1h", remind: "15m", bar: "#5B7CFA" },
  { time: "10:45", title: "Design review", who: "Emily Jones", i: "EJ", c: "#16A34A", range: "45m", remind: "5m", bar: "#EF4444", live: true },
  { time: "11:30", title: "Launch checklist", who: "David Wilson", i: "DW", c: "#0EA5E9", range: "30m", remind: "5m", bar: "#F59E0B", nowBefore: true },
  { time: "12:00", title: "Team lunch", who: "Ryan Anderson", i: "RA", c: "#7C3AED", range: "1h", remind: "30m", bar: "#16A34A" },
  { time: "14:00", title: "Food app prototype test", who: "Michael Brown", i: "MB", c: "#EF4444", range: "1h 30m", remind: "15m", bar: "#7C3AED" },
];

// [title, startHour, endHour, row, who, initials, avatarColour, barColour, reminder, live]
export const tabletItems: [string, number, number, number, string, string, string, string, string, boolean?][] = [
  ["Stand-up & planning", 8.25, 9, 0, "Sarah Campbell", "SC", "#F59E0B", "#F59E0B", "10m"],
  ["App wireframes review", 9.5, 10.5, 1, "Jessica Smith", "JS", "#2563EB", "#5B7CFA", "15m"],
  ["Design review", 10.75, 11.5, 2, "Emily Jones", "EJ", "#16A34A", "#EF4444", "5m", true],
  ["Launch checklist", 11.5, 12, 0, "David Wilson", "DW", "#0EA5E9", "#F59E0B", "5m"],
  ["Team lunch", 12.25, 13.25, 1, "Ryan Anderson", "RA", "#7C3AED", "#16A34A", "30m"],
  ["Research webapp module", 13, 15, 3, "Ryan Anderson", "RA", "#7C3AED", "#5B7CFA", "15m"],
  ["Food app prototype test", 14, 15.5, 0, "Michael Brown", "MB", "#EF4444", "#7C3AED", "15m"],
  ["Press kit hand-off", 14.5, 15.25, 2, "Sarah Campbell", "SC", "#F59E0B", "#16A34A", "1h"],
  ["Scope copy for website", 15.5, 17, 1, "Emily Jones", "EJ", "#16A34A", "#EF4444", "10m"],
  ["Retro & wrap-up", 17, 18, 3, "Michael Brown", "MB", "#EF4444", "#7C3AED", "5m"],
];
