// src/domain/mocks/mockPayment.ts
import type { Payment } from '../models/payment';

export const mockPayments: Payment[] = [
  {
    id: 'p_3001',
    amount: 145,
    currency: 'CAD',
    status: 'paid',
    method: 'Visa •••• 4242',
    date: '2026-03-20T10:15:00.000Z',
    reference: 'SK-20260320-3001',
    bookingId: 'h_2001',
  },
  {
    id: 'p_3002',
    amount: 89,
    currency: 'CAD',
    status: 'refunded',
    method: 'Visa •••• 4242',
    date: '2026-03-05T09:10:00.000Z',
    reference: 'SK-20260305-3002',
    bookingId: 'h_2002',
  },
];