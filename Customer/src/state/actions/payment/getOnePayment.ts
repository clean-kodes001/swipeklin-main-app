// Customer/src/state/actions/payment/getOnePayment.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PAYMENT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getOnePayment = createAsyncThunk<any, string | number>(
  'user/getOnePayment',
  async (id, { rejectWithValue }) => {
    try {
      const res = await Client<{ payment: any }>({
        method: 'GET',
        path: `${PAYMENT}/${id}`,
        processError: false,
      });
      return res.data?.payment;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);