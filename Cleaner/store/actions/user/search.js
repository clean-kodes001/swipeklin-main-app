// Cleaner/store/actions/user/search.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { Client } from '../../../config/client';

/**
 * Generic search. Kept for any screen that still imports it, though the
 * rewritten History/Payments do their filtering client-side.
 */
export const search = createAsyncThunk(
  'user/search',
  async ({ path, query }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path,
        data: { search: query },
        processError: false,
      });
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Search failed',
      });
    }
  },
);