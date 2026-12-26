export const TRIAL_DAYS = 5;

// One plan with everything in it. Its members are stored as the "inner" tier.
export const PLAN_TIER = "inner" as const;
export const PLAN_CENTS = 999;
export const PLAN_PRICE = "$9.99/mo";

export function subscriptionAllowsAccess(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing";
}
