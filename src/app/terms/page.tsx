// DRAFT legal text written for launch. Have the owner (and ideally a lawyer) review it
// before Soraya Club takes payments. Business details come from src/lib/legal.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/components/LegalPage";
import { GOVERNING_LAW, LEGAL_NAME } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Service · Soraya Club" };

export const dynamic = "force-dynamic";

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={`These terms are the agreement between you and ${LEGAL_NAME} for using Soraya Club. By creating an account or starting a trial, you agree to them.`}
    >
      <h2>Who can join</h2>
      <p>You must be at least 18 years old (or the age of majority where you live, if higher) and able to enter a binding agreement. One account per person.</p>

      <h2>What Soraya Club is</h2>
      <p className="legal-callout">
        Soraya and the companions you design are AI characters, not real people. Their replies are written by computer models and
        can be wrong. Soraya Club is for conversation, games and planning. It is not therapy, medical, legal or financial advice, and it
        is not an emergency service. If you are in danger or crisis, contact your local emergency number or a crisis line.
      </p>
      <p>Conversation stays romantic at most, tasteful and never explicit. We may limit or end replies that cross that line.</p>

      <h2>Membership, trial and billing</h2>
      <ul>
        <li>New members get a 5-day free trial with their first subscription. You add a card at checkout, and you are not charged during the trial.</li>
        <li>When the trial ends, your plan continues automatically at the price shown at checkout (currently US$19 per month for Founding Member and US$29 per month for Inner Circle, plus any tax), billed monthly until you cancel.</li>
        <li>You can cancel any time on your <Link href="/account">account page</Link> (also linked from your profile as &quot;Manage or cancel plan&quot;). Cancel before the trial ends and you won&apos;t be charged. After that, cancelling stops the next renewal and you keep access until the end of the month you paid for.</li>
        <li>Payments are processed by Stripe. If a payment fails, we may pause your access until it is fixed.</li>
        <li>We may change prices with at least 30 days&apos; notice by email. A new price applies from your next renewal after the notice, and you can cancel before then.</li>
        <li>Refunds are covered by our <Link href="/refunds">Refund Policy</Link>.</li>
      </ul>

      <h2>Your account</h2>
      <p>Keep your password private and tell us if you think someone else is using your account. You are responsible for activity on your account.</p>

      <h2>Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>use Soraya Club if you are under 18, or let a minor use your account;</li>
        <li>try to get sexual content involving minors, or any explicit sexual content;</li>
        <li>upload anything illegal, infringing, or that you don&apos;t have the right to share;</li>
        <li>harass, threaten or impersonate others, or use the service to harm anyone;</li>
        <li>attack, overload, reverse engineer or scrape the service, or resell access to it.</li>
      </ul>
      <p>We may suspend or close accounts that break these rules. If we close your account for a serious breach, we may not refund the current period.</p>

      <h2>Your content</h2>
      <p>
        You keep ownership of what you write and upload. You give us permission to store and process it only to run the service for you,
        as described in the <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>Our service</h2>
      <p>
        Soraya Club, its design, characters and software belong to {LEGAL_NAME}. We work to keep the service running but cannot promise
        it will always be available or error-free, and features may change.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, the service is provided &quot;as is&quot;, and our total liability for any claim is limited to the
        amount you paid us in the 3 months before it arose. Nothing in these terms removes rights you have under consumer protection
        laws that cannot be waived.
      </p>

      <h2>Ending the agreement</h2>
      <p>You can stop using Soraya Club and cancel at any time. We may end these terms with notice, and we will refund any prepaid time we can no longer provide unless the account was closed for a breach.</p>

      <h2>Law and disputes</h2>
      <p>
        These terms are governed by the laws of {GOVERNING_LAW}, without limiting any mandatory consumer rights where you live. Please
        contact us first at <Contact /> so we can try to fix the problem.
      </p>

      <h2>Changes</h2>
      <p>If we make important changes to these terms, we will tell members before they take effect. Continuing to use Soraya Club after that means you accept the new terms.</p>
    </LegalPage>
  );
}
