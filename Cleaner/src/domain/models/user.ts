// src/domain/models/user.ts
import type { CleanPosition } from './clean';

export interface DocumentBundle {
  driver_license_front?: string | null;
  driver_license_front_link?: string | null;
  driver_license_back?: string | null;
  driver_license_back_link?: string | null;
  valid_id_front?: string | null;
  valid_id_front_link?: string | null;
  valid_id_back?: string | null;
  valid_id_back_link?: string | null;
  insurance?: string | null;
  insurance_link?: string | null;
  police_check?: string | null;
  police_check_link?: string | null;
  vulnurability?: string | null;
  vulnurability_link?: string | null;
  training_status?: 0 | 1 | boolean;
  review?: 0 | 1;
}

export type UserRole = 'cleaner' | 'customer';

export interface User {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  other_name?: string;
  email: string;
  phone?: string;
  avatar?: string | null;
  has_real_avatar?: boolean | 0 | 1;
  profile?: boolean | 0 | 1;
  rating?: number;
  dob?: string;
  gender_id?: number;
  address?: string;
  postal_code?: string;
  country_id?: number;
  state_id?: number;
  city_id?: number;
  distance?: number;
  referral_code?: string;
  site_country_id?: number;
  site_country?: { id: number; name: string; currency: string };
  online?: 0 | 1;
  online_at?: string;
  current_location?: string;
  current_position?: CleanPosition;
  document?: DocumentBundle;

  // ── Role for the app-level diverge ─────────────────────────
  // Backend may return this as `role`, `account_type`, or `user_type`.
  // Adjust the field name below to match what the API actually returns.
  role?: UserRole;
  account_type?: UserRole;
}