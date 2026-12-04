import { Bell, ChevronLeft, Clock, Copy, MoreVertical, Plus } from "lucide-react";
import { LogoMark } from "./Logo";
import { people, phoneItems, tabletItems } from "./sample";

function Avatar({ i, c, size }: { i: string; c: string; size: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: c, fontSize: size * 0.34 }}>
      {i}
    </span>
  );
}

/** The phone timeline screen from the design, drawn at 390×844 and scaled into a frame. */
export function PhoneMock() {
  const days: [string, number][] = [["M", 14], ["T", 15], ["W", 16], ["T", 17], ["F", 18], ["S", 19], ["S", 20]];
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <div style={{ width: 390, height: 844, transform: "scale(0.8)", transformOrigin: "0 0", position: "relative", display: "flex", flexDirection: "column", background: "#F6F8FC" }}>
          <div style={{ background: "#fff", borderBottom: "1px solid #E5E9F0", padding: "14px 16px 0", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 44 }}>
              <ChevronLeft size={22} />
              <span style={{ fontSize: 13, fontWeight: 600, color: "#64748B" }}>Projects / <span style={{ color: "#0F172A" }}>Details</span></span>
              <MoreVertical size={20} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>Product Launch Week</span>
              <span className="pill pill-green">In progress</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="avatars">
                {people.slice(0, 4).map((p) => <Avatar key={p.i} {...p} size={32} />)}
                <span className="avatar" style={{ width: 32, height: 32, background: "#E2E8F0", color: "#334155", fontSize: 11 }}>+8</span>
              </span>
              <span className="code-chip" style={{ height: 36, fontSize: 13 }}>K4P-29X <Copy size={14} /></span>
            </div>
            <div style={{ display: "flex", gap: 20, fontSize: 14, fontWeight: 600, color: "#64748B" }}>
              <span style={{ padding: "10px 0 12px" }}>Overview</span>
              <span style={{ padding: "10px 0", color: "#2563EB", borderBottom: "2px solid #2563EB", fontWeight: 700 }}>Timeline</span>
              <span style={{ padding: "10px 0 12px" }}>Members</span>
              <span style={{ padding: "10px 0 12px" }}>Week</span>
            </div>
          </div>
          <div style={{ background: "#fff", borderBottom: "1px solid #E5E9F0", padding: "10px 12px", display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
            {days.map(([w, n]) => (
              <div key={n} style={{ height: 54, borderRadius: 14, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, background: n === 16 ? "#2563EB" : "transparent", color: n === 16 ? "#fff" : "#334155" }}>
                <span style={{ fontSize: 11, fontWeight: 600 }}>{w}</span>
                <span style={{ fontSize: 16, fontWeight: 800 }}>{n}</span>
              </div>
            ))}
          </div>
          <div style={{ padding: "14px 16px 0", display: "flex", flexDirection: "column", gap: 10 }}>
            {phoneItems.map((it) => (
              <div key={it.title} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {it.nowBefore && (
                  <div className="now-line"><span style={{ width: 44, textAlign: "right" }}>10:40</span><i /></div>
                )}
                <div className="list-row">
                  <span className="list-time" style={{ width: 44 }}>{it.time}</span>
                  <div className="act-card">
                    <span className="bar" style={{ background: it.bar }} />
                    <div className="body">
                      <span className="title">{it.title}</span>
                      <div className="meta">
                        <Avatar i={it.i} c={it.c} size={22} />
                        <span className="who">{it.who}</span>
                        <span className="chip chip-grey"><Clock size={12} />{it.range}</span>
                        <span className="chip chip-blue"><Bell size={12} />{it.remind}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <span style={{ position: "absolute", right: 20, bottom: 24, width: 60, height: 60, borderRadius: 20, background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 24px rgba(37,99,235,0.35)" }}><Plus size={26} /></span>
          <div style={{ position: "absolute", left: 12, right: 12, top: 12, background: "#fff", borderRadius: 20, padding: 14, boxShadow: "0 18px 40px rgba(15,23,42,0.22), 0 0 0 1px rgba(15,23,42,0.06)", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <LogoMark size={20} />
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Classidy · Product Launch Week</span>
              <span style={{ marginLeft: "auto", fontSize: 12, color: "#64748B" }}>now</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 800 }}>Design review starts in 5 min</span>
              <span style={{ fontSize: 13, color: "#475569" }}>Added by Emily · 10:45 – 11:30</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <span style={{ height: 44, borderRadius: 12, border: "1px solid #E5E9F0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>Snooze 5 min</span>
              <span style={{ height: 44, borderRadius: 12, background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>Open</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The landscape tablet timeline, drawn at 1280×800 and scaled to 922 wide. */
export function TabletMock() {
  const col = 82, start = 8, rowH = 74, top = 52;
  const nowX = (10 + 40 / 60 - start) * col;
  return (
    <div className="tablet hide-narrow" aria-hidden="true">
      <div className="tablet-screen" style={{ width: 922, height: 540 }}>
        <div style={{ width: 1280, height: 800, transform: "scale(0.72)", transformOrigin: "0 0", display: "flex", color: "#0F172A" }}>
          <div style={{ width: 232, borderRight: "1px solid #E5E9F0", padding: "22px 16px", display: "flex", flexDirection: "column", gap: 26 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px", fontSize: 21, fontWeight: 800 }}><LogoMark size={32} />Classidy</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {["Home", "Projects", "Calendar", "Alerts", "Members", "Settings"].map((l) => (
                <span key={l} style={{ height: 44, borderRadius: 12, padding: "0 12px", display: "flex", alignItems: "center", fontSize: 14, fontWeight: l === "Projects" ? 700 : 600, background: l === "Projects" ? "#EAF1FF" : "transparent", color: l === "Projects" ? "#1D4ED8" : "#475569" }}>{l}</span>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ height: 68, borderBottom: "1px solid #E5E9F0", padding: "0 28px", display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 300, height: 44, borderRadius: 12, border: "1px solid #E5E9F0", background: "#F6F8FC", display: "flex", alignItems: "center", padding: "0 14px", fontSize: 14, color: "#64748B" }}>Search activities</span>
              <span style={{ flex: 1 }} />
              <span className="btn btn-primary"><Plus size={18} />Add activity</span>
            </div>
            <div style={{ padding: "18px 28px 0", display: "flex", flexDirection: "column", gap: 12, borderBottom: "1px solid #E5E9F0" }}>
              <span className="crumbs">Projects / <span style={{ color: "#0F172A" }}>Project details</span></span>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>Product Launch Week</span>
                <span className="pill pill-green" style={{ fontSize: 12 }}>In progress</span>
                <span style={{ flex: 1 }} />
                <span className="avatars">{people.map((p) => <Avatar key={p.i} {...p} size={34} />)}</span>
                <span className="code-chip" style={{ marginLeft: 12 }}>Code K4P-29X <Copy size={14} /></span>
              </div>
              <div style={{ display: "flex", gap: 26, fontSize: 14, fontWeight: 600, color: "#64748B" }}>
                <span style={{ padding: "12px 0 14px" }}>Overview</span>
                <span style={{ padding: "12px 0 14px" }}>Activities</span>
                <span style={{ padding: "12px 0", color: "#2563EB", borderBottom: "2px solid #2563EB", fontWeight: 700 }}>Timeline</span>
                <span style={{ padding: "12px 0 14px" }}>Week view</span>
                <span style={{ padding: "12px 0 14px" }}>Members</span>
              </div>
            </div>
            <div style={{ padding: "0 28px", flex: 1 }}>
              <div className="gantt" style={{ width: 12 * col, height: "100%" }}>
                <div className="gantt-hours">
                  {Array.from({ length: 12 }, (_, k) => <span key={k} style={{ width: col }}>{String(start + k).padStart(2, "0")}:00</span>)}
                </div>
                {Array.from({ length: 12 }, (_, k) => <span key={k} className="gantt-line" style={{ left: k * col }} />)}
                <span className="gantt-now" style={{ left: nowX }} />
                {tabletItems.map(([t, s, e, row, who, i, c, bar, r]) => (
                  <div key={t} className="act-card" style={{ left: (s - start) * col + 3, width: (e - s) * col - 6, top: top + row * rowH }}>
                    <span className="bar" style={{ background: bar }} />
                    <div className="body">
                      <span className="title">{t}</span>
                      <div className="meta">
                        <Avatar i={i} c={c} size={20} />
                        <span className="who" style={{ fontSize: 11 }}>{who}</span>
                        <span className="chip chip-blue" style={{ fontSize: 10 }}><Bell size={11} />{r}</span>
                      </div>
                    </div>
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
