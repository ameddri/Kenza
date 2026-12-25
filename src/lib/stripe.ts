import Stripe from "stripe";
import { stripeConfigured } from "./integrations";

let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

export function priceIdFor(tier: "founding" | "inner"): string | null {
  if (tier === "founding") return process.env.STRIPE_PRICE_FOUNDING?.trim() || null;
  return process.env.STRIPE_PRICE_INNER?.trim() || null;
}

export function amountFor(tier: "founding" | "inner"): number {
  return tier === "inner" ? 2900 : 1900;
}

export function subscriptionStatusOf(
  subscription: string | Stripe.Subscription | null | undefined,
): string | null {
  if (!subscription || typeof subscription === "string") return null;
  return subscription.status;
}

export { stripeConfigured };

function isoFromUnix(seconds: number | null | undefined): string | null {
  if (!seconds) return null;
  return new Date(seconds * 1000).toISOString();
}

/** Reads trial end, renewal date and cancellation flag from a subscription object. */
export function billingDatesOf(subscription: Stripe.Subscription) {
  const itemEnds = (subscription.items?.data ?? [])
    .map((item) => item.current_period_end)
    .filter((value): value is number => typeof value === "number");
  // Older API versions kept current_period_end on the subscription itself.
  const legacyEnd = (subscription as unknown as { current_period_end?: number }).current_period_end;
  const periodEnd = itemEnds.length ? Math.min(...itemEnds) : legacyEnd ?? null;
  return {
    trialEndsAt: subscription.status === "trialing" ? isoFromUnix(subscription.trial_end) : null,
    currentPeriodEnd: isoFromUnix(periodEnd),
    cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end || subscription.cancel_at),
  };
}
