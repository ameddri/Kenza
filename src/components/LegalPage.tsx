import Link from "next/link";
import { SiteFooter } from "./SiteFooter";

export function supportEmail(): string | null {
  return process.env.SUPPORT_EMAIL?.trim() || null;
}

export function Contact() {
  const email = supportEmail();
  if (!email) return <span>our contact address, which will be posted here before memberships open</span>;
  return <a className="gold" href={`mailto:${email}`}>{email}</a>;
}

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="shell">
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "28px 20px", lineHeight: 1.7 }}>
        <Link href="/" className="gold">Soraya Club</Link>
        <h1 className="serif" style={{ fontSize: 44, lineHeight: 1.1, margin: "16px 0 4px" }}>{title}</h1>
        <p className="muted" style={{ marginTop: 0 }}>Last updated December 24, 2026</p>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="serif" style={{ fontSize: 26, margin: "26px 0 6px" }}>{title}</h2>
      {children}
    </section>
  );
}
