import { ArrowLeft, Bell, ChevronRight, Clock, Copy, Folder, Home, Link2, MoreHorizontal, MoreVertical, Plus, PlusSquare, Settings2, Share2 } from "lucide-react";
import type { CSSProperties } from "react";
import { LogoMark } from "./Logo";
import { people, phoneItems, tabletItems } from "./sample";

// The app's palette, as in mobile/src/lib/theme.ts.
const INK = "#16181D", TEXT2 = "#5B6170", MUTED = "#737887", LINE = "#ECEDF2", CHIP = "#F2F3F6", BG = "#F6F6F9", ACCENT = "#6B4EF0";

function Avatar({ i, c, size }: { i: string; c: string; size: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: c, fontSize: size * 0.34 }}>
      {i}
    </span>
  );
}

function Status() {
  return <span className="pill pill-green">In progress</span>;
}

function Segmented() {
  const on: CSSProperties = { height: 32, padding: "0 14px", borderRadius: 8, background: "#fff", boxShadow: "0 1px 4px rgba(22,24,29,0.08)", display: "flex", alignItems: "center", fontSize: 13, fontWeight: 700 };
  const off: CSSProperties = { height: 32, padding: "0 14px", borderRadius: 8, display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: MUTED };
  return (
    <div style={{ display: "flex", gap: 2, background: CHIP, borderRadius: 10, padding: 3 }}>
      <span style={on}>Timeline</span>
      <span style={off}>Members <span style={{ fontSize: 11, fontWeight: 700, background: "#fff", borderRadius: 5, padding: "1px 5px" }}>12</span></span>
    </div>
  );
}

function Crumbs() {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: MUTED }}>
      <Folder size={14} />Projects<ChevronRight size={14} color="#C9CCD5" /><span style={{ color: INK }}>Timeline</span>
    </span>
  );
}

