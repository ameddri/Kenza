// DRAFT legal text written for launch. Have the owner (and ideally a lawyer) review it
// before Soraya Club takes payments. Business details come from src/lib/legal.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Refund Policy · Soraya Club" };

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund Policy"
      intro="We want billing to be simple and fair. Here is how trials, cancellations and refunds work."
    >
      <h2>Free trial</h2>
      <p>Your first subscription starts with a 5-day free trial. Cancel any time before it ends and you are not charged at all.</p>

      <h2>Cancelling</h2>
      <p>
        Cancel from your <Link href="/profile">profile</Link> with &quot;Manage or cancel subscription&quot;. Your plan stops renewing and you
        keep access until the end of the month you already paid for. We don&apos;t charge cancellation fees.
      </p>

      <h2>Refunds</h2>
      <ul>
        <li><strong>Forgot to cancel?</strong> If you were charged after your trial and haven&apos;t used the club since, write to us within 7 days of the charge and we will refund it.</li>
        <li><strong>Billing mistakes:</strong> if you were charged twice or charged the wrong amount, we refund the difference in full.</li>
        <li><strong>Service problems:</strong> if a problem on our side kept you from using the club for a significant part of a month, we will offer a refund or credit for that time.</li>
        <li>Otherwise, monthly payments are not refunded for partly used months, but you keep access until the period ends.</li>
      </ul>
      <p>Where the law where you live gives you a stronger right to a refund or to cancel, that right applies.</p>

      <h2>How to ask</h2>
      <p>
        Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from the address on your account, with the date and amount of the
        charge. We reply within 3 business days. Approved refunds go back to the card you paid with, and banks usually show them within 5 to 10 business days.
      </p>
      <p>Your receipts are in your profile under Receipts.</p>
    </LegalPage>
  );
}
