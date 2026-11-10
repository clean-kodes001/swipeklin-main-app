// Customer/src/state/actions/onboarding/authenticated.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { AUTHENTICATED } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const authenticated = createAsyncThunk<any>(
  'user/authenticated',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client({
        method: 'GET',
        path: AUTHENTICATED,
        processError: false,
      });
      return res.data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);