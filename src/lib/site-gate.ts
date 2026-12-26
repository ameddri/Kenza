async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function passwordFrom(authorization: string | null): string | null {
  if (!authorization?.toLowerCase().startsWith("basic ")) return null;
  try {
    const bytes = Uint8Array.from(atob(authorization.slice(6).trim()), (char) => char.charCodeAt(0));
    const pair = new TextDecoder().decode(bytes);
    const colon = pair.indexOf(":");
    return colon === -1 ? null : pair.slice(colon + 1);
  } catch {
    return null;
  }
}

const INVITE_PAGES = ["/invite", "/login", "/terms", "/privacy", "/refunds"];
const INVITE_API = ["/api/invite", "/api/me", "/api/auth/login", "/api/auth/logout", "/api/auth/founder-setup"];

/** SITE_PUBLIC=invite: signing in works, but new accounts come only from an invite link. */
export function inviteOnly(): boolean {
  return process.env.HOST_GATE === "on" && process.env.SITE_PUBLIC?.trim().toLowerCase() === "invite";
}

/** Any user name works; only the password counts. With no password set, the site stays closed. */
export async function gateDecision(input: {
  gated: boolean;
  isPublic?: string;
  password?: string;
  path: string;
  authorization: string | null;
  signedIn?: boolean;
}): Promise<"allow" | "ask" | "closed" | "invite"> {
  const mode = input.isPublic?.trim().toLowerCase();
  if (!input.gated || mode === "yes") return "allow";
  // Stripe can't type a password. That route checks Stripe's own signature.
  if (input.path === "/api/stripe/webhook") return "allow";
  if (mode === "invite") {
    // The cookie only opens pages. Every private API still checks the real session.
    const open = INVITE_PAGES.includes(input.path) || INVITE_API.includes(input.path) || /^\/[\w-]+\.(jpg|webp|svg)$/.test(input.path);
    return open || input.signedIn ? "allow" : "invite";
  }
  const expected = input.password?.trim();
  if (!expected) return "closed";
  const given = passwordFrom(input.authorization);
  if (given === null) return "ask";
  return (await digest(given.trim())) === (await digest(expected)) ? "allow" : "ask";
}
