// Customer/src/state/actions/dashboard/cleanCalculate.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CALCULATE_PRICE } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  data: any;
  navigation: { navigate: (name: string, params?: any) => void };
}

export const cleanCalculate = createAsyncThunk<any, Args>(
  'user/cleanCalculate',
  async ({ data, navigation }, { rejectWithValue }) => {
    try {
      const res = await Client<{ clean: any }>({
        method: 'POST',
        path: CALCULATE_PRICE,
        data,
        processError: false,
      });
      const cleanPayload = res.data?.clean;
     return cleanPayload
      return data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);