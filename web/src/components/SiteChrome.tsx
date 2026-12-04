import Link from "next/link";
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
        <a href="#">Privacy</a>
        <a href="#">Terms</a>
        <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@example.com"}`}>Support</a>
      </div>
    </footer>
  );
}
