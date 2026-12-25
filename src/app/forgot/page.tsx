"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";

export default function ForgotPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/forgot", { method: "POST", body: JSON.stringify({ email }) });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the link");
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
            <div className="serif auth-title">Reset your password</div>
            <div className="muted">We&apos;ll email you a link that works for one hour.</div>
          </div>
        </div>
        {sent ? (
          <p className="gold">If that email has a seat, a reset link is on its way. Check your inbox and spam folder.</p>
        ) : (
          <form onSubmit={onSubmit} className="auth-form">
            <input className="field" type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            {error && <p className="form-error">{error}</p>}
            <button className="btn btn-gold" disabled={busy} type="submit">{busy ? "Sending…" : "Email me a reset link"}</button>
          </form>
        )}
        <p className="muted auth-foot"><Link href="/login" className="gold">Back to sign in</Link></p>
      </div>
    </div>
  );
}
