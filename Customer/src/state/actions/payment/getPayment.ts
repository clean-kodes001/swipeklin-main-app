// Customer/src/state/actions/payment/getPayment.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PAYMENT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getPayment = createAsyncThunk<any>(
  'user/getPayment',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client<{ payments: any }>({
        method: 'GET',
        path: PAYMENT,
        processError: false,
      });
      console.log('res.data?.payments',res.data?.payments)
      return res.data?.payments;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);