// Customer/src/state/actions/profile/changePassword.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CHANGE_PASSWORD } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

export const changePassword = createAsyncThunk<{}, Args>(
  'user/changePassword',
  async (args, { rejectWithValue }) => {
    try {
      await Client({
        method: 'POST',
        path: CHANGE_PASSWORD,
        data: args,
        processError: false,
      });
      return {};
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);