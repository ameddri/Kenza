"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { AgeConfirm } from "@/components/AgeConfirm";
import { AiNotice, SiteFooter } from "@/components/SiteFooter";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { hasClubAccess } from "@/lib/types";

function JoinForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialTier = params.get("tier") === "inner" ? "inner" : "founding";
  const [tier, setTier] = useState<"founding" | "inner">(initialTier);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [trial, setTrial] = useState(true);
  const [stripeReady, setStripeReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [waitEmail, setWaitEmail] = useState("");
  const [waitMsg, setWaitMsg] = useState("");
  const [ageOk, setAgeOk] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ user: PublicUser | null; stripeReady: boolean; trialAvailable: boolean }>("/api/me")
      .then((data) => {
        setUser(data.user);
        setStripeReady(data.stripeReady);
        setTrial(data.trialAvailable);
        if (data.user && hasClubAccess(data.user)) router.replace("/lounge");
      })
      .catch(() => undefined);
  }, [router]);

  async function ensureAccount() {
    if (user) return user;
    const data = await api<{ user: PublicUser }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password, ageConfirmed: ageOk }),
    });
    setUser(data.user);
    return data.user;
  }

  async function checkout(event?: FormEvent) {
    event?.preventDefault();
    if (!ageOk) {
      setError("Confirm you are 18 or older to start the free trial");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await ensureAccount();
      const data = await api<{ mode: string; url?: string }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({ tier, ageConfirmed: true }),
      });
      if (data.url) window.location.href = data.url;
      else setError("Checkout did not return a payment page");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the free trial");
    } finally {
      setBusy(false);
    }
  }

  async function joinWaitlist(event: FormEvent) {
    event.preventDefault();
    setWaitMsg("");
    setError("");
    if (!ageOk) {
      setError("Confirm you are 18 or older to join the waitlist");
      return;
    }
    try {
      await api("/api/waitlist", { method: "POST", body: JSON.stringify({ email: waitEmail, ageConfirmed: true }) });
      setWaitMsg("You're on the list. We'll keep a candle lit.");
      setWaitEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that email");
    }
  }

  const price = tier === "inner" ? "$29/mo" : "$19/mo";
  const priceLine = trial ? `5-day free trial, then ${price}` : `${price}, charged today`;
  const actionLabel = busy ? "Preparing…" : trial ? "Start 5-day free trial" : `Rejoin for ${price}`;

  return (
    <div className="shell" style={{ display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card fade-up" style={{ width: "min(520px, 100%)", padding: 28 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Avatar size={56} />
          <div>
            <div className="serif" style={{ fontSize: 32 }}>A seat with Soraya</div>
            <div className="muted">Founding Circle, kept intentionally small.</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, margin: "20px 0" }}>
          <button className={`chip ${tier === "founding" ? "active" : ""}`} onClick={() => setTier("founding")}>Founding · $19</button>
          <button className={`chip ${tier === "inner" ? "active" : ""}`} onClick={() => setTier("inner")}>Inner Circle · $29</button>
        </div>
        <p className="gold" style={{ marginTop: 0 }}>{priceLine}</p>
        <p className="muted">
          {trial
            ? "Your card is saved at checkout. Billing starts after 5 days and repeats monthly unless you cancel on your account page."
            : "You already used your free trial, so your card is charged today and every month until you cancel on your account page."}
        </p>
        <AiNotice />
        <p className="muted">Kenza Club is for adults 18 and older. Conversation stays romantic, tasteful, and never explicit.</p>
        {!stripeReady && (
          <p className="muted">Trial checkout opens once payment is connected. Until then, leave your email on the waitlist.</p>
        )}
        <div style={{ margin: "8px 0 16px" }}>
          <AgeConfirm checked={ageOk} onChange={setAgeOk} />
        </div>
        {!user && stripeReady && (
          <form onSubmit={checkout} style={{ display: "grid", gap: 12 }}>
            <input className="field" required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
            <input className="field" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="field" type="password" required minLength={8} placeholder="Password, 8+ characters" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
            <button className="btn btn-gold" disabled={busy || !ageOk} type="submit">{actionLabel}</button>
          </form>
        )}
        {user && stripeReady && (
          <div style={{ display: "grid", gap: 12 }}>
            <p className="muted">Signed in as {user.email}. Choose your circle.</p>
            {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
            <button className="btn btn-gold" disabled={busy || !ageOk} onClick={() => checkout()}>{actionLabel}</button>
          </div>
        )}
        {!stripeReady && (
          <form onSubmit={joinWaitlist} style={{ display: "grid", gap: 12 }}>
            <input className="field" type="email" required placeholder="you@email.com" value={waitEmail} onChange={(e) => setWaitEmail(e.target.value)} />
            <button className="btn btn-gold" disabled={!ageOk} type="submit">Join the waitlist</button>
            {waitMsg && <p className="gold" style={{ margin: 0 }}>{waitMsg}</p>}
          </form>
        )}
        {error && !stripeReady && <p style={{ color: "var(--danger)" }}>{error}</p>}
        {error && stripeReady && user && <p style={{ color: "var(--danger)" }}>{error}</p>}
        <p className="muted" style={{ fontSize: 14 }}>By starting, you agree to the <Link href="/terms" className="gold">Terms</Link>, <Link href="/privacy" className="gold">Privacy</Link>, and <Link href="/refunds" className="gold">Refunds</Link> pages.</p>
        <p className="muted">Already a member? <Link href="/login" className="gold">Sign in</Link></p>
      </div>
      <SiteFooter />
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="shell" />}>
      <JoinForm />
    </Suspense>
  );
}
