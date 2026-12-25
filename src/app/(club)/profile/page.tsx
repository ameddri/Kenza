"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { formatMemberNumber, tierLabel, trialDaysLeft } from "@/lib/types";

type Invoice = {
  id: string;
  number: string | null;
  status: string | null;
  created: string;
  amountPaid: number;
  amountDue: number;
  currency: string;
  hostedUrl: string | null;
  pdfUrl: string | null;
};

type Billing = {
  connected: boolean;
  status: string | null;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  canManage: boolean;
  invoices: Invoice[];
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function statusLabel(user: PublicUser, status: string | null): string {
  if (user.role === "founder") return "Founder";
  switch (status) {
    case "trialing":
      return "Free trial";
    case "active":
      return "Active";
    case "past_due":
      return "Payment due";
    case "canceled":
      return "Canceled";
    case "unpaid":
      return "Unpaid";
    default:
      return "No membership yet";
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [billing, setBilling] = useState<Billing | null>(null);
  const [billingError, setBillingError] = useState("");
  const [portalBusy, setPortalBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState("");

  useEffect(() => {
    api<{ user: PublicUser | null }>("/api/me").then((data) => setUser(data.user)).catch(() => undefined);
    api<Billing>("/api/billing")
      .then(setBilling)
      .catch((err) => setBillingError(err instanceof Error ? err.message : "Billing details are unavailable"));
  }, []);

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  async function openPortal() {
    setPortalBusy(true);
    setBillingError("");
    try {
      const data = await api<{ url: string }>("/api/billing/portal", { method: "POST" });
      window.location.href = data.url;
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Could not open billing management");
      setPortalBusy(false);
    }
  }

  async function resendVerification() {
    setVerifyMsg("");
    try {
      const data = await api<{ alreadyVerified?: boolean }>("/api/auth/verify", { method: "POST" });
      setVerifyMsg(data.alreadyVerified ? "Your email is already confirmed." : "Sent. Check your inbox and spam folder.");
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : "Could not send the email");
    }
  }

  if (!user) return <p className="muted">Loading your card…</p>;

  const status = billing?.status ?? user.subscriptionStatus;
  const trialEndsAt = billing?.trialEndsAt ?? user.trialEndsAt;
  const daysLeft = status === "trialing" ? trialDaysLeft(trialEndsAt) : null;
  const periodEnd = billing?.currentPeriodEnd ?? user.currentPeriodEnd;
  const cancelAtEnd = billing?.cancelAtPeriodEnd ?? user.cancelAtPeriodEnd;
  const canManage = billing?.canManage ?? user.hasBillingAccount;

  return (
    <div className="profile-grid">
      <section className="card profile-badge">
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Avatar size={88} />
        </div>
        <p className="gold profile-kicker">FOUNDING BADGE</p>
        <h1 className="serif profile-number">{formatMemberNumber(user.memberNumber)}</h1>
        <h2 className="serif" style={{ margin: 0 }}>{user.name}</h2>
        <p className="muted">{tierLabel(user.tier)} · {user.email}</p>
        <div className="profile-stats">
          <div className="card profile-stat">
            <div className="gold">{user.xp}</div>
            <div className="muted">XP</div>
          </div>
          <div className="card profile-stat">
            <div className="gold">{user.streak}</div>
            <div className="muted">Day streak</div>
          </div>
        </div>
        <div className="profile-actions">
          <button className="btn btn-ghost" onClick={() => router.push("/design")}>Design Your Companion</button>
          {user.role === "founder" && (
            <button className="btn btn-ghost" onClick={() => router.push("/founder")}>Founder Dashboard</button>
          )}
          <button className="btn btn-gold" onClick={() => void signOut()}>Sign out</button>
        </div>
      </section>

      <div className="profile-side">
        <section className="card profile-panel">
          <p className="gold profile-kicker">MEMBERSHIP</p>
          <div className="profile-row">
            <span className="muted">Plan</span>
            <span>{tierLabel(user.tier)}</span>
          </div>
          <div className="profile-row">
            <span className="muted">Status</span>
            <span>{statusLabel(user, status)}</span>
          </div>
          {daysLeft !== null && (
            <div className="trial-countdown" role="status">
              <strong className="serif">{daysLeft === 0 ? "Last day" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}</strong>
              <span className="muted">
                {cancelAtEnd
                  ? `Your trial ends ${formatDate(trialEndsAt)} and you won't be charged.`
                  : `Your free trial ends ${formatDate(trialEndsAt)}. Billing starts then unless you cancel.`}
              </span>
            </div>
          )}
          {status === "active" && periodEnd && (
            <div className="profile-row">
              <span className="muted">{cancelAtEnd ? "Access ends" : "Next billing"}</span>
              <span>{formatDate(periodEnd)}</span>
            </div>
          )}
          {status === "past_due" && (
            <p className="form-error">Your last payment didn&apos;t go through. Update your card to keep your seat.</p>
          )}
          {user.role !== "founder" && (
            canManage ? (
              <>
                <Link href="/account" className="btn btn-gold">Manage or cancel plan</Link>
                <button className="btn btn-ghost" disabled={portalBusy} onClick={() => void openPortal()}>
                  {portalBusy ? "Opening…" : "Update card and billing"}
                </button>
                <p className="muted profile-note">
                  Cancel anytime. You keep your seat until the end of the period you paid for, or until your trial ends, and you won&apos;t be charged again.
                </p>
              </>
            ) : (
              <Link href="/join" className="btn btn-gold">Start your free trial</Link>
            )
          )}
          {billingError && <p className="form-error">{billingError}</p>}
        </section>

        {user.role !== "founder" && (
          <section className="card profile-panel">
            <p className="gold profile-kicker">RECEIPTS</p>
            {!billing && !billingError && <p className="muted">Loading receipts…</p>}
            {billing && billing.invoices.length === 0 && (
              <p className="muted">No receipts yet. Your first one appears when your trial turns into a paid month.</p>
            )}
            {billing && billing.invoices.length > 0 && (
              <ul className="invoice-list">
                {billing.invoices.map((invoice) => (
                  <li key={invoice.id} className="invoice-row">
                    <div>
                      <div>{formatDate(invoice.created)}</div>
                      <div className="muted invoice-meta">{invoice.number ?? "Invoice"} · {invoice.status ?? ""}</div>
                    </div>
                    <div className="invoice-amount">
                      {formatMoney(invoice.status === "paid" ? invoice.amountPaid : invoice.amountDue, invoice.currency)}
                    </div>
                    <div className="invoice-links">
                      {invoice.hostedUrl && <a href={invoice.hostedUrl} target="_blank" rel="noreferrer" className="gold">View</a>}
                      {invoice.pdfUrl && <a href={invoice.pdfUrl} target="_blank" rel="noreferrer" className="gold">PDF</a>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="card profile-panel">
          <p className="gold profile-kicker">ACCOUNT</p>
          <div className="profile-row">
            <span className="muted">Email</span>
            <span className="profile-email">{user.email}</span>
          </div>
          <div className="profile-row">
            <span className="muted">Confirmed</span>
            <span>{user.emailVerified ? "Yes" : "Not yet"}</span>
          </div>
          {!user.emailVerified && (
            <button className="btn btn-ghost" onClick={() => void resendVerification()}>Send confirmation email</button>
          )}
          {verifyMsg && <p className="muted profile-note">{verifyMsg}</p>}
          {user.role !== "founder" && (
            <Link href="/forgot" className="gold profile-note">Change my password</Link>
          )}
          <p className="muted profile-note">
            <Link href="/privacy" className="gold">Privacy</Link> · <Link href="/terms" className="gold">Terms</Link> ·{" "}
            <Link href="/refunds" className="gold">Refunds</Link> · <Link href="/support" className="gold">Support</Link> ·{" "}
            <Link href="/account" className="gold">Cancel membership</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
