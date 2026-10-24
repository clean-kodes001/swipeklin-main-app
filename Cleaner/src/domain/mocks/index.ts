// src/domain/mocks/index.ts
import type { Clean, Cleaner, CleanRequest } from '../models/clean';
import type { HistoryRow } from '../models/history';
import type { Payment, PayoutConfig } from '../models/payment';
import type { User } from '../models/user';
import type { ChatMessage } from '../models/chat';

// ─── CLEAN TYPE ──────────────────────────────────────────────────────
const cleanTypes = [
  { id: 1, name: 'Standard Clean' },
  { id: 2, name: 'Deep Clean' },
  { id: 3, name: 'Move-in / Move-out' },
];

const baseRooms = {
  bedrooms: 2,
  washrooms: 1,
  kitchens: 1,
  otherrooms: 0,
  livingrooms: 1,
  dinningrooms: 1,
  laundryrooms: 0,
  officerooms: 0,
};

const baseExtras = {
  refridgerator: 1,
  stove: 1,
  dish_washer: 0,
  microwave: 1,
};

const basePosition = { lat: 43.6489, lng: -79.3816 };

// ─── CLEANER ROW ─────────────────────────────────────────────────────
export const mockCleaner: Cleaner = {
  id: 'cl_row_9001',
  status: 1,
  user_id: 42,
  position: basePosition,
  created_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
};

// ─── CLEAN ───────────────────────────────────────────────────────────
export const mockClean: Clean = {
  id: 'clean_5501',
  status: 1,
  location: '88 Queen St E, Toronto, ON',
  position: basePosition,
  clean_type: cleanTypes[1],
  clean_type_id: 2,
  country: { id: 1, name: 'Canada', currency: 'CAD $', currency_pay: 'cad' },
  country_id: 1,
  cleaners: 1,
  user: {
    id: 9001,
    name: 'Marie Dubois',
    first_name: 'Marie',
    last_name: 'Dubois',
    avatar: null,
    rating: 4.8,
  },
  ...baseRooms,
  extras: baseExtras,
  duration: 5400,
  amount_earned: 132.75,
  original_cleaner_amount: 132.75,
  estimated_clean_duration_amount: 132.75,
  tip_amount: null,
  notes: 'Please focus on the kitchen and bathrooms.',
  images_link: [],
  clean_amend: null,
  amend_count: 0,
  cancelled_by: null,
  created_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  updated_at: new Date().toISOString(),
};

// ─── INCOMING REQUEST ────────────────────────────────────────────────
// ⚠️ CRITICAL: `.clean` MUST be present. BlockingRequestModal reads it.
export const mockIncomingRequest: CleanRequest = {
  id: 'cl_row_9999',
  status: 0,
  user_id: 42,
  created_at: new Date().toISOString(),
  clean: { ...mockClean, status: 0 },
};

// ─── ACTIVE CLEAN (in progress) ──────────────────────────────────────
export const mockActiveClean: Cleaner = {
  ...mockCleaner,
  status: 4,
  clean: mockClean,
};

// ─── HISTORY ─────────────────────────────────────────────────────────
export const mockHistory: HistoryRow[] = [
  {
    status: 7,
    tip_amount: 15,
    status_time: {
      t1: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
      t3: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 3 + 1000 * 60 * 45,
      ).toISOString(),
      t4: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 3 + 1000 * 60 * 50,
      ).toISOString(),
      t7: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 3 + 1000 * 60 * 130,
      ).toISOString(),
    },
    review: {
      rating: 5,
      comments: 'Ada was fantastic — the place sparkles!',
      created_at: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 2,
      ).toISOString(),
      reviewer: { first_name: 'Marie' },
    },
    clean: {
      ...mockClean,
      id: 'clean_hist_1',
      status: 7,
      location: '12 Harbour St, Toronto, ON',
      clean_type: cleanTypes[0],
      amount_earned: 95.0,
      original_cleaner_amount: 95.0,
    },
  },
  {
    status: 7,
    status_time: {
      t1: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
      t3: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 10 + 1000 * 60 * 40,
      ).toISOString(),
      t4: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 10 + 1000 * 60 * 45,
      ).toISOString(),
      t7: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 10 + 1000 * 60 * 120,
      ).toISOString(),
    },
    clean: {
      ...mockClean,
      id: 'clean_hist_2',
      status: 7,
      location: '100 King St W, Toronto, ON',
      clean_type: cleanTypes[2],
      amount_earned: 175.5,
      original_cleaner_amount: 175.5,
    },
  },
  {
    status: 5,
    status_time: {
      t1: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(),
      t3: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 20 + 1000 * 60 * 30,
      ).toISOString(),
      t5: new Date(
        Date.now() - 1000 * 60 * 60 * 24 * 20 + 1000 * 60 * 55,
      ).toISOString(),
    },
    clean: {
      ...mockClean,
      id: 'clean_hist_3',
      status: 5,
      location: '250 Front St W, Toronto, ON',
      amount_earned: 0,
      original_cleaner_amount: 85,
      cancelled_by: 'cleaner',
    },
  },
];

