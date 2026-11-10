// Cleaner/store/actions/onboarding/authenticated.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { AUTHENTICATED } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Fetches the authenticated bootstrap payload: user record, unauthenticated
 * lookups, monitoring thresholds, onboarding status. Home.jsx + Step5.jsx
 * call this on mount.
 *
 * The returned data slice (`data.authenticated`) is read by Step5 for
 * `training_videos` and by History for `clean_types`.
 */
export const authenticated = createAsyncThunk(
  'user/authenticated',
  async (_, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'GET',
        path: AUTHENTICATED,
        processError: false,
      });

      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message:
          error?.response?.data?.message ??
          error?.message ??
          'Failed to load app data.',
      });
    }
  },
);