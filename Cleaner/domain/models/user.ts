// Cleaner/domain/models/user.ts
/**
 * User model — the shape the Cleaner backend returns for the authenticated
 * cleaner's `user` object. Kept structurally compatible with what the
 * API actually sends (extra fields are tolerated via `[key: string]: unknown`).
 *
 * Fields here mirror what the app reads:
 *   - user.user.id            → Home, ChatRoom, RootNavigator
 *   - user.user.role          → App.tsx AuthGate
 *   - user.user.online        → Home, Online button
 *   - user.user.avatar        → ProfileScreen, Home, ChatScreenHead
 *   - user.user.profile       → RootNavigator (profileComplete)
 *   - user.user.has_real_avatar → RootNavigator (hasPhoto)
 *   - user.user.document.*    → Step4, Step5, RootNavigator
 *   - user.user.site_country  → History amount formatting
 *   - user.user.referral_code → InviteFriends
 *   - user.user.gender_id / gender → EditProfile gender field
 *   - user.user.country_id / state_id / city_id / address / postal_code / dob
 *     → Step3, EditProfile, ProfileInfo
 */

export interface UserDocument {
  driver_license_front?: string | null;
  driver_license_back?: string | null;
  valid_id_front?: string | null;
  valid_id_back?: string | null;
  insurance?: string | null;
  police_check?: string | null;
  vulnurability?: string | null;

  driver_license_front_link?: string | null;
  driver_license_back_link?: string | null;
  valid_id_front_link?: string | null;
  valid_id_back_link?: string | null;
  insurance_link?: string | null;
  police_check_link?: string | null;
  vulnurability_link?: string | null;

  training_status?: number | boolean;
  review?: number | boolean;
}

export interface UserSiteCountry {
  id: number;
  name: string;
  currency: string;
  currency_pay?: string;
}

export interface UserGender {
  id: number;
  name: string;
}

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  other_name?: string | null;
  name: string;
  email: string;
  phone?: string | null;
  dob?: string | null;
  gender_id?: number | null;
  gender?: UserGender | null;

  avatar: string;
  has_real_avatar?: boolean | number;

  address?: string | null;
  postal_code?: string | null;
  country_id?: number | null;
  state_id?: number | null;
  city_id?: number | null;
  distance?: number | string | null;

  role?: 'cleaner' | 'customer' | 'user';
  account_type?: string;
  profile?: boolean | number;

  online?: boolean | number;
  online_at?: string | null;
  current_location?: string | null;
  current_position?: { lat: number; lng: number } | null;

  rating?: number | string;
  site_country_id?: number;
  site_country?: UserSiteCountry;
  referral_code?: string;

  document?: UserDocument | null;

  /** Server time in ms, used to sync client countdowns. */
  server_time?: number;
  /** Offset (ms) added to Date.now() to match server clock. */
  server_time_offset?: number;

  /**
   * Catch-all. The backend has historically appended extra fields
   * (e.g. `marketing_consent`, `stripe_account_id`, monitoring thresholds),
   * and rejecting them in TypeScript causes more friction than it prevents.
   */
  [key: string]: unknown;
}

export default User;