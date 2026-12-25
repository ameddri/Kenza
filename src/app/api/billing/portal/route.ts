import { requireUser } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { error, json } from "@/lib/http";
import { siteOrigin } from "@/lib/mailer";
import { getStripe } from "@/lib/stripe";

/**
 * Opens the Stripe Customer Portal, where members update their card, see invoices,
 * and cancel. Turn on cancellation in the Stripe Dashboard under
 * Settings > Billing > Customer portal.
 */
export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const stripe = getStripe();
  if (!stripe) return error("Billing is not connected yet", 503);
  const row = await sqlOne<{ stripe_customer_id: string | null }>(
    "select stripe_customer_id from users where id = $1",
    [user.id],
  );
  if (!row?.stripe_customer_id) return error("There is no billing account for this seat yet", 404);
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: `${siteOrigin(request)}/profile`,
      ...(process.env.STRIPE_PORTAL_CONFIGURATION?.trim()
        ? { configuration: process.env.STRIPE_PORTAL_CONFIGURATION.trim() }
        : {}),
    });
    return json({ url: session.url });
  } catch {
    return error("Could not open billing management. Try again in a moment.", 502);
  }
}
