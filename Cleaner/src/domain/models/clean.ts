// src/domain/models/clean.ts

/**
 * Clean status — matches the numeric values the backend returns
 * on a Cleaner row (not the parent Clean).
 */
export type CleanerStatus =
  | 0  // pending / searching
  | 1  // accepted (en route)
  | 2  // rejected
  | 3  // arrived
  | 4  // cleaning (started)
  | 5  // cancelled by cleaner
  | 6  // cancelled by user
  | 7  // completed
  | 8  // ignored (not responded in time)
  | 9  // declined by customer (walk-through rejected)
  | 10 // completed with amend
  | 11 // amended
  | 12; // cancelled

export interface CleanType {
  id: number;
  name: string;
}

export interface CleanPosition {
  lat: number;
  lng: number;
}

export interface CleanCountry {
  id: number;
  name: string;
  currency: string;
  currency_pay?: string;
}

export interface CleanExtras {
  refridgerator: number;
  stove: number;
  dish_washer: number;
  microwave: number;
}

export interface CleanUser {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  avatar?: string | null;
  rating?: number;
  email?: string;
  phone?: string;
}

export interface CleanAmend {
  id: number;
  status: 0 | 1 | 2;            // pending | accepted | rejected
  bedrooms: number;
  washrooms: number;
  kitchens: number;
  otherrooms: number;
  livingrooms: number;
  dinningrooms: number;
  laundryrooms: number;
  officerooms: number;
  extras: CleanExtras;
  duration: number;             // seconds
  potential_cleaner_amount?: number;
  ammendment_comment?: string;
  created_at: string;
  updated_at: string;
}

/**
 * The core clean job. `cleanRequest` in the store is either the Clean model
 * directly or a Cleaner row with `.clean` nested (see comments in old code).
 */
export interface Clean {
  id: string;
  status: CleanerStatus;
  location: string;
  position: CleanPosition;
  clean_type?: CleanType;
  clean_type_id?: number;
  country?: CleanCountry;
  country_id?: number;
  cleaners?: number;
  user?: CleanUser;
  bedrooms: number;
  washrooms: number;
  kitchens: number;
  otherrooms: number;
  livingrooms: number;
  dinningrooms: number;
  laundryrooms: number;
  officerooms: number;
  extras?: CleanExtras;
  duration?: number;
  amount_earned?: number;
  original_cleaner_amount?: number;
  cleaner_amount?: number;
  estimated_clean_duration_amount?: number;
  tip_amount?: number | null;
  notes?: string;
  images_link?: string[];
  images_time?: { start?: string; end?: string };
  clean_amend?: CleanAmend | null;
  clean_amend_oldest?: CleanAmend | null;
  clean_amends?: CleanAmend[];
  amend_count?: number;
  cancelled_by?: 'user' | 'cleaner' | null;
  created_at: string;
  updated_at?: string;
  status_time?: {
    t1?: string; t2?: string; t3?: string; t4?: string;
    t5?: string; t6?: string; t7?: string;
  };
}

/** A Cleaner assignment row — wraps a Clean. */
export interface Cleaner {
  id: string;
  status: CleanerStatus;
  user_id?: number;
  position?: CleanPosition;
  clean_cleaners_status_time?: Record<string, string>;
  created_at: string;
  updated_at?: string;
  clean?: Clean;
}

export type CleanRequest = Cleaner | Clean;