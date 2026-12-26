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

/** Any user name works; only the password counts. With no password set, the site stays closed. */
export async function gateDecision(input: {
  gated: boolean;
  isPublic?: string;
  password?: string;
  path: string;
  authorization: string | null;
}): Promise<"allow" | "ask" | "closed"> {
  if (!input.gated || input.isPublic?.trim().toLowerCase() === "yes") return "allow";
  // Stripe can't type a password. That route checks Stripe's own signature.
  if (input.path === "/api/stripe/webhook") return "allow";
  const expected = input.password?.trim();
  if (!expected) return "closed";
  const given = passwordFrom(input.authorization);
  if (given === null) return "ask";
  return (await digest(given.trim())) === (await digest(expected)) ? "allow" : "ask";
}
