// Customer/src/state/actions/profile/getProfile.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import type { User } from '../../../domain/models/user';

export const getProfile = createAsyncThunk<User>(
  'user/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await Client<{ user: User }>({
        method: 'GET',
        path: PROFILE,
        processError: false,
      });
      if (!data?.user) throw new Error('No user');
      return data.user;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);