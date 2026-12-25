import { issueToken } from "./account-tokens";
import { sendMail, siteOrigin } from "./mailer";

export async function sendVerificationEmail(request: Request, user: { id: string; email: string; name: string }) {
  const token = await issueToken(user.id, "verify");
  const link = `${siteOrigin(request)}/api/auth/verify?token=${token}`;
  return sendMail({
    to: user.email,
    subject: "Confirm your email for Soraya Club",
    text: [
      `Hi ${user.name},`,
      "",
      "Tap the link below to confirm this email address for your Soraya Club seat:",
      link,
      "",
      "The link works for 3 days. If you did not create an account, you can ignore this email.",
      "",
      "Soraya Club",
    ].join("\n"),
  });
}

export async function sendPasswordResetEmail(request: Request, user: { id: string; email: string; name: string }) {
  const token = await issueToken(user.id, "reset");
  const link = `${siteOrigin(request)}/reset?token=${token}`;
  return sendMail({
    to: user.email,
    subject: "Reset your Soraya Club password",
    text: [
      `Hi ${user.name},`,
      "",
      "Someone asked to reset the password for your Soraya Club account. Tap the link below to choose a new one:",
      link,
      "",
      "The link works for 1 hour and can be used once. If you did not ask for this, you can ignore this email and your password stays the same.",
      "",
      "Soraya Club",
    ].join("\n"),
  });
}
