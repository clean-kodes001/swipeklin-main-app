// Cleaner/store/actions/onboarding/unAuthenticated.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { UNAUTHENTICATED } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Fetches the lookup payload every onboarding screen needs *before* login:
 * countries, states, cities, gender list, clean types. App.jsx dispatches
 * this once at boot, and again on logout via a callback.
 *
 * `cb` (optional) fires after the fetch completes — App.jsx uses it to hide
 * the native splash screen.
 */
export const unAuthenticated = createAsyncThunk(
  'user/unAuthenticated',
  async (cb, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: UNAUTHENTICATED,
        processError: false,
      });

      if (typeof cb === 'function') {
        try {
          cb();
        } catch {}
      }

      return response?.data ?? {};
    } catch (error) {
      if (typeof cb === 'function') {
        try {
          cb();
        } catch {}
      }
      return rejectWithValue({
        message:
          error?.response?.data?.message ??
          error?.message ??
          'Failed to load app data.',
      });
    }
  },
);