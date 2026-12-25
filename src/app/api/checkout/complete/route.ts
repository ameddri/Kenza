import { grantMembership, requireUser } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { error, json } from "@/lib/http";
import { subscriptionAllowsAccess } from "@/lib/membership";
import { billingDatesOf, getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

export async function GET(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const sessionId = new URL(request.url).searchParams.get("session_id")?.trim() ?? "";
  if (!sessionId) return error("Missing session");
  const stripe = getStripe();
  if (!stripe) return error("Checkout is unavailable", 503);

  const owned = await sqlOne<{ user_id: string; tier: string }>(
    "select user_id, tier from checkout_sessions where id = $1",
    [sessionId],
  );
  if (owned && owned.user_id !== user.id) return error("This checkout belongs to another member", 403);

  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
  if (session.metadata?.userId !== user.id) return error("This checkout belongs to another member", 403);

  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id ?? null;
  let subscription: Stripe.Subscription | null =
    session.subscription && typeof session.subscription !== "string" ? session.subscription : null;
  if (!subscription && subscriptionId) subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const subscriptionStatus = subscription?.status ?? null;

  if (session.status !== "complete" || !subscriptionAllowsAccess(subscriptionStatus)) {
    return error("The trial or payment is not complete yet", 402);
  }

  const tier = session.metadata?.tier === "inner" ? "inner" : "founding";
  await grantMembership(user.id, tier, {
    customerId: typeof session.customer === "string" ? session.customer : null,
    subscriptionId,
    subscriptionStatus,
    billing: subscription ? billingDatesOf(subscription) : null,
  });
  await sql("update checkout_sessions set status = 'complete' where id = $1 and user_id = $2", [sessionId, user.id]);
  return json({ ok: true, tier, subscriptionStatus });
}