/** The phone timeline screen from the app, drawn at 390×844 and scaled into a frame. */
export function PhoneMock() {
  const days: [string, number][] = [["M", 14], ["T", 15], ["W", 16], ["T", 17], ["F", 18], ["S", 19], ["S", 20]];
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <div style={{ width: 390, height: 844, transform: "scale(0.8)", transformOrigin: "0 0", position: "relative", display: "flex", flexDirection: "column", background: BG, color: INK }}>
          <div style={{ background: "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 16px", height: 56, boxSizing: "border-box", borderBottom: `1px solid ${LINE}` }}>
              <ArrowLeft size={20} />
              <span style={{ flex: 1 }}><Crumbs /></span>
              <MoreHorizontal size={20} />
            </div>
            <div style={{ padding: "14px 16px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-0.025em" }}>Product Launch Week</span>
                    <Status />
                  </div>
                  <span style={{ fontSize: 13, color: TEXT2 }}>32 activities · 12 members</span>
                </div>
                <span className="avatars">{people.slice(0, 3).map((p) => <Avatar key={p.i} {...p} size={28} />)}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Segmented />
                <span className="code-chip" style={{ height: 36, fontSize: 13 }}>K4P-29X <Copy size={14} color={MUTED} /></span>
              </div>
            </div>
          </div>
          <div style={{ background: "#fff", borderBottom: `1px solid ${LINE}`, padding: "8px 12px", display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
            {days.map(([w, n]) => {
              const on = n === 16;
              return (
                <div key={n} style={{ height: 52, borderRadius: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, background: on ? INK : "transparent" }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: on ? "rgba(255,255,255,0.75)" : MUTED }}>{w}</span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: on ? "#fff" : n >= 19 ? MUTED : "#3A3F4B" }}>{n}</span>
                </div>
              );
            })}
          </div>
          <div style={{ padding: "14px 16px 0", display: "flex", flexDirection: "column", gap: 10 }}>
            {phoneItems.map((it) => (
              <div key={it.title} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {it.nowBefore && (
                  <div className="now-line">
                    <span style={{ width: 48, textAlign: "right" }}>11:02:40</span>
                    <span style={{ width: 8, height: 8, boxSizing: "border-box", borderRadius: "50%", border: `2px solid ${ACCENT}`, background: "#fff" }} />
                    <i />
                  </div>
                )}
                <div className="list-row">
                  <span className="list-time" style={{ width: 48 }}>{it.time}</span>
                  <div className={it.live ? "act-card live" : "act-card"}>
                    <span className="bar" style={{ background: it.bar }} />
                    <div className="body">
                      <span className="title">{it.title}</span>
                      <div className="meta">
                        <Avatar i={it.i} c={it.c} size={20} />
                        <span className="who">{it.live ? `Now · ${it.who}` : it.who}</span>
                        {!it.live && <span className="chip chip-grey"><Clock size={12} />{it.range}</span>}
                        {!it.live && <span className="chip chip-blue"><Bell size={12} />{it.remind}</span>}
                      </div>
                    </div>
                    <span style={{ padding: "0 10px", display: "flex", color: it.live ? "#fff" : MUTED }}><MoreVertical size={15} /></span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <span style={{ position: "absolute", right: 20, bottom: 24, width: 60, height: 60, borderRadius: 18, background: INK, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 24px rgba(22,24,29,0.3)" }}><Plus size={26} /></span>
          <div style={{ position: "absolute", left: 12, right: 12, top: 12, background: "#fff", borderRadius: 20, padding: 14, boxShadow: "0 18px 40px rgba(22,24,29,0.2), 0 0 0 1px rgba(22,24,29,0.05)", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <LogoMark size={20} />
              <span style={{ fontSize: 12, fontWeight: 700, color: TEXT2 }}>Classidy · Product Launch Week</span>
              <span style={{ marginLeft: "auto", fontSize: 12, color: MUTED }}>now</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 800 }}>Launch checklist starts in 5 min</span>
              <span style={{ fontSize: 13, color: TEXT2 }}>Added by David · 11:30 – 12:00</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <span style={{ height: 44, borderRadius: 12, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>Snooze 5 min</span>
              <span style={{ height: 44, borderRadius: 12, background: INK, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>Open</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The landscape tablet timeline from the app, drawn at 1280×800 and scaled to 922 wide. */
export function TabletMock() {
  const col = 83, start = 8, rowH = 72, top = 52, BAR = 190;
  const nowX = (11 + 2 / 60 + 40 / 3600 - start) * col;
  const navItem = (on: boolean): CSSProperties => ({ height: 36, borderRadius: 9, padding: "0 10px", display: "flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: on ? 700 : 600, background: on ? CHIP : "transparent", color: on ? INK : TEXT2 });
  const label: CSSProperties = { fontSize: 11, fontWeight: 600, color: MUTED, padding: "0 10px 6px" };
  const days: [string, number][] = [["Mon", 14], ["Tue", 15], ["Wed", 16], ["Thu", 17], ["Fri", 18], ["Sat", 19], ["Sun", 20]];
  return (
    <div className="tablet hide-narrow" aria-hidden="true">
      <div className="tablet-screen" style={{ width: 922, height: 540 }}>
        <div style={{ width: 1280, height: 800, transform: "scale(0.72)", transformOrigin: "0 0", display: "flex", color: INK }}>
          <div style={{ width: 232, flex: "none", borderRight: `1px solid ${LINE}`, padding: "18px 12px", display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 6px" }}>
              <LogoMark size={30} />
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: "-0.02em" }}>Classidy</span>
                <span style={{ fontSize: 11, fontWeight: 500, color: MUTED }}>Shared timelines</span>
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={label}>Overview</span>
              <span style={navItem(true)}><Home size={16} />Projects</span>
              <span style={navItem(false)}><Bell size={16} /><span style={{ flex: 1 }}>Alerts</span><span style={{ fontSize: 10, fontWeight: 800, color: "#fff", background: "#E5484D", borderRadius: 5, padding: "1px 6px" }}>3</span></span>
              <span style={navItem(false)}><Settings2 size={16} />Settings</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={label}>Quick actions</span>
              <span style={navItem(false)}><PlusSquare size={16} />Start a project</span>
              <span style={navItem(false)}><Link2 size={16} />Join with code</span>
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ height: 56, flex: "none", borderBottom: `1px solid ${LINE}`, padding: "0 24px", display: "flex", alignItems: "center", gap: 12 }}>
              <ArrowLeft size={18} />
              <Crumbs />
              <span style={{ flex: 1 }} />
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: TEXT2 }}><Share2 size={15} />Share</span>
              <span className="btn btn-primary" style={{ height: 38 }}><Plus size={16} />Add activity</span>
              <MoreHorizontal size={18} />
            </div>
            <div style={{ padding: "18px 24px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.025em" }}>Product Launch Week</span>
                    <Status />
                  </div>
                  <span style={{ fontSize: 13, color: TEXT2 }}>Detailed timeline of the launch week: who is doing what, and when everyone gets reminded.</span>
                </div>
                <span className="avatars">{people.map((p) => <Avatar key={p.i} {...p} size={30} />)}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Segmented />
                <span className="code-chip" style={{ height: 36, fontSize: 13 }}>Code K4P-29X <Copy size={14} color={MUTED} /></span>
              </div>
            </div>
            <div style={{ borderBottom: `1px solid ${LINE}`, padding: "8px 24px", display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
              {days.map(([w, n]) => {
                const on = n === 16;
                return (
                  <span key={n} style={{ height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: on ? INK : "transparent" }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: on ? "rgba(255,255,255,0.75)" : MUTED }}>{w}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: on ? "#fff" : n >= 19 ? MUTED : "#3A3F4B" }}>{n}</span>
                  </span>
                );
              })}
            </div>
            <div style={{ padding: "0 24px", flex: 1 }}>
              <div className="gantt" style={{ width: 12 * col, height: "100%" }}>
                {Array.from({ length: 12 }, (_, k) => <span key={k} className={k % 2 ? "gantt-line odd" : "gantt-line"} style={{ left: k * col, width: col }} />)}
                <div className="gantt-hours" style={{ position: "relative" }}>
                  {Array.from({ length: 12 }, (_, k) => <span key={k} style={{ width: col }}>{String(start + k).padStart(2, "0")}:00</span>)}
                </div>
                <span className="gantt-now" style={{ left: nowX }} />
                <span className="gantt-now-label" style={{ left: nowX + 1 }}>11:02:40</span>
                {tabletItems.map(([t, s, e, row, who, i, c, bar, r, live]) => (
                  <div key={t} className={live ? "act-card live" : "act-card"} style={{ left: (s - start) * col + 3, width: Math.max(BAR, (e - s) * col - 6), top: top + row * rowH }}>
                    <span className="bar" style={{ background: bar, margin: "10px 0" }} />
                    <div className="body">
                      <span className="title">{t}</span>
                      <div className="meta">
                        <Avatar i={i} c={c} size={18} />
                        <span className="who" style={{ fontSize: 11 }}>{live ? `Now · ${who}` : who}</span>
                        {!live && <span className="chip chip-blue" style={{ fontSize: 10 }}><Bell size={10} />{r}</span>}
                      </div>
                    </div>
                    <span style={{ padding: "0 8px", display: "flex", color: live ? "#fff" : MUTED }}><MoreVertical size={14} /></span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
