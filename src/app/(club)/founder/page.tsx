"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { playNeuralSpeech, unlockLoungeAudio } from "@/lib/lounge-voice";

type SecretStatus = {
  configured: boolean;
  last4: string | null;
  source: "dashboard" | "environment" | null;
};

type SecretName = "ELEVENLABS_API_KEY" | "OPENAI_API_KEY" | "XAI_API_KEY";

const FIELDS: { name: SecretName; label: string; hint: string }[] = [
  { name: "ELEVENLABS_API_KEY", label: "ElevenLabs API Key", hint: "Primary voice · eleven_multilingual_v2" },
  { name: "OPENAI_API_KEY", label: "OpenAI API Key", hint: "Optional · GPT conversation and HD voice fallback" },
  { name: "XAI_API_KEY", label: "xAI API Key", hint: "Optional · Grok conversation" },
];

type FounderStats = {
  totalMembers: number;
  payingMembers: number;
  trialingMembers: number;
  pastDueMembers: number;
  unsubscribedAccounts: number;
  foundingMembers: number;
  innerMembers: number;
  signupsLast7Days: number;
  estimatedMrr: number;
  trialMrrIfAllConvert: number;
  remainingSpots: number;
  seatCap: number;
  waitlistCount: number;
  waitlist: { email: string; createdAt: string }[];
  integrations: { stripe: string; ai: string; tts: string; email: string };
  voiceHint: string | null;
};

