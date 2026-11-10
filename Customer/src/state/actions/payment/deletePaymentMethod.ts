// Customer/src/state/actions/payment/deletePaymentMethod.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { DELETE_PAYMENTMETHOD } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  id: string;
  cb?: () => void;
}

export const deletePaymentMethod = createAsyncThunk<any, Args>(
  'user/deletePaymentMethod',
  async ({ id, cb }, { rejectWithValue }) => {
    try {
      const res = await Client<{ payment: any }>({
        method: 'POST',
        path: DELETE_PAYMENTMETHOD,
        data: { payment_method_id: id },
        processError: false,
      });
      cb?.();
      return res.data?.payment;
    } catch (error: any) {
      cb?.();
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);