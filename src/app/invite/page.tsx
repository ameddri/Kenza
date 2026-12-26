"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AgeConfirm } from "@/components/AgeConfirm";
import { Avatar } from "@/components/Avatar";
import { AiNotice, SiteFooter } from "@/components/SiteFooter";
import { api } from "@/lib/client";

export default function InvitePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ageOk, setAgeOk] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function accept(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/invite", {
        method: "POST",
        // The code sits after the # so it never shows up in server logs.
        body: JSON.stringify({ token: window.location.hash.slice(1), name, email, password, ageConfirmed: ageOk }),
      });
      router.replace("/parlor");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open your invite");
      setBusy(false);
    }
  }

  return (
    <div className="shell" style={{ display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card fade-up" style={{ width: "min(520px, 100%)", padding: 28 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Avatar size={56} />
          <div>
            <div className="serif" style={{ fontSize: 32 }}>You&apos;re invited</div>
            <div className="muted">One week free. No card needed.</div>
          </div>
        </div>
        <AiNotice />
        <p className="muted" style={{ fontSize: 14 }}>
          This is a test. What you say goes to Google to write her replies, Google may use it to improve its products and people there may review it, and the owner of the club could read it too. Please keep private things out of it.
        </p>
        <form onSubmit={accept} style={{ display: "grid", gap: 12 }}>
          <input className="field" required autoComplete="given-name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="field" type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="Choose a password, 8+ characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          <AgeConfirm checked={ageOk} onChange={setAgeOk} />
          {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
          <button className="btn btn-gold" disabled={busy || !ageOk} type="submit">{busy ? "Opening…" : "Meet Soraya"}</button>
        </form>
        <p className="muted" style={{ fontSize: 14 }}>
          By joining, you agree to the <Link href="/terms" className="gold">Terms</Link> and <Link href="/privacy" className="gold">Privacy</Link> pages. Already have an account? <Link href="/login" className="gold">Sign in</Link>
        </p>
      </div>
      <SiteFooter />
    </div>
  );
}
