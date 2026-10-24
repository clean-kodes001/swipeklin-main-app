// src/domain/models/payment.ts
export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string; // 'visa •••• 4242'
  date: string;
  reference: string;
  bookingId: string;
}