function money(value: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function integrationLabel(kind: string, value: string): { text: string; ok: boolean } {
  if (kind === "stripe") return { text: value === "connected" ? "Stripe connected" : "Stripe not connected", ok: value === "connected" };
  if (kind === "ai") return { text: value === "builtin" ? "AI: built-in replies" : `AI: ${value}`, ok: value !== "builtin" };
  if (kind === "tts") return { text: value === "browser" ? "Voice: browser" : `Voice: ${value}`, ok: value !== "browser" };
  return { text: value === "connected" ? "Email connected" : "Email not connected", ok: value === "connected" };
}

const TEST_LINE = "Hey. It's me. Stay a second. I saved you the quiet seat.";

function statusLabel(status: SecretStatus | undefined): string {
  if (!status?.configured || !status.last4) return "Not set";
  return `Connected (••••${status.last4})`;
}

export default function FounderPage() {
  const [secrets, setSecrets] = useState<Partial<Record<SecretName, SecretStatus>>>({});
  const [drafts, setDrafts] = useState<Record<SecretName, string>>({
    ELEVENLABS_API_KEY: "",
    OPENAI_API_KEY: "",
    XAI_API_KEY: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [voiceMsg, setVoiceMsg] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [stats, setStats] = useState<FounderStats | null>(null);
  const [statsError, setStatsError] = useState("");
  const [showAllWaitlist, setShowAllWaitlist] = useState(false);

  async function refresh() {
    const data = await api<{ secrets: Record<SecretName, SecretStatus> }>("/api/founder/secrets");
    setSecrets(data.secrets);
  }

  useEffect(() => {
    refresh().catch((err) => setError(err instanceof Error ? err.message : "API Keys are closed"));
    api<FounderStats>("/api/founder")
      .then(setStats)
      .catch((err) => setStatsError(err instanceof Error ? err.message : "Club numbers are unavailable"));
  }, []);

  async function saveKey(name: SecretName) {
    setBusy(name);
    setError("");
    try {
      await api("/api/founder/secrets", {
        method: "PUT",
        body: JSON.stringify({ name, value: drafts[name] }),
      });
      setDrafts((prev) => ({ ...prev, [name]: "" }));
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that key");
    } finally {
      setBusy(null);
    }
  }

  async function clearKey(name: SecretName) {
    setBusy(`clear-${name}`);
    setError("");
    try {
      await api("/api/founder/secrets", {
        method: "DELETE",
        body: JSON.stringify({ name }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear that key");
    } finally {
      setBusy(null);
    }
  }

  async function testVoice() {
    unlockLoungeAudio();
    setBusy("test");
    setVoiceMsg("");
    setVoiceError("");
    try {
      const played = await playNeuralSpeech({ text: TEST_LINE, language: "en", test: true });
      if (!played.ok) throw new Error(played.reason || "ElevenLabs voice test failed");
      setVoiceMsg("Live ElevenLabs voice active");
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : "ElevenLabs voice test failed");
    } finally {
      setBusy(null);
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordBusy(true);
    setPasswordMsg("");
    setPasswordError("");
    try {
      await api("/api/founder/password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword,
          password: nextPassword,
          confirm: confirmPassword,
        }),
      });
      setCurrentPassword("");
      setNextPassword("");
      setConfirmPassword("");
      setPasswordMsg("Founder password updated.");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Could not update the founder password");
    } finally {
      setPasswordBusy(false);
    }
  }

  if (error && !Object.keys(secrets).length) return <p style={{ color: "var(--danger)" }}>{error}</p>;

  return (
    <div className="keys-page">
      <div>
        <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12, margin: 0 }}>FOUNDER</p>
        <h1 className="serif" style={{ margin: "6px 0", fontSize: "clamp(32px, 6vw, 46px)" }}>Founder Dashboard</h1>
        <p className="muted" style={{ marginTop: 0 }}>Real members only. Sample and demo accounts are left out.</p>
      </div>

      <section className="card founder-stats" aria-label="Club numbers">
        {!stats && !statsError && <p className="muted">Counting the room…</p>}
        {statsError && <p className="form-error">{statsError}</p>}
        {stats && (
          <>
            <div className="stat-grid">
              <div className="stat-tile highlight">
                <span className="muted">Estimated monthly revenue</span>
                <strong className="serif">{money(stats.estimatedMrr)}</strong>
                <span className="muted stat-sub">Paying members only. Trials add {money(stats.trialMrrIfAllConvert)} if all convert.</span>
              </div>
              <div className="stat-tile">
                <span className="muted">Paying members</span>
                <strong className="serif">{stats.payingMembers}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">On free trial</span>
                <strong className="serif">{stats.trialingMembers}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">Payment due</span>
                <strong className="serif">{stats.pastDueMembers}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">Accounts, no plan yet</span>
                <strong className="serif">{stats.unsubscribedAccounts}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">New sign-ups, 7 days</span>
                <strong className="serif">{stats.signupsLast7Days}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">Founding · Inner Circle</span>
                <strong className="serif">{stats.foundingMembers} · {stats.innerMembers}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">Founding seats left</span>
                <strong className="serif">{stats.remainingSpots} / {stats.seatCap}</strong>
              </div>
              <div className="stat-tile">
                <span className="muted">Waitlist</span>
                <strong className="serif">{stats.waitlistCount}</strong>
              </div>
            </div>
            <div className="integration-chips">
              {(["stripe", "ai", "tts", "email"] as const).map((kind) => {
                const item = integrationLabel(kind, stats.integrations[kind]);
                return (
                  <span key={kind} className={`integration-chip ${item.ok ? "ok" : ""}`}>{item.text}</span>
                );
              })}
            </div>
            {stats.voiceHint && <p className="muted" style={{ margin: 0 }}>{stats.voiceHint}</p>}
            <div>
              <h2 className="serif" style={{ margin: "4px 0 8px" }}>Latest waitlist</h2>
              {stats.waitlist.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No one on the waitlist yet.</p>
              ) : (
                <ul className="waitlist-list">
                  {(showAllWaitlist ? stats.waitlist : stats.waitlist.slice(0, 8)).map((row) => (
                    <li key={row.email}>
                      <span className="waitlist-email">{row.email}</span>
                      <span className="muted">{new Date(row.createdAt).toLocaleDateString()}</span>
                    </li>
                  ))}
                </ul>
              )}
              {stats.waitlist.length > 8 && (
                <button type="button" className="chip" onClick={() => setShowAllWaitlist((value) => !value)}>
                  {showAllWaitlist ? "Show fewer" : `Show all ${stats.waitlist.length}`}
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <div>
        <h2 className="serif" style={{ margin: "6px 0" }}>Voice &amp; API keys</h2>
        <p className="muted" style={{ marginTop: 0 }}>Paste a key, save it, and the lounge picks it up immediately. Raw keys never leave the server.</p>
      </div>

      <section className="card keys-card">
        {FIELDS.map((field) => (
          <div key={field.name} className="secret-row">
            <div className="secret-head">
              <div>
                <h2 className="serif">{field.label}</h2>
                <p className="muted">{field.hint}</p>
              </div>
              <span className={secrets[field.name]?.configured ? "gold" : "muted"}>{statusLabel(secrets[field.name])}</span>
            </div>
            <input
              className="field"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder={secrets[field.name]?.configured ? "Paste a replacement key" : "Paste API key"}
              value={drafts[field.name]}
              onChange={(event) => setDrafts((prev) => ({ ...prev, [field.name]: event.target.value }))}
            />
            <div className="secret-actions">
              <button className="btn btn-gold" disabled={busy !== null || !drafts[field.name].trim()} onClick={() => void saveKey(field.name)}>
                {busy === field.name ? "Saving…" : "Save"}
              </button>
              <button className="btn btn-ghost" disabled={busy !== null || secrets[field.name]?.source !== "dashboard"} onClick={() => void clearKey(field.name)}>
                {busy === `clear-${field.name}` ? "Clearing…" : "Clear"}
              </button>
            </div>
          </div>
        ))}
        <button className="btn btn-gold" disabled={busy !== null} onClick={() => void testVoice()}>
          {busy === "test" ? "Testing voice…" : "Test ElevenLabs Voice"}
        </button>
        {voiceMsg && <p className="voice-ok">{voiceMsg}</p>}
        {voiceError && <p style={{ color: "var(--danger)", margin: 0 }}>{voiceError}</p>}
        {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Founder password</h2>
        <p className="muted">Change the founder password while signed in. The stored value is a salted hash.</p>
        <form onSubmit={changePassword} style={{ display: "grid", gap: 12 }}>
          <input className="field" type="password" required autoComplete="current-password" placeholder="Current founder password or key" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="New founder password" value={nextPassword} onChange={(e) => setNextPassword(e.target.value)} />
          <input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder="Confirm new founder password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          <button className="btn btn-gold" disabled={passwordBusy} type="submit">{passwordBusy ? "Saving…" : "Update founder password"}</button>
        </form>
        {passwordMsg && <p className="gold" style={{ marginBottom: 0 }}>{passwordMsg}</p>}
        {passwordError && <p style={{ color: "var(--danger)", marginBottom: 0 }}>{passwordError}</p>}
      </section>
    </div>
  );
}
