import { requireUser, saveBillingDates, syncSubscriptionAccess } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { error, json, rateLimit, readJson } from "@/lib/http";
import { billingDatesOf, getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

/** Short summary the /account page uses to offer cancel or undo. */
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

type BillingRow = {
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_subscription_status: string | null;
  tier: string;
};

/** Membership status, trial countdown and recent invoices for the signed-in member. */
export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const row = await sqlOne<BillingRow>(
    "select stripe_customer_id, stripe_subscription_id, stripe_subscription_status, tier from users where id = $1",
    [user.id],
  );
  const stripe = getStripe();
  if (!row?.stripe_customer_id || !stripe) {
    return json({
      connected: Boolean(stripe),
      status: row?.stripe_subscription_status ?? null,
      trialEndsAt: user.trialEndsAt,
      currentPeriodEnd: user.currentPeriodEnd,
      cancelAtPeriodEnd: user.cancelAtPeriodEnd,
      canManage: false,
      subscription: null,
      invoices: [],
    });
  }

  try {
    let billing = {
      trialEndsAt: user.trialEndsAt,
      currentPeriodEnd: user.currentPeriodEnd,
      cancelAtPeriodEnd: user.cancelAtPeriodEnd,
    };
    let status = row.stripe_subscription_status;
    let current: ReturnType<typeof summary> | null = null;
    if (row.stripe_subscription_id) {
      // Refresh from Stripe so the countdown stays right even if a webhook was missed.
      const subscription = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
      billing = billingDatesOf(subscription);
      status = subscription.status;
      current = summary(subscription);
      if (status !== row.stripe_subscription_status) {
        await syncSubscriptionAccess({
          subscriptionId: subscription.id,
          customerId: row.stripe_customer_id,
          status,
          userId: user.id,
          billing,
        });
      } else {
        await saveBillingDates(user.id, billing);
      }
    }
    const invoices = await stripe.invoices.list({ customer: row.stripe_customer_id, limit: 12 });
    return json({
      connected: true,
      status,
      ...billing,
      canManage: true,
      subscription: current,
      invoices: invoices.data.map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        status: invoice.status,
        created: new Date(invoice.created * 1000).toISOString(),
        amountPaid: invoice.amount_paid,
        amountDue: invoice.amount_due,
        currency: invoice.currency,
        hostedUrl: invoice.hosted_invoice_url ?? null,
        pdfUrl: invoice.invoice_pdf ?? null,
      })),
    });
  } catch {
    return error("Billing details are unavailable right now", 502);
  }
}

/** Cancel at period end, or undo that, for the signed-in member's own subscription. */
export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (!rateLimit(`billing:${user.id}`, 10, 60_000)) return error("Please wait a moment", 429);
  const body = await readJson(request);
  const action = body?.action;
  if (action !== "cancel" && action !== "resume") return error("Invalid request");
  // The id comes from the signed-in member's own row, never from the request.
  const row = await sqlOne<{ stripe_subscription_id: string | null }>(
    "select stripe_subscription_id from users where id = $1",
    [user.id],
  );
  const subscriptionId = row?.stripe_subscription_id ?? null;
  if (!subscriptionId) return error("There is no membership to change", 404);
  const stripe = getStripe();
  if (!stripe) return error("Billing is unavailable right now", 503);
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: action === "cancel",
    });
    await saveBillingDates(user.id, billingDatesOf(subscription));
    return json({ subscription: summary(subscription) });
  } catch {
    return error("That did not go through, so nothing changed. Please try again.", 502);
  }
}
