// Customer/src/state/actions/onboarding/unAuthenticated.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { UNAUTHENTICATED } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const unAuthenticated = createAsyncThunk<any, void>(
  'user/unAuthenticated',
  async (_, { rejectWithValue }) => {
    try {
      const res = await Client({
        method: 'GET',
        path: UNAUTHENTICATED,
        processError: false,
      });
      return res.data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);