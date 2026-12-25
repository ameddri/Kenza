"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { hasClubAccess, tierLabel } from "@/lib/types";

type Subscription = { status: string; ended: boolean; cancelling: boolean; endsAt: string | null };

function day(value: string | null) {
  if (!value) return "the end of your current period";
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function AccountPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const me = await api<{ user: PublicUser | null }>("/api/me");
        setUser(me.user);
        if (me.user) setSubscription((await api<{ subscription: Subscription | null }>("/api/billing")).subscription);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load your membership");
      } finally {
        setLoaded(true);
      }
    };
    void load();
  }, []);

  async function change(action: "cancel" | "resume") {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ subscription: Subscription }>("/api/billing", {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setSubscription(data.subscription);
      setAsking(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not go through");
    } finally {
      setBusy(false);
    }
  }

  const open = subscription && !subscription.ended;

  return (
    <div className="shell">
      <main style={{ maxWidth: 560, margin: "0 auto", padding: "28px 20px" }}>
        <Link href={user && hasClubAccess(user) ? "/profile" : "/"} className="gold">Back</Link>
        <h1 className="serif" style={{ fontSize: 44, margin: "16px 0" }}>Your membership</h1>
        <div className="card" style={{ padding: 24 }}>
          {!loaded && <p className="muted">Loading…</p>}
          {loaded && !user && !error && (
            <>
              <p>Sign in to see or cancel your membership.</p>
              <Link href="/login" className="btn btn-gold">Sign in</Link>
            </>
          )}
          {user && <p className="muted" style={{ marginTop: 0 }}>{user.email}</p>}
          {loaded && user && !open && !error && <p>You have no active membership, so there is nothing to cancel.</p>}
          {open && !subscription.cancelling && (
            <>
              <p>
                {user && user.tier !== "none" ? tierLabel(user.tier) : "Membership"}
                {subscription.status === "trialing"
                  ? `. Your free trial ends ${day(subscription.endsAt)}, then your card is charged.`
                  : `. Renews ${day(subscription.endsAt)}.`}
              </p>
              {!asking && <button className="btn btn-ghost" onClick={() => setAsking(true)}>Cancel membership</button>}
              {asking && (
                <>
                  <p>Cancel now? You keep access until {day(subscription.endsAt)} and won&apos;t be charged again.</p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button className="btn btn-gold" disabled={busy} onClick={() => void change("cancel")}>
                      {busy ? "Cancelling…" : "Yes, cancel"}
                    </button>
                    <button className="btn btn-ghost" disabled={busy} onClick={() => setAsking(false)}>Keep it</button>
                  </div>
                </>
              )}
            </>
          )}
          {open && subscription.cancelling && (
            <>
              <p role="status">Your membership is cancelled. You keep access until {day(subscription.endsAt)}, and you won&apos;t be charged again.</p>
              <button className="btn btn-ghost" disabled={busy} onClick={() => void change("resume")}>
                {busy ? "Saving…" : "Undo and keep my membership"}
              </button>
            </>
          )}
          {error && <p role="alert" style={{ color: "var(--danger)" }}>{error}</p>}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
