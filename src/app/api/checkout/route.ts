import { AGE_CONFIRM_ERROR, ageConfirmed } from "@/lib/age";
import { requireUser } from "@/lib/auth";
import { foundingStats } from "@/lib/club";
import { sql, sqlOne } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { subscriptionAllowsAccess, TRIAL_DAYS } from "@/lib/membership";
import { trialAvailable } from "@/lib/trial";
import { amountFor, getStripe, priceIdFor, stripeConfigured } from "@/lib/stripe";

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const body = await readJson(request);
  const tier = body?.tier === "inner" ? "inner" : body?.tier === "founding" ? "founding" : null;
  if (!tier) return error("Choose a membership");
  const confirmed = await sqlOne<{ age_confirmed_at: string | null }>(
    "select age_confirmed_at from users where id = $1",
    [user.id],
  );
  if (!ageConfirmed(body?.ageConfirmed)) return error(AGE_CONFIRM_ERROR);
  if (!confirmed?.age_confirmed_at) {
    await sql("update users set age_confirmed_at = now() where id = $1", [user.id]);
  }
  if (user.tier !== "none" && subscriptionAllowsAccess(user.subscriptionStatus)) {
    return error("You already have a membership. Manage it on your account page.", 409);
  }
  const stats = await foundingStats();
  if (stats.remaining <= 0 && user.tier === "none") return error("The Founding Circle is full");

  if (!stripeConfigured()) {
    return error("Membership checkout is not open yet. Join the waitlist and we will write when seats open.", 503);
  }

  const stripe = getStripe();
  if (!stripe) return error("Checkout is unavailable", 503);
  const origin = new URL(request.url).origin;
  const priceId = priceIdFor(tier);
  const withTrial = await trialAvailable(user.id);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: user.email,
    success_url: `${origin}/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/join?tier=${tier}`,
    payment_method_collection: "always",
    metadata: { userId: user.id, tier },
    subscription_data: {
      ...(withTrial ? { trial_period_days: TRIAL_DAYS } : {}),
      metadata: { userId: user.id, tier },
    },
    line_items: [
      priceId
        ? { price: priceId, quantity: 1 }
        : {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amountFor(tier),
              recurring: { interval: "month" },
              product_data: {
                name: tier === "inner" ? "Kenza Club Inner Circle" : "Kenza Club Founding Member",
              },
            },
          },
    ],
  });
  if (!session.url) return error("Could not start checkout", 502);
  await sql(
    `insert into checkout_sessions (id, user_id, tier, status) values ($1,$2,$3,'pending')
     on conflict (id) do nothing`,
    [session.id, user.id, tier],
  );
  return json({ mode: "stripe", url: session.url });
}
