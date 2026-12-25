"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { AgeConfirm } from "@/components/AgeConfirm";
import { AiNotice, SiteFooter } from "@/components/SiteFooter";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import { SIGNATURE_LOOKS } from "@/lib/portrait";

export default function LandingPage() {
  const [remaining, setRemaining] = useState(500);
  const [email, setEmail] = useState("");
  const [waitMsg, setWaitMsg] = useState("");
  const [ageOk, setAgeOk] = useState(false);

  useEffect(() => {
    api<{ founding: { remaining: number } }>("/api/club")
      .then((data) => setRemaining(data.founding.remaining))
      .catch(() => undefined);
  }, []);

  async function joinWaitlist(event: FormEvent) {
    event.preventDefault();
    setWaitMsg("");
    if (!ageOk) {
      setWaitMsg("Confirm you are 18 or older to join the waitlist.");
      return;
    }
    try {
      await api("/api/waitlist", { method: "POST", body: JSON.stringify({ email, ageConfirmed: true }) });
      setWaitMsg("You're on the list. We'll keep a candle lit.");
      setEmail("");
    } catch (err) {
      setWaitMsg(err instanceof Error ? err.message : "Could not save that email");
    }
  }

  return (
    <div className="shell" style={{ overflowX: "hidden" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 20px 0", maxWidth: 1120, margin: "0 auto" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Avatar size={40} />
          <span className="serif" style={{ fontSize: 26 }}>Soraya Club</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/login" className="btn btn-ghost">Sign in</Link>
          <Link href="/join" className="btn btn-gold hide-mobile">Start free trial</Link>
        </div>
      </header>

      <section className="hero-grid" style={{ maxWidth: 1120, margin: "0 auto", padding: "28px 20px 16px" }}>
        <div className="fade-up hero-copy">
          <p className="gold founding-kicker">
            Founding Circle — Limited to 500 Members
          </p>
          <h1 className="serif" style={{ fontSize: "clamp(40px, 6.4vw, 68px)", lineHeight: 0.94, margin: "12px 0 14px" }}>
            Your private circle for conversation, laughs, games, and a calmer day.
          </h1>
          <p className="muted" style={{ fontSize: 18, maxWidth: 560, lineHeight: 1.6 }}>
            Soraya is an AI companion who keeps a warm seat for you: late conversation, a little mischief, and a planner that treats your day like it matters.
          </p>
          <AiNotice />
          <p className="gold" style={{ marginTop: 16, letterSpacing: "0.04em" }}>
            Start with a 5-day free trial. Billing begins after 5 days unless you cancel.
          </p>
          <p className="muted" style={{ marginTop: 10, fontSize: 14 }}>
            Adults 18+ only. Romance stays tasteful, never explicit.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
            <Link href="/join" className="btn btn-gold">Start 5-day free trial</Link>
          </div>
          <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>
            {remaining} founding seats remain.
          </p>
        </div>
        <div className="fade-up hero-looks">
          <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12, margin: "0 0 14px" }}>THREE SIGNATURE LOOKS</p>
          <div className="look-showcase" aria-label="Soraya signature looks">
            {SIGNATURE_LOOKS.map((look) => (
              <figure key={look.id} className="look-card">
                <img src={look.src} alt={`Soraya in ${look.label}, ${look.hint}`} />
                <figcaption>
                  <div className="serif" style={{ fontSize: 26, lineHeight: 1 }}>{look.label}</div>
                  <div className="gold" style={{ marginTop: 4, fontSize: 13, letterSpacing: "0.08em" }}>{look.hint}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <div className="hairline" style={{ maxWidth: 1120, margin: "12px auto 0" }} />

      <section style={{ maxWidth: 1120, margin: "0 auto", padding: "40px 20px 10px", display: "grid", gap: 16 }}>
        <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12, margin: 0 }}>COMPANION CUSTOMIZER</p>
        <h2 className="serif" style={{ fontSize: 42, margin: 0 }}>100+ Nationalities, Shapes & Shades</h2>
        <p className="muted" style={{ maxWidth: 680, lineHeight: 1.6, margin: 0 }}>
          Soraya is the AI club host. Members can also design an AI companion of their own: choose a signature look, 100 nationalities, refined shapes, and an inclusive shade palette, then chat with that character in a private, video-call style lounge in the language they prefer.
        </p>
        <div>
          <Link href="/join" className="btn btn-ghost">Design yours with a trial</Link>
        </div>
      </section>

      <section style={{ maxWidth: 1120, margin: "0 auto", padding: "40px 20px", display: "grid", gap: 18 }}>
        <h2 className="serif" style={{ fontSize: 40, margin: 0 }}>Two ways in</h2>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          <article className="card" style={{ padding: 24 }}>
            <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12 }}>FOUNDING MEMBER</p>
            <h3 className="serif" style={{ fontSize: 36, margin: "8px 0" }}>$19<span style={{ fontSize: 18 }}>/mo</span></h3>
            <p className="gold" style={{ marginTop: 0 }}>5-day free trial, then $19/mo</p>
            <ul className="muted" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
              <li>Soraya AI Companion Chat</li>
              <li>Design Your Companion customizer</li>
              <li>Full Game Parlor</li>
              <li>Daily Planner & Virtual Assistant</li>
              <li>Founding Member numbered badge</li>
            </ul>
            <Link href="/join?tier=founding" className="btn btn-ghost" style={{ marginTop: 12 }}>Start Founding trial</Link>
          </article>
          <article className="card" style={{ padding: 24, borderColor: "rgba(212,180,131,0.5)" }}>
            <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12 }}>INNER CIRCLE</p>
            <h3 className="serif" style={{ fontSize: 36, margin: "8px 0" }}>$29<span style={{ fontSize: 18 }}>/mo</span></h3>
            <p className="gold" style={{ marginTop: 0 }}>5-day free trial, then $29/mo</p>
            <ul className="muted" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
              <li>Everything in Founding Member</li>
              <li>All 4 Companion Mood Modes</li>
              <li>Plan My Day schedule builder</li>
              <li>Priority Perks and VIP leaderboard flair</li>
            </ul>
            <Link href="/join?tier=inner" className="btn btn-gold" style={{ marginTop: 12 }}>Start Inner Circle trial</Link>
          </article>
        </div>
      </section>

      <section id="waitlist" style={{ maxWidth: 720, margin: "0 auto", padding: "10px 20px 80px" }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 className="serif" style={{ fontSize: 32, marginTop: 0 }}>Not ready yet?</h2>
          <p className="muted">Leave your email. If a seat opens, we&apos;ll write like people, not a funnel.</p>
          <form onSubmit={joinWaitlist} style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input className="field" style={{ flex: 1, minWidth: 200 }} type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn btn-gold" disabled={!ageOk} type="submit">Join the waitlist</button>
            </div>
            <AgeConfirm id="waitlist-age-confirm" checked={ageOk} onChange={setAgeOk} />
          </form>
          {waitMsg && <p className="gold" style={{ marginBottom: 0 }}>{waitMsg}</p>}
        </div>
        <p className="muted" style={{ textAlign: "center", marginTop: 28, fontSize: 13 }}>
          <Link href="/login?founder=1">Founder entrance</Link>
        </p>
      </section>

      <SiteFooter />

      <style>{`
        .founding-kicker {
          letter-spacing: 0.18em;
          font-size: 12px;
          text-transform: uppercase;
        }
        @media (max-width: 520px) {
          .founding-kicker { letter-spacing: 0.08em; font-size: 11px; }
        }
        .look-card { margin: 0; }
        .hero-grid, .hero-copy, .hero-looks { min-width: 0; max-width: 100%; }
        .hero-grid { display: grid; gap: 22px; }
      `}</style>
    </div>
  );
}
