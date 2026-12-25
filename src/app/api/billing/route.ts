import { requireUser, saveBillingDates, syncSubscriptionAccess } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { error, json } from "@/lib/http";
import { billingDatesOf, getStripe } from "@/lib/stripe";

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
    if (row.stripe_subscription_id) {
      // Refresh from Stripe so the countdown stays right even if a webhook was missed.
      const subscription = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
      billing = billingDatesOf(subscription);
      status = subscription.status;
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
