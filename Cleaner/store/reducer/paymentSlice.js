// Cleaner/store/reducer/paymentSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { getPayment } from '../actions/payment/getPayment';

const initialState = {
  payments: null,
  paymentData: [],
  pending: false,
  allPending: false,
  error: null,
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    setPaymentData: (state, action) => {
      state.paymentData = Array.isArray(action.payload) ? action.payload : [];
    },
    resetPayment: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(getPayment.pending, (state) => {
        if (!state.payments) state.allPending = true;
        state.pending = true;
      })
      .addCase(getPayment.fulfilled, (state, action) => {
        state.pending = false;
        state.allPending = false;
        state.payments = action.payload ?? null;
        state.paymentData = action.payload?.payments?.data ?? [];
      })
      .addCase(getPayment.rejected, (state) => {
        state.pending = false;
        state.allPending = false;
      });
  },
});

export const { setPaymentData, resetPayment } = paymentSlice.actions;
export default paymentSlice.reducer;