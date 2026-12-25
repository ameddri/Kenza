"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { formatMemberNumber, tierLabel } from "@/lib/types";

function WelcomeInner() {
  const params = useSearchParams();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = params.get("session_id");
    const boot = async () => {
      try {
        if (sessionId) {
          await api(`/api/checkout/complete?session_id=${encodeURIComponent(sessionId)}`);
        }
        const me = await api<{ user: PublicUser | null }>("/api/me");
        setUser(me.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not open your welcome");
      }
    };
    void boot();
  }, [params]);

  return (
    <div className="shell" style={{ display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card fade-up" style={{ width: "min(520px, 100%)", padding: 32, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Avatar size={96} />
        </div>
        <p className="gold" style={{ letterSpacing: "0.18em", fontSize: 12, marginTop: 18 }}>WELCOME IN</p>
        <h1 className="serif" style={{ fontSize: 44, margin: "8px 0" }}>The door is open.</h1>
        {error && <p style={{ color: "var(--danger)" }}>{error}</p>}
        {user && (
          <p className="muted">
            {user.name}, you are {tierLabel(user.tier)} {formatMemberNumber(user.memberNumber)}.
            {user.subscriptionStatus === "trialing"
              ? " Your 5-day free trial is open, and billing starts after 5 days unless you cancel. You can cancel any time under You, then Manage or cancel plan."
              : " Soraya saved you a seat in the lounge."}
          </p>
        )}
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
          <Link href="/lounge" className="btn btn-gold">Enter the Lounge</Link>
          <Link href="/concierge" className="btn btn-ghost">Open Concierge</Link>
        </div>
      </div>
    </div>
  );
}

export default function WelcomePage() {
  return (
    <Suspense fallback={<div className="shell" />}>
      <WelcomeInner />
    </Suspense>
  );
}
