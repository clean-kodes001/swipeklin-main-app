// Customer/src/state/actions/history/getHistory.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { HISTORY } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const getHistory = createAsyncThunk<any>(
  'user/getHistory',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client<{ histories: any }>({
        method: 'GET',
        path: HISTORY,
        processError: false,
      });
      console.log('res.data?.histories',res.data?.histories)
      return res.data?.histories;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);