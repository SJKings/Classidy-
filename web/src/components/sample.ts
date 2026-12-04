// Illustrative data for the marketing mock-ups on the landing page.
export const people = [
  { i: "SC", c: "#F59E0B" },
  { i: "EJ", c: "#16A34A" },
  { i: "RA", c: "#7C3AED" },
  { i: "MB", c: "#EF4444" },
  { i: "JS", c: "#2563EB" },
];

export const phoneItems = [
  { time: "09:00", title: "Morning stand-up", who: "Sarah Campbell", i: "SC", c: "#F59E0B", range: "30m", remind: "10m", bar: "#F59E0B" },
  { time: "09:30", title: "App wireframes review", who: "Jessica Smith", i: "JS", c: "#2563EB", range: "1h", remind: "15m", bar: "#2563EB" },
  { time: "10:45", title: "Design review", who: "Emily Jones", i: "EJ", c: "#16A34A", range: "45m", remind: "5m", bar: "#EF4444", nowBefore: true },
  { time: "12:00", title: "Team lunch", who: "Ryan Anderson", i: "RA", c: "#7C3AED", range: "1h", remind: "30m", bar: "#16A34A" },
  { time: "14:00", title: "Food app prototype test", who: "Michael Brown", i: "MB", c: "#EF4444", range: "1h 30m", remind: "15m", bar: "#7C3AED" },
  { time: "16:00", title: "Launch checklist", who: "David Wilson", i: "DW", c: "#0EA5E9", range: "30m", remind: "start", bar: "#F59E0B" },
];

// [title, startHour, endHour, row, who, initials, avatarColour, barColour, reminder]
export const tabletItems: [string, number, number, number, string, string, string, string, string][] = [
  ["Stand-up & planning", 8.5, 10, 0, "Sarah Campbell", "SC", "#F59E0B", "#F59E0B", "10m"],
  ["Research webapp module", 13, 15.5, 0, "Ryan Anderson", "RA", "#7C3AED", "#2563EB", "15m"],
  ["App wireframes review", 9.5, 11.5, 1, "Jessica Smith", "JS", "#2563EB", "#2563EB", "15m"],
  ["Food app prototype test", 14, 16.25, 1, "Michael Brown", "MB", "#EF4444", "#7C3AED", "15m"],
  ["Design review", 10.75, 12.5, 2, "Emily Jones", "EJ", "#16A34A", "#EF4444", "5m"],
  ["Launch checklist", 16, 18.25, 2, "David Wilson", "DW", "#0EA5E9", "#F59E0B", "start"],
  ["Team lunch", 12.25, 13.75, 3, "Ryan Anderson", "RA", "#7C3AED", "#16A34A", "30m"],
  ["Scope copy for website", 15, 17.25, 3, "Emily Jones", "EJ", "#16A34A", "#EF4444", "10m"],
  ["Crypto wireframes", 8, 10.5, 4, "David Wilson", "DW", "#0EA5E9", "#2563EB", "15m"],
  ["Press kit hand-off", 13.5, 15.75, 4, "Sarah Campbell", "SC", "#F59E0B", "#16A34A", "1h"],
  ["Gym app low-fi wireframes", 11, 13.25, 5, "Jessica Smith", "JS", "#2563EB", "#F59E0B", "15m"],
  ["Retro & wrap-up", 17, 19.75, 5, "Michael Brown", "MB", "#EF4444", "#7C3AED", "5m"],
];
