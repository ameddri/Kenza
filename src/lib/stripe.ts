import Stripe from "stripe";
import { stripeConfigured } from "./integrations";

let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

// A new name on purpose: STRIPE_PRICE_INNER may still point at the old $29 price.
export function planPriceId(): string | null {
  return process.env.STRIPE_PRICE_MEMBER?.trim() || null;
}

export function subscriptionStatusOf(
  subscription: string | Stripe.Subscription | null | undefined,
): string | null {
  if (!subscription || typeof subscription === "string") return null;
  return subscription.status;
}

export { stripeConfigured };
