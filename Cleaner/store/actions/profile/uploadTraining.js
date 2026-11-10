// Cleaner/store/actions/profile/uploadTraining.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { PROFILE_TRAINING } from '../../../config/apis';
import { Client } from '../../../config/client';

/**
 * Marks training as complete. Called from Step5 after the video ends.
 * FormData body is `{ training_status: 1 }`. Fires `callback` on success so
 * Step5 can refetch onboarding status.
 */
export const uploadTraining = createAsyncThunk(
  'user/uploadTraining',
  async (
    { navigation, data, nextPage, callback, nextStage },
    { rejectWithValue },
  ) => {
    try {
      const isForm = typeof data?.append === 'function';
      const response = await Client({
        method: 'POST',
        path: PROFILE_TRAINING,
        data,
        contentType: isForm ? 'multipart/form-data' : 'application/json',
        processError: false,
      });

      if (typeof callback === 'function') {
        try {
          callback();
        } catch {}
      }

      if (nextPage && navigation) {
        navigation.navigate(nextPage);
      }

      return response?.data ?? {};
    } catch (error) {
      return rejectWithValue({
        message: error?.response?.data?.message ?? error?.message ?? 'Failed to save training',
      });
    }
  },
);