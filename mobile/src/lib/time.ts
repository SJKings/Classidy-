/** Local-time helpers. Activities are stored in UTC and shown in the device's time zone. */

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function projectDays(startDate: string, endDate: string): Date[] {
  const out: Date[] = [];
  const d = parseDay(startDate);
  const end = parseDay(endDate);
  while (d <= end && out.length < 400) {
    out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function hhmm(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function hhmmss(d: Date): string {
  return `${hhmm(d)}:${pad(d.getSeconds())}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function weekdayShort(d: Date): string {
  return WEEKDAYS[d.getDay()];
}

export function longDate(d: Date): string {
  return `${weekdayShort(d)}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function rangeLabel(startDate: string, endDate: string): string {
  const s = parseDay(startDate);
  const e = parseDay(endDate);
  if (startDate === endDate) return `${s.getDate()} ${MONTHS[s.getMonth()]}`;
  if (s.getMonth() === e.getMonth()) return `${s.getDate()} – ${e.getDate()} ${MONTHS[e.getMonth()]}`;
  return `${s.getDate()} ${MONTHS[s.getMonth()]} – ${e.getDate()} ${MONTHS[e.getMonth()]}`;
}

export function durationLabel(startsAt: string, endsAt: string): string {
  const mins = Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}

export function reminderShort(minutes: number | null): string | null {
  if (minutes === null) return null;
  if (minutes === 0) return 'start';
  return minutes === 60 ? '1h' : `${minutes}m`;
}

/** "in 18 min", "in 2 h", "now", "11:30" (later today) or "Fri 16:00". */
export function relativeStart(iso: string, now = new Date()): string {
  const t = new Date(iso);
  const diff = Math.round((t.getTime() - now.getTime()) / 60000);
  if (diff <= 0 && diff > -1) return 'now';
  if (diff > 0 && diff < 60) return `in ${diff} min`;
  if (dayKey(t) === dayKey(now)) return hhmm(t);
  return `${weekdayShort(t)} ${hhmm(t)}`;
}

/** Combine a local day and "HH:MM" into an ISO timestamp. */
export function toIso(day: Date, time: Date): string {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes(), 0, 0);
  return d.toISOString();
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join('') || '?'
  );
}
