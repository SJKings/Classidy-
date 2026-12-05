import { Check, Plus } from "lucide-react";
import { PlayIcon } from "@/components/Logo";
import { PhoneMock, TabletMock } from "@/components/Mocks";
import { CodeForm } from "@/components/CodeForm";
import { PLAY_URL, SiteFooter, SiteHeader } from "@/components/SiteChrome";

const features = [
  { n: "01", fg: "#5B3FE0", bg: "#F1EDFF", t: "Start in seconds", d: "Name your project, set the dates it runs, and your timeline is ready to share." },
  { n: "02", fg: "#B45309", bg: "#FEF3C7", t: "One shared timeline", d: "Every member adds their own timed activities to the same day view, colour-coded and named." },
  { n: "03", fg: "#B91C1C", bg: "#FDECEC", t: "Alerts when it’s time", d: "Pick a reminder — at start, 5, 15, 30 or 60 minutes before — and everyone in the project is notified." },
  { n: "04", fg: "#15803D", bg: "#E8F7EE", t: "Share by code or QR", d: "A short code like K4P-29X travels anywhere: chat, email, a printed sign at the venue." },
  { n: "05", fg: "#6D28D9", bg: "#F1EAFE", t: "Day and week views", d: "Switch between a focused day and the full week, with a live line that shows where you are now." },
  { n: "06", fg: "#0E7490", bg: "#E0F5FA", t: "Phone and tablet", d: "Designed for phones and tablets, so everyone can follow along on any device." },
];

const faqs = [
  { q: "How do people join my project?", a: "Share the project code or QR from the project page. Anyone who enters it sees the timeline and can add activities." },
  { q: "Who gets the reminders?", a: "Everyone in the project, for every activity set to notify all members. You can also keep a reminder just for yourself." },
  { q: "Can I remove an activity?", a: "Yes — the person who added it, or the person who started the project, can remove it." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="hero-copy">
              <h1>Plan the day together.<br /><span>Get nudged right on time.</span></h1>
              <p className="lede">
                Classidy is a shared timeline for any project. Start one, share the code, and everyone adds their own
                timed activities — with a reminder on every phone when each one comes up.
              </p>
              <div id="get" className="row">
                <a href={PLAY_URL} className="btn btn-lg btn-dark">
                  <PlayIcon />
                  <span className="play-label"><small>GET IT ON</small><span>Google Play</span></span>
                </a>
                <a href="/app" className="btn btn-lg btn-outline">Use it on the web</a>
              </div>
              <CodeForm />
              <div className="checks">
                {["Phones & tablets", "Join in seconds", "Day & week views"].map((c) => (
                  <span key={c}><Check size={18} color="#16A34A" strokeWidth={2.4} />{c}</span>
                ))}
              </div>
            </div>
            <div className="hero-visual"><PhoneMock /></div>
          </div>
        </section>

        <section aria-label="Who uses it" className="strip">
          <div className="wrap">
            <span className="label">Made for</span>
            {["Product teams", "Weddings & events", "Study groups", "Families", "Churches & clubs"].map((s, i) => (
              <span key={s} style={{ display: "contents" }}>
                {i > 0 && <span className="dot" aria-hidden="true">•</span>}
                <span>{s}</span>
              </span>
            ))}
          </div>
        </section>

        <section id="features" className="wrap section">
          <div className="section-head">
            <span className="eyebrow">Features</span>
            <h2>Everything a shared schedule needs. Nothing it doesn&apos;t.</h2>
          </div>
          <div className="grid-cards">
            {features.map((f) => (
              <article key={f.n} className="card">
                <span className="badge-num" style={{ color: f.fg, background: f.bg }}>{f.n}</span>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="soft">
          <div className="wrap section">
            <div className="section-head">
              <span className="eyebrow">How it works</span>
              <h2>Three steps. Under a minute.</h2>
            </div>
            <ol className="grid-cards">
              <li className="card"><span className="step-num">01</span><h3>Start a project</h3><p>Give it a name and the dates it runs. Classidy creates a short code like <strong style={{ color: "#16181D", letterSpacing: "0.06em" }}>K4P-29X</strong>.</p></li>
              <li className="card"><span className="step-num">02</span><h3>Share the code</h3><p>Send it on any chat app or show the QR. Anyone with the code can open the timeline and add their activities.</p></li>
              <li className="card"><span className="step-num">03</span><h3>Add times, get alerts</h3><p>Everyone adds activities with a start time. When each one is due, every member gets a notification.</p></li>
            </ol>
          </div>
        </section>

        <section id="tablet" className="showcase">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">On tablets</span>
              <h2 className="h2">See the whole day at a glance</h2>
              <p>On a tablet the timeline opens up — every person, every hour, and a live line showing where you are now.</p>
            </div>
            <TabletMock />
          </div>
        </section>

        <section id="faq" className="wrap section faq">
          <h2 style={{ textAlign: "center" }}>Questions</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {faqs.map((q) => (
              <details key={q.q}>
                <summary>{q.q}<Plus size={20} color="#737887" aria-hidden="true" /></summary>
                <p>{q.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="cta">
          <div className="cta-box">
            <h2>Your next project starts with a code.</h2>
            <p>Download it, share a code, and you&apos;re planning together.</p>
            <a href={PLAY_URL} className="btn btn-lg btn-white"><PlayIcon color="#16181D" size={22} />Get it on Google Play</a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
