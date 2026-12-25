/**
 * Business details used on the legal and support pages.
 * Set these in the environment before launch; the fallbacks are placeholders.
 *
 * SUPPORT_EMAIL (or NEXT_PUBLIC_SUPPORT_EMAIL)  e.g. support@yourdomain.com
 * NEXT_PUBLIC_LEGAL_NAME     the registered business name that runs Soraya Club
 * NEXT_PUBLIC_LEGAL_ADDRESS  a mailing address for legal notices
 * NEXT_PUBLIC_GOVERNING_LAW  e.g. "the Province of Quebec, Canada"
 */
export const SUPPORT_EMAIL: string | null =
  process.env.SUPPORT_EMAIL?.trim() || process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;
export const LEGAL_NAME = process.env.NEXT_PUBLIC_LEGAL_NAME?.trim() || "[Registered business name]";
export const LEGAL_ADDRESS = process.env.NEXT_PUBLIC_LEGAL_ADDRESS?.trim() || "[Business mailing address]";
export const GOVERNING_LAW = process.env.NEXT_PUBLIC_GOVERNING_LAW?.trim() || "[province or state, country]";
export const LEGAL_UPDATED = "December 25, 2026";
