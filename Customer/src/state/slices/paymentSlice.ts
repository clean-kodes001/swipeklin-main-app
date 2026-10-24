// src/state/slices/paymentSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Payment } from '../../domain/models/payment';

interface Card {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

interface PaymentState {
  payments: Payment[];
  cards: Card[];
}

const initialState: PaymentState = { payments: [], cards: [] };

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    setPayments(state, action: PayloadAction<Payment[]>) {
      state.payments = action.payload;
    },
    setCards(state, action: PayloadAction<Card[]>) {
      state.cards = action.payload;
    },
  },
});

export const { setPayments, setCards } = paymentSlice.actions;
export default paymentSlice.reducer;