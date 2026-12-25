/**
 * Minimal transactional mail sender.
 *
 * Set RESEND_API_KEY and MAIL_FROM (for example "Soraya Club <hello@yourdomain.com>")
 * to deliver mail through Resend's HTTP API. Without them, the message is written to the
 * server log so password reset and verification links can still be tested locally.
 */
export type MailResult = { delivered: boolean };

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.MAIL_FROM?.trim());
}

export async function sendMail(input: { to: string; subject: string; text: string }): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[mail:dev] to=${input.to} subject=${input.subject}\n${input.text}`);
    } else {
      console.warn("[mail] RESEND_API_KEY / MAIL_FROM are not set; mail was not sent");
    }
    return { delivered: false };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text }),
    });
    if (!response.ok) {
      console.warn(`[mail] delivery failed with status ${response.status}`);
      return { delivered: false };
    }
    return { delivered: true };
  } catch {
    console.warn("[mail] delivery failed");
    return { delivered: false };
  }
}

/** Public origin used in links that leave the app (emails, Stripe return URLs). */
export function siteOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  return new URL(request.url).origin;
}
