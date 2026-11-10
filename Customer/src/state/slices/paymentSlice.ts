// Customer/src/state/slices/paymentSlice.ts
import { createSlice } from '@reduxjs/toolkit';

import { getPayment } from '../actions/payment/getPayment';
import { getOnePayment } from '../actions/payment/getOnePayment';
import { getPaymentMethods } from '../actions/payment/getPaymentMethods';
import { deletePaymentMethod } from '../actions/payment/deletePaymentMethod';
import { getPaginatedItems } from '../actions/user/getPaginatedItems';

interface PaymentState {
  payments: any[];
  paymentData: any[] | null;
  paymentDetails: any;
  paymentMethods: any | null;
  pending: boolean;
  allPending: boolean;
  error: string | null;
  success: boolean;
}

const initialState: PaymentState = {
  payments: [],
  paymentData: null,
  paymentDetails: {},
  paymentMethods: null,
  pending: false,
  allPending: false,
  error: null,
  success: false,
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState,
  reducers: {
    addPaymentMethod(state, action) {
      state.paymentMethods = action.payload;
    },
    setPayments(state, action) {
      state.payments = action.payload;
      state.paymentData = action.payload?.data ?? null;
    },
  },
  extraReducers: builder => {
    builder.addCase(getPayment.pending, state => {
      state.allPending = true;
    });
    builder.addCase(getPayment.fulfilled, (state, action) => {
      state.payments = action.payload;
      state.paymentData = action.payload?.data ?? null;
      state.allPending = false;
      state.success = true;
    });
    builder.addCase(getPayment.rejected, state => {
      state.allPending = false;
    });

    builder.addCase(deletePaymentMethod.pending, state => {
      state.allPending = true;
    });
    builder.addCase(deletePaymentMethod.fulfilled, (state, action) => {
      state.paymentMethods = action.payload;
      state.allPending = false;
      state.success = true;
    });
    builder.addCase(deletePaymentMethod.rejected, state => {
      state.allPending = false;
    });

    builder.addCase(getPaymentMethods.pending, state => {
      state.paymentMethods = null;
      state.allPending = true;
    });
    builder.addCase(getPaymentMethods.fulfilled, (state, action) => {
      state.paymentMethods = action.payload;
      state.allPending = false;
      state.success = true;
    });
    builder.addCase(getPaymentMethods.rejected, state => {
      state.allPending = false;
    });

    builder.addCase(getOnePayment.pending, state => {
      state.pending = true;
    });
    builder.addCase(getOnePayment.fulfilled, (state, action) => {
      state.paymentDetails = action.payload;
      state.pending = false;
      state.success = true;
    });
    builder.addCase(getOnePayment.rejected, state => {
      state.pending = false;
    });

    builder.addCase(getPaginatedItems.pending, state => {
      state.pending = true;
    });
    builder.addCase(getPaginatedItems.rejected, state => {
      state.pending = false;
    });
    builder.addCase(getPaginatedItems.fulfilled, state => {
      state.pending = false;
      state.success = true;
    });
  },
});

export const { addPaymentMethod, setPayments } = paymentSlice.actions;
export default paymentSlice.reducer;