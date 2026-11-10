// Customer/src/state/actions/payment/getPaymentSheetSetup.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PAYMENTMETHODS_SETUP } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getPaymentSheetSetup = createAsyncThunk<any>(
  'payment/getPaymentSheetSetup',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client<{
        customer: any;
        ephemeral_key: string;
        setup_intent: any;
        publishableKey: string;
      }>({
        method: 'GET',
        path: PAYMENTMETHODS_SETUP,
        processError: false,
      });
      return res.data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);