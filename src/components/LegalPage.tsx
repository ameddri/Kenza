import Link from "next/link";
import { LEGAL_UPDATED } from "@/lib/legal";

export function LegalPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="shell legal-shell">
      <header className="landing-header">
        <Link href="/" className="landing-brand">
          <span className="serif">Soraya Club</span>
        </Link>
        <div className="landing-header-actions">
          <Link href="/login" className="btn btn-ghost">Sign in</Link>
        </div>
      </header>
      <article className="card legal-card">
        <p className="gold legal-kicker">SORAYA CLUB</p>
        <h1 className="serif">{title}</h1>
        <p className="muted legal-updated">Last updated {LEGAL_UPDATED}</p>
        {intro && <p className="legal-intro">{intro}</p>}
        {children}
      </article>
      <nav className="legal-links" aria-label="Legal">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/refunds">Refunds</Link>
        <Link href="/support">Support</Link>
      </nav>
    </div>
  );
}
