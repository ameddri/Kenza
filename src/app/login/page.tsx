"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { hasClubAccess } from "@/lib/types";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const founderHint = params.get("founder") === "1";
  const [email, setEmail] = useState(founderHint ? "founder@kenza.club" : "");
  const [password, setPassword] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirm, setSetupConfirm] = useState("");
  const [setupOpen, setSetupOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ setupOpen: boolean }>("/api/auth/founder-setup")
      .then((data) => setSetupOpen(Boolean(data.setupOpen)))
      .catch(() => setSetupOpen(false));
  }, []);

  useEffect(() => {
    if (founderHint) setEmail((current) => current || "founder@kenza.club");
  }, [founderHint]);

  // Already signed in as the owner: skip the form.
  useEffect(() => {
    if (!founderHint) return;
    api<{ user: PublicUser | null }>("/api/me")
      .then((data) => {
        if (data.user?.role === "founder") router.replace("/founder");
      })
      .catch(() => undefined);
  }, [founderHint, router]);

  function go(user: PublicUser) {
    if (user.role === "founder") router.push("/founder");
    else if (hasClubAccess(user)) router.push("/lounge");
    else router.push("/join");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ user: PublicUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      go(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  async function onSetup(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ user: PublicUser }>("/api/auth/founder-setup", {
        method: "POST",
        body: JSON.stringify({ password: setupPassword, confirm: setupConfirm }),
      });
      go(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the founder password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell" style={{ display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card fade-up" style={{ width: "min(440px, 100%)", padding: 28 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 18 }}>
          <Avatar size={56} />
          <div>
            <div className="serif" style={{ fontSize: 32 }}>{founderHint ? "Founder entrance" : "Welcome back"}</div>
            <div className="muted">{founderHint ? "Sign in with the founder account." : "The lounge kept your chair."}</div>
          </div>
        </div>

        {founderHint && setupOpen && (
          <form onSubmit={onSetup} style={{ display: "grid", gap: 12, marginBottom: 18 }}>
            <p className="gold" style={{ margin: 0, letterSpacing: "0.08em", fontSize: 13 }}>FIRST TIME? SET YOUR FOUNDER PASSWORD</p>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              This one-time setup stores a salted hash and signs you in. After that, this form stays locked.
            </p>
            <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="New founder password" value={setupPassword} onChange={(e) => setSetupPassword(e.target.value)} />
            <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="Confirm founder password" value={setupConfirm} onChange={(e) => setSetupConfirm(e.target.value)} />
            <button className="btn btn-gold" disabled={busy} type="submit">{busy ? "Saving…" : "Set founder password"}</button>
          </form>
        )}

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
          {founderHint && setupOpen && <p className="muted" style={{ margin: 0, fontSize: 13 }}>Or sign in with the founder key if it is already configured.</p>}
          <input className="field" type="email" required autoComplete="username" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field" type="password" required autoComplete="current-password" placeholder={founderHint ? "Founder password or key" : "Password"} value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
          <button className="btn btn-gold" disabled={busy} type="submit">{busy ? "Opening…" : "Sign in"}</button>
        </form>
        {!founderHint && (
          <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>
            Founders can sign in here with <span className="gold">founder@soraya.club</span> or <span className="gold">founder@kenza.club</span>.
          </p>
        )}
        {setupOpen && !founderHint && (
          <p className="muted" style={{ marginBottom: 0 }}>
            <Link href="/login?founder=1" className="gold">First time? Set your founder password</Link>
          </p>
        )}
        {!setupOpen && !founderHint && (
          <p className="muted" style={{ marginBottom: 0 }}>
            <Link href="/login?founder=1" className="gold">Founder entrance</Link>
          </p>
        )}
        <p className="muted" style={{ marginBottom: 0 }}>
          New here? <Link href="/join" className="gold">Start a 5-day free trial</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="shell" />}>
      <LoginForm />
    </Suspense>
  );
}
