import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";
import { LogoMark } from "./Logo";

export const PLAY_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL || "#get";

export function SiteHeader({ nav = true }: { nav?: boolean }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand"><LogoMark />Classidy</Link>
        {nav && (
          <nav aria-label="Primary" className="nav-links">
            <Link href="/#features">Features</Link>
            <Link href="/#how">How it works</Link>
            <Link href="/#tablet">Tablet</Link>
            <Link href="/#faq">FAQ</Link>
          </nav>
        )}
        <div className="spacer" />
        <a href="/app" className="btn btn-outline header-web-btn">Open web app</a>
        <a href={PLAY_URL} className="btn btn-primary">Get the app</a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <span className="brand" style={{ fontSize: 14 }}><LogoMark size={24} />Classidy</span>
        <span>© {new Date().getFullYear()} Classidy</span>
        <div className="spacer" />
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <a href={`mailto:${CONTACT_EMAIL}`}>Contact</a>
      </div>
    </footer>
  );
}
