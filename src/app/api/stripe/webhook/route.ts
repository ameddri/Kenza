import { grantMembership, syncSubscriptionAccess } from "@/lib/auth";
import { sql } from "@/lib/db";
import { error, json } from "@/lib/http";
import { subscriptionAllowsAccess } from "@/lib/membership";
import { billingDatesOf, getStripe } from "@/lib/stripe";
import type { Tier } from "@/lib/types";

function tierFrom(value: string | undefined): Tier {
  return value === "inner" ? "inner" : "founding";
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) return error("Webhook is not configured", 503);
  const signature = request.headers.get("stripe-signature");
  if (!signature) return error("Missing signature", 400);
  const payload = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return error("Invalid signature", 400);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = session.metadata?.userId;
    const tier = tierFrom(session.metadata?.tier);
    const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    let subscriptionStatus: string | null = null;
    let billing = null;
    if (subscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      subscriptionStatus = subscription.status;
      billing = billingDatesOf(subscription);
    }
    if (userId && session.status === "complete" && subscriptionAllowsAccess(subscriptionStatus)) {
      await grantMembership(userId, tier, {
        customerId: typeof session.customer === "string" ? session.customer : null,
        subscriptionId: subscriptionId ?? null,
        subscriptionStatus,
        billing,
      });
      await sql(
        `insert into checkout_sessions (id, user_id, tier, status) values ($1,$2,$3,'complete')
         on conflict (id) do update set status = 'complete'`,
        [session.id, userId, tier],
      );
    }
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.created") {
    const subscription = event.data.object;
    await syncSubscriptionAccess({
      subscriptionId: subscription.id,
      customerId: typeof subscription.customer === "string" ? subscription.customer : null,
      status: subscription.status,
      userId: subscription.metadata?.userId ?? null,
      tier: subscription.metadata?.tier === "inner" || subscription.metadata?.tier === "founding"
        ? subscription.metadata.tier
        : null,
      billing: billingDatesOf(subscription),
    });
  }

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object;
    await syncSubscriptionAccess({
      subscriptionId: subscription.id,
      customerId: typeof subscription.customer === "string" ? subscription.customer : null,
      status: subscription.status || "canceled",
      userId: subscription.metadata?.userId ?? null,
      billing: { trialEndsAt: null, currentPeriodEnd: null, cancelAtPeriodEnd: false },
    });
  }

  return json({ received: true });
}
