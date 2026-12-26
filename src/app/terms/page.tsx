import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage, Section } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms · Kenza Club" };
export const dynamic = "force-dynamic";

export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <Section title="What this is">
        <p>Kenza Club is a website where you chat with AI characters, play games, and plan your day. Soraya and every companion are software. No real person is on the other side of the chat.</p>
      </Section>
      <Section title="Adults only">
        <p>You must be 18 or older to join. We may close any account that belongs to someone younger.</p>
      </Section>
      <Section title="Price and free trial">
        <p>Membership is US$9.99 a month and includes everything in the club. Your first membership starts with a 5-day free trial, one per person, and you add a card when you start. When the trial ends, your card is charged and the plan renews every month until you cancel.</p>
      </Section>
      <Section title="Cancelling">
        <p>Cancel any time on your <Link href="/account" className="gold">account page</Link>. If you cancel during the trial, you are not charged. If you cancel later, you keep access until the end of the month you paid for. See <Link href="/refunds" className="gold">Refunds</Link>.</p>
      </Section>
      <Section title="What the AI can and can't do">
        <p>AI replies can be wrong or made up. They are for company and fun, not medical, legal, financial, or mental health advice. The AI can&apos;t get help for you. In an emergency, call your local emergency number. In Canada or the US, you can call or text 988 if you are thinking about suicide.</p>
      </Section>
      <Section title="Fair use">
        <p>Don&apos;t use the club to break the law, to ask for sexual content, or to try to get into other people&apos;s accounts. Daily limits on messages, voice, voice notes, and day plans keep one account from overloading the service. They reset at midnight UTC.</p>
      </Section>
      <Section title="Your rights">
        <p>Nothing here takes away rights that consumer law gives you where you live.</p>
      </Section>
      <Section title="Contact">
        <p>Questions? Write to <Contact />.</p>
      </Section>
    </LegalPage>
  );
}
