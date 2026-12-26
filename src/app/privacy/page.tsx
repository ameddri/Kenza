import type { Metadata } from "next";
import { Contact, LegalPage, Section } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy · Kenza Club" };
export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
      <Section title="What we save">
        <ul>
          <li>Your name, email, and a scrambled (hashed) form of your password</li>
          <li>Your chats, companion settings, and any notes, tasks, or files you make</li>
          <li>Planner items, habits, mood check-ins, and game scores</li>
          <li>Your plan, its status, and when you confirmed you are 18 or older</li>
        </ul>
        <p>Chats are stored in our database and are not end-to-end encrypted. The people who run the club could technically read them, so please don&apos;t share anything you need to keep secret.</p>
      </Section>
      <Section title="Who else handles it">
        <ul>
          <li><strong>Stripe</strong> takes payments. Your card number goes to Stripe, not to us.</li>
          <li><strong>AI providers</strong> (Google, xAI, OpenAI, or Anthropic) receive your message, recent chat, name, companion notes, and open tasks so they can write a reply. On live calls, Google also receives your voice. During testing we use Google&apos;s free service, so Google may use this to improve its products, and people there may review it.</li>
          <li><strong>Voice providers</strong> (ElevenLabs or OpenAI) receive reply text to turn it into speech. If you use the microphone, your recording may go to OpenAI, or to your browser&apos;s own speech service, to turn it into text.</li>
          <li><strong>Hosting and database companies</strong> store and run the site.</li>
        </ul>
        <p>These companies may be outside your province or country.</p>
      </Section>
      <Section title="Cookies">
        <p>We use one cookie to keep you signed in, for up to 30 days. The site has no ad trackers.</p>
      </Section>
      <Section title="Seeing or deleting your data">
        <p>We keep your data while your account is open. To get a copy, fix something, or delete your account, write to <Contact /> from the email you signed up with.</p>
      </Section>
    </LegalPage>
  );
}
