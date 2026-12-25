"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { hasClubAccess } from "@/lib/types";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Those passwords do not match");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await api<{ user: PublicUser }>("/api/auth/reset", {
        method: "POST",
        body: JSON.stringify({ token, password, confirm }),
      });
      router.push(hasClubAccess(data.user) ? "/lounge" : "/join");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset the password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell auth-shell">
      <div className="card fade-up auth-card">
        <div className="auth-head">
          <Avatar size={56} />
          <div>
            <div className="serif auth-title">Choose a new password</div>
            <div className="muted">Other devices will be signed out.</div>
          </div>
        </div>
        {!token ? (
          <p className="form-error">This link is missing its code. <Link href="/forgot" className="gold">Ask for a new link</Link>.</p>
        ) : (
          <form onSubmit={onSubmit} className="auth-form">
            <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="New password, 8+ characters" value={password} onChange={(e) => setPassword(e.target.value)} />
            <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {error && <p className="form-error">{error} {error.includes("expired") && <Link href="/forgot" className="gold">New link</Link>}</p>}
            <button className="btn btn-gold" disabled={busy} type="submit">{busy ? "Saving…" : "Save and sign in"}</button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPage() {
  return (
    <Suspense fallback={<div className="shell" />}>
      <ResetForm />
    </Suspense>
  );
}