// ─── PAYMENTS ────────────────────────────────────────────────────────
export const mockPayments: Payment[] = [
  {
    id: 'pay_1001',
    amount: 95.0,
    currency: 'CAD $',
    country: { currency: 'CAD $' },
    status: 'paid',
    payment_type: 'credit',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: 'pay_1002',
    amount: 175.5,
    currency: 'CAD $',
    country: { currency: 'CAD $' },
    status: 'paid',
    payment_type: 'credit',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
  },
  {
    id: 'pay_1003',
    amount: 15,
    currency: 'CAD $',
    country: { currency: 'CAD $' },
    status: 'paid',
    payment_type: 'credit',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
];

export const mockPayoutConfig: PayoutConfig = {
  publishableKey: 'pk_test_demo',
  bank_accounts: [
    {
      id: 'ba_1',
      account_holder_name: 'Ada Okafor',
      bank_name: 'TD Canada Trust',
      last4: '4821',
      is_default: true,
      type: 'bank',
    },
  ],
  bank_account: {
    id: 'ba_1',
    account_holder_name: 'Ada Okafor',
    bank_name: 'TD Canada Trust',
    last4: '4821',
    is_default: true,
    type: 'bank',
  },
  account: {
    payouts_enabled: true,
    requirements: { currently_due: [] },
  },
};

// ─── CHAT ────────────────────────────────────────────────────────────
export const mockChat: ChatMessage[] = [
  {
    id: 'm1',
    message: 'Hi Ada! I am Marie, your customer for today.',
    type: 'text',
    sender_id: 9001,
    sender: { id: 9001, name: 'Marie', avatar: null },
    created_at: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
  },
  {
    id: 'm2',
    message: 'Hi Marie! Looking forward to it 😊',
    type: 'text',
    sender_id: 42,
    sender: { id: 42, name: 'Ada', avatar: null },
    created_at: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
  },
  {
    id: 'm3',
    message: 'I am on my way. Should arrive in about 12 minutes.',
    type: 'text',
    sender_id: 42,
    sender: { id: 42, name: 'Ada', avatar: null },
    created_at: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
  },
];

// ─── USER ─────────────────────────────────────────────────────────────
export const mockUser: User = {
  id: 42,
  first_name: 'Ada',
  last_name: 'Okafor',
  email: 'ada.cleaner@example.com',
  phone: '+1 306 555 0147',
  avatar: null,
  has_real_avatar: true,
  profile: true,
  rating: 4.9,
  dob: '1992-06-14',
  gender_id: 2,
  address: '12 King St W, Toronto, ON',
  postal_code: 'M5H 1A1',
  country_id: 1,
  state_id: 9,
  city_id: 1,
  distance: 25,
  referral_code: 'ADA-SK2026',
  site_country_id: 1,
  site_country: { id: 1, name: 'Canada', currency: 'CAD $' },
  online: 0,
  online_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  current_location: '12 King St W, Toronto',
  current_position: { lat: 43.6489, lng: -79.3816 },
  document: {
    driver_license_front_link: 'https://placehold.co/600x400?text=DL+Front',
    driver_license_back_link: 'https://placehold.co/600x400?text=DL+Back',
    valid_id_front_link: 'https://placehold.co/600x400?text=ID+Front',
    valid_id_back_link: 'https://placehold.co/600x400?text=ID+Back',
    insurance_link: 'https://placehold.co/600x400?text=Insurance',
    police_check_link: 'https://placehold.co/600x400?text=Police+Check',
    vulnurability_link: 'https://placehold.co/600x400?text=Vulnurable+Sector',
    training_status: 1,
    review: 1,
  },
  role: 'cleaner',
};