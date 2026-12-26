"use client";

import { FormEvent, useEffect, useState } from "react";
import { InviteFriends } from "@/components/InviteFriends";
import { api } from "@/lib/client";
import { playNeuralSpeech, unlockLoungeAudio } from "@/lib/lounge-voice";

type SecretStatus = {
  configured: boolean;
  last4: string | null;
  source: "dashboard" | "environment" | null;
};

type SecretName = "GEMINI_API_KEY" | "LEMONSLICE_API_KEY" | "DAILY_API_KEY" | "ELEVENLABS_API_KEY" | "OPENAI_API_KEY" | "XAI_API_KEY";

const FIELDS: { name: SecretName; label: string; hint: string }[] = [
  { name: "GEMINI_API_KEY", label: "Gemini API Key", hint: "Live voice calls and her brain · free key from Google AI Studio" },
  { name: "LEMONSLICE_API_KEY", label: "LemonSlice API Key", hint: "Her live video · paid by the minute" },
  { name: "DAILY_API_KEY", label: "Daily API Key", hint: "Carries her live video · free account at daily.co" },
  { name: "ELEVENLABS_API_KEY", label: "ElevenLabs API Key", hint: "Primary voice · eleven_multilingual_v2" },
  { name: "OPENAI_API_KEY", label: "OpenAI API Key", hint: "Optional · GPT conversation and HD voice fallback" },
  { name: "XAI_API_KEY", label: "xAI API Key", hint: "Optional · Grok conversation" },
];

const TEST_LINE = "Hey. It's me. Stay a second. I saved you the quiet seat.";

function statusLabel(status: SecretStatus | undefined): string {
  if (!status?.configured || !status.last4) return "Not set";
  return `Connected (••••${status.last4})`;
}

export default function FounderPage() {
  const [secrets, setSecrets] = useState<Partial<Record<SecretName, SecretStatus>>>({});
  const [drafts, setDrafts] = useState<Record<SecretName, string>>({
    GEMINI_API_KEY: "",
    LEMONSLICE_API_KEY: "",
    DAILY_API_KEY: "",
    ELEVENLABS_API_KEY: "",
    OPENAI_API_KEY: "",
    XAI_API_KEY: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [brainMsg, setBrainMsg] = useState("");
  const [brainError, setBrainError] = useState("");
  const [voiceMsg, setVoiceMsg] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  async function refresh() {
    const data = await api<{ secrets: Record<SecretName, SecretStatus> }>("/api/founder/secrets");
    setSecrets(data.secrets);
  }

  useEffect(() => {
    refresh().catch((err) => setError(err instanceof Error ? err.message : "API Keys are closed"));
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

  async function testBrain() {
    setBusy("brain");
    setBrainMsg("");
    setBrainError("");
    try {
      const result = await api<{ reply: string; via: string }>("/api/founder/ai-test", { method: "POST" });
      setBrainMsg(`Working (${result.via}). She said: ${result.reply}`);
    } catch (err) {
      setBrainError(err instanceof Error ? err.message : "The brain test failed");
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
        <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12, margin: 0 }}>FOUNDER SETTINGS</p>
        <h1 className="serif" style={{ margin: "6px 0", fontSize: "clamp(32px, 6vw, 46px)" }}>Voice & API Keys</h1>
        <p className="muted" style={{ marginTop: 0 }}>Paste a key, save it, and the lounge picks it up immediately. Raw keys never leave the server.</p>
      </div>

      <InviteFriends />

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
        <button className="btn btn-gold" disabled={busy !== null} onClick={() => void testBrain()}>
          {busy === "brain" ? "Testing her brain…" : "Test Her Brain"}
        </button>
        {brainMsg && <p className="voice-ok" dir="auto">{brainMsg}</p>}
        {brainError && <p style={{ color: "var(--danger)", margin: 0 }}>{brainError}</p>}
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
