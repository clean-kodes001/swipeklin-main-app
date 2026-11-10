// Cleaner/store/actions/dashboard/getClean.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CLEAN } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Poll-or-refresh the cleaner's clean state. Backend returns
 * `{ clean: { … } | null }` — Home.jsx + App.tsx rely on this shape
 * to keep cleanRequest / acceptedCleanRequest in sync.
 */
export const getClean = createAsyncThunk(
  'user/getClean',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: CLEAN,
        processError: false,
      });
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to load clean request',
      });
    }
  },
);