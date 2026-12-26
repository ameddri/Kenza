import { ensureDb, sqlOne } from "./db";

// One free trial per account: anyone who has ever held a subscription has used it.
export async function trialAvailable(userId: string): Promise<boolean> {
  await ensureDb();
  const row = await sqlOne<{ used: boolean }>(
    `select (u.stripe_subscription_id is not null
       or exists (select 1 from checkout_sessions c where c.user_id = u.id and c.status = 'complete')) as used
     from users u where u.id = $1`,
    [userId],
  );
  return row ? !row.used : true;
}
