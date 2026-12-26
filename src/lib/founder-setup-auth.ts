import { getIdentity } from "../../cursor/identity";
import { founderPasswordIsSet } from "./founder-password";

const OWNER_USER_ID = 623654106;

export async function callerMaySetFounderPassword(request: Request): Promise<boolean> {
  if (await founderPasswordIsSet()) return false;
  // On Netlify there is no Cursor identity to check. The one-time form opens only when
  // FOUNDER_SETUP=yes, which is meant for a project that Netlify's own sign-in still locks.
  // It closes for good once a password is saved.
  if (process.env.HOST_GATE === "on") return process.env.FOUNDER_SETUP?.trim().toLowerCase() === "yes";
  const published = Boolean(process.env.CURSOR_APP_ID?.trim());
  if (!published) return process.env.NODE_ENV !== "production";
  const identity = await getIdentity(request);
  if (!identity.verified || identity.kind !== "person") return false;
  if (identity.appVisibility !== "private") return false;
  return identity.userId === OWNER_USER_ID;
}
