import { requireUser } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

function summary(subscription: Stripe.Subscription) {
  const endsAt = subscription.cancel_at ?? subscription.items.data[0]?.current_period_end ?? null;
  const ended = subscription.status === "canceled" || subscription.status === "incomplete_expired";
  return {
    status: subscription.status,
    ended,
    cancelling: !ended && (subscription.cancel_at_period_end || subscription.cancel_at !== null),
    endsAt: endsAt ? new Date(endsAt * 1000).toISOString() : null,
  };
}

async function subscriptionIdOf(userId: string) {
  const row = await sqlOne<{ stripe_subscription_id: string | null }>(
    "select stripe_subscription_id from users where id = $1",
    [userId],
  );
  return row?.stripe_subscription_id ?? null;
}

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const subscriptionId = await subscriptionIdOf(user.id);
  if (!subscriptionId) return json({ subscription: null });
  const stripe = getStripe();
  if (!stripe) return error("Billing is unavailable right now", 503);
  try {
    return json({ subscription: summary(await stripe.subscriptions.retrieve(subscriptionId)) });
  } catch {
    return error("Could not load your membership. Please try again.", 502);
  }
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (!rateLimit(`billing:${user.id}`, 10, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const action = body?.action;
  if (action !== "cancel" && action !== "resume") return error("Invalid request");
  // The id comes from the signed-in member's own row, never from the request.
  const subscriptionId = await subscriptionIdOf(user.id);
  if (!subscriptionId) return error("There is no membership to change", 404);
  const stripe = getStripe();
  if (!stripe) return error("Billing is unavailable right now", 503);
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: action === "cancel",
    });
    return json({ subscription: summary(subscription) });
  } catch {
    return error("That did not go through, so nothing changed. Please try again.", 502);
  }
}
