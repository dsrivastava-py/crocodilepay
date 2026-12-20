import { UserMode } from '../types';

export const SUPER_ADMIN_DEFAULT_NAME = 'Toyota Randhani';
export const SUPER_ADMIN_DEFAULT_TAGLINE = 'Super-Admin Sandbox Croc 🐊⚡';

const CONFIGURED_CROCODILE_EMAIL = (
  process.env.EXPO_PUBLIC_CROCODILE_EMAIL || ''
)
  .trim()
  .toLowerCase();

const CONFIGURED_SUPER_ADMIN_EMAIL = (
  process.env.EXPO_PUBLIC_SUPER_ADMIN_EMAIL || 'admin@crocodilepay.in'
)
  .trim()
  .toLowerCase();

export function getDesignatedCrocodileEmail(): string {
  return CONFIGURED_CROCODILE_EMAIL;
}

export function getSuperAdminEmail(): string {
  return CONFIGURED_SUPER_ADMIN_EMAIL;
}

/**
 * Returns true ONLY if the provided email matches the single designated
 * Original Crocodile (Payer) email configured in `.env`.
 */
export function isDesignatedCrocodileEmail(
  email: string | null | undefined
): boolean {
  if (!email || !CONFIGURED_CROCODILE_EMAIL) return false;
  return email.trim().toLowerCase() === CONFIGURED_CROCODILE_EMAIL;
}

/**
 * Returns true ONLY if the provided email matches the Super-Admin Sandbox
 * testing account ("Toyota Randhani" / admin@crocodilepay.in).
 */
export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email || !CONFIGURED_SUPER_ADMIN_EMAIL) return false;
  return email.trim().toLowerCase() === CONFIGURED_SUPER_ADMIN_EMAIL;
}

/**
 * Resolves the effective mode for any authenticated email:
 * - Super-Admin (admin@crocodilepay.in) -> retains their chosen mode ('crocodile' or 'croc_holder'), defaulting to 'crocodile'
 * - Matching EXPO_PUBLIC_CROCODILE_EMAIL -> locked to 'crocodile' (Original Payer)
 * - Any other email -> locked to 'croc_holder' (Requester / Card Holder)
 */
export function resolveLockedUserMode(
  email: string | null | undefined,
  currentMode?: UserMode
): UserMode {
  if (isSuperAdminEmail(email)) {
    return currentMode === 'croc_holder' ? 'croc_holder' : 'crocodile';
  }
  return isDesignatedCrocodileEmail(email) ? 'crocodile' : 'croc_holder';
}

/**
 * Generates a deterministic 4-digit Dagger Card suffix from a user's UID
 * so every Croc Holder gets their own personalized card number.
 */
export function getCardLastFour(uid: string | undefined): string {
  if (!uid) return '8420';
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 10000;
  }
  return String(Math.abs(hash)).padStart(4, '0');
}
