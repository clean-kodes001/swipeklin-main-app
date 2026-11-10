// Cleaner/store/actions/history/getHistory.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { HISTORY } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Fetch paginated cleaning history for the cleaner. History.jsx reads
 * `.histories.data`, `.next_page_url`, `.prev_page_url` from the payload.
 */
export const getHistory = createAsyncThunk(
  'user/getHistory',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: HISTORY,
        processError: false,
      });
      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to load history',
      });
    }
  },
);