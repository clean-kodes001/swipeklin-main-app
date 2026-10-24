// src/domain/models/payment.ts
export type PaymentStatus =
  | 'paid'
  | 'pending'
  | 'failed'
  | 'cancelled'
  | 'written_off'
  | 'outstanding'
  | 'refunded';

export type PaymentKind = 'credit' | 'debit' | 'refund' | 'penalty';

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  country?: { currency: string };
  status: PaymentStatus;
  payment_type: PaymentKind;
  created_at: string;
}

export interface PayoutAccount {
  id: string;
  account_holder_name?: string;
  bank_name?: string;
  last4?: string;
  is_default: boolean;
  type?: 'bank' | 'card';
}

export interface PayoutConfig {
  publishableKey: string;
  bank_accounts: PayoutAccount[];
  bank_account: PayoutAccount | null;
  account?: {
    payouts_enabled: boolean;
    requirements?: {
      currently_due?: string[];
      disabled_reason?: string;
    };
  };
}