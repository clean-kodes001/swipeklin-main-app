// Customer/src/state/actions/user/getPaginatedItems.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../lib/api/client';

interface Args {
  path: string;
  callBack?: (data: any) => void;
}

export const getPaginatedItems = createAsyncThunk<{}, Args>(
  'user/getPaginatedItems',
  async ({ path, callBack }, { rejectWithValue }) => {
    try {
      const { data } = await Client({
        method: 'GET',
        fullPath: path,
        processError: false,
      });
      callBack?.(data);
      return {};
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);