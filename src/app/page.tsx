"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AgeConfirm } from "@/components/AgeConfirm";
import { AiNotice, SiteFooter } from "@/components/SiteFooter";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import { PLAN_PRICE } from "@/lib/membership";
import { SIGNATURE_LOOKS } from "@/lib/portrait";

export default function LandingPage() {
  const [email, setEmail] = useState("");
  const [waitMsg, setWaitMsg] = useState("");
  const [ageOk, setAgeOk] = useState(false);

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
          <span className="serif" style={{ fontSize: 26 }}>Kenza Club</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/login" className="btn btn-ghost">Sign in</Link>
          <Link href="/join" className="btn btn-gold hide-mobile">Start free trial</Link>
        </div>
      </header>

      <section className="hero-grid" style={{ maxWidth: 1120, margin: "0 auto", padding: "28px 20px 16px" }}>
        <div className="fade-up hero-copy">
          <p className="gold founding-kicker">
            الدارجة · Français · English
          </p>
          <h1 className="serif" style={{ fontSize: "clamp(40px, 6.4vw, 68px)", lineHeight: 0.94, margin: "12px 0 14px" }}>
            The AI friend who speaks Darija, French and English.
          </h1>
          <p className="muted" style={{ fontSize: 18, maxWidth: 560, lineHeight: 1.6 }}>
            Talk to Soraya about your day, in the language you speak at home. She chats, jokes, plays games, and helps you plan tomorrow.
          </p>
          <AiNotice />
          <p className="gold" style={{ marginTop: 16, letterSpacing: "0.04em" }}>
            Free for 5 days, then {PLAN_PRICE} (US). Cancel any time.
          </p>
          <p className="muted" style={{ marginTop: 10, fontSize: 14 }}>
            Adults 18+ only. Always respectful, never explicit.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
            <Link href="/join" className="btn btn-gold">Start 5-day free trial</Link>
          </div>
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

      <section style={{ maxWidth: 560, margin: "0 auto", padding: "40px 20px", display: "grid", gap: 18 }}>
        <h2 className="serif" style={{ fontSize: 40, margin: 0, textAlign: "center" }}>One plan. Everything included.</h2>
        <article className="card" style={{ padding: 24, borderColor: "rgba(212,180,131,0.5)" }}>
          <h3 className="serif" style={{ fontSize: 44, margin: "4px 0" }}>$9.99<span style={{ fontSize: 18 }}>/mo US</span></h3>
          <p className="gold" style={{ marginTop: 0 }}>5-day free trial first</p>
          <ul className="muted" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
            <li>Chat and voice calls with Soraya</li>
            <li>Darija, French, English, and more</li>
            <li>Every mood, and a companion you design yourself</li>
            <li>Games, daily planner, and Plan My Day</li>
          </ul>
          <Link href="/join" className="btn btn-gold" style={{ marginTop: 12 }}>Start 5-day free trial</Link>
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Daily limits on messages and voice keep it fair for everyone.</p>
        </article>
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
