import Link from "next/link";
import { LEGAL_UPDATED, SUPPORT_EMAIL } from "@/lib/legal";
import { SiteFooter } from "./SiteFooter";

export function supportEmail(): string | null {
  return SUPPORT_EMAIL;
}

/** The support address, or a clear note until one is configured. */
export function Contact() {
  const email = supportEmail();
  if (!email) return <span>our contact address, which will be posted here before memberships open</span>;
  return <a className="gold" href={`mailto:${email}`}>{email}</a>;
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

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
      <SiteFooter />
    </div>
  );
}
