// Cleaner/store/actions/dashboard/updateStatus.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { ONLINE } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Push the cleaner's online state + current position to the backend.
 * Used by Home's geolocation watcher (throttled 30s / 10s en-route) and by
 * ActiveCleanWrapper to keep the customer's live map in sync.
 *
 * Payload shape: { online: 1, current_location?, current_position: {lat,lng} }
 */
export const updateStatus = createAsyncThunk(
  'user/updateStatus',
  async ({ data }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: ONLINE,
        data,
        processError: false,
      });
      return response?.data?.user ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to update status',
      });
    }
  },
);