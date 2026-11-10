// Cleaner/store/actions/dashboard/start.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { CLEAN } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Start the cleaning phase (status 4). Called from CleanDetailsButtons after
 * the walk-through is complete.
 */
export const start = createAsyncThunk(
  'user/start',
  async ({ payload, navigation }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'PUT',
        path: `${CLEAN}/${payload.id}`,
        data: payload,
        processError: false,
      });
      return response?.data?.clean ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to start cleaning',
      });
    }
  },
);