"use client";

import { Bell, Check, Clock, Copy } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
    <span className="avatar" title={name} style={{ width: size, height: size, background: member?.color ?? "#737887", fontSize: size * 0.36 }}>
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
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}

const TIME_S = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

/** Keeps `bundle` current: listens to the project's event stream and refetches on every change. */
function useLiveBundle(initial: ProjectBundle): ProjectBundle {
  const [bundle, setBundle] = useState(initial);
  const code = initial.project.code;
  useEffect(() => {
    let inFlight = false;
    let again = false;
    const pull = async () => {
      if (inFlight) { again = true; return; }
      inFlight = true;
      try {
        do {
          again = false;
          const r = await fetch(`/api/projects/${code}`, { cache: "no-store" });
          if (r.ok) setBundle(await r.json());
        } while (again);
      } catch {
        /* next change or reconnect tries again */
      } finally {
        inFlight = false;
      }
    };
    let connectedBefore = false;
    const es = new EventSource(`/api/projects/${code}/events`);
    es.addEventListener("ready", () => {
      if (connectedBefore) void pull(); // catch up after a reconnect
      connectedBefore = true;
    });
    es.addEventListener("change", () => void pull());
    return () => es.close();
  }, [code]);
  return bundle;
}

export function ProjectView({ bundle: initialBundle, displayCode }: { bundle: ProjectBundle; displayCode: string }) {
  const bundle = useLiveBundle(initialBundle);
  const { project, members, activities } = bundle;
  // The viewer's clock: null while server-rendering, then ticks every second.
  const nowMs = useSyncExternalStore(subscribeClock, () => Math.floor(Date.now() / 1000) * 1000, () => null);
  const now = nowMs === null ? null : new Date(nowMs);
  const [copied, setCopied] = useState(false);
  const days = useMemo(() => projectDays(project.startDate, project.endDate), [project.startDate, project.endDate]);
  const [picked, setPicked] = useState<string | null>(null);
  const today = now ? dayKey(now) : null;
  const selected = picked ?? (today && today >= project.startDate && today <= project.endDate ? today : project.startDate);

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  // Every activity that touches the selected day, including ones carried over from the day before.
  const [sy, sm, sd] = selected.split("-").map(Number);
  const dayStartMs = new Date(sy!, sm! - 1, sd!).getTime();
  const dayEndMs = new Date(sy!, sm! - 1, sd! + 1).getTime();
  const dayActs = activities.filter((a) => Date.parse(a.startsAt) < dayEndMs && Date.parse(a.endsAt) > dayStartMs);
  const hasActs = dayActs.length > 0;
  const isToday = now && dayKey(now) === selected;
  const started = now && dayKey(now) > project.endDate ? "Finished" : now && dayKey(now) < project.startDate ? "Upcoming" : "In progress";

  // Gantt geometry, as in the app: whole hours that cover the day's activities (at least 08:00–18:00),
  // columns stretched to the space there is, and bars wide enough for their titles to read.
  const hourOf = (iso: string) => { const d = new Date(iso); return d.getHours() + d.getMinutes() / 60; };
  const starts = dayActs.map((a) => (dayKey(new Date(a.startsAt)) === selected ? hourOf(a.startsAt) : 0));
  const ends = dayActs.map((a) => (dayKey(new Date(a.endsAt)) === selected ? hourOf(a.endsAt) : 24));
  const startH = Math.max(0, Math.min(8, ...starts.map(Math.floor)));
  const endH = Math.min(24, Math.max(18, ...ends.map(Math.ceil)));
  const [ganttW, setGanttW] = useState(0);
  const col = Math.max(75, Math.floor(ganttW / (endH - startH)) || 90);
  const BAR_MIN = 188;
  const barW = (i: number) => Math.max(BAR_MIN, (ends[i]! - starts[i]!) * col - 6);
  const rowEnds: number[] = [];
  const rowOf = dayActs.map((_, i) => {
    let r = rowEnds.findIndex((end) => end <= starts[i]! + 1e-6);
    if (r === -1) r = rowEnds.push(0) - 1;
    rowEnds[r] = Math.max(ends[i]!, starts[i]! + (BAR_MIN + 8) / col);
    return r;
  });
  const gridW = Math.max((endH - startH) * col, ...dayActs.map((_, i) => (starts[i]! - startH) * col + 3 + barW(i)));
  const nowIndex = isToday ? dayActs.findIndex((a) => Date.parse(a.startsAt) > now!.getTime()) : -1;
  /** The activity happening right now gets the highlight blend, as in the app. */
  const isLive = (a: Activity) => !!nowMs && Date.parse(a.startsAt) <= nowMs && Date.parse(a.endsAt) > nowMs;
  const nowH = now ? now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600 : 0;

  // Scroll the red line into view when today's timeline opens (once per day picked).
  const ganttRef = useRef<HTMLDivElement>(null);
  const listNowRef = useRef<HTMLDivElement>(null);
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    const g = ganttRef.current;
    if (!g) return;
    const measure = () => setGanttW(g.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(g);
    return () => ro.disconnect();
  }, [hasActs]);
  useEffect(() => {
    if (!isToday || scrolledFor.current === selected) return;
    scrolledFor.current = selected;
    const g = ganttRef.current;
    if (g && g.offsetParent !== null) g.scrollTo({ left: Math.max(0, (nowH - startH) * col - g.clientWidth / 3), behavior: "smooth" });
    const l = listNowRef.current;
    // Only when it's below the fold, so the project's name stays in view otherwise.
    if (l && l.offsetParent !== null && l.getBoundingClientRect().bottom > window.innerHeight - 40) l.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [isToday, selected, nowH, startH, col]);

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
              {members.length > 5 && <span className="avatar" style={{ width: 34, height: 34, background: "#ECEDF2", color: "#3A3F4B", fontSize: 11 }}>+{members.length - 5}</span>}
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
          <div className="row" style={{ fontSize: 14, color: "#5B6170" }}>
            <span>Add your own activities and get reminders in the app.</span>
            <a className="btn btn-outline" href={`classidy://join?code=${project.code}`}>Open in Classidy</a>
            <a className="btn btn-primary" href={`/app/join?code=${project.code}`}>Join on the web</a>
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
                  {i === nowIndex && <div className="now-line" ref={listNowRef}><span style={{ width: 64, textAlign: "right" }}>{TIME_S.format(now!)}</span><i /></div>}
                  <div className="list-row">
                    <span className="list-time">{TIME.format(new Date(a.startsAt))}</span>
                    <div className={isLive(a) ? "act-card live" : "act-card"}><Card a={a} member={byId.get(a.authorId)} /></div>
                  </div>
                </div>
              ))}
              {isToday && nowIndex === -1 && (
                <div className="now-line" ref={listNowRef}><span style={{ width: 64, textAlign: "right" }}>{TIME_S.format(now!)}</span><i /></div>
              )}
            </div>
            <div className="gantt-wrap only-wide" ref={ganttRef}>
              <div className="gantt" style={{ width: gridW, height: 52 + Math.max(rowEnds.length, 3) * 74 }}>
                <div className="gantt-hours">
                  {Array.from({ length: endH - startH }, (_, k) => <span key={k} style={{ width: col }}>{String(startH + k).padStart(2, "0")}:00</span>)}
                </div>
                {Array.from({ length: endH - startH }, (_, k) => <span key={k} className={k % 2 ? "gantt-line odd" : "gantt-line"} style={{ left: k * col, width: col }} />)}
                {isToday && nowH >= startH && nowH <= endH && (
                  <>
                    <span className="gantt-now" style={{ left: (nowH - startH) * col }} />
                    <span className="gantt-now-label" style={{ left: (nowH - startH) * col }}>{TIME_S.format(now!)}</span>
                  </>
                )}
                {dayActs.map((a, i) => (
                  <div key={a.id} className={isLive(a) ? "act-card live" : "act-card"} style={{ left: (starts[i]! - startH) * col + 3, width: barW(i), top: 52 + rowOf[i]! * 74 }}>
                    <Card a={a} member={byId.get(a.authorId)} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
