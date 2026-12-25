import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage, Section } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Refunds · Soraya Club" };
export const dynamic = "force-dynamic";

export default function RefundsPage() {
  return (
    <LegalPage title="Refunds">
      <Section title="During the free trial">
        <p>Cancel on your <Link href="/account" className="gold">account page</Link> before the 5 days end and you are not charged.</p>
      </Section>
      <Section title="After you are charged">
        <p>When you cancel, you keep access until the end of the month you paid for, and you are not charged again. We don&apos;t normally refund the part of the month you didn&apos;t use.</p>
      </Section>
      <Section title="When we do refund">
        <p>If you were charged by mistake, charged twice, or charged after you cancelled, we refund that charge in full. We also give any refund the law where you live requires.</p>
      </Section>
      <Section title="How to ask">
        <p>Write to <Contact /> from the email on your account, with the date and amount of the charge.</p>
      </Section>
    </LegalPage>
  );
}
