// Customer/src/state/actions/profile/deleteAccount.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { DELETE_ACCOUNT } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const deleteAccount = createAsyncThunk<{}, { password?: string }>(
  'user/deleteAccount',
  async (payload, { rejectWithValue }) => {
    try {
      await Client({
        method: 'POST',
        path: DELETE_ACCOUNT,
        data: payload,
        processError: false,
      });
      return {};
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);