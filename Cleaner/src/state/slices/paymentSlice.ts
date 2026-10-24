// src/state/slices/paymentSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Payment } from '../../domain/models/payment';

interface PaymentState {
  payments: Payment[];
  allPending: boolean;
  error: string | null;
}

const initialState: PaymentState = {
  payments: [],
  allPending: false,
  error: null,
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    setPayments(state, action: PayloadAction<Payment[]>) {
      state.payments = action.payload;
    },
    setAllPending(state, action: PayloadAction<boolean>) {
      state.allPending = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    resetPayment() {
      return initialState;
    },
  },
});

export const { setPayments, setAllPending, setError, resetPayment } =
  paymentSlice.actions;
export default paymentSlice.reducer;