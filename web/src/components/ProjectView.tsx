"use client";

import { Bell, Check, Clock, Copy } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { Activity, Member, ProjectBundle } from "@/lib/types";

const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const TIME = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function projectDays(startDate: string, endDate: string): Date[] {
  const out: Date[] = [];
  const d = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  while (d <= end && out.length < 400) {
    out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function duration(a: Activity) {
  const mins = Math.round((Date.parse(a.endsAt) - Date.parse(a.startsAt)) / 60000);
  const h = Math.floor(mins / 60), m = mins % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
}

function reminderLabel(a: Activity) {
  if (a.remindMinutes === null) return null;
  if (a.remindMinutes === 0) return "start";
  return a.remindMinutes === 60 ? "1h" : `${a.remindMinutes}m`;
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
}

function Avatar({ member, name, size }: { member?: Member; name: string; size: number }) {
  return (
    <span className="avatar" title={name} style={{ width: size, height: size, background: member?.color ?? "#64748B", fontSize: size * 0.36 }}>
      {initials(name)}
    </span>
  );
}

function Card({ a, member }: { a: Activity; member?: Member }) {
  const r = reminderLabel(a);
  return (
    <>
      <span className="bar" style={{ background: a.color }} />
      <div className="body">
        <span className="title">{a.title}</span>
        <div className="meta">
          <Avatar member={member} name={a.authorName} size={22} />
          <span className="who">{a.authorName}</span>
          <span className="chip chip-grey"><Clock size={12} aria-hidden="true" />{duration(a)}</span>
          {r && <span className="chip chip-blue" aria-label={`Reminder ${r}`}><Bell size={12} aria-hidden="true" />{r}</span>}
        </div>
      </div>
    </>
  );
}

function subscribeClock(cb: () => void) {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
}

export function ProjectView({ bundle, displayCode }: { bundle: ProjectBundle; displayCode: string }) {
  const { project, members, activities } = bundle;
  // The viewer's clock: null while server-rendering, then ticks every 30s.
  const nowMs = useSyncExternalStore(subscribeClock, () => Math.floor(Date.now() / 30_000) * 30_000, () => null);
  const now = nowMs === null ? null : new Date(nowMs);
  const [copied, setCopied] = useState(false);
  const days = useMemo(() => projectDays(project.startDate, project.endDate), [project.startDate, project.endDate]);
  const [picked, setPicked] = useState<string | null>(null);
  const today = now ? dayKey(now) : null;
  const selected = picked ?? (today && today >= project.startDate && today <= project.endDate ? today : project.startDate);

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const dayActs = activities.filter((a) => dayKey(new Date(a.startsAt)) === selected);
  const isToday = now && dayKey(now) === selected;
  const started = now && dayKey(now) > project.endDate ? "Finished" : now && dayKey(now) < project.startDate ? "Upcoming" : "In progress";

  // Gantt geometry: whole hours that cover the day's activities, at least 08:00–18:00.
  const hourOf = (iso: string) => { const d = new Date(iso); return d.getHours() + d.getMinutes() / 60; };
  const startH = Math.min(8, ...dayActs.map((a) => Math.floor(hourOf(a.startsAt))));
  const endH = Math.max(18, ...dayActs.map((a) => Math.min(24, Math.ceil(hourOf(a.endsAt) || 24))));
  const col = 90;
  const rows: Activity[][] = [];
  for (const a of dayActs) {
    const row = rows.find((r) => Date.parse(r[r.length - 1].endsAt) <= Date.parse(a.startsAt));
    if (row) row.push(a); else rows.push([a]);
  }
  const nowIndex = isToday ? dayActs.findIndex((a) => Date.parse(a.startsAt) > now!.getTime()) : -1;

  return (
    <>
      <div className="proj-head">
        <div className="wrap">
          <span className="crumbs">Shared project</span>
          <div className="proj-title">
            <h1>{project.name}</h1>
            <span className="pill pill-green">{started}</span>
            <div className="spacer" />
            <span className="avatars" aria-label={`${members.length} members`}>
              {members.slice(0, 5).map((m) => <Avatar key={m.id} member={m} name={m.name} size={34} />)}
              {members.length > 5 && <span className="avatar" style={{ width: 34, height: 34, background: "#E2E8F0", color: "#334155", fontSize: 11 }}>+{members.length - 5}</span>}
            </span>
            <button
              className="code-chip"
              style={{ marginLeft: 12 }}
              onClick={async () => { await navigator.clipboard?.writeText(displayCode); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              aria-label={`Copy project code ${displayCode}`}
            >
              {displayCode} {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <div className="row" style={{ fontSize: 14, color: "#475569" }}>
            <span>Add your own activities and get reminders in the app.</span>
            <a className="btn btn-outline" href={`classidy://join?code=${project.code}`}>Open in Classidy</a>
          </div>
          <div className="days" role="group" aria-label="Day">
            {days.map((d) => (
              <button key={dayKey(d)} className="day" aria-pressed={dayKey(d) === selected} onClick={() => setPicked(dayKey(d))}>
                <span>{WEEKDAY.format(d)}</span>
                <span>{d.getDate()}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="wrap">
        {dayActs.length === 0 ? (
          <p className="empty">Nothing on this day yet. Open the project in the Classidy app to add an activity.</p>
        ) : (
          <>
            <div className="list only-narrow">
              {dayActs.map((a, i) => (
                <div key={a.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {i === nowIndex && <div className="now-line"><span style={{ width: 52, textAlign: "right" }}>{TIME.format(now!)}</span><i /></div>}
                  <div className="list-row">
                    <span className="list-time">{TIME.format(new Date(a.startsAt))}</span>
                    <div className="act-card"><Card a={a} member={byId.get(a.authorId)} /></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="gantt-wrap only-wide">
              <div className="gantt" style={{ width: (endH - startH) * col, height: 52 + rows.length * 74 }}>
                <div className="gantt-hours">
                  {Array.from({ length: endH - startH }, (_, k) => <span key={k} style={{ width: col }}>{String(startH + k).padStart(2, "0")}:00</span>)}
                </div>
                {Array.from({ length: endH - startH }, (_, k) => <span key={k} className="gantt-line" style={{ left: k * col }} />)}
                {isToday && hourOf(now!.toISOString()) >= startH && hourOf(now!.toISOString()) <= endH && (
                  <span className="gantt-now" style={{ left: (hourOf(now!.toISOString()) - startH) * col }} />
                )}
                {rows.flatMap((row, r) =>
                  row.map((a) => {
                    const s = hourOf(a.startsAt);
                    const e = dayKey(new Date(a.endsAt)) === selected ? hourOf(a.endsAt) : endH;
                    return (
                      <div key={a.id} className="act-card" style={{ left: (s - startH) * col + 3, width: Math.max(80, (e - s) * col - 6), top: 52 + r * 74 }}>
                        <Card a={a} member={byId.get(a.authorId)} />
                      </div>
                    );
                  }),
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
