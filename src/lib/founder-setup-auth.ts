import { getIdentity } from "../../cursor/identity";
import { founderPasswordIsSet } from "./founder-password";

const OWNER_USER_ID = 623654106;

export async function callerMaySetFounderPassword(request: Request): Promise<boolean> {
  if (await founderPasswordIsSet()) return false;
  const published = Boolean(process.env.CURSOR_APP_ID?.trim());
  if (!published) return process.env.NODE_ENV !== "production";
  const identity = await getIdentity(request);
  if (!identity.verified || identity.kind !== "person") return false;
  if (identity.appVisibility !== "private") return false;
  return identity.userId === OWNER_USER_ID;
}
