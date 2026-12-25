"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { formatMemberNumber, tierLabel } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    api<{ user: PublicUser | null }>("/api/me").then((data) => setUser(data.user)).catch(() => undefined);
  }, []);

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  if (!user) return <p className="muted">Loading your card…</p>;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="card" style={{ padding: 28, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Avatar size={88} />
        </div>
        <p className="gold" style={{ letterSpacing: "0.18em", fontSize: 12 }}>FOUNDING BADGE</p>
        <h1 className="serif" style={{ fontSize: 56, margin: "6px 0" }}>{formatMemberNumber(user.memberNumber)}</h1>
        <h2 className="serif" style={{ margin: 0 }}>{user.name}</h2>
        <p className="muted">{tierLabel(user.tier)} · {user.email}</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, margin: "20px 0" }}>
          <div className="card" style={{ padding: 16 }}>
            <div className="gold">{user.xp}</div>
            <div className="muted">XP</div>
          </div>
          <div className="card" style={{ padding: 16 }}>
            <div className="gold">{user.streak}</div>
            <div className="muted">Day streak</div>
          </div>
        </div>
        <p className="muted">
          Plan status:{" "}
          {user.role === "founder"
            ? "Founder"
            : user.subscriptionStatus === "trialing"
              ? "5-day free trial"
              : user.subscriptionStatus === "active"
                ? "Active"
                : "Awaiting membership"}
        </p>
        {user.role !== "founder" && (
          <button className="btn btn-ghost" onClick={() => router.push("/account")} style={{ marginRight: 8 }}>Manage or cancel plan</button>
        )}
        <button className="btn btn-ghost" onClick={() => router.push("/design")} style={{ marginRight: 8 }}>Design Your Companion</button>
        {user.role === "founder" && (
          <button className="btn btn-ghost" onClick={() => router.push("/founder")} style={{ marginRight: 8 }}>API Keys</button>
        )}
        <button className="btn btn-gold" onClick={() => void signOut()}>Sign out</button>
      </div>
    </div>
  );
}
