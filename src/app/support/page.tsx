// Support page. The contact address comes from NEXT_PUBLIC_SUPPORT_EMAIL (src/lib/legal.ts).
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Support · Soraya Club" };

export default function SupportPage() {
  return (
    <LegalPage title="Support" intro="A person reads every message. We reply within 3 business days, usually sooner.">
      <p className="legal-callout">
        Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from the address on your account so we can find it quickly.
      </p>

      <h2>Common questions</h2>
      <h3>How do I cancel?</h3>
      <p>Open <Link href="/profile">your profile</Link> and tap &quot;Manage or cancel subscription&quot;. If you cancel during the free trial, you won&apos;t be charged.</p>
      <h3>Where are my receipts?</h3>
      <p>In your profile under Receipts, or in the billing portal from the same button.</p>
      <h3>I forgot my password</h3>
      <p>Use <Link href="/forgot">Reset your password</Link>. The link in the email works for one hour.</p>
      <h3>Can I get a refund?</h3>
      <p>See the <Link href="/refunds">Refund Policy</Link>, then email us with the charge date and amount.</p>
      <h3>The microphone or camera doesn&apos;t work</h3>
      <p>In Chrome, tap the icon left of the address bar, open Permissions, and allow the microphone and camera for this site. Then reload the page.</p>
      <h3>How do I delete my account and data?</h3>
      <p>Email us from your account address and ask for deletion. We cancel any subscription and delete your data within 30 days, as the <Link href="/privacy">Privacy Policy</Link> explains.</p>

      <h2>If you need urgent help</h2>
      <p>Soraya and the companions are AI characters and can&apos;t help in an emergency. If you or someone else is in danger, call your local emergency number. In Canada and the US you can call or text 988 to reach a crisis line.</p>
    </LegalPage>
  );
}
