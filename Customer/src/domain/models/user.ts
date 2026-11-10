// Customer/src/domain/models/user.ts
// Mirrors the backend's snake_case shape. This is what `state.user.user`
// holds everywhere in the app — components already read `user.first_name`,
// `user.postal_code`, `user.has_real_avatar`, etc.
export interface User {
  id: number | string;
  role_id?: number;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  other_name?: string | null;
  name?: string;
  phone?: string | null;
  dob?: string | null;
  gender_id?: number | null;
  avatar?: string | null;
  avatar_url?: string | null;
  has_real_avatar?: boolean;
  profile?: boolean;
  address?: string | null;
  postal_code?: string | null;
  country_id?: number | null;
  state_id?: number | null;
  city_id?: number | null;
  rating?: number;
  referral_code?: string;
  site_country_id?: number;
  site_country?: { currency?: string } | null;
}