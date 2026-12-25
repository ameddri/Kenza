// DRAFT legal text written for launch. Have the owner (and ideally a lawyer) review it
// before Soraya Club takes payments. Business details come from src/lib/legal.ts.
import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/LegalPage";
import { LEGAL_ADDRESS, LEGAL_NAME } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy · Soraya Club" };

export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This policy explains what Soraya Club collects, why, who helps us run the service, and the choices you have. Soraya Club is run by the business named below."
    >
      <h2>Who we are</h2>
      <p>
        Soraya Club is operated by {LEGAL_NAME}, {LEGAL_ADDRESS}. Questions about privacy go to{" "}
        <Contact />.
      </p>

      <h2>Adults only</h2>
      <p>
        Soraya Club is for people 18 and older. We ask you to confirm your age before you join, and we do not knowingly collect
        information from anyone under 18. If you believe a minor has an account, write to us and we will close it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address, a securely hashed password, and the date you confirmed you are 18 or older.</li>
        <li><strong>Membership and billing:</strong> your plan, trial and renewal dates, and the IDs Stripe gives your customer record and subscription. Card details are entered on Stripe&apos;s pages and never reach our servers.</li>
        <li><strong>Conversations and content:</strong> the messages you send in the Lounge and Parlor, your companion&apos;s replies, companion settings, tasks, notes and files you upload, planner items, game scores and mood check-ins.</li>
        <li><strong>Voice:</strong> when you use the microphone, your speech is turned into text, either by your browser&apos;s speech service (in Chrome this is run by Google) or, as a fallback, by a short recording we send to our transcription provider. We keep the text, not the recording.</li>
        <li><strong>Camera:</strong> the Lounge and Parlor camera preview stays on your device. It is not recorded or sent to us.</li>
        <li><strong>Technical data:</strong> one cookie that keeps you signed in for up to 30 days (no ad trackers), and basic server logs (such as IP address and request times) used for security and rate limiting.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run your membership: sign-in, the free trial, billing, receipts and support.</li>
        <li>To make your companion work: your recent messages, companion settings and saved notes are sent to an AI model so it can reply, and reply text is sent to a voice provider so you can hear it.</li>
        <li>To keep the service safe, prevent abuse, and fix problems.</li>
        <li>To send account emails, such as email confirmation, password resets and billing notices. We do not send marketing email without your consent.</li>
      </ul>
      <p>We do not sell your personal information, and we do not use your conversations to advertise to you.</p>

      <h2>Service providers</h2>
      <p>We share only what each provider needs to do its job:</p>
      <ul>
        <li><strong>Stripe</strong> for payments, subscriptions, receipts and the billing portal.</li>
        <li><strong>AI model providers</strong> (one or more of xAI, Anthropic and OpenAI) to write your companion&apos;s replies and, as a fallback, to transcribe speech.</li>
        <li><strong>Voice providers</strong> (ElevenLabs or OpenAI) to turn replies into speech.</li>
        <li><strong>Email delivery</strong> (Resend) for account emails.</li>
        <li><strong>Hosting and database</strong> providers that run the app and store its data.</li>
      </ul>
      <p>These providers may process data outside your country, including in the United States.</p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account and content while your account is open. If you ask us to delete your account, we delete your
        conversations, files and profile within 30 days, except records we must keep for tax, accounting or legal reasons (such as
        invoices), which Stripe and we keep for the period the law requires.
      </p>

      <h2>Your choices and rights</h2>
      <ul>
        <li>See, correct or download your information, or ask us to delete your account, by writing to <Contact />.</li>
        <li>Cancel your membership any time on your <a href="/account">account page</a>.</li>
        <li>Turn off voice replies, and use the microphone and camera only when you choose to.</li>
        <li>Depending on where you live (for example Quebec, the rest of Canada, the EU or the UK, or California), you may have more rights, including to withdraw consent or complain to a privacy regulator.</li>
      </ul>

      <h2>Security</h2>
      <p>
        Passwords are stored as salted hashes, provider keys are encrypted, and connections use HTTPS. Other members can&apos;t see your
        conversations or files. Chats are stored in our database and are not end-to-end encrypted, so the people who run the club
        could technically read them; please don&apos;t share anything you need to keep secret. No service is perfectly secure, so use a
        strong password you don&apos;t reuse elsewhere.
      </p>

      <h2>Changes</h2>
      <p>If we make important changes to this policy, we will tell members by email or in the app before they take effect.</p>
    </LegalPage>
  );
}
