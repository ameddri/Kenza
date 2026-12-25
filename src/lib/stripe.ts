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